package service

import (
	"context"
	"io"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"github.com/zkgenomics/zkgenomics-api/internal/repository"
	"github.com/zkgenomics/zkgenomics-proofs/proofs"
)

// ProofServiceInterface defines the interface for proof-related business logic
type ProofServiceInterface interface {
	// StoreProof validates and stores a proof in the database
	StoreProof(ctx context.Context, userID string, proofType string, pd *proofs.ProofData) error

	// StoreProofWithQueryID validates and stores a proof in the database with optional query ID linking
	StoreProofWithQueryID(ctx context.Context, userID string, proofType string, pd *proofs.ProofData, queryID *string) error

	// GetProofsByUserID retrieves all proofs for a given user ID with pagination
	GetProofsByUserID(ctx context.Context, userID string, limit, offset int) ([]models.Proof, int, error)

	// GetProofsByUserIDAndType retrieves proofs for a user filtered by proof type
	GetProofsByUserIDAndType(ctx context.Context, userID string, proofType string, limit, offset int) ([]models.Proof, int, error)

	// GetProofByID retrieves a proof by its ID
	GetProofByID(ctx context.Context, proofID string) (*models.Proof, error)

	// VerifyProof verifies a ZK proof using the proofs package
	VerifyProof(ctx context.Context, proof *models.Proof) error

	// DeleteProof deletes a proof by ID (only if user owns it)
	DeleteProof(ctx context.Context, userID, proofID string) error

	// ListProofs retrieves proofs with filtering and pagination
	ListProofs(ctx context.Context, filter repository.ProofFilter) ([]models.Proof, int, error)

	// ValidateProofOwnership checks if a user owns a specific proof
	ValidateProofOwnership(ctx context.Context, userID, proofID string) error
}

// AuthServiceInterface defines the interface for authentication and authorization
type AuthServiceInterface interface {
	// Register creates a new user account
	Register(ctx context.Context, req RegisterRequest) (*AuthResponse, error)

	// Login authenticates a user and returns tokens
	Login(ctx context.Context, req LoginRequest) (*AuthResponse, error)

	// ValidateToken validates a JWT token and returns the token and error
	ValidateToken(token string) (*jwt.Token, error)
}

// RegisterRequest contains data needed for user registration
type RegisterRequest struct {
	Email    string `json:"email"`
	Name     string `json:"name"`
	Password string `json:"password"`
}

// LoginRequest contains data needed for user login
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// AuthResponse is returned after successful authentication
type AuthResponse struct {
	Token string      `json:"token"`
	User  models.User `json:"user"`
}

// QueryServiceInterface defines the interface for query-related operations
type QueryServiceInterface interface {
	// CreateQuery creates a new query in the database
	CreateQuery(ctx context.Context, userID, provider, queryType string) (string, error)

	// CreateQueryWithDetails creates a new query in the database with complete details
	CreateQueryWithDetails(ctx context.Context, userID, provider, queryType string, details *models.QueryDetails) (string, error)

	// GetQueriesByUserID retrieves all queries for a given user ID
	GetQueriesByUserID(ctx context.Context, userID string) ([]models.Query, error)

	// GetQueryByID retrieves a query by its ID with ownership validation
	GetQueryByID(ctx context.Context, queryID, userID string) (*models.Query, error)

	// UpdateQueryStatus updates the status of a query
	UpdateQueryStatus(ctx context.Context, queryID, status string) error

	// UpdateQueryWithProofResults updates a query with proof results and marks it as completed
	UpdateQueryWithProofResults(ctx context.Context, queryID string, proofResults *models.ProofResults) error

	// UpdateQueryWithError updates a query with error information and marks it as failed
	UpdateQueryWithError(ctx context.Context, queryID, errorMessage string) error

	// DeleteQuery deletes a query by ID (only if user owns it)
	DeleteQuery(ctx context.Context, userID, queryID string) error

	// ListQueries retrieves queries with filtering and pagination
	ListQueries(ctx context.Context, filter repository.QueryFilter) ([]models.Query, int, error)

	// ValidateQueryOwnership checks if a user owns a specific query
	ValidateQueryOwnership(ctx context.Context, userID, queryID string) error

	// GetQueriesByStatus retrieves queries by status with pagination
	GetQueriesByStatus(ctx context.Context, status string, limit, offset int) ([]models.Query, int, error)

	// UpdateQuery updates query information
	UpdateQuery(ctx context.Context, queryID string, updates map[string]interface{}) error
}

