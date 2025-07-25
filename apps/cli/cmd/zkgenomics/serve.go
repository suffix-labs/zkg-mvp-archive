package zkgenomics

import (
	"fmt"

	"github.com/spf13/cobra"
	"github.com/zkgenomics/zkgenomics-cli/pkg/config"
	"github.com/zkgenomics/zkgenomics-cli/pkg/server"
)

var serveCmd = &cobra.Command{
	Use:   "serve",
	Short: "Start the API server",
	Long:  `Start the API server to handle proof generation requests.`,
	RunE:  runServe,
}

var port string

func runServe(cmd *cobra.Command, args []string) error {
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("failed to load configuration: %w", err)
	}

	if !cfg.IsAuthenticated() {
		return fmt.Errorf("authentication required - please run 'zkgenomics login' first")
	}

	srv := server.NewServer(port, cfg)
	return srv.Start()
}

func init() {
	serveCmd.Flags().StringVarP(&port, "port", "p", "9000", "Port to run the server on")
	rootCmd.AddCommand(serveCmd)
}