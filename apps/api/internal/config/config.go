package config

import (
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/joho/godotenv"
	"github.com/spf13/viper"
)

// Config holds all application configurations
type Config struct {
	Database     DatabaseConfig     `mapstructure:"database"`
	Server       ServerConfig       `mapstructure:"server"`
	Auth         AuthConfig         `mapstructure:"auth"`
	Logging      LoggingConfig      `mapstructure:"logging"`
	DigitalOcean DigitalOceanConfig `mapstructure:"digitalocean"`
}

// DatabaseConfig holds database connection configuration
type DatabaseConfig struct {
	// Database connection string (DSN / database_url)
	DSN string `mapstructure:"dsn"`

	// Connection pool settings
	PoolSize     int           `mapstructure:"pool_size"`
	MinIdleConns int           `mapstructure:"min_idle_conns"`
	MaxRetries   int           `mapstructure:"max_retries"`
	MaxLifetime  time.Duration `mapstructure:"max_lifetime"`
	IdleTimeout  time.Duration `mapstructure:"idle_timeout"`
}

// ServerConfig holds the API server configuration
type ServerConfig struct {
	Port           string        `mapstructure:"port"`
	Host           string        `mapstructure:"host"`
	Env            string        `mapstructure:"env"`
	AllowedOrigins string        `mapstructure:"allowed_origins"`
	Timeout        time.Duration `mapstructure:"timeout"`
	ShutdownTime   time.Duration `mapstructure:"shutdown_time"`
}

// AuthConfig holds authentication configuration
type AuthConfig struct {
	JWTSecret     string        `mapstructure:"jwt_secret"`
	JWTExpiration time.Duration `mapstructure:"jwt_expiration"`
}

// LoggingConfig holds logging configuration
type LoggingConfig struct {
	Level      string `mapstructure:"level"`
	Format     string `mapstructure:"format"`
	OutputPath string `mapstructure:"output_path"`
}

// DigitalOceanConfig holds Digital Ocean Gradient Platform Agent configuration
type DigitalOceanConfig struct {
	AgentAccessKey string `mapstructure:"agent_access_key"` // Agent-specific access key (not DO API token)
	AgentEndpoint  string `mapstructure:"agent_endpoint"`   // Agent's standalone endpoint URL
	
	// Spaces configuration for file storage
	SpacesAccessKey string `mapstructure:"spaces_access_key"` // DO Spaces access key
	SpacesSecretKey string `mapstructure:"spaces_secret_key"` // DO Spaces secret key
	SpacesRegion    string `mapstructure:"spaces_region"`     // DO Spaces region (e.g., nyc3, fra1)
	SpacesBucket    string `mapstructure:"spaces_bucket"`     // DO Spaces bucket name
	SpacesEndpoint  string `mapstructure:"spaces_endpoint"`   // DO Spaces endpoint URL
}

// IsConfigured returns true if Digital Ocean agent is properly configured
func (c *DigitalOceanConfig) IsConfigured() bool {
	return c.AgentAccessKey != "" && c.AgentEndpoint != ""
}

// IsSpacesConfigured returns true if Digital Ocean Spaces is properly configured
func (c *DigitalOceanConfig) IsSpacesConfigured() bool {
	return c.SpacesAccessKey != "" && c.SpacesSecretKey != "" && 
		   c.SpacesRegion != "" && c.SpacesBucket != "" && c.SpacesEndpoint != ""
}

// Validate validates the Digital Ocean configuration
func (c *DigitalOceanConfig) Validate() error {
	if !c.IsConfigured() {
		return nil // Not configured is valid
	}

	if c.AgentAccessKey == "" {
		return fmt.Errorf("agent access key is required")
	}

	if c.AgentEndpoint == "" {
		return fmt.Errorf("agent endpoint is required")
	}

	if !strings.Contains(c.AgentEndpoint, "http") {
		return fmt.Errorf("agent endpoint must be a valid URL")
	}

	return nil
}

// GetDSN returns the PostgreSQL data source name (connection string)
func (c *DatabaseConfig) GetDSN() string {
	return c.DSN
}

