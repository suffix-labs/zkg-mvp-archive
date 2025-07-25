package service

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/database"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"github.com/zkgenomics/zkgenomics-api/internal/repository"
	"go.uber.org/fx"
)

// QueryService handles query related operations
type QueryService struct {
	db  *database.DB
	log *logger.Logger
}

// QueryParams for fx dependency injection
type QueryParams struct {
	fx.In
	DB  *database.DB
	Log *logger.Logger
}

// NewQueryService creates a new query service
func NewQueryService(p QueryParams) *QueryService {
	return &QueryService{
		db:  p.DB,
		log: p.Log,
	}
}

// GetQueriesByUserID retrieves all queries for a given user ID
func (s *QueryService) GetQueriesByUserID(ctx context.Context, userID string) ([]models.Query, error) {
	userUUID, err := uuid.Parse(userID)
	if err != nil {
		s.log.Error("Invalid user ID", "error", err, "userID", userID)
		return nil, err
	}

	var queries []models.Query
	err = s.db.NewSelect().
		Model(&queries).
		Where("user_id = ?", userUUID).
		Order("created_at DESC").
		Scan(ctx)

	if err != nil {
		s.log.Error("Failed to get queries for user", "error", err, "userID", userID)
		return nil, err
	}

	s.log.Info("Retrieved queries for user", "userID", userID, "count", len(queries))
	return queries, nil
}

// GetQueryByID retrieves a specific query by ID with all details
func (s *QueryService) GetQueryByID(ctx context.Context, queryID string, userID string) (*models.Query, error) {
	queryUUID, err := uuid.Parse(queryID)
	if err != nil {
		s.log.Error("Invalid query ID", "error", err, "queryID", queryID)
		return nil, err
	}

	userUUID, err := uuid.Parse(userID)
	if err != nil {
		s.log.Error("Invalid user ID", "error", err, "userID", userID)
		return nil, err
	}

	var query models.Query
	err = s.db.NewSelect().
		Model(&query).
		Where("id = ? AND user_id = ?", queryUUID, userUUID).
		Scan(ctx)

	if err != nil {
		s.log.Error("Failed to get query by ID", "error", err, "queryID", queryID, "userID", userID)
		return nil, err
	}

	s.log.Info("Retrieved query by ID", "queryID", queryID, "userID", userID)
	return &query, nil
}

// CreateQueryWithDetails creates a new query in the database with complete details
func (s *QueryService) CreateQueryWithDetails(ctx context.Context, userID string, provider string, queryType string, details *models.QueryDetails) (string, error) {
	userUUID, err := uuid.Parse(userID)
	if err != nil {
		s.log.Error("Invalid user ID", "error", err, "userID", userID)
		return "", err
	}

	query := &models.Query{
		UserID:       userUUID,
		Provider:     models.QueryProvider(provider),
		Type:         models.QueryType(queryType),
		Status:       models.QueryStatusRequested,
		QueryDetails: details,
	}

	_, err = s.db.NewInsert().Model(query).Exec(ctx)
	if err != nil {
		s.log.Error("Failed to create query with details in database", "error", err)
		return "", err
	}

	s.log.Info("Query with details created successfully", "queryID", query.ID, "userID", userID, "provider", provider, "type", queryType)
	return query.ID.String(), nil
}

// CreateQuery creates a new query in the database (legacy method for backward compatibility)
func (s *QueryService) CreateQuery(ctx context.Context, userID string, provider string, queryType string) (string, error) {
	return s.CreateQueryWithDetails(ctx, userID, provider, queryType, nil)
}

// UpdateQueryStatus updates the status of a query
func (s *QueryService) UpdateQueryStatus(ctx context.Context, queryID string, status string) error {
	queryUUID, err := uuid.Parse(queryID)
	if err != nil {
		s.log.Error("Invalid query ID", "error", err, "queryID", queryID)
		return err
	}

	query := &models.Query{}
	_, err = s.db.NewUpdate().
		Model(query).
		Set("status = ?", status).
		Set("updated_at = CURRENT_TIMESTAMP").
		Where("id = ?", queryUUID).
		Exec(ctx)

	if err != nil {
		s.log.Error("Failed to update query status", "error", err, "queryID", queryID, "status", status)
		return err
	}

	s.log.Info("Query status updated", "queryID", queryID, "status", status)
	return nil
}

// UpdateQueryWithProofResults updates a query with proof results and marks it as completed
func (s *QueryService) UpdateQueryWithProofResults(ctx context.Context, queryID string, proofResults *models.ProofResults) error {
	queryUUID, err := uuid.Parse(queryID)
	if err != nil {
		s.log.Error("Invalid query ID", "error", err, "queryID", queryID)
		return err
	}

	now := time.Now()
	proofResults.GeneratedAt = &now

	query := &models.Query{}
	_, err = s.db.NewUpdate().
		Model(query).
		Set("status = ?", models.QueryStatusCompleted).
		Set("proof_results = ?", proofResults).
		Set("completed_at = ?", now).
		Set("updated_at = CURRENT_TIMESTAMP").
		Where("id = ?", queryUUID).
		Exec(ctx)

	if err != nil {
		s.log.Error("Failed to update query with proof results", "error", err, "queryID", queryID)
		return err
	}

	s.log.Info("Query updated with proof results", "queryID", queryID, "proofID", proofResults.ProofID)
	return nil
}

