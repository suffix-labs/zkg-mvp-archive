package config

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

const (
	configDir  = ".zkgenomics"
	configFile = "config.json"
)

// Config represents the CLI configuration
type Config struct {
	APIBaseURL string `json:"api_base_url"`
	AuthToken  string `json:"auth_token,omitempty"`
	User       *User  `json:"user,omitempty"`
}

// User represents the authenticated user
type User struct {
	ID    string `json:"id"`
	Email string `json:"email"`
	Name  string `json:"name"`
}

// DefaultConfig returns the default configuration
func DefaultConfig() *Config {
	return &Config{
		APIBaseURL: "http://localhost:8080",
	}
}

// getConfigPath returns the path to the config file
func getConfigPath() (string, error) {
	homeDir, err := os.UserHomeDir()
	if err != nil {
		return "", fmt.Errorf("failed to get user home directory: %w", err)
	}

	configDirPath := filepath.Join(homeDir, configDir)
	return filepath.Join(configDirPath, configFile), nil
}

// ensureConfigDir ensures the config directory exists
func ensureConfigDir() error {
	homeDir, err := os.UserHomeDir()
	if err != nil {
		return fmt.Errorf("failed to get user home directory: %w", err)
	}

	configDirPath := filepath.Join(homeDir, configDir)
	return os.MkdirAll(configDirPath, 0755)
}

// Load loads the configuration from file
func Load() (*Config, error) {
	configPath, err := getConfigPath()
	if err != nil {
		return nil, err
	}

	// If config file doesn't exist, return default config
	if _, err := os.Stat(configPath); os.IsNotExist(err) {
		return DefaultConfig(), nil
	}

	data, err := os.ReadFile(configPath)
	if err != nil {
		return nil, fmt.Errorf("failed to read config file: %w", err)
	}

	var config Config
	if err := json.Unmarshal(data, &config); err != nil {
		return nil, fmt.Errorf("failed to parse config file: %w", err)
	}

	// If APIBaseURL is empty, set default
	if config.APIBaseURL == "" {
		config.APIBaseURL = DefaultConfig().APIBaseURL
	}

	return &config, nil
}

// Save saves the configuration to file
func (c *Config) Save() error {
	if err := ensureConfigDir(); err != nil {
		return err
	}

	configPath, err := getConfigPath()
	if err != nil {
		return err
	}

	data, err := json.MarshalIndent(c, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal config: %w", err)
	}

	if err := os.WriteFile(configPath, data, 0600); err != nil {
		return fmt.Errorf("failed to write config file: %w", err)
	}

	return nil
}

// SetAuth sets the authentication information
func (c *Config) SetAuth(token string, user *User) {
	c.AuthToken = token
	c.User = user
}

// ClearAuth clears the authentication information
func (c *Config) ClearAuth() {
	c.AuthToken = ""
	c.User = nil
}

// IsAuthenticated returns true if the user is authenticated
func (c *Config) IsAuthenticated() bool {
	return c.AuthToken != ""
}

// GetConfigPath returns the config file path for display purposes
func GetConfigPath() (string, error) {
	return getConfigPath()
}
