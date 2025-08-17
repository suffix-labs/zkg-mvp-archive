package service

import (
	"context"
	"fmt"
	"io"
	"net/url"
	"path/filepath"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/aws/aws-sdk-go-v2/service/s3/types"
	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/config"
	"github.com/zkgenomics/zkgenomics-api/internal/errors"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
)

// SpacesService handles file operations with Digital Ocean Spaces
type SpacesService struct {
	client *s3.Client
	config *config.DigitalOceanConfig
	logger *logger.Logger
}

// NewSpacesService creates a new Spaces service
func NewSpacesService(cfg *config.Config, logger *logger.Logger) (*SpacesService, error) {
	doConfig := &cfg.DigitalOcean
	if !doConfig.IsSpacesConfigured() {
		return nil, errors.New(errors.ErrCodeInternalError, "Digital Ocean Spaces configuration is required but missing")
	}

	// Configure AWS SDK to use Digital Ocean Spaces
	awsCfg, err := awsconfig.LoadDefaultConfig(context.TODO(),
		awsconfig.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(
			doConfig.SpacesAccessKey,
			doConfig.SpacesSecretKey,
			"",
		)),
		awsconfig.WithRegion(doConfig.SpacesRegion),
	)
	if err != nil {
		return nil, errors.Wrap(err, errors.ErrCodeInternalError, "failed to load AWS config for Spaces")
	}

	// Create S3 client with Digital Ocean Spaces endpoint
	client := s3.NewFromConfig(awsCfg, func(o *s3.Options) {
		o.BaseEndpoint = aws.String(doConfig.SpacesEndpoint)
		o.UsePathStyle = true // Required for Digital Ocean Spaces
	})

	logger.Info("Digital Ocean Spaces service initialized", "bucket", doConfig.SpacesBucket, "region", doConfig.SpacesRegion)

	return &SpacesService{
		client: client,
		config: doConfig,
		logger: logger,
	}, nil
}

// UploadFile uploads a file to the user's knowledge store folder
func (s *SpacesService) UploadFile(ctx context.Context, req UploadRequest) (*FileInfo, error) {
	// Generate user-specific key path
	key := s.generateUserFilePath(req.UserID, req.Filename)

	s.logger.Info("Uploading file to Spaces",
		"user_id", req.UserID.String(),
		"filename", req.Filename,
		"key", key,
		"size", req.Size)

	// Upload the file
	putObjectInput := &s3.PutObjectInput{
		Bucket:      aws.String(s.config.SpacesBucket),
		Key:         aws.String(key),
		Body:        req.Content,
		ContentType: aws.String(req.ContentType),
		ACL:         types.ObjectCannedACLPrivate, // Private by default
		Metadata: map[string]string{
			"user-id":       req.UserID.String(),
			"original-name": req.Filename,
			"uploaded-at":   time.Now().Format(time.RFC3339),
		},
	}

	if req.Size > 0 {
		putObjectInput.ContentLength = aws.Int64(req.Size)
	}

	_, err := s.client.PutObject(ctx, putObjectInput)
	if err != nil {
		s.logger.Error("Failed to upload file to Spaces", "error", err, "key", key)
		return nil, errors.Wrap(err, errors.ErrCodeServiceUnavailable, "failed to upload file to Spaces")
	}

	// Generate file info
	fileInfo := &FileInfo{
		Key:         key,
		Filename:    req.Filename,
		Size:        req.Size,
		ContentType: req.ContentType,
		URL:         s.generateFileURL(key),
	}

	s.logger.Info("File uploaded successfully", "key", key, "url", fileInfo.URL)
	return fileInfo, nil
}

