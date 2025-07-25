package zkgenomics

import (
	"fmt"
	"strings"

	"github.com/spf13/cobra"
	"github.com/zkgenomics/zkgenomics-cli/pkg/api"
	"github.com/zkgenomics/zkgenomics-cli/pkg/config"
	"github.com/zkgenomics/zkgenomics-cli/pkg/utils"
)

var loginCmd = &cobra.Command{
	Use:   "login",
	Short: "Login to zkgenomics",
	Long:  `Login to zkgenomics with your credentials. This will authenticate you and save your session for future CLI commands.`,
	RunE:  runLogin,
}

func runLogin(cmd *cobra.Command, args []string) error {
	// Load current configuration
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("failed to load configuration: %w", err)
	}

	// Check if already logged in
	if cfg.IsAuthenticated() {
		fmt.Printf("You are already logged in as %s\n", cfg.User.Email)

		if !utils.ConfirmAction("Do you want to login with different credentials?") {
			return nil
		}
	}

	// Prompt for credentials
	email, err := utils.PromptForInput("Email: ")
	if err != nil {
		return fmt.Errorf("failed to read email: %w", err)
	}

	if strings.TrimSpace(email) == "" {
		return fmt.Errorf("email cannot be empty")
	}

	password, err := utils.PromptForPassword("Password: ")
	if err != nil {
		return fmt.Errorf("failed to read password: %w", err)
	}

	if strings.TrimSpace(password) == "" {
		return fmt.Errorf("password cannot be empty")
	}

	// Create API client and attempt login
	client := api.NewClient(cfg.APIBaseURL)

	fmt.Println("Authenticating...")

	loginResp, err := client.Login(email, password)
	if err != nil {
		return fmt.Errorf("login failed: %w", err)
	}

	// Save authentication information
	user := &config.User{
		ID:    loginResp.User.ID,
		Email: loginResp.User.Email,
		Name:  loginResp.User.Name,
	}

	cfg.SetAuth(loginResp.Token, user)

	if err := cfg.Save(); err != nil {
		return fmt.Errorf("failed to save configuration: %w", err)
	}

	fmt.Printf("✓ Successfully logged in as %s\n", user.Email)

	if loginResp.Message != "" {
		fmt.Println(loginResp.Message)
	}

	return nil
}

func init() {
	rootCmd.AddCommand(loginCmd)
}
