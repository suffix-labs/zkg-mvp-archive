package api

import (
	"fmt"
	"io"
	"mime/multipart"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/errors"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/middleware"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"github.com/zkgenomics/zkgenomics-api/internal/response"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
	"go.uber.org/fx"
)

// FileController handles file upload operations
type FileController struct {
	spacesService service.SpacesServiceInterface
	authService   service.AuthServiceInterface
	log           *logger.Logger
}

// FileControllerParams for fx dependency injection
type FileControllerParams struct {
	fx.In
	SpacesService service.SpacesServiceInterface
	AuthService   service.AuthServiceInterface
	Log           *logger.Logger
}

// NewFileController creates a new file controller
func NewFileController(p FileControllerParams) *FileController {
	return &FileController{
		spacesService: p.SpacesService,
		authService:   p.AuthService,
		log:           p.Log,
	}
}

// RegisterRoutes registers file upload routes
func (c *FileController) RegisterRoutes(router *gin.Engine) {
	// Create a protected group with auth middleware
	files := router.Group("/api/files")
	protected := middleware.RequireAuth(files, c.authService)

	// Protected routes
	protected.POST("/upload", c.UploadFile)
	protected.POST("/presigned-upload", c.GetPresignedUploadURL)
	protected.GET("/list", c.ListFiles)
	protected.DELETE("/:filename", c.DeleteFile)
	protected.GET("/:filename", c.GetFile)
}

// UploadFile handles direct file uploads
// @Summary Upload file to user's knowledge store
// @Description Upload a file (VCF, PDF, CSV, TXT) to the user's Digital Ocean Spaces storage
// @Tags files
// @Accept multipart/form-data
// @Produce json
// @Param file formData file true "File to upload"
// @Success 200 {object} models.FileUploadResponse
// @Failure 400 {object} response.ErrorResponse
// @Failure 401 {object} response.ErrorResponse
// @Failure 500 {object} response.ErrorResponse
// @Router /api/files/upload [post]
func (c *FileController) UploadFile(ctx *gin.Context) {
	c.log.Info("Received file upload request")

	// Get user ID from context (set by auth middleware)
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	userUUID, err := uuid.Parse(userID.(string))
	if err != nil {
		c.log.Error("Invalid user ID format", "userID", userID)
		response.BadRequest(ctx, "Invalid user ID")
		return
	}

	// Parse multipart form
	file, header, err := ctx.Request.FormFile("file")
	if err != nil {
		c.log.Error("Failed to get file from form", "error", err)
		response.BadRequest(ctx, "No file provided or invalid form data")
		return
	}
	defer func() {
		if closeErr := file.Close(); closeErr != nil {
			c.log.Error("Failed to close uploaded file", "error", closeErr)
		}
	}()

	if err := c.validateUploadedFile(header); err != nil {
		c.log.Error("File validation failed", "error", err, "filename", header.Filename)
		response.Error(ctx, err)
		return
	}

	// Create upload request
	uploadReq := service.UploadRequest{
		UserID:      userUUID,
		Filename:    header.Filename,
		ContentType: header.Header.Get("Content-Type"),
		Content:     file,
		Size:        header.Size,
	}

	// Upload to Spaces
	fileInfo, err := c.spacesService.UploadFile(ctx.Request.Context(), uploadReq)
	if err != nil {
		c.log.Error("Failed to upload file to Spaces", "error", err, "filename", header.Filename)
		response.Error(ctx, err)
		return
	}

	// Prepare response
	uploadResponse := models.FileUploadResponse{
		ID:        fileInfo.Key, // Using Spaces key as ID for now
		Filename:  fileInfo.Filename,
		Size:      fileInfo.Size,
		URL:       fileInfo.URL,
		SpacesKey: fileInfo.Key,
	}

	c.log.Info("File uploaded successfully", 
		"userID", userUUID.String(), 
		"filename", header.Filename, 
		"size", header.Size,
		"spacesKey", fileInfo.Key)

	response.Success(ctx, "File uploaded successfully", uploadResponse)
}

