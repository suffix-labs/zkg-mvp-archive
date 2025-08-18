package models

import (
	"time"

	"github.com/uptrace/bun"
)

// UserFile represents a file uploaded by a user to their knowledge store
type UserFile struct {
	bun.BaseModel `bun:"table:user_files,alias:uf"`

	ID           string    `bun:"id,pk,type:uuid,default:uuid_generate_v4()" json:"id"`
	UserID       string    `bun:"user_id,notnull,type:uuid" json:"user_id"`
	Filename     string    `bun:"filename,notnull" json:"filename"`
	OriginalName string    `bun:"original_name,notnull" json:"original_name"`
	ContentType  string    `bun:"content_type,notnull" json:"content_type"`
	Size         int64     `bun:"size,notnull" json:"size"`
	SpacesKey    string    `bun:"spaces_key,notnull,unique" json:"spaces_key"`
	SpacesURL    string    `bun:"spaces_url,notnull" json:"spaces_url"`
	UploadedAt   time.Time `bun:"uploaded_at,notnull,default:current_timestamp" json:"uploaded_at"`
	UpdatedAt    time.Time `bun:"updated_at,notnull,default:current_timestamp" json:"updated_at"`

	// Relations
	User *User `bun:"rel:belongs-to,join:user_id=id" json:"user,omitempty"`
}

// FileUploadRequest represents the request structure for file uploads
type FileUploadRequest struct {
	Filename    string `json:"filename" binding:"required"`
	ContentType string `json:"content_type" binding:"required"`
	Size        int64  `json:"size" binding:"required"`
}

// FileUploadResponse represents the response structure for file uploads
type FileUploadResponse struct {
	ID        string `json:"id"`
	Filename  string `json:"filename"`
	Size      int64  `json:"size"`
	URL       string `json:"url"`
	SpacesKey string `json:"spaces_key"`
}

// FileListResponse represents the response structure for listing files
type FileListResponse struct {
	Files []UserFile `json:"files"`
	Total int        `json:"total"`
}

// PresignedUploadRequest represents the request for getting a presigned upload URL
type PresignedUploadRequest struct {
	Filename    string `json:"filename" binding:"required"`
	ContentType string `json:"content_type" binding:"required"`
	Size        int64  `json:"size" binding:"required"`
}

// PresignedUploadResponse represents the response with presigned upload URL
type PresignedUploadResponse struct {
	UploadURL string `json:"upload_url"`
	SpacesKey string `json:"spaces_key"`
	ExpiresAt string `json:"expires_at"`
}
