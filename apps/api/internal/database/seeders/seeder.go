package seeders

import (
	"context"
	"fmt"

	"github.com/zkgenomics/zkgenomics-api/internal/database"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
)

// Seeder interface defines methods that all seeders must implement
type Seeder interface {
	Seed(ctx context.Context) error
	Clear(ctx context.Context) error
}

// DatabaseSeeder coordinates all database seeders
type DatabaseSeeder struct {
	db      *database.DB
	log     *logger.Logger
	seeders []Seeder
}

// NewDatabaseSeeder creates a new database seeder
func NewDatabaseSeeder(db *database.DB, log *logger.Logger) *DatabaseSeeder {
	seeder := &DatabaseSeeder{
		db:  db,
		log: log,
	}

	// Register all seeders
	seeder.registerSeeders()
	return seeder
}

// registerSeeders adds all available seeders
func (s *DatabaseSeeder) registerSeeders() {
	s.seeders = []Seeder{
		NewUserSeeder(s.db),
		// Add more seeders here as you create them
		// NewGenomicDataSeeder(s.db),
		// NewOrganizationSeeder(s.db),
	}
}

// SeedAll runs all seeders
func (s *DatabaseSeeder) SeedAll(ctx context.Context) error {
	s.log.Info("Starting database seeding...")

	for i, seeder := range s.seeders {
		s.log.Info(fmt.Sprintf("Running seeder %d/%d", i+1, len(s.seeders)))

		if err := seeder.Seed(ctx); err != nil {
			s.log.Error("Seeder failed", "error", err)
			return fmt.Errorf("seeder failed: %w", err)
		}
	}

	s.log.Info("Database seeding completed successfully")
	return nil
}

// ClearAll clears all seeded data
func (s *DatabaseSeeder) ClearAll(ctx context.Context) error {
	s.log.Info("Starting database clearing...")

	// Run clearers in reverse order to handle dependencies
	for i := len(s.seeders) - 1; i >= 0; i-- {
		seeder := s.seeders[i]
		s.log.Info(fmt.Sprintf("Running clearer %d/%d", len(s.seeders)-i, len(s.seeders)))

		if err := seeder.Clear(ctx); err != nil {
			s.log.Error("Clearer failed", "error", err)
			return fmt.Errorf("clearer failed: %w", err)
		}
	}

	s.log.Info("Database clearing completed successfully")
	return nil
}

// SeedSpecific runs a specific seeder by type
func (s *DatabaseSeeder) SeedSpecific(ctx context.Context, seederType string) error {
	switch seederType {
	case "users":
		userSeeder := NewUserSeeder(s.db)
		return userSeeder.Seed(ctx)
	default:
		return fmt.Errorf("unknown seeder type: %s", seederType)
	}
}