// UpdateQueryWithError updates a query with error information and marks it as failed
func (s *QueryService) UpdateQueryWithError(ctx context.Context, queryID string, errorMessage string) error {
	queryUUID, err := uuid.Parse(queryID)
	if err != nil {
		s.log.Error("Invalid query ID", "error", err, "queryID", queryID)
		return err
	}

	// Create a user-friendly error message (hide debug details)
	userFriendlyError := s.sanitizeErrorMessage(errorMessage)

	query := &models.Query{}
	_, err = s.db.NewUpdate().
		Model(query).
		Set("status = ?", models.QueryStatusFailed).
		Set("error_message = ?", userFriendlyError).
		Set("updated_at = CURRENT_TIMESTAMP").
		Where("id = ?", queryUUID).
		Exec(ctx)

	if err != nil {
		s.log.Error("Failed to update query with error", "error", err, "queryID", queryID)
		return err
	}

	s.log.Info("Query updated with error", "queryID", queryID, "errorMessage", userFriendlyError)
	return nil
}

// sanitizeErrorMessage converts technical error messages to user-friendly ones
func (s *QueryService) sanitizeErrorMessage(errorMessage string) string {
	// Map common technical errors to user-friendly messages
	userFriendlyErrors := map[string]string{
		"connection refused":          "Unable to connect to proof generation service. Please try again later.",
		"timeout":                     "Query processing timed out. Please try again.",
		"invalid request":             "Invalid query parameters. Please check your input and try again.",
		"proof generation failed":     "Failed to generate proof for your query. Please try again.",
		"authentication required":     "Authentication failed. Please log in again.",
		"insufficient data":           "Insufficient data available for this query.",
		"unsupported trait":           "The requested trait is not currently supported.",
		"invalid position format":     "Invalid genomic position format. Please check your input.",
		"file not found":              "Required data files are not available. Please contact support.",
		"permission denied":           "You don't have permission to access this data.",
	}

	// Check if the error message contains any known patterns
	for pattern, friendlyMessage := range userFriendlyErrors {
		if containsIgnoreCase(errorMessage, pattern) {
			return friendlyMessage
		}
	}

	// Default generic error message
	return "An error occurred while processing your query. Please try again or contact support if the issue persists."
}

// containsIgnoreCase checks if a string contains a substring (case-insensitive)
func containsIgnoreCase(text, substr string) bool {
	return len(text) >= len(substr) && 
		(text == substr || 
		 (len(text) > len(substr) && 
		  (stringContains(strings.ToLower(text), strings.ToLower(substr)))))
}

// Helper function for string contains check
func stringContains(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}

// DeleteQuery deletes a query by ID (only if user owns it)
func (s *QueryService) DeleteQuery(ctx context.Context, userID, queryID string) error {
	// Validate ownership first
	if err := s.ValidateQueryOwnership(ctx, userID, queryID); err != nil {
		return err
	}

	queryUUID, err := uuid.Parse(queryID)
	if err != nil {
		return err
	}

	_, err = s.db.NewDelete().
		Model((*models.Query)(nil)).
		Where("id = ?", queryUUID).
		Exec(ctx)

	if err != nil {
		s.log.Error("Failed to delete query", "error", err, "queryID", queryID, "userID", userID)
		return err
	}

	s.log.Info("Query deleted successfully", "queryID", queryID, "userID", userID)
	return nil
}

// ListQueries retrieves queries with filtering and pagination
func (s *QueryService) ListQueries(ctx context.Context, filter repository.QueryFilter) ([]models.Query, int, error) {
	// This would require implementing QueryFilter in repository
	// For now, return empty implementation
	s.log.Warn("ListQueries not fully implemented")
	return []models.Query{}, 0, nil
}

// ValidateQueryOwnership checks if a user owns a specific query
func (s *QueryService) ValidateQueryOwnership(ctx context.Context, userID, queryID string) error {
	query, err := s.GetQueryByID(ctx, queryID, userID)
	if err != nil {
		return err
	}

	userUUID, err := uuid.Parse(userID)
	if err != nil {
		return err
	}

	if query.UserID != userUUID {
		s.log.Warn("User attempted to access query they don't own", "userID", userID, "queryID", queryID, "actualOwner", query.UserID)
		return errors.New("access denied: query belongs to another user")
	}

	return nil
}

// GetQueriesByStatus retrieves queries by status with pagination
func (s *QueryService) GetQueriesByStatus(ctx context.Context, status string, limit, offset int) ([]models.Query, int, error) {
	var queries []models.Query
	err := s.db.NewSelect().
		Model(&queries).
		Where("status = ?", status).
		Limit(limit).
		Offset(offset).
		Order("created_at DESC").
		Scan(ctx)

	if err != nil {
		s.log.Error("Failed to get queries by status", "error", err, "status", status)
		return nil, 0, err
	}

	// Get total count
	total, err := s.db.NewSelect().
		Model((*models.Query)(nil)).
		Where("status = ?", status).
		Count(ctx)

	if err != nil {
		s.log.Error("Failed to count queries by status", "error", err, "status", status)
		return nil, 0, err
	}

	s.log.Info("Retrieved queries by status", "status", status, "count", len(queries), "total", total)
	return queries, total, nil
}

// UpdateQuery updates query information
func (s *QueryService) UpdateQuery(ctx context.Context, queryID string, updates map[string]interface{}) error {
	queryUUID, err := uuid.Parse(queryID)
	if err != nil {
		s.log.Error("Invalid query ID", "error", err, "queryID", queryID)
		return err
	}

	query := &models.Query{}
	updateQuery := s.db.NewUpdate().Model(query).Where("id = ?", queryUUID)

	for field, value := range updates {
		updateQuery = updateQuery.Set("? = ?", field, value)
	}

	updateQuery = updateQuery.Set("updated_at = CURRENT_TIMESTAMP")

	_, err = updateQuery.Exec(ctx)
	if err != nil {
		s.log.Error("Failed to update query", "error", err, "queryID", queryID)
		return err
	}

	s.log.Info("Query updated successfully", "queryID", queryID)
	return nil
}