package service

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"time"

	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/errors"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"github.com/zkgenomics/zkgenomics-api/internal/repository"
	"github.com/zkgenomics/zkgenomics-proofs"
	"github.com/zkgenomics/zkgenomics-proofs/proofs"
	"go.uber.org/fx"
)

// proofService implements the ProofService interface
type proofService struct {
	repo repository.ProofRepository
	log  *logger.Logger
}

// GetProofsByUserIDAndType retrieves proofs for a user filtered by proof type
func (s *proofService) GetProofsByUserIDAndType(ctx context.Context, userID string, proofType string, limit, offset int) ([]models.Proof, int, error) {
	// Set timeout for database operations
	dbCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	userUUID, err := uuid.Parse(userID)
	if err != nil {
		s.log.Error("Invalid user ID format", "error", err, "userID", userID)
		return nil, 0, errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid user ID format")
	}

	// Validate proof type
	if err := s.validateProofType(proofType); err != nil {
		return nil, 0, err
	}

	// Validate pagination parameters
	limit, offset = s.validatePagination(limit, offset)

	// Get proofs with filtering
	proofs, err := s.repo.GetByUserIDAndType(dbCtx, userUUID, proofType, limit, offset)
	if err != nil {
		s.log.Error("Failed to get proofs for user by type", "error", err, "userID", userID, "proofType", proofType)
		return nil, 0, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to retrieve filtered proofs")
	}

	// Get total count
	total, err := s.repo.CountByUserIDAndType(dbCtx, userUUID, proofType)
	if err != nil {
		s.log.Error("Failed to count proofs for user by type", "error", err, "userID", userID, "proofType", proofType)
		return nil, 0, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to count filtered proofs")
	}

	s.log.Info("Retrieved filtered proofs for user", "userID", userID, "proofType", proofType, "count", len(proofs), "total", total)
	return proofs, total, nil
}

// DeleteProof deletes a proof by ID (only if user owns it)
func (s *proofService) DeleteProof(ctx context.Context, userID, proofID string) error {
	// Set timeout for database operations
	dbCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	// Validate ownership first
	if err := s.ValidateProofOwnership(dbCtx, userID, proofID); err != nil {
		return err
	}

	proofUUID, err := uuid.Parse(proofID)
	if err != nil {
		return errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid proof ID format")
	}

	if err := s.repo.Delete(dbCtx, proofUUID); err != nil {
		s.log.Error("Failed to delete proof", "error", err, "proofID", proofID, "userID", userID)
		return err
	}

	s.log.Info("Proof deleted successfully", "proofID", proofID, "userID", userID)
	return nil
}

// ListProofs retrieves proofs with filtering and pagination
func (s *proofService) ListProofs(ctx context.Context, filter repository.ProofFilter) ([]models.Proof, int, error) {
	// Set timeout for database operations
	dbCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	// Validate and normalize filter
	filter.Validate()

	proofs, err := s.repo.List(dbCtx, filter)
	if err != nil {
		s.log.Error("Failed to list proofs", "error", err, "filter", filter)
		return nil, 0, err
	}

	total, err := s.repo.Count(dbCtx, filter)
	if err != nil {
		s.log.Error("Failed to count proofs", "error", err, "filter", filter)
		return nil, 0, err
	}

	s.log.Info("Listed proofs successfully", "count", len(proofs), "total", total)
	return proofs, total, nil
}

// ValidateProofOwnership checks if a user owns a specific proof
func (s *proofService) ValidateProofOwnership(ctx context.Context, userID, proofID string) error {
	proof, err := s.GetProofByID(ctx, proofID)
	if err != nil {
		return err
	}

	userUUID, err := uuid.Parse(userID)
	if err != nil {
		return errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid user ID format")
	}

	if proof.UserID != userUUID {
		s.log.Warn("User attempted to access proof they don't own", "userID", userID, "proofID", proofID, "actualOwner", proof.UserID)
		return errors.New(errors.ErrCodeForbidden, "access denied: proof belongs to another user")
	}

	return nil
}

// Helper methods

// validateProofType validates that a proof type is supported
func (s *proofService) validateProofType(proofType string) error {
	validTypes := map[string]bool{
		"chromosome": true,
		"eye_color":  true,
		"brca1":      true,
		"herc2":      true,
		"dynamic":    true,
	}

	if !validTypes[proofType] {
		return errors.Newf(errors.ErrCodeInvalidProofType, "unsupported proof type: %s", proofType)
	}

	return nil
}