// New creates a new Config using Viper
func New() (*Config, error) {
	log := slog.Default()
	
	// Load .env file if it exists (silently ignore if not found)
	if err := godotenv.Load(); err != nil {
		log.Debug("No .env file found or error loading it", "error", err)
	} else {
		log.Info("Loaded .env file successfully")
	}
	
	v := viper.New()

	// Set defaults
	// Set environment-specific defaults
	setDefaults(v)

	// Setup config sources
	configErr := setupConfigSources(v)

	// Read the config
	if err := v.ReadInConfig(); err != nil {
		// It's okay if config file doesn't exist
		if _, ok := err.(viper.ConfigFileNotFoundError); !ok {
			return nil, fmt.Errorf("error reading config file: %w", err)
		}
		// Only log if it's not a file not found error
		if configErr == nil {
			log.Info("No config file found, using defaults and environment variables")
		}
	}

	// Validate critical configuration in production
	if err := validateProductionConfig(v); err != nil {
		return nil, fmt.Errorf("production configuration validation failed: %w", err)
	}

	// Override with environment variables
	v.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))
	v.AutomaticEnv()

	// Create and populate Config
	var config Config
	if err := v.Unmarshal(&config); err != nil {
		return nil, fmt.Errorf("unable to decode config into struct: %w", err)
	}

	return &config, nil
}

// MustNew creates a new Config and panics on error
func MustNew() *Config {
	config, err := New()
	if err != nil {
		panic(fmt.Sprintf("Failed to load configuration: %v", err))
	}
	return config
}

// Helper to set default values based on environment
func setDefaults(v *viper.Viper) {
	env := os.Getenv("SERVER_ENV")
	if env == "" {
		env = os.Getenv("APP_ENV")
	}
	if env == "" {
		env = "development"
	}

	// Database defaults - environment specific
	if env == "production" {
		v.SetDefault("database.dsn", "postgres://localhost:5432/zkgenomics?sslmode=require")
		v.SetDefault("database.pool_size", 25)
		v.SetDefault("database.min_idle_conns", 10)
	} else {
		v.SetDefault("database.dsn", "postgres://postgres:postgres@localhost:5432/zkgenomics?sslmode=disable")
		v.SetDefault("database.pool_size", 10)
		v.SetDefault("database.min_idle_conns", 5)
	}

	v.SetDefault("database.max_retries", 3)
	v.SetDefault("database.max_lifetime", 1*time.Hour)
	v.SetDefault("database.idle_timeout", 10*time.Minute)

	// Server defaults
	v.SetDefault("server.port", "8080")
	if env == "production" {
		v.SetDefault("server.host", "0.0.0.0")
		v.SetDefault("server.allowed_origins", "https://zkgenomics.xyz,https://app.zkgenomics.xyz") // Production allowed origins
	} else {
		v.SetDefault("server.host", "localhost")
		v.SetDefault("server.allowed_origins", "*")
	}
	v.SetDefault("server.env", env)
	v.SetDefault("server.timeout", 30*time.Second)
	v.SetDefault("server.shutdown_time", 15*time.Second)

	// Auth defaults - critical: no default JWT secret in production
	if env == "production" {
		// No default JWT secret in production - must be provided via env var
		jwtSecret := os.Getenv("JWT_SECRET")
		if jwtSecret == "" {
			panic("JWT_SECRET environment variable is required in production")
		}
		v.SetDefault("auth.jwt_secret", jwtSecret)
	} else {
		v.SetDefault("auth.jwt_secret", "dev-secret-key-change-in-production")
	}
	v.SetDefault("auth.jwt_expiration", 24*time.Hour)

	// Logging defaults
	if env == "production" {
		v.SetDefault("logging.level", "info")
		v.SetDefault("logging.format", "json")
	} else {
		v.SetDefault("logging.level", "debug")
		v.SetDefault("logging.format", "text")
	}
	v.SetDefault("logging.output_path", "stdout")

	// Digital Ocean defaults - none needed (agent-specific config)
}

