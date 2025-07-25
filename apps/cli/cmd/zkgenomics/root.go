package zkgenomics

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"
)

var rootCmd = &cobra.Command{
	Use:   "zkgenomics",
	Short: "zkgenomics - a CLI tool for genomics",
	Long: `zkgenomics is a CLI application for working with genomics data.
	
Use this tool to interact with the zkgenomics platform, manage your data,
and perform genomics operations from the command line.`,
	Run: func(cmd *cobra.Command, args []string) {
		// Default behavior when no subcommand is provided
		fmt.Println("Welcome to zkgenomics CLI!")
		fmt.Println("Use 'zkgenomics --help' to see available commands.")
	},
}

// Execute executes the root command
func Execute() {
	if err := rootCmd.Execute(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
