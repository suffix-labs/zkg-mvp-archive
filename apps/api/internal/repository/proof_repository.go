package repository

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/database"
	"github.com/zkgenomics/zkgenomics-api/internal/errors"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
)

// proofRepository implements the ProofRepository interface
type proofRepository struct {
	db *database.DB
}

// NewProofRepository creates a new proof repository
func NewProofRepository(db *database.DB) ProofRepository {
	return &proofRepository{
		db: db,
	}
}

// Create inserts a new proof into the database
func (r *proofRepository) Create(ctx context.Context, proof *models.Proof) error {
	// Set creation and update timestamps
	now := time.Now()
	proof.CreatedAt = now
	proof.UpdatedAt = now

	_, err := r.db.NewInsert().Model(proof).Exec(ctx)
	if err != nil {
		return errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to create proof")
	}

	return nil
}

// GetByID retrieves a proof by its ID
func (r *proofRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Proof, error) {
	var proof models.Proof
	err := r.db.NewSelect().
		Model(&proof).
		Where("id = ?", id).
		Scan(ctx)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, errors.New(errors.ErrCodeNotFound, "proof not found")
		}
		return nil, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to get proof by ID")
	}

	return &proof, nil
}

// GetByUserID retrieves all proofs for a given user ID with pagination
func (r *proofRepository) GetByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]models.Proof, error) {
	var proofs []models.Proof
	err := r.db.NewSelect().
		Model(&proofs).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Scan(ctx)

	if err != nil {
		return nil, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to get proofs by user ID")
	}

	return proofs, nil
}

// GetByUserIDAndType retrieves proofs for a user filtered by proof type
func (r *proofRepository) GetByUserIDAndType(ctx context.Context, userID uuid.UUID, proofType string, limit, offset int) ([]models.Proof, error) {
	var proofs []models.Proof
	err := r.db.NewSelect().
		Model(&proofs).
		Where("user_id = ? AND proof_type = ?", userID, proofType).
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Scan(ctx)

	if err != nil {
		return nil, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to get proofs by user ID and type")
	}

	return proofs, nil
}

// CountByUserID returns the total count of proofs for a user
func (r *proofRepository) CountByUserID(ctx context.Context, userID uuid.UUID) (int, error) {
	count, err := r.db.NewSelect().
		Model((*models.Proof)(nil)).
		Where("user_id = ?", userID).
		Count(ctx)

	if err != nil {
		return 0, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to count proofs by user ID")
	}

	return count, nil
}

// CountByUserIDAndType returns the count of proofs for a user by type
func (r *proofRepository) CountByUserIDAndType(ctx context.Context, userID uuid.UUID, proofType string) (int, error) {
	count, err := r.db.NewSelect().
		Model((*models.Proof)(nil)).
		Where("user_id = ? AND proof_type = ?", userID, proofType).
		Count(ctx)

	if err != nil {
		return 0, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to count proofs by user ID and type")
	}

	return count, nil
}

// Update updates an existing proof
func (r *proofRepository) Update(ctx context.Context, proof *models.Proof) error {
	// Set update timestamp
	proof.UpdatedAt = time.Now()

	result, err := r.db.NewUpdate().
		Model(proof).
		Where("id = ?", proof.ID).
		Exec(ctx)

	if err != nil {
		return errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to update proof")
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to get rows affected")
	}

	if rowsAffected == 0 {
		return errors.New(errors.ErrCodeNotFound, "proof not found")
	}

	return nil
}

// Delete deletes a proof by ID
func (r *proofRepository) Delete(ctx context.Context, id uuid.UUID) error {
	result, err := r.db.NewDelete().
		Model((*models.Proof)(nil)).
		Where("id = ?", id).
		Exec(ctx)

	if err != nil {
		return errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to delete proof")
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to get rows affected")
	}

	if rowsAffected == 0 {
		return errors.New(errors.ErrCodeNotFound, "proof not found")
	}

	return nil
}

// DeleteByUserID deletes all proofs for a user
func (r *proofRepository) DeleteByUserID(ctx context.Context, userID uuid.UUID) error {
	_, err := r.db.NewDelete().
		Model((*models.Proof)(nil)).
		Where("user_id = ?", userID).
		Exec(ctx)

	if err != nil {
		return errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to delete proofs by user ID")
	}

	return nil
}

// Exists checks if a proof exists by ID
func (r *proofRepository) Exists(ctx context.Context, id uuid.UUID) (bool, error) {
	count, err := r.db.NewSelect().
		Model((*models.Proof)(nil)).
		Where("id = ?", id).
		Count(ctx)

	if err != nil {
		return false, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to check proof existence")
	}

	return count > 0, nil
}

// ExistsByPublicWitness checks if a proof with the same public witness exists
func (r *proofRepository) ExistsByPublicWitness(ctx context.Context, publicWitness []byte) (bool, error) {
	count, err := r.db.NewSelect().
		Model((*models.Proof)(nil)).
		Where("public_witness = ?", publicWitness).
		Count(ctx)

	if err != nil {
		return false, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to check public witness existence")
	}

	return count > 0, nil
}

// List retrieves proofs with pagination and optional filtering
func (r *proofRepository) List(ctx context.Context, filter ProofFilter) ([]models.Proof, error) {
	filter.Validate()

	query := r.db.NewSelect().Model(&[]models.Proof{})

	// Apply filters
	if filter.UserID != nil {
		query = query.Where("user_id = ?", *filter.UserID)
	}
	if filter.ProofType != nil {
		query = query.Where("proof_type = ?", *filter.ProofType)
	}

	// Apply ordering
	orderClause := fmt.Sprintf("%s %s", filter.OrderBy, filter.OrderDir)
	query = query.Order(orderClause)

	// Apply pagination
	query = query.Limit(filter.Limit).Offset(filter.Offset)

	var proofs []models.Proof
	err := query.Scan(ctx, &proofs)
	if err != nil {
		return nil, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to list proofs")
	}

	return proofs, nil
}

// Count returns the total count of proofs matching the filter
func (r *proofRepository) Count(ctx context.Context, filter ProofFilter) (int, error) {
	query := r.db.NewSelect().Model((*models.Proof)(nil))

	// Apply filters
	if filter.UserID != nil {
		query = query.Where("user_id = ?", *filter.UserID)
	}
	if filter.ProofType != nil {
		query = query.Where("proof_type = ?", *filter.ProofType)
	}

	count, err := query.Count(ctx)
	if err != nil {
		return 0, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to count proofs")
	}

	return count, nil
}