// Helper to set up config sources
func setupConfigSources(v *viper.Viper) error {
	// Set config name and type
	v.SetConfigName("config")
	v.SetConfigType("yaml")

	// Check for explicit config file path in environment
	if configFile := os.Getenv("APP_CONFIG_FILE"); configFile != "" {
		v.SetConfigFile(configFile)
		return nil
	}

	// Look for config in multiple places
	// 1. Current directory
	v.AddConfigPath(".")

	// 2. Config folder in current directory
	v.AddConfigPath("./config")

	// 3. Parent directory
	workDir, err := os.Getwd()
	if err != nil {
		return fmt.Errorf("failed to get working directory: %w", err)
	}
	v.AddConfigPath(filepath.Join(workDir, ".."))

	return nil
}

// validateProductionConfig validates critical configuration for production
func validateProductionConfig(v *viper.Viper) error {
	env := v.GetString("server.env")

	if env != "production" {
		return nil // Skip validation for non-production environments
	}

	// Critical validations for production
	jwtSecret := v.GetString("auth.jwt_secret")
	if jwtSecret == "" || jwtSecret == "supersecretkey" || jwtSecret == "dev-secret-key-change-in-production" {
		return fmt.Errorf("secure JWT_SECRET is required in production")
	}

	if len(jwtSecret) < 32 {
		return fmt.Errorf("JWT secret must be at least 32 characters in production")
	}

	allowedOrigins := v.GetString("server.allowed_origins")
	if allowedOrigins == "*" {
		return fmt.Errorf("wildcard CORS origins not allowed in production - set specific origins")
	}

	dsn := v.GetString("database.dsn")
	if strings.Contains(dsn, "sslmode=disable") {
		return fmt.Errorf("SSL must be enabled for database connections in production")
	}

	if strings.Contains(dsn, "postgres:postgres@") {
		return fmt.Errorf("default database credentials not allowed in production")
	}

	// Validate Digital Ocean configuration if provided
	doAgentAccessKey := v.GetString("digitalocean.agent_access_key")
	doAgentEndpoint := v.GetString("digitalocean.agent_endpoint")

	if doAgentAccessKey != "" || doAgentEndpoint != "" {
		if doAgentAccessKey == "" {
			return fmt.Errorf("DIGITALOCEAN_AGENT_ACCESS_KEY is required when Digital Ocean agent is configured")
		}
		if doAgentEndpoint == "" {
			return fmt.Errorf("DIGITALOCEAN_AGENT_ENDPOINT is required when Digital Ocean agent is configured")
		}
		if !strings.Contains(doAgentEndpoint, "http") {
			return fmt.Errorf("DIGITALOCEAN_AGENT_ENDPOINT must be a valid URL")
		}
	}

	// Validate Digital Ocean Spaces configuration if provided
	spacesAccessKey := v.GetString("digitalocean.spaces_access_key")
	spacesSecretKey := v.GetString("digitalocean.spaces_secret_key")
	spacesRegion := v.GetString("digitalocean.spaces_region")
	spacesBucket := v.GetString("digitalocean.spaces_bucket")
	spacesEndpoint := v.GetString("digitalocean.spaces_endpoint")

	spacesConfigured := spacesAccessKey != "" || spacesSecretKey != "" || 
						spacesRegion != "" || spacesBucket != "" || spacesEndpoint != ""

	if spacesConfigured {
		if spacesAccessKey == "" {
			return fmt.Errorf("DIGITALOCEAN_SPACES_ACCESS_KEY is required when Digital Ocean Spaces is configured")
		}
		if spacesSecretKey == "" {
			return fmt.Errorf("DIGITALOCEAN_SPACES_SECRET_KEY is required when Digital Ocean Spaces is configured")
		}
		if spacesRegion == "" {
			return fmt.Errorf("DIGITALOCEAN_SPACES_REGION is required when Digital Ocean Spaces is configured")
		}
		if spacesBucket == "" {
			return fmt.Errorf("DIGITALOCEAN_SPACES_BUCKET is required when Digital Ocean Spaces is configured")
		}
		if spacesEndpoint == "" {
			return fmt.Errorf("DIGITALOCEAN_SPACES_ENDPOINT is required when Digital Ocean Spaces is configured")
		}
		if !strings.Contains(spacesEndpoint, "http") {
			return fmt.Errorf("DIGITALOCEAN_SPACES_ENDPOINT must be a valid URL")
		}
	}

	return nil
}