// ListUserFiles lists all files in the user's knowledge store folder
func (s *SpacesService) ListUserFiles(ctx context.Context, userID uuid.UUID) ([]FileInfo, error) {
	prefix := s.generateUserFolderPath(userID)
	s.logger.Info("Listing user files", "user_id", userID.String(), "prefix", prefix, "bucket", s.config.SpacesBucket, "endpoint", s.config.SpacesEndpoint)

	// First try listing without prefix to test bucket access
	testInput := &s3.ListObjectsInput{
		Bucket:  aws.String(s.config.SpacesBucket),
		MaxKeys: aws.Int32(1),
	}
	
	_, testErr := s.client.ListObjects(ctx, testInput)
	if testErr != nil {
		s.logger.Error("Cannot access bucket at all", "error", testErr, "bucket", s.config.SpacesBucket)
		return nil, errors.Wrap(testErr, errors.ErrCodeServiceUnavailable, "failed to access bucket")
	}
	
	// Now try with prefix
	listInput := &s3.ListObjectsInput{
		Bucket: aws.String(s.config.SpacesBucket),
		Prefix: aws.String(prefix),
	}

	result, err := s.client.ListObjects(ctx, listInput)
	if err != nil {
		s.logger.Error("Failed to list user files", "error", err, "prefix", prefix)
		return nil, errors.Wrap(err, errors.ErrCodeServiceUnavailable, "failed to list user files")
	}

	var files []FileInfo
	for _, obj := range result.Contents {
		if obj.Key == nil {
			continue
		}

		// Extract filename from key
		filename := filepath.Base(*obj.Key)

		size := int64(0)
		if obj.Size != nil {
			size = *obj.Size
		}

		fileInfo := FileInfo{
			Key:          *obj.Key,
			Filename:     filename,
			Size:         size,
			LastModified: *obj.LastModified,
			URL:          s.generateFileURL(*obj.Key),
		}

		files = append(files, fileInfo)
	}

	s.logger.Info("Listed user files successfully", "user_id", userID.String(), "count", len(files))
	return files, nil
}

// DeleteFile deletes a file from the user's knowledge store
func (s *SpacesService) DeleteFile(ctx context.Context, userID uuid.UUID, filename string) error {
	key := s.generateUserFilePath(userID, filename)

	s.logger.Info("Deleting file from Spaces", "user_id", userID.String(), "key", key)

	// Verify the file belongs to the user (security check)
	if !strings.HasPrefix(key, s.generateUserFolderPath(userID)) {
		return errors.New(errors.ErrCodeUnauthorized, "unauthorized access to file")
	}

	_, err := s.client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(s.config.SpacesBucket),
		Key:    aws.String(key),
	})

	if err != nil {
		s.logger.Error("Failed to delete file from Spaces", "error", err, "key", key)
		return errors.Wrap(err, errors.ErrCodeServiceUnavailable, "failed to delete file from Spaces")
	}

	s.logger.Info("File deleted successfully", "key", key)
	return nil
}

// GetFile downloads a file from the user's knowledge store
func (s *SpacesService) GetFile(ctx context.Context, userID uuid.UUID, filename string) (io.ReadCloser, *FileInfo, error) {
	key := s.generateUserFilePath(userID, filename)

	s.logger.Info("Getting file from Spaces", "user_id", userID.String(), "key", key)

	// Verify the file belongs to the user (security check)
	if !strings.HasPrefix(key, s.generateUserFolderPath(userID)) {
		return nil, nil, errors.New(errors.ErrCodeUnauthorized, "unauthorized access to file")
	}

	result, err := s.client.GetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(s.config.SpacesBucket),
		Key:    aws.String(key),
	})

	if err != nil {
		s.logger.Error("Failed to get file from Spaces", "error", err, "key", key)
		return nil, nil, errors.Wrap(err, errors.ErrCodeServiceUnavailable, "failed to get file from Spaces")
	}

	size := int64(0)
	if result.ContentLength != nil {
		size = *result.ContentLength
	}

	fileInfo := &FileInfo{
		Key:         key,
		Filename:    filename,
		Size:        size,
		ContentType: aws.ToString(result.ContentType),
		URL:         s.generateFileURL(key),
	}

	if result.LastModified != nil {
		fileInfo.LastModified = *result.LastModified
	}

	return result.Body, fileInfo, nil
}

