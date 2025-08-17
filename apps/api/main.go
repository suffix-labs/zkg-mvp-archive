package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/api"
	"github.com/zkgenomics/zkgenomics-api/internal/config"
	"github.com/zkgenomics/zkgenomics-api/internal/database"
	"github.com/zkgenomics/zkgenomics-api/internal/database/seeders"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/middleware"
	"github.com/zkgenomics/zkgenomics-api/internal/repository"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
	"go.uber.org/fx"
)

// setupRouter initializes the Gin router with middleware and routes
func setupRouter(lifecycle fx.Lifecycle, authController *api.AuthController, proofController *api.ProofController, queryController *api.QueryController, betaController *api.BetaController, adminController *api.AdminController, agentController *api.AgentController, fileController *api.FileController, db *database.DB, cfg *config.Config, log *logger.Logger) *gin.Engine {
	// Set Gin mode based on environment
	if cfg.Server.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New()

	// Add global middleware here
	r.Use(gin.Recovery())
	r.Use(middleware.Logger(log)) // Use our custom logger middleware

	// Add CORS middleware
	r.Use(func(c *gin.Context) {
		origin := c.Request.Header.Get("Origin")
		allowedOrigins := cfg.Server.AllowedOrigins

		// Handle wildcard for development
		if allowedOrigins == "*" {
			c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		} else {
			// Check if the origin is in the allowed origins list
			origins := strings.Split(allowedOrigins, ",")
			for _, allowedOrigin := range origins {
				if strings.TrimSpace(allowedOrigin) == origin {
					c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
					break
				}
			}
		}

		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})

	// Register routes
	authController.RegisterRoutes(r)
	proofController.RegisterRoutes(r)
	queryController.RegisterRoutes(r)
	betaController.RegisterRoutes(r)
	adminController.RegisterRoutes(r)
	agentController.RegisterRoutes(r)
	fileController.RegisterRoutes(r)

	// Health check endpoint with database connection check
	r.GET("/health", func(c *gin.Context) {
		status := "ok"
		dbStatus := "ok"

		// Check database connection
		if err := db.Ping(c.Request.Context()); err != nil {
			dbStatus = "error: " + err.Error()
			status = "degraded"
		}

		// Get database stats
		// dbStats := db.Stats()

		c.JSON(http.StatusOK, gin.H{
			"status": status,
			"time":   time.Now(),
			"database": gin.H{
				"status": dbStatus,
			},
		})
	})

	return r
}

// startServer starts the HTTP server with Gin
func startServer(lifecycle fx.Lifecycle, router *gin.Engine, cfg *config.Config, log *logger.Logger) {
	server := &http.Server{
		Addr:         cfg.Server.Host + ":" + cfg.Server.Port,
		Handler:      router,
		ReadTimeout:  cfg.Server.Timeout,
		WriteTimeout: cfg.Server.Timeout,
		IdleTimeout:  cfg.Server.Timeout * 2, // Use a multiple of the timeout
	}

	lifecycle.Append(fx.Hook{
		OnStart: func(ctx context.Context) error {
			go func() {
				log.Info("Starting server", "port", cfg.Server.Port)
				if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
					log.Error("Failed to start server", "error", err)
					os.Exit(1)
				}
			}()
			return nil
		},
		OnStop: func(ctx context.Context) error {
			log.Info("Shutting down server...")
			ctx, cancel := context.WithTimeout(ctx, cfg.Server.ShutdownTime)
			defer cancel()
			return server.Shutdown(ctx)
		},
	})
}

// runMigrations runs database migrations
func runMigrations(db *database.DB, cfg *config.Config, log *logger.Logger) {
	ctx := context.Background()
	log.Info("Running database migrations", "environment", cfg.Server.Env)
	if err := db.RunMigrations(ctx); err != nil {
		log.Error("Failed to run migrations", "error", err)
		os.Exit(1)
	}
}

// runSeeds runs database seeds in development environment
func runSeeds(db *database.DB, cfg *config.Config, log *logger.Logger) {
	// Only run seeds in development environment
	if cfg.Server.Env != "development" {
		return
	}

	// Check if SKIP_SEEDING environment variable is set
	if os.Getenv("SKIP_SEEDING") == "true" {
		log.Info("Skipping database seeding (SKIP_SEEDING=true)")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()

	seeder := seeders.NewDatabaseSeeder(db, log)
	log.Info("Running database seeds for development")

	if err := seeder.SeedAll(ctx); err != nil {
		log.Error("Failed to run seeds", "error", err)
		// Don't exit on seeding failure, just log the error
		// This allows the app to start even if seeding fails
	}
}

func main() {
	// Create a context that listens for the interrupt signal from the OS
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	// Create and start the application using fx
	app := fx.New(
		// Provide dependencies
		fx.Provide(
			config.MustNew, // Using MustNew which handles errors by panicking
			logger.New,     // Provide our logger
			database.New,
			// Repository layer
			repository.NewProofRepository,
			// Service layer (provide as interfaces)
			fx.Annotate(service.NewAuthService, fx.As(new(service.AuthServiceInterface))),
			fx.Annotate(service.NewProofService, fx.As(new(service.ProofServiceInterface))),
			fx.Annotate(service.NewQueryService, fx.As(new(service.QueryServiceInterface))),
			fx.Annotate(service.NewBetaService, fx.As(new(service.BetaServiceInterface))),
			fx.Annotate(service.NewSpacesService, fx.As(new(service.SpacesServiceInterface))),
			fx.Annotate(service.NewAgentService, fx.As(new(service.AgentServiceInterface))),
			// Controller layer
			api.NewAuthController,
			api.NewProofController,
			api.NewQueryController,
			api.NewBetaController,
			api.NewAdminController,
			api.NewAgentController,
			api.NewFileController,
			setupRouter,
		),
		// Register lifecycle hooks
		fx.Invoke(
			runMigrations,
			runSeeds,
			startServer,
		),
	)

	// Start the app
	if err := app.Start(ctx); err != nil {
		os.Exit(1)
	}

	// Wait for interrupt signal
	<-ctx.Done()

	// Stop the app
	if err := app.Stop(context.Background()); err != nil {
		os.Exit(1)
	}
}