// validateProofData validates proof data integrity
func (s *proofService) validateProofData(pd *proofs.ProofData) error {
	if len(pd.Proof) == 0 {
		return errors.New(errors.ErrCodeInvalidProofData, "proof data cannot be empty")
	}

	if len(pd.VerifyingKey) == 0 {
		return errors.New(errors.ErrCodeInvalidProofData, "verifying key cannot be empty")
	}

	if len(pd.PublicWitness) == 0 {
		return errors.New(errors.ErrCodeInvalidProofData, "public witness cannot be empty")
	}

	// Size limits for security
	const maxProofSize = 10 * 1024 * 1024 // 10MB
	const maxVKSize = 5 * 1024 * 1024     // 5MB
	const maxWitnessSize = 1024 * 1024    // 1MB

	if len(pd.Proof) > maxProofSize {
		return errors.Newf(errors.ErrCodeInvalidProofData, "proof data too large: %d bytes (max %d)", len(pd.Proof), maxProofSize)
	}

	if len(pd.VerifyingKey) > maxVKSize {
		return errors.Newf(errors.ErrCodeInvalidProofData, "verifying key too large: %d bytes (max %d)", len(pd.VerifyingKey), maxVKSize)
	}

	if len(pd.PublicWitness) > maxWitnessSize {
		return errors.Newf(errors.ErrCodeInvalidProofData, "public witness too large: %d bytes (max %d)", len(pd.PublicWitness), maxWitnessSize)
	}

	return nil
}

// validatePagination validates and normalizes pagination parameters
func (s *proofService) validatePagination(limit, offset int) (int, int) {
	const defaultLimit = 20
	const maxLimit = 100

	if limit <= 0 || limit > maxLimit {
		limit = defaultLimit
	}

	if offset < 0 {
		offset = 0
	}

	return limit, offset
}

// ProofParams for fx dependency injection
type ProofParams struct {
	fx.In
	Repo repository.ProofRepository
	Log  *logger.Logger
}

// NewProofService creates a new proof service
func NewProofService(p ProofParams) ProofServiceInterface {
	return &proofService{
		repo: p.Repo,
		log:  p.Log,
	}
}

func UnmarshalProofDataJSON(data []byte) (*proofs.ProofData, error) {
	var proofData struct {
		Proof         string `json:"proof"`
		VerifyingKey  string `json:"verifying_key"`
		PublicWitness string `json:"public_witness"`
	}

	err := json.Unmarshal(data, &proofData)
	if err != nil {
		return nil, err
	}

	pd := &proofs.ProofData{}
	pd.Proof, err = base64.StdEncoding.DecodeString(proofData.Proof)
	if err != nil {
		return nil, err
	}

	pd.VerifyingKey, err = base64.StdEncoding.DecodeString(proofData.VerifyingKey)
	if err != nil {
		return nil, err
	}

	pd.PublicWitness, err = base64.StdEncoding.DecodeString(proofData.PublicWitness)
	if err != nil {
		return nil, err
	}

	return pd, nil
}

func MarshalProofDataJSON(pd *proofs.ProofData) ([]byte, error) {
	return json.Marshal(map[string]interface{}{
		"proof":          base64.StdEncoding.EncodeToString(pd.Proof),
		"verifying_key":  base64.StdEncoding.EncodeToString(pd.VerifyingKey),
		"public_witness": base64.StdEncoding.EncodeToString(pd.PublicWitness),
		"result":         pd.Result.String(),
	})
}

// StoreProof stores a proof in the database
func (s *proofService) StoreProof(ctx context.Context, userID string, proofType string, pd *proofs.ProofData) error {
	return s.StoreProofWithQueryID(ctx, userID, proofType, pd, nil)
}

// StoreProofWithQueryID stores a proof in the database with optional query ID linking
func (s *proofService) StoreProofWithQueryID(ctx context.Context, userID string, proofType string, pd *proofs.ProofData, queryID *string) error {
	// Set timeout for database operations
	dbCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	// Parse user ID
	userUUID, err := uuid.Parse(userID)
	if err != nil {
		s.log.Error("Invalid user ID format", "error", err, "userID", userID)
		return errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid user ID format")
	}

	// Validate proof type
	if err := s.validateProofType(proofType); err != nil {
		s.log.Error("Invalid proof type", "error", err, "proofType", proofType)
		return err
	}

	// Validate proof data
	if err := s.validateProofData(pd); err != nil {
		s.log.Error("Invalid proof data", "error", err, "userID", userID)
		return err
	}

	// Create proof model
	proof := &models.Proof{
		UserID:        userUUID,
		ProofType:     proofType,
		Proof:         pd.Proof,
		VerifyingKey:  pd.VerifyingKey,
		PublicWitness: pd.PublicWitness,
	}

	// Link to query if provided
	if queryID != nil && *queryID != "" {
		queryUUID, err := uuid.Parse(*queryID)
		if err != nil {
			s.log.Error("Invalid query ID format", "error", err, "queryID", *queryID)
			return errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid query ID format")
		}
		proof.QueryID = &queryUUID
		s.log.Info("Linking proof to query", "queryID", *queryID, "userID", userID)
	}

	// Store in database with timeout context
	if err := s.repo.Create(dbCtx, proof); err != nil {
		s.log.Error("Failed to store proof in database", "error", err, "userID", userID, "proofType", proofType)
		return errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to store proof")
	}

	if queryID != nil && *queryID != "" {
		s.log.Info("Proof stored successfully and linked to query", "proof_id", proof.ID, "userID", userID, "proofType", proofType, "queryID", *queryID)
	} else {
		s.log.Info("Proof stored successfully", "proof_id", proof.ID, "userID", userID, "proofType", proofType)
	}
	return nil
}

