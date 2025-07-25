package zkgenomics

import (
	"fmt"

	"github.com/spf13/cobra"
	"github.com/zkgenomics/zkgenomics-cli/pkg/config"
)

var statusCmd = &cobra.Command{
	Use:     "status",
	Aliases: []string{"whoami"},
	Short:   "Show current authentication status",
	Long:    `Display information about the currently authenticated user and configuration.`,
	RunE:    runStatus,
}

func runStatus(cmd *cobra.Command, args []string) error {
	// Load current configuration
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("failed to load configuration: %w", err)
	}

	fmt.Printf("API Base URL: %s\n", cfg.APIBaseURL)

	if cfg.IsAuthenticated() {
		fmt.Printf("Status: Authenticated\n")
		fmt.Printf("User ID: %s\n", cfg.User.ID)
		fmt.Printf("Email: %s\n", cfg.User.Email)
		fmt.Printf("Name: %s\n", cfg.User.Name)
	} else {
		fmt.Printf("Status: Not authenticated\n")
		fmt.Printf("Use 'zkgenomics login' to authenticate\n")
	}

	// Show config file location
	configPath, err := config.GetConfigPath()
	if err == nil {
		fmt.Printf("Config file: %s\n", configPath)
	}

	return nil
}

func init() {
	rootCmd.AddCommand(statusCmd)
}
