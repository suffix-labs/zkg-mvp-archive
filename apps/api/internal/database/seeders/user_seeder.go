package seeders

import (
	"context"
	"fmt"
	"strings"

	"github.com/zkgenomics/zkgenomics-api/internal/database"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"golang.org/x/crypto/bcrypt"
)

// UserSeeder handles seeding user data for development
type UserSeeder struct {
	db *database.DB
}

// NewUserSeeder creates a new user seeder
func NewUserSeeder(db *database.DB) *UserSeeder {
	return &UserSeeder{db: db}
}

// getAdminEmails returns the list of admin emails (same as AuthService)
func (s *UserSeeder) getAdminEmails() []string {
	return []string{
		"thomas@zkgenomics.xyz",
		"catherine@zkgenomics.xyz",
	}
}

// isAdminEmail checks if the given email should have admin privileges
func (s *UserSeeder) isAdminEmail(email string) bool {
	adminEmails := s.getAdminEmails()
	for _, adminEmail := range adminEmails {
		if strings.EqualFold(email, adminEmail) {
			return true
		}
	}
	return false
}

// Seed creates test users for development
func (s *UserSeeder) Seed(ctx context.Context) error {
	testUsers := []struct {
		email    string
		name     string
		password string
	}{
		{
			email:    "test@example.com",
			name:     "Test User",
			password: "password123",
		},
		{
			email:    "admin@zkgenomics.xyz",
			name:     "Admin User",
			password: "admin123",
		},
		{
			email:    "researcher@zkgenomics.xyz",
			name:     "Research User",
			password: "research123",
		},
		{
			email:    "demo@zkgenomics.xyz",
			name:     "Demo User",
			password: "demo123",
		},
	}

	for _, userData := range testUsers {
		// Check if user already exists
		var existingUser models.User
		err := s.db.NewSelect().
			Model(&existingUser).
			Where("email = ?", userData.email).
			Scan(ctx)

		if err == nil {
			// User already exists, skip
			fmt.Printf("User %s already exists, skipping...\n", userData.email)
			continue
		}

		// Hash the password
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(userData.password), bcrypt.DefaultCost)
		if err != nil {
			return fmt.Errorf("failed to hash password for user %s: %w", userData.email, err)
		}

		// Create new user with automatic admin detection
		user := models.User{
			Email:        userData.email,
			Name:         userData.name,
			PasswordHash: string(hashedPassword),
			IsAdmin:      s.isAdminEmail(userData.email),
		}

		_, err = s.db.NewInsert().
			Model(&user).
			Returning("*").
			Exec(ctx, &user)

		if err != nil {
			return fmt.Errorf("failed to create user %s: %w", userData.email, err)
		}

		fmt.Printf("Created test user: %s (%s)\n", userData.name, userData.email)
	}

	return nil
}

// Clear removes all test users (useful for testing)
func (s *UserSeeder) Clear(ctx context.Context) error {
	testEmails := []string{
		"test@example.com",
		"admin@zkgenomics.xyz",
		"researcher@zkgenomics.xyz",
		"demo@zkgenomics.xyz",
	}

	for _, email := range testEmails {
		_, err := s.db.NewDelete().
			Model((*models.User)(nil)).
			Where("email = ?", email).
			Exec(ctx)

		if err != nil {
			return fmt.Errorf("failed to delete user %s: %w", email, err)
		}
	}

	fmt.Println("Cleared all test users")
	return nil
}
