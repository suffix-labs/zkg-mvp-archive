package database

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"time"

	"github.com/uptrace/bun"
	"github.com/uptrace/bun/dialect/pgdialect"
	"github.com/uptrace/bun/driver/pgdriver"
	"github.com/uptrace/bun/extra/bundebug"
	"github.com/zkgenomics/zkgenomics-api/internal/config"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
)

// NewSimpleDB creates a new database connection without using fx dependency injection.
// Useful for scripts, migrations, and other standalone operations.
func NewSimpleDB(cfg *config.Config) (*bun.DB, error) {
	log := slog.Default()

	// Create connector with DSN
	connector := pgdriver.NewConnector(
		pgdriver.WithDSN(cfg.Database.DSN),
	)

	// Open the SQL database with our connector
	sqldb := sql.OpenDB(connector)

	// Configure connection pool
	sqldb.SetMaxOpenConns(cfg.Database.PoolSize)
	sqldb.SetMaxIdleConns(cfg.Database.MinIdleConns)
	sqldb.SetConnMaxLifetime(cfg.Database.MaxLifetime)
	sqldb.SetConnMaxIdleTime(cfg.Database.IdleTimeout)

	// Create Bun DB
	db := bun.NewDB(sqldb, pgdialect.New())

	// Enable debug mode in development
	if cfg.Server.Env == "development" {
		db.AddQueryHook(bundebug.NewQueryHook(
			bundebug.WithVerbose(true),
			bundebug.FromEnv("BUNDEBUG"),
		))
	}

	// Test connection
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := db.PingContext(ctx); err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	log.Info("Successfully connected to PostgreSQL database")

	return db, nil
}

// WithRetry executes a function with retry logic
func WithRetry(maxRetries int, delay time.Duration, log *logger.Logger, fn func() error) error {
	var err error

	// Use default logger if none provided
	if log == nil {
		log = &logger.Logger{Logger: slog.Default()}
	}

	for attempt := 0; attempt <= maxRetries; attempt++ {
		err = fn()
		if err == nil {
			return nil
		}

		if attempt < maxRetries {
			log.Info("Operation failed, retrying",
				"attempt", attempt+1,
				"error", err,
				"retryDelay", delay)
			time.Sleep(delay)
		}
	}

	return fmt.Errorf("failed after %d attempts: %w", maxRetries, err)
}

// RunInTransaction executes a function within a transaction
func RunInTransaction(ctx context.Context, db *bun.DB, fn func(tx bun.Tx) error) error {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}

	defer func() {
		if p := recover(); p != nil {
			// Rollback on panic
			_ = tx.Rollback()
			panic(p) // Re-throw panic after rollback
		} else if err != nil {
			// Rollback on error
			_ = tx.Rollback()
		} else {
			// Commit if no error or panic
			if commitErr := tx.Commit(); commitErr != nil {
				// Failed to commit - convert to error
				err = fmt.Errorf("failed to commit transaction: %w", commitErr)
			}
		}
	}()

	err = fn(tx)
	return err
}

// FromEnv creates a new database connection using environment variables and config file
func FromEnv() (*bun.DB, error) {
	cfg, err := config.New()
	if err != nil {
		return nil, fmt.Errorf("failed to load configuration: %w", err)
	}
	return NewSimpleDB(cfg)
}

// CloseDB safely closes a database connection with logging
func CloseDB(db *bun.DB) {
	log := slog.Default()

	if db != nil {
		if err := db.Close(); err != nil {
			log.Error("Error closing database connection", "error", err)
		} else {
			log.Info("Database connection closed successfully")
		}
	}
}