// UserServiceInterface defines the interface for user management operations
type UserServiceInterface interface {
	// GetUserByID retrieves a user by their ID
	GetUserByID(ctx context.Context, userID string) (*models.User, error)

	// GetUserByEmail retrieves a user by their email
	GetUserByEmail(ctx context.Context, email string) (*models.User, error)

	// CreateUser creates a new user
	CreateUser(ctx context.Context, user *models.User) error

	// UpdateUser updates user information
	UpdateUser(ctx context.Context, userID string, updates map[string]interface{}) error

	// DeleteUser deletes a user and all associated data
	DeleteUser(ctx context.Context, userID string) error

	// ListUsers retrieves users with pagination
	ListUsers(ctx context.Context, limit, offset int) ([]models.User, int, error)

	// ValidateUserExists checks if a user exists
	ValidateUserExists(ctx context.Context, userID string) error

	// UpdateLastLogin updates the last login timestamp for a user
	UpdateLastLogin(ctx context.Context, userID string) error

	// GetUserStats returns statistics for a user (proof count, query count, etc.)
	GetUserStats(ctx context.Context, userID string) (*UserStats, error)
}

// UserStats represents user statistics
type UserStats struct {
	TotalProofs     int            `json:"total_proofs"`
	TotalQueries    int            `json:"total_queries"`
	ProofsByType    map[string]int `json:"proofs_by_type"`
	QueriesByStatus map[string]int `json:"queries_by_status"`
	LastLoginAt     *string        `json:"last_login_at"`
	CreatedAt       string         `json:"created_at"`
}

// HealthServiceInterface defines the interface for health check operations
type HealthServiceInterface interface {
	// CheckHealth performs a comprehensive health check
	CheckHealth(ctx context.Context) (*HealthStatus, error)

	// CheckDatabase verifies database connectivity and performance
	CheckDatabase(ctx context.Context) (*ComponentStatus, error)

	// CheckDependencies verifies external service dependencies
	CheckDependencies(ctx context.Context) (map[string]*ComponentStatus, error)
}

// HealthStatus represents the overall health of the system
type HealthStatus struct {
	Status     string                      `json:"status"` // "healthy", "degraded", "unhealthy"
	Timestamp  string                      `json:"timestamp"`
	Version    string                      `json:"version,omitempty"`
	Uptime     string                      `json:"uptime,omitempty"`
	Components map[string]*ComponentStatus `json:"components"`
}

// ComponentStatus represents the status of a system component
type ComponentStatus struct {
	Status    string                 `json:"status"` // "healthy", "degraded", "unhealthy"
	Message   string                 `json:"message,omitempty"`
	Details   map[string]interface{} `json:"details,omitempty"`
	Timestamp string                 `json:"timestamp"`
}

// ProofVerificationServiceInterface defines the interface for proof verification operations
type ProofVerificationServiceInterface interface {
	// VerifyProofData verifies proof data using the appropriate proof type
	VerifyProofData(ctx context.Context, proofType string, proofData *proofs.ProofData) error

	// ValidateProofType checks if a proof type is supported
	ValidateProofType(proofType string) error

	// GetSupportedProofTypes returns a list of supported proof types
	GetSupportedProofTypes() []string

	// VerifyProofIntegrity verifies the integrity of proof data
	VerifyProofIntegrity(ctx context.Context, proofData *proofs.ProofData) error
}

// AuditServiceInterface defines the interface for audit logging operations
type AuditServiceInterface interface {
	// LogUserAction logs a user action for audit purposes
	LogUserAction(ctx context.Context, userID, action string, details map[string]interface{}) error

	// LogSystemEvent logs a system event for audit purposes
	LogSystemEvent(ctx context.Context, event string, details map[string]interface{}) error

	// GetAuditLogs retrieves audit logs with filtering and pagination
	GetAuditLogs(ctx context.Context, filter AuditFilter) ([]AuditLog, int, error)
}

// AuditFilter represents filtering options for audit logs
type AuditFilter struct {
	UserID    *uuid.UUID `json:"user_id,omitempty"`
	Action    *string    `json:"action,omitempty"`
	StartTime *string    `json:"start_time,omitempty"`
	EndTime   *string    `json:"end_time,omitempty"`
	Limit     int        `json:"limit"`
	Offset    int        `json:"offset"`
}

// AuditLog represents an audit log entry
type AuditLog struct {
	ID        uuid.UUID              `json:"id"`
	UserID    *uuid.UUID             `json:"user_id,omitempty"`
	Action    string                 `json:"action"`
	Details   map[string]interface{} `json:"details,omitempty"`
	IPAddress string                 `json:"ip_address,omitempty"`
	UserAgent string                 `json:"user_agent,omitempty"`
	Timestamp string                 `json:"timestamp"`
}

// BetaServiceInterface defines the interface for beta signup operations
type BetaServiceInterface interface {
	// SignUp creates a new beta signup
	SignUp(ctx context.Context, req BetaSignupRequest) (*BetaSignupResponse, error)

	// GetBetaSignups retrieves beta signups with filtering and pagination
	GetBetaSignups(ctx context.Context, filter BetaSignupFilter) ([]BetaSignupWithStats, int, error)

	// GetBetaSignupStats returns aggregated statistics for beta signups
	GetBetaSignupStats(ctx context.Context) (*BetaSignupStats, error)

	// ExportBetaSignups exports beta signups in the specified format
	ExportBetaSignups(ctx context.Context, filter BetaSignupFilter, format string) ([]byte, error)

	// DeleteBetaSignup deletes a beta signup by ID
	DeleteBetaSignup(ctx context.Context, signupID string) error
}

