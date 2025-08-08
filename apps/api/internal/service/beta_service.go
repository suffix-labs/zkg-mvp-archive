package service

import (
	"context"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"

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

// GetBetaSignups retrieves beta signups with filtering and pagination
func (s *BetaService) GetBetaSignups(ctx context.Context, filter BetaSignupFilter) ([]BetaSignupWithStats, int, error) {
	query := s.db.NewSelect().Model((*models.BetaSignup)(nil))

	// Apply filters
	if filter.Email != nil {
		query = query.Where("email ILIKE ?", "%"+*filter.Email+"%")
	}
	if filter.Interest != nil {
		query = query.Where("interest = ?", *filter.Interest)
	}
	if filter.Organization != nil {
		query = query.Where("organization ILIKE ?", "%"+*filter.Organization+"%")
	}
	if filter.Newsletter != nil {
		query = query.Where("newsletter = ?", *filter.Newsletter)
	}
	if filter.StartDate != nil {
		query = query.Where("created_at >= ?", *filter.StartDate)
	}
	if filter.EndDate != nil {
		query = query.Where("created_at <= ?", *filter.EndDate)
	}

	// Get total count
	totalCount, err := query.Count(ctx)
	if err != nil {
		return nil, 0, err
	}

	// Apply pagination and ordering
	query = query.Order("created_at DESC")
	if filter.Limit > 0 {
		query = query.Limit(filter.Limit)
	}
	if filter.Offset > 0 {
		query = query.Offset(filter.Offset)
	}

	var signups []models.BetaSignup
	err = query.Scan(ctx, &signups)
	if err != nil {
		return nil, 0, err
	}

	// Convert to BetaSignupWithStats
	result := make([]BetaSignupWithStats, len(signups))
	now := time.Now()

	for i, signup := range signups {
		daysAgo := int(now.Sub(signup.CreatedAt).Hours() / 24)

		result[i] = BetaSignupWithStats{
			ID:           signup.ID,
			Name:         signup.Name,
			Email:        signup.Email,
			Organization: signup.Organization,
			Interest:     signup.Interest,
			Referral:     signup.Referral,
			Newsletter:   signup.Newsletter,
			CreatedAt:    signup.CreatedAt.Format(time.RFC3339),
			UpdatedAt:    signup.UpdatedAt.Format(time.RFC3339),
			DaysAgo:      daysAgo,
		}
	}

	return result, totalCount, nil
}

// GetBetaSignupStats returns aggregated statistics for beta signups
func (s *BetaService) GetBetaSignupStats(ctx context.Context) (*BetaSignupStats, error) {
	stats := &BetaSignupStats{
		ByInterest:     make(map[string]int),
		ByOrganization: make(map[string]int),
		ByReferral:     make(map[string]int),
		DailySignups:   make(map[string]int),
	}

	// Get total count
	total, err := s.db.NewSelect().Model((*models.BetaSignup)(nil)).Count(ctx)
	if err != nil {
		return nil, err
	}
	stats.Total = total

	// Get recent signups (last 7 days)
	recentCount, err := s.db.NewSelect().
		Model((*models.BetaSignup)(nil)).
		Where("created_at >= ?", time.Now().AddDate(0, 0, -7)).
		Count(ctx)
	if err != nil {
		return nil, err
	}
	stats.Recent = recentCount

	// Get this month's signups
	startOfMonth := time.Now().AddDate(0, 0, -time.Now().Day()+1)
	thisMonthCount, err := s.db.NewSelect().
		Model((*models.BetaSignup)(nil)).
		Where("created_at >= ?", startOfMonth).
		Count(ctx)
	if err != nil {
		return nil, err
	}
	stats.ThisMonth = thisMonthCount

	// Get last month's signups
	startOfLastMonth := startOfMonth.AddDate(0, -1, 0)
	endOfLastMonth := startOfMonth.AddDate(0, 0, -1)
	lastMonthCount, err := s.db.NewSelect().
		Model((*models.BetaSignup)(nil)).
		Where("created_at >= ? AND created_at <= ?", startOfLastMonth, endOfLastMonth).
		Count(ctx)
	if err != nil {
		return nil, err
	}
	stats.LastMonth = lastMonthCount

	// Get newsletter opt-in count
	newsletterCount, err := s.db.NewSelect().
		Model((*models.BetaSignup)(nil)).
		Where("newsletter = true").
		Count(ctx)
	if err != nil {
		return nil, err
	}
	stats.NewsletterOptIn = newsletterCount

	// Get stats by interest
	type interestCount struct {
		Interest string `bun:"interest"`
		Count    int    `bun:"count"`
	}
	var interestStats []interestCount
	err = s.db.NewSelect().
		Model((*models.BetaSignup)(nil)).
		Column("interest").
		ColumnExpr("COUNT(*) as count").
		Group("interest").
		Scan(ctx, &interestStats)
	if err != nil {
		return nil, err
	}
	for _, stat := range interestStats {
		stats.ByInterest[stat.Interest] = stat.Count
	}

	// Get top organizations
	type orgCount struct {
		Organization string `bun:"organization"`
		Count        int    `bun:"count"`
	}
	var orgStats []orgCount
	err = s.db.NewSelect().
		Model((*models.BetaSignup)(nil)).
		Column("organization").
		ColumnExpr("COUNT(*) as count").
		Where("organization != ''").
		Group("organization").
		Order("count DESC").
		Limit(10).
		Scan(ctx, &orgStats)
	if err != nil {
		return nil, err
	}

	stats.TopOrganizations = make([]OrganizationStat, len(orgStats))
	for i, org := range orgStats {
		stats.TopOrganizations[i] = OrganizationStat(org)
		stats.ByOrganization[org.Organization] = org.Count
	}

	// Get referral stats
	type referralCount struct {
		Referral string `bun:"referral"`
		Count    int    `bun:"count"`
	}
	var referralStats []referralCount
	err = s.db.NewSelect().
		Model((*models.BetaSignup)(nil)).
		Column("referral").
		ColumnExpr("COUNT(*) as count").
		Where("referral != ''").
		Group("referral").
		Scan(ctx, &referralStats)
	if err != nil {
		return nil, err
	}
	for _, stat := range referralStats {
		stats.ByReferral[stat.Referral] = stat.Count
	}

	// Get daily signup trends for last 30 days
	// We'll fetch all records and group them in Go for better compatibility
	var recentSignups []models.BetaSignup
	err = s.db.NewSelect().
		Model(&recentSignups).
		Where("created_at >= ?", time.Now().AddDate(0, 0, -30)).
		Order("created_at ASC").
		Scan(ctx)
	if err != nil {
		return nil, err
	}

	// Group by date in Go
	dailyMap := make(map[string]int)
	for _, signup := range recentSignups {
		dateStr := signup.CreatedAt.Format("2006-01-02")
		dailyMap[dateStr]++
	}

	// Convert map to sorted slice
	stats.SignupTrend = make([]DailySignupTrend, 0, len(dailyMap))
	for date, count := range dailyMap {
		stats.SignupTrend = append(stats.SignupTrend, DailySignupTrend{
			Date:  date,
			Count: count,
		})
		stats.DailySignups[date] = count
	}

	// Sort by date
	sort.Slice(stats.SignupTrend, func(i, j int) bool {
		return stats.SignupTrend[i].Date < stats.SignupTrend[j].Date
	})

	return stats, nil
}

// ExportBetaSignups exports beta signups in the specified format
func (s *BetaService) ExportBetaSignups(ctx context.Context, filter BetaSignupFilter, format string) ([]byte, error) {
	// Remove pagination for export
	filter.Limit = 0
	filter.Offset = 0

	signups, _, err := s.GetBetaSignups(ctx, filter)
	if err != nil {
		return nil, err
	}

	switch strings.ToLower(format) {
	case "csv":
		return s.exportToCSV(signups)
	case "json":
		return s.exportToJSON(signups)
	default:
		return nil, errors.New("unsupported export format")
	}
}

// exportToCSV converts signups to CSV format
func (s *BetaService) exportToCSV(signups []BetaSignupWithStats) ([]byte, error) {
	var result strings.Builder
	writer := csv.NewWriter(&result)

	// Write header
	header := []string{
		"ID", "Name", "Email", "Organization", "Interest",
		"Referral", "Newsletter", "Days Ago", "Created At", "Updated At",
	}
	if err := writer.Write(header); err != nil {
		return nil, err
	}

	// Write data
	for _, signup := range signups {
		record := []string{
			signup.ID,
			signup.Name,
			signup.Email,
			signup.Organization,
			signup.Interest,
			signup.Referral,
			fmt.Sprintf("%t", signup.Newsletter),
			fmt.Sprintf("%d", signup.DaysAgo),
			signup.CreatedAt,
			signup.UpdatedAt,
		}
		if err := writer.Write(record); err != nil {
			return nil, err
		}
	}

	writer.Flush()
	if err := writer.Error(); err != nil {
		return nil, err
	}

	return []byte(result.String()), nil
}

// exportToJSON converts signups to JSON format
func (s *BetaService) exportToJSON(signups []BetaSignupWithStats) ([]byte, error) {
	return json.MarshalIndent(signups, "", "  ")
}

// DeleteBetaSignup deletes a beta signup by ID
func (s *BetaService) DeleteBetaSignup(ctx context.Context, signupID string) error {
	// Validate input
	if strings.TrimSpace(signupID) == "" {
		return errors.New("signup ID is required")
	}

	// Check if the signup exists
	var existingSignup models.BetaSignup
	err := s.db.NewSelect().
		Model(&existingSignup).
		Where("id = ?", signupID).
		Scan(ctx)

	if err != nil {
		return errors.New("beta signup not found")
	}

	// Delete the signup
	_, err = s.db.NewDelete().
		Model((*models.BetaSignup)(nil)).
		Where("id = ?", signupID).
		Exec(ctx)

	if err != nil {
		return fmt.Errorf("failed to delete beta signup: %w", err)
	}

	return nil
}
