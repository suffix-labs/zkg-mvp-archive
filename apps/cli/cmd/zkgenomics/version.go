package zkgenomics

import (
	"fmt"

	"github.com/spf13/cobra"
)

var (
	Version   = "0.1.0"
	BuildDate = "unknown"
	GitCommit = "unknown"
)

var versionCmd = &cobra.Command{
	Use:   "version",
	Short: "Print the version number",
	Long:  `Print the version number, build date, and git commit`,
	Run: func(cmd *cobra.Command, args []string) {
		fmt.Printf("zkgenomics v%s (built: %s, commit: %s)\n", Version, BuildDate, GitCommit)
	},
}

func init() {
	rootCmd.AddCommand(versionCmd)
}
