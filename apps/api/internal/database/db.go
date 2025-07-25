package database

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/uptrace/bun"
	"github.com/uptrace/bun/dialect/pgdialect"
	"github.com/uptrace/bun/driver/pgdriver"
	"github.com/uptrace/bun/extra/bundebug"
	"github.com/uptrace/bun/migrate"
	"github.com/zkgenomics/zkgenomics-api/internal/config"
	"github.com/zkgenomics/zkgenomics-api/internal/database/migrations"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"go.uber.org/fx"
)

// DB wraps the bun.DB instance
type DB struct {
	*bun.DB
	log *logger.Logger
}

// Params defines the input parameters for creating a new DB instance
type Params struct {
	fx.In
	Config *config.Config
	Log    *logger.Logger
}

// Result defines what this module provides
type Result struct {
	fx.Out
	DB *DB
}

// New creates a new database connection with Bun
func New(p Params) (Result, error) {
	// Create connector with DSN
	connector := pgdriver.NewConnector(
		pgdriver.WithDSN(p.Config.Database.DSN),
	)
	p.Log.Info("Using DSN for database connection")

	// Open the SQL database with our connector
	sqldb := sql.OpenDB(connector)

	// Set connection pool settings
	sqldb.SetMaxOpenConns(p.Config.Database.PoolSize)
	sqldb.SetMaxIdleConns(p.Config.Database.MinIdleConns)
	sqldb.SetConnMaxLifetime(p.Config.Database.MaxLifetime)
	sqldb.SetConnMaxIdleTime(p.Config.Database.IdleTimeout)

	// Create a Bun db instance
	db := bun.NewDB(sqldb, pgdialect.New())

	// Set debug mode based on environment
	if p.Config.Server.Env == "development" {
		db.AddQueryHook(bundebug.NewQueryHook(
			bundebug.WithVerbose(true),
			bundebug.FromEnv("BUNDEBUG"),
		))
	}

	// Check the connection with a timeout
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := db.PingContext(ctx); err != nil {
		return Result{}, fmt.Errorf("failed to ping database: %w", err)
	}

	// Log connection success
	p.Log.Info("Successfully connected to PostgreSQL database")

	return Result{
		DB: &DB{
			DB:  db,
			log: p.Log,
		},
	}, nil
}

// RunMigrations runs database migrations
func (db *DB) RunMigrations(ctx context.Context) error {
	migrator := migrate.NewMigrator(db.DB, migrations.Migrations)

	// Create migration tables if they don't exist
	if err := migrator.Init(ctx); err != nil {
		return fmt.Errorf("failed to initialize migrator: %w", err)
	}

	// Set a context with timeout for migration operations
	migrationCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	// Run all pending migrations
	group, err := migrator.Migrate(migrationCtx)
	if err != nil {
		return fmt.Errorf("failed to run migrations: %w", err)
	}

	if group.IsZero() {
		db.log.Info("No migrations to run")
		return nil
	}

	db.log.Info("Migration complete", "group", group.String())
	return nil
}

// RollbackLastMigration rolls back the last migration group
func (db *DB) RollbackLastMigration(ctx context.Context) error {
	migrations := migrate.NewMigrations()

	if err := migrations.DiscoverCaller(); err != nil {
		return fmt.Errorf("failed to discover migrations: %w", err)
	}

	migrator := migrate.NewMigrator(db.DB, migrations)

	// Set a context with timeout for rollback operations
	rollbackCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	group, err := migrator.Rollback(rollbackCtx)
	if err != nil {
		return fmt.Errorf("failed to rollback migrations: %w", err)
	}

	if group.IsZero() {
		db.log.Info("No migrations to rollback")
		return nil
	}

	db.log.Info("Rollback complete", "group", group.String())
	return nil
}

// Close closes the database connection
func (db *DB) Close() error {
	db.log.Info("Closing database connection...")
	err := db.DB.Close()
	if err != nil {
		db.log.Error("Error closing database connection", "error", err)
		return err
	}
	db.log.Info("Database connection closed successfully")
	return nil
}

// Ping checks database connection
func (db *DB) Ping(ctx context.Context) error {
	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	err := db.DB.PingContext(pingCtx)
	if err != nil {
		db.log.Error("Database ping failed", "error", err)
	}
	return err
}

// Stats returns database statistics
func (db *DB) Stats() sql.DBStats {
	return db.DB.Stats()
}