// BetaSignupRequest contains data needed for beta signup
type BetaSignupRequest struct {
	Name         string `json:"name"`
	Email        string `json:"email"`
	Organization string `json:"organization"`
	Interest     string `json:"interest"`
	Referral     string `json:"referral"`
	Newsletter   bool   `json:"newsletter"`
}

// BetaSignupResponse is returned after successful beta signup
type BetaSignupResponse struct {
	ID      string `json:"id"`
	Message string `json:"message"`
}

// BetaSignupFilter contains filtering options for beta signups
type BetaSignupFilter struct {
	Email        *string `json:"email,omitempty"`
	Interest     *string `json:"interest,omitempty"`
	Organization *string `json:"organization,omitempty"`
	Newsletter   *bool   `json:"newsletter,omitempty"`
	StartDate    *string `json:"start_date,omitempty"`
	EndDate      *string `json:"end_date,omitempty"`
	Limit        int     `json:"limit"`
	Offset       int     `json:"offset"`
}

// BetaSignupWithStats extends BetaSignup with additional metadata
type BetaSignupWithStats struct {
	ID           string `json:"id"`
	Name         string `json:"name"`
	Email        string `json:"email"`
	Organization string `json:"organization"`
	Interest     string `json:"interest"`
	Referral     string `json:"referral"`
	Newsletter   bool   `json:"newsletter"`
	CreatedAt    string `json:"created_at"`
	UpdatedAt    string `json:"updated_at"`
	DaysAgo      int    `json:"days_ago"`
}

// BetaSignupStats contains aggregated statistics for beta signups
type BetaSignupStats struct {
	Total            int                `json:"total"`
	Recent           int                `json:"recent"` // Last 7 days
	ThisMonth        int                `json:"this_month"`
	LastMonth        int                `json:"last_month"`
	NewsletterOptIn  int                `json:"newsletter_opt_in"`
	ByInterest       map[string]int     `json:"by_interest"`
	ByOrganization   map[string]int     `json:"by_organization"`
	ByReferral       map[string]int     `json:"by_referral"`
	DailySignups     map[string]int     `json:"daily_signups"` // Last 30 days
	TopOrganizations []OrganizationStat `json:"top_organizations"`
	SignupTrend      []DailySignupTrend `json:"signup_trend"` // Last 30 days
}

// OrganizationStat represents signup count by organization
type OrganizationStat struct {
	Organization string `json:"organization"`
	Count        int    `json:"count"`
}

// DailySignupTrend represents daily signup trends
type DailySignupTrend struct {
	Date  string `json:"date"`
	Count int    `json:"count"`
}

// AgentServiceInterface defines the interface for AI agent operations
type AgentServiceInterface interface {
	// ProcessMessage handles a user's message and returns an AI-powered response
	ProcessMessage(ctx context.Context, req AgentRequest) (*AgentResponse, error)
}

// AgentRequest contains data needed for agent processing
type AgentRequest struct {
	Message string    `json:"message"`
	UserID  uuid.UUID `json:"user_id"`
}

// AgentResponse is returned after processing a message
type AgentResponse struct {
	Response  string `json:"response"`
	ProofUsed bool   `json:"proof_used"`
}

// SpacesServiceInterface defines the interface for Digital Ocean Spaces operations
type SpacesServiceInterface interface {
	// UploadFile uploads a file to the user's knowledge store folder
	UploadFile(ctx context.Context, req UploadRequest) (*FileInfo, error)

	// ListUserFiles lists all files in the user's knowledge store folder
	ListUserFiles(ctx context.Context, userID uuid.UUID) ([]FileInfo, error)

	// DeleteFile deletes a file from the user's knowledge store
	DeleteFile(ctx context.Context, userID uuid.UUID, filename string) error

	// GetFile downloads a file from the user's knowledge store
	GetFile(ctx context.Context, userID uuid.UUID, filename string) (io.ReadCloser, *FileInfo, error)

	// GeneratePresignedUploadURL generates a presigned URL for direct client uploads
	GeneratePresignedUploadURL(ctx context.Context, userID uuid.UUID, filename string, contentType string) (string, string, error)

	// HealthCheck verifies connectivity to Digital Ocean Spaces
	HealthCheck(ctx context.Context) error
}

// FileInfo represents metadata about an uploaded file
type FileInfo struct {
	Key          string    `json:"key"`
	Filename     string    `json:"filename"`
	Size         int64     `json:"size"`
	ContentType  string    `json:"content_type"`
	LastModified time.Time `json:"last_modified"`
	URL          string    `json:"url"`
}

// UploadRequest represents a file upload request
type UploadRequest struct {
	UserID      uuid.UUID
	Filename    string
	ContentType string
	Content     io.Reader
	Size        int64
}