// GeneratePresignedUploadURL generates a presigned URL for direct client uploads
func (s *SpacesService) GeneratePresignedUploadURL(ctx context.Context, userID uuid.UUID, filename string, contentType string) (string, string, error) {
	key := s.generateUserFilePath(userID, filename)

	s.logger.Info("Generating presigned upload URL", "user_id", userID.String(), "key", key)

	presignClient := s3.NewPresignClient(s.client)

	request, err := presignClient.PresignPutObject(ctx, &s3.PutObjectInput{
		Bucket:      aws.String(s.config.SpacesBucket),
		Key:         aws.String(key),
		ContentType: aws.String(contentType),
		ACL:         types.ObjectCannedACLPrivate,
		Metadata: map[string]string{
			"user-id":       userID.String(),
			"original-name": filename,
			"uploaded-at":   time.Now().Format(time.RFC3339),
		},
	}, func(opts *s3.PresignOptions) {
		opts.Expires = time.Duration(15 * time.Minute) // 15 minutes expiry
	})

	if err != nil {
		s.logger.Error("Failed to generate presigned URL", "error", err, "key", key)
		return "", "", errors.Wrap(err, errors.ErrCodeServiceUnavailable, "failed to generate presigned upload URL")
	}

	s.logger.Info("Generated presigned upload URL", "key", key, "expires_in", "15m")
	return request.URL, key, nil
}

// HealthCheck verifies connectivity to Digital Ocean Spaces
func (s *SpacesService) HealthCheck(ctx context.Context) error {
	s.logger.Info("Performing Spaces health check")

	// Try to list objects in the bucket (with a limit to avoid large responses)
	_, err := s.client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
		Bucket:  aws.String(s.config.SpacesBucket),
		MaxKeys: aws.Int32(1),
	})

	if err != nil {
		s.logger.Error("Spaces health check failed", "error", err)
		return errors.Wrap(err, errors.ErrCodeServiceUnavailable, "Spaces health check failed")
	}

	s.logger.Info("Spaces health check passed")
	return nil
}

// Helper methods

// generateUserFolderPath generates the folder path for a user's files
func (s *SpacesService) generateUserFolderPath(userID uuid.UUID) string {
	return fmt.Sprintf("users/%s/knowledge/", userID.String())
}

// generateUserFilePath generates the full path for a user's file
func (s *SpacesService) generateUserFilePath(userID uuid.UUID, filename string) string {
	// Sanitize filename to prevent path traversal
	filename = filepath.Base(filename)
	return fmt.Sprintf("%s%s", s.generateUserFolderPath(userID), filename)
}

// generateFileURL generates the public URL for a file
func (s *SpacesService) generateFileURL(key string) string {
	// Parse the endpoint to construct proper URL
	endpoint := s.config.SpacesEndpoint
	if !strings.HasPrefix(endpoint, "http") {
		endpoint = "https://" + endpoint
	}

	u, err := url.Parse(endpoint)
	if err != nil {
		return fmt.Sprintf("%s/%s/%s", endpoint, s.config.SpacesBucket, key)
	}

	// For Digital Ocean Spaces, the URL format is https://{bucket}.{region}.digitaloceanspaces.com/{key}
	u.Host = fmt.Sprintf("%s.%s", s.config.SpacesBucket, u.Host)
	u.Path = "/" + key

	return u.String()
}

// ValidateFileType validates that the file type is supported
func (s *SpacesService) ValidateFileType(filename string) error {
	ext := strings.ToLower(filepath.Ext(filename))
	allowedTypes := map[string]bool{
		".vcf":  true,
		".pdf":  true,
		".csv":  true,
		".txt":  true,
		".json": true,
		".xml":  true,
	}

	if !allowedTypes[ext] {
		return errors.Newf(errors.ErrCodeInvalidInput, "unsupported file type: %s. Allowed types: VCF, PDF, CSV, TXT, JSON, XML", ext)
	}

	return nil
}

// ValidateFileSize validates that the file size is within limits
func (s *SpacesService) ValidateFileSize(size int64) error {
	const maxSize = 100 * 1024 * 1024 // 100MB limit

	if size <= 0 {
		return errors.New(errors.ErrCodeInvalidInput, "file size must be greater than 0")
	}

	if size > maxSize {
		return errors.Newf(errors.ErrCodeInvalidInput, "file size %d bytes exceeds maximum allowed size of %d bytes (100MB)", size, maxSize)
	}

	return nil
}