// GetProofsByUserID retrieves all proofs for a given user ID with pagination
func (s *proofService) GetProofsByUserID(ctx context.Context, userID string, limit, offset int) ([]models.Proof, int, error) {
	// Set timeout for database operations
	dbCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	userUUID, err := uuid.Parse(userID)
	if err != nil {
		s.log.Error("Invalid user ID format", "error", err, "userID", userID)
		return nil, 0, errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid user ID format")
	}

	// Validate pagination parameters
	limit, offset = s.validatePagination(limit, offset)

	// Get proofs with pagination
	proofs, err := s.repo.GetByUserID(dbCtx, userUUID, limit, offset)
	if err != nil {
		s.log.Error("Failed to get proofs for user", "error", err, "userID", userID)
		return nil, 0, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to retrieve user proofs")
	}

	// Get total count
	total, err := s.repo.CountByUserID(dbCtx, userUUID)
	if err != nil {
		s.log.Error("Failed to count proofs for user", "error", err, "userID", userID)
		return nil, 0, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to count user proofs")
	}

	s.log.Info("Retrieved proofs for user", "userID", userID, "count", len(proofs), "total", total)
	return proofs, total, nil
}

// GetProofByID retrieves a proof by its ID
func (s *proofService) GetProofByID(ctx context.Context, proofID string) (*models.Proof, error) {
	// Set timeout for database operations
	dbCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	proofUUID, err := uuid.Parse(proofID)
	if err != nil {
		s.log.Error("Invalid proof ID format", "error", err, "proofID", proofID)
		return nil, errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid proof ID format")
	}

	proof, err := s.repo.GetByID(dbCtx, proofUUID)
	if err != nil {
		s.log.Error("Failed to get proof by ID", "error", err, "proofID", proofID)
		return nil, err // Repository already returns proper APIError
	}

	s.log.Info("Retrieved proof by ID", "proofID", proofID)
	return proof, nil
}

// VerifyProof verifies a ZK proof using the proofs package with ProofData directly
func (s *proofService) VerifyProof(ctx context.Context, proof *models.Proof) error {
	// Set timeout for verification operations
	verifyCtx, cancel := context.WithTimeout(ctx, 2*time.Minute)
	defer cancel()

	// Create ProofData from stored proof
	proofData := &proofs.ProofData{
		Proof:         proof.Proof,
		VerifyingKey:  proof.VerifyingKey,
		PublicWitness: proof.PublicWitness,
		Result:        proofs.ProofSuccess, // This will be updated by verification
	}

	// Validate proof data before verification
	if err := s.validateProofData(proofData); err != nil {
		s.log.Error("Invalid proof data for verification", "error", err, "proofID", proof.ID)
		return err
	}

	// Convert stored proof type to zkgenomics.ProofType
	proofGenerator := zkgenomics.NewProofGenerator()
	proofType := zkgenomics.ProofType(proof.ProofType)

	// Verify the proof using ProofData directly with context monitoring
	done := make(chan struct{})
	var result *zkgenomics.VerificationResult
	var verifyErr error

	go func() {
		defer close(done)
		result, verifyErr = proofGenerator.VerifyProofData(proofType, proofData)
	}()

	select {
	case <-verifyCtx.Done():
		s.log.Error("Proof verification timed out", "proofID", proof.ID, "proofType", proofType)
		return errors.New(errors.ErrCodeTimeout, "proof verification timed out")
	case <-done:
		// Verification completed
	}

	if verifyErr != nil {
		s.log.Error("Failed to verify proof", "error", verifyErr, "proofID", proof.ID, "proofType", proofType)
		return errors.Wrap(verifyErr, errors.ErrCodeProofVerificationFailed, "cryptographic proof verification failed")
	}

	if result.Result != proofs.ProofSuccess {
		s.log.Error("Proof verification failed", "result", result.Result.String(), "proofID", proof.ID, "proofType", proofType)
		return errors.Newf(errors.ErrCodeProofVerificationFailed, "proof verification failed: %s", result.Result.String())
	}

	s.log.Info("Proof verified successfully", "proofID", proof.ID, "proofType", proofType)
	return nil
}
