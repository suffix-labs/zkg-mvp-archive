package zkgenomics

import (
	"fmt"

	"github.com/spf13/cobra"
	"github.com/zkgenomics/zkgenomics-cli/pkg/config"
)

var logoutCmd = &cobra.Command{
	Use:   "logout",
	Short: "Logout from zkgenomics",
	Long:  `Logout from zkgenomics and clear your stored credentials.`,
	RunE:  runLogout,
}

func runLogout(cmd *cobra.Command, args []string) error {
	// Load current configuration
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("failed to load configuration: %w", err)
	}

	if !cfg.IsAuthenticated() {
		fmt.Println("You are not currently logged in.")
		return nil
	}

	// Clear authentication information
	userEmail := cfg.User.Email
	cfg.ClearAuth()

	if err := cfg.Save(); err != nil {
		return fmt.Errorf("failed to save configuration: %w", err)
	}

	fmt.Printf("✓ Successfully logged out %s\n", userEmail)
	return nil
}

func init() {
	rootCmd.AddCommand(logoutCmd)
}