// GetPresignedUploadURL generates a presigned URL for client-side uploads
// @Summary Get presigned upload URL
// @Description Get a presigned URL for direct client-side file upload to Digital Ocean Spaces
// @Tags files
// @Accept json
// @Produce json
// @Param request body models.PresignedUploadRequest true "Presigned upload request"
// @Success 200 {object} models.PresignedUploadResponse
// @Failure 400 {object} response.ErrorResponse
// @Failure 401 {object} response.ErrorResponse
// @Failure 500 {object} response.ErrorResponse
// @Router /api/files/presigned-upload [post]
func (c *FileController) GetPresignedUploadURL(ctx *gin.Context) {
	c.log.Info("Received presigned upload URL request")

	var req models.PresignedUploadRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		c.log.Error("Failed to bind JSON", "error", err)
		response.BadRequest(ctx, "Invalid request format: "+err.Error())
		return
	}

	// Get user ID from context
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	userUUID, err := uuid.Parse(userID.(string))
	if err != nil {
		c.log.Error("Invalid user ID format", "userID", userID)
		response.BadRequest(ctx, "Invalid user ID")
		return
	}

	// Validate file
	if err := c.validateFileRequest(req.Filename, req.Size, req.ContentType); err != nil {
		c.log.Error("File validation failed", "error", err, "filename", req.Filename)
		response.Error(ctx, err)
		return
	}

	// Generate presigned URL
	uploadURL, spacesKey, err := c.spacesService.GeneratePresignedUploadURL(
		ctx.Request.Context(),
		userUUID,
		req.Filename,
		req.ContentType,
	)
	if err != nil {
		c.log.Error("Failed to generate presigned URL", "error", err, "filename", req.Filename)
		response.Error(ctx, err)
		return
	}

	presignedResponse := models.PresignedUploadResponse{
		UploadURL: uploadURL,
		SpacesKey: spacesKey,
		ExpiresAt: time.Now().Add(15 * time.Minute).Format(time.RFC3339),
	}

	c.log.Info("Generated presigned upload URL", 
		"userID", userUUID.String(), 
		"filename", req.Filename,
		"spacesKey", spacesKey)

	response.Success(ctx, "Presigned upload URL generated", presignedResponse)
}

// ListFiles lists all files in the user's knowledge store
// @Summary List user files
// @Description List all files uploaded by the user to their knowledge store
// @Tags files
// @Produce json
// @Success 200 {object} models.FileListResponse
// @Failure 401 {object} response.ErrorResponse
// @Failure 500 {object} response.ErrorResponse
// @Router /api/files/list [get]
func (c *FileController) ListFiles(ctx *gin.Context) {
	c.log.Info("Received list files request")

	// Get user ID from context
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	userUUID, err := uuid.Parse(userID.(string))
	if err != nil {
		c.log.Error("Invalid user ID format", "userID", userID)
		response.BadRequest(ctx, "Invalid user ID")
		return
	}

	// List files from Spaces
	files, err := c.spacesService.ListUserFiles(ctx.Request.Context(), userUUID)
	if err != nil {
		c.log.Error("Failed to list user files", "error", err, "userID", userUUID.String())
		response.Error(ctx, err)
		return
	}

	// Convert to response format
	var userFiles []models.UserFile
	for _, file := range files {
		userFile := models.UserFile{
			UserID:       userUUID.String(),
			Filename:     file.Filename,
			OriginalName: file.Filename,
			ContentType:  file.ContentType,
			Size:         file.Size,
			SpacesKey:    file.Key,
			SpacesURL:    file.URL,
			UploadedAt:   file.LastModified,
			UpdatedAt:    file.LastModified,
		}
		userFiles = append(userFiles, userFile)
	}

	listResponse := models.FileListResponse{
		Files: userFiles,
		Total: len(userFiles),
	}

	c.log.Info("Listed user files successfully", "userID", userUUID.String(), "count", len(files))
	response.Success(ctx, "Files listed successfully", listResponse)
}

// DeleteFile deletes a file from the user's knowledge store
// @Summary Delete user file
// @Description Delete a file from the user's Digital Ocean Spaces storage
// @Tags files
// @Produce json
// @Param filename path string true "Filename to delete"
// @Success 200 {object} response.SuccessResponse
// @Failure 400 {object} response.ErrorResponse
// @Failure 401 {object} response.ErrorResponse
// @Failure 404 {object} response.ErrorResponse
// @Failure 500 {object} response.ErrorResponse
// @Router /api/files/{filename} [delete]
func (c *FileController) DeleteFile(ctx *gin.Context) {
	filename := ctx.Param("filename")
	if filename == "" {
		response.BadRequest(ctx, "Filename is required")
		return
	}

	c.log.Info("Received delete file request", "filename", filename)

	// Get user ID from context
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	userUUID, err := uuid.Parse(userID.(string))
	if err != nil {
		c.log.Error("Invalid user ID format", "userID", userID)
		response.BadRequest(ctx, "Invalid user ID")
		return
	}

	// Delete file from Spaces
	if err := c.spacesService.DeleteFile(ctx.Request.Context(), userUUID, filename); err != nil {
		c.log.Error("Failed to delete file", "error", err, "filename", filename, "userID", userUUID.String())
		response.Error(ctx, err)
		return
	}

	c.log.Info("File deleted successfully", "filename", filename, "userID", userUUID.String())
	response.Success(ctx, "File deleted successfully", nil)
}

