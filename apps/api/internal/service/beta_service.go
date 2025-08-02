package service

import (
	"context"
	"errors"
	"strings"

	"github.com/zkgenomics/zkgenomics-api/internal/database"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"go.uber.org/fx"
)

var (
	ErrBetaSignupExists = errors.New("beta signup already exists")
)

// BetaService handles beta signup operations
type BetaService struct {
	db *database.DB
}

// BetaServiceParams for fx dependency injection
type BetaServiceParams struct {
	fx.In
	DB *database.DB
}

// NewBetaService creates a new beta service
func NewBetaService(p BetaServiceParams) *BetaService {
	return &BetaService{
		db: p.DB,
	}
}

// SignUp creates a new beta signup
func (s *BetaService) SignUp(ctx context.Context, req BetaSignupRequest) (*BetaSignupResponse, error) {
	// Validate input
	if err := s.validateSignupRequest(req); err != nil {
		return nil, err
	}

	// Check if email already exists
	var existingSignup models.BetaSignup
	err := s.db.NewSelect().
		Model(&existingSignup).
		Where("email = ?", strings.ToLower(req.Email)).
		Scan(ctx)

	if err == nil {
		// Email already exists
		return nil, ErrBetaSignupExists
	}

	// Create new beta signup
	signup := models.BetaSignup{
		Name:         req.Name,
		Email:        strings.ToLower(req.Email),
		Organization: req.Organization,
		Interest:     req.Interest,
		Referral:     req.Referral,
		Newsletter:   req.Newsletter,
	}

	_, err = s.db.NewInsert().
		Model(&signup).
		Returning("*").
		Exec(ctx, &signup)

	if err != nil {
		return nil, ErrInternalServer
	}

	return &BetaSignupResponse{
		ID:      signup.ID,
		Message: "Successfully registered for beta access",
	}, nil
}

// validateSignupRequest validates the beta signup request
func (s *BetaService) validateSignupRequest(req BetaSignupRequest) error {
	if strings.TrimSpace(req.Name) == "" {
		return errors.New("name is required")
	}

	if strings.TrimSpace(req.Email) == "" {
		return errors.New("email is required")
	}

	if strings.TrimSpace(req.Interest) == "" {
		return errors.New("interest area is required")
	}

	// Basic email validation
	if !strings.Contains(req.Email, "@") {
		return errors.New("invalid email format")
	}

	// Validate interest area
	validInterests := []string{"research", "clinical", "personal", "industry", "other"}
	isValidInterest := false
	for _, valid := range validInterests {
		if req.Interest == valid {
			isValidInterest = true
			break
		}
	}

	if !isValidInterest {
		return errors.New("invalid interest area")
	}

	return nil
}
