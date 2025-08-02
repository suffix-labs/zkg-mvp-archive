package repository

import (
	"context"

	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
)

// ProofRepository defines the interface for proof data access operations
type ProofRepository interface {
	// Create inserts a new proof into the database
	Create(ctx context.Context, proof *models.Proof) error

	// GetByID retrieves a proof by its ID
	GetByID(ctx context.Context, id uuid.UUID) (*models.Proof, error)

	// GetByUserID retrieves all proofs for a given user ID with pagination
	GetByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]models.Proof, error)

	// GetByUserIDAndType retrieves proofs for a user filtered by proof type
	GetByUserIDAndType(ctx context.Context, userID uuid.UUID, proofType string, limit, offset int) ([]models.Proof, error)

	// CountByUserID returns the total count of proofs for a user
	CountByUserID(ctx context.Context, userID uuid.UUID) (int, error)

	// CountByUserIDAndType returns the count of proofs for a user by type
	CountByUserIDAndType(ctx context.Context, userID uuid.UUID, proofType string) (int, error)

	// Update updates an existing proof
	Update(ctx context.Context, proof *models.Proof) error

	// Delete deletes a proof by ID
	Delete(ctx context.Context, id uuid.UUID) error

	// DeleteByUserID deletes all proofs for a user
	DeleteByUserID(ctx context.Context, userID uuid.UUID) error

	// Exists checks if a proof exists by ID
	Exists(ctx context.Context, id uuid.UUID) (bool, error)

	// ExistsByPublicWitness checks if a proof with the same public witness exists
	ExistsByPublicWitness(ctx context.Context, publicWitness []byte) (bool, error)

	// List retrieves proofs with pagination and optional filtering
	List(ctx context.Context, filter ProofFilter) ([]models.Proof, error)

	// Count returns the total count of proofs matching the filter
	Count(ctx context.Context, filter ProofFilter) (int, error)
}

// UserRepository defines the interface for user data access operations
type UserRepository interface {
	// Create inserts a new user into the database
	Create(ctx context.Context, user *models.User) error

	// GetByID retrieves a user by their ID
	GetByID(ctx context.Context, id uuid.UUID) (*models.User, error)

	// GetByEmail retrieves a user by their email address
	GetByEmail(ctx context.Context, email string) (*models.User, error)

	// Update updates an existing user
	Update(ctx context.Context, user *models.User) error

	// Delete deletes a user by ID
	Delete(ctx context.Context, id uuid.UUID) error

	// Exists checks if a user exists by ID
	Exists(ctx context.Context, id uuid.UUID) (bool, error)

	// ExistsByEmail checks if a user exists by email
	ExistsByEmail(ctx context.Context, email string) (bool, error)

	// List retrieves users with pagination
	List(ctx context.Context, limit, offset int) ([]models.User, error)

	// Count returns the total count of users
	Count(ctx context.Context) (int, error)

	// UpdateLastLogin updates the last login timestamp for a user
	UpdateLastLogin(ctx context.Context, id uuid.UUID) error
}

// QueryRepository defines the interface for query data access operations
type QueryRepository interface {
	// Create inserts a new query into the database
	Create(ctx context.Context, query *models.Query) error

	// GetByID retrieves a query by its ID
	GetByID(ctx context.Context, id uuid.UUID) (*models.Query, error)

	// GetByUserID retrieves all queries for a given user ID with pagination
	GetByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]models.Query, error)

	// CountByUserID returns the total count of queries for a user
	CountByUserID(ctx context.Context, userID uuid.UUID) (int, error)

	// Update updates an existing query
	Update(ctx context.Context, query *models.Query) error

	// UpdateStatus updates the status of a query
	UpdateStatus(ctx context.Context, id uuid.UUID, status string) error

	// Delete deletes a query by ID
	Delete(ctx context.Context, id uuid.UUID) error

	// DeleteByUserID deletes all queries for a user
	DeleteByUserID(ctx context.Context, userID uuid.UUID) error

	// List retrieves queries with pagination and optional filtering
	List(ctx context.Context, filter QueryFilter) ([]models.Query, error)

	// Count returns the total count of queries matching the filter
	Count(ctx context.Context, filter QueryFilter) (int, error)

	// GetByStatus retrieves queries by status with pagination
	GetByStatus(ctx context.Context, status string, limit, offset int) ([]models.Query, error)

	// CountByStatus returns the count of queries by status
	CountByStatus(ctx context.Context, status string) (int, error)
}

// ProofFilter represents filtering options for proof queries
type ProofFilter struct {
	UserID    *uuid.UUID `json:"user_id,omitempty"`
	ProofType *string    `json:"proof_type,omitempty"`
	Limit     int        `json:"limit"`
	Offset    int        `json:"offset"`
	OrderBy   string     `json:"order_by"`
	OrderDir  string     `json:"order_dir"` // ASC or DESC
}

// QueryFilter represents filtering options for query queries
type QueryFilter struct {
	UserID   *uuid.UUID `json:"user_id,omitempty"`
	Provider *string    `json:"provider,omitempty"`
	Type     *string    `json:"type,omitempty"`
	Status   *string    `json:"status,omitempty"`
	Limit    int        `json:"limit"`
	Offset   int        `json:"offset"`
	OrderBy  string     `json:"order_by"`
	OrderDir string     `json:"order_dir"` // ASC or DESC
}

// DefaultFilter values
const (
	DefaultLimit    = 20
	MaxLimit        = 100
	DefaultOrderBy  = "created_at"
	DefaultOrderDir = "DESC"
)

// ValidateProofFilter validates and normalizes proof filter parameters
func (f *ProofFilter) Validate() {
	if f.Limit <= 0 || f.Limit > MaxLimit {
		f.Limit = DefaultLimit
	}
	if f.Offset < 0 {
		f.Offset = 0
	}
	if f.OrderBy == "" {
		f.OrderBy = DefaultOrderBy
	}
	if f.OrderDir != "ASC" && f.OrderDir != "DESC" {
		f.OrderDir = DefaultOrderDir
	}
}

// ValidateQueryFilter validates and normalizes query filter parameters
func (f *QueryFilter) Validate() {
	if f.Limit <= 0 || f.Limit > MaxLimit {
		f.Limit = DefaultLimit
	}
	if f.Offset < 0 {
		f.Offset = 0
	}
	if f.OrderBy == "" {
		f.OrderBy = DefaultOrderBy
	}
	if f.OrderDir != "ASC" && f.OrderDir != "DESC" {
		f.OrderDir = DefaultOrderDir
	}
}