// GetFile downloads a file from the user's knowledge store
// @Summary Download user file
// @Description Download a file from the user's Digital Ocean Spaces storage
// @Tags files
// @Produce application/octet-stream
// @Param filename path string true "Filename to download"
// @Success 200 {file} file
// @Failure 400 {object} response.ErrorResponse
// @Failure 401 {object} response.ErrorResponse
// @Failure 404 {object} response.ErrorResponse
// @Failure 500 {object} response.ErrorResponse
// @Router /api/files/{filename} [get]
func (c *FileController) GetFile(ctx *gin.Context) {
	filename := ctx.Param("filename")
	if filename == "" {
		response.BadRequest(ctx, "Filename is required")
		return
	}

	c.log.Info("Received get file request", "filename", filename)

	// Get user ID from context
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	userUUID, err := uuid.Parse(userID.(string))
	if err != nil {
		c.log.Error("Invalid user ID format", "userID", userID)
		response.BadRequest(ctx, "Invalid user ID")
		return
	}

	// Get file from Spaces
	fileReader, fileInfo, err := c.spacesService.GetFile(ctx.Request.Context(), userUUID, filename)
	if err != nil {
		c.log.Error("Failed to get file", "error", err, "filename", filename, "userID", userUUID.String())
		response.Error(ctx, err)
		return
	}
	defer func() {
		if closeErr := fileReader.Close(); closeErr != nil {
			c.log.Error("Failed to close file reader", "error", closeErr)
		}
	}()

	// Set response headers
	ctx.Header("Content-Disposition", fmt.Sprintf("attachment; filename=\"%s\"", fileInfo.Filename))
	ctx.Header("Content-Type", fileInfo.ContentType)
	ctx.Header("Content-Length", strconv.FormatInt(fileInfo.Size, 10))

	// Stream the file to the client
	if _, err := io.Copy(ctx.Writer, fileReader); err != nil {
		c.log.Error("Failed to stream file to client", "error", err, "filename", filename)
		return
	}

	c.log.Info("File downloaded successfully", "filename", filename, "userID", userUUID.String())
}

// Helper methods

// validateUploadedFile validates an uploaded multipart file
func (c *FileController) validateUploadedFile(header *multipart.FileHeader) error {
	// Validate filename
	if header.Filename == "" {
		return errors.New(errors.ErrCodeInvalidInput, "filename is required")
	}

	// Validate file type
	ext := filepath.Ext(header.Filename)
	if err := c.validateFileType(ext); err != nil {
		return err
	}

	// Validate file size
	if err := c.validateFileSize(header.Size); err != nil {
		return err
	}

	return nil
}

// validateFileRequest validates a file upload request
func (c *FileController) validateFileRequest(filename string, size int64, contentType string) error {
	// Validate filename
	if filename == "" {
		return errors.New(errors.ErrCodeInvalidInput, "filename is required")
	}

	// Validate file type
	ext := filepath.Ext(filename)
	if err := c.validateFileType(ext); err != nil {
		return err
	}

	// Validate file size
	if err := c.validateFileSize(size); err != nil {
		return err
	}

	// Validate content type
	if contentType == "" {
		return errors.New(errors.ErrCodeInvalidInput, "content type is required")
	}

	return nil
}

// validateFileType validates the file extension
func (c *FileController) validateFileType(ext string) error {
	allowedTypes := map[string]bool{
		".vcf":  true,
		".pdf":  true,
		".csv":  true,
		".txt":  true,
		".json": true,
		".xml":  true,
	}

	ext = filepath.Ext(strings.ToLower(ext))
	if !allowedTypes[ext] {
		return errors.Newf(errors.ErrCodeInvalidInput, 
			"unsupported file type: %s. Allowed types: VCF, PDF, CSV, TXT, JSON, XML", ext)
	}

	return nil
}

// validateFileSize validates the file size
func (c *FileController) validateFileSize(size int64) error {
	const maxSize = 100 * 1024 * 1024 // 100MB limit
	
	if size <= 0 {
		return errors.New(errors.ErrCodeInvalidInput, "file size must be greater than 0")
	}

	if size > maxSize {
		return errors.Newf(errors.ErrCodeInvalidInput, 
			"file size %d bytes exceeds maximum allowed size of %d bytes (100MB)", size, maxSize)
	}

	return nil
}