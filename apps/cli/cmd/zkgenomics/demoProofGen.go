package zkgenomics

import (
	"fmt"

	"github.com/spf13/cobra"
	"github.com/zkgenomics/zkgenomics-cli/pkg/api"
	"github.com/zkgenomics/zkgenomics-cli/pkg/config"
	zkgenomics "github.com/zkgenomics/zkgenomics-proofs"
)

var demoProofGenCmd = &cobra.Command{
	Use:   "demo-proof-gen",
	Short: "Generate a demo proof",
	Long:  `Generate a demo proof for zkgenomics.`,
	RunE:  runDemoProofGen,
}

func runDemoProofGen(cmd *cobra.Command, args []string) error {
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("failed to load configuration: %w", err)
	}

	if !cfg.IsAuthenticated() {
		return fmt.Errorf("Authentication failed: %w", err)
	}

	vcfPath := "data/demo_genome.vcf"

	// Use the new proof generator
	proofGen := zkgenomics.NewProofGenerator()
	
	// Generate proof using the new package - for demo, we'll use chromosome proof
	proofData, err := proofGen.GenerateProof(zkgenomics.ChromosomeProofType, vcfPath, "", "")
	if err != nil {
		return fmt.Errorf("failed to generate proof: %w", err)
	}

	// Create the proof data structure for upload
	uploadProofRequest := &api.UploadProofRequest{
		ProofType: "chromosome",
		ProofData: api.ProofData{
			Proof:         proofData.Proof,
			VerifyingKey:  proofData.VerifyingKey,
			PublicWitness: proofData.PublicWitness,
		},
	}

	// Upload the generated proof
	client := api.NewClient(cfg.APIBaseURL)
	client.SetAuthToken(cfg.AuthToken)

	uploadResp, err := client.UploadProof(uploadProofRequest)
	if err != nil {
		return fmt.Errorf("failed to upload proof: %w", err)
	}

	fmt.Printf("Proof uploaded successfully. ID: %s\n", uploadResp.ID)
	return nil
}

func init() {
	rootCmd.AddCommand(demoProofGenCmd)
}
