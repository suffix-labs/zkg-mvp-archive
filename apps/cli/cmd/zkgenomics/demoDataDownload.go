package zkgenomics

import (
	"compress/gzip"
	"fmt"
	"io"
	"net/http"
	"os"

	"github.com/spf13/cobra"
)

var demoDataDownloadCmd = &cobra.Command{
	Use:   "demo-data-download",
	Short: "Download data for a demo proof",
	Long:  `Download data for a demo proof for zkgenomics.`,
	RunE:  runDemoDataDownload,
}

func runDemoDataDownload(cmd *cobra.Command, args []string) error {
	// Create data directory
	fmt.Println("Creating data directory...")
	err := os.MkdirAll("data", 0755)
	if err != nil {
		return fmt.Errorf("failed to create data directory: %w", err)
	}

	// Download the VCF file
	url := "https://ftp.1000genomes.ebi.ac.uk/vol1/ftp/data_collections/1000_genomes_project/release/20190312_biallelic_SNV_and_INDEL/ALL.chr22.shapeit2_integrated_snvindels_v2a_27022019.GRCh38.phased.vcf.gz"
	outputPath := "data/ALL.chr22.shapeit2_integrated_snvindels_v2a_27022019.GRCh38.phased.vcf.gz"

	fmt.Println("Downloading VCF file...")
	resp, err := http.Get(url)
	if err != nil {
		return fmt.Errorf("failed to download file: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("failed to download file: HTTP %d", resp.StatusCode)
	}

	out, err := os.Create(outputPath)
	if err != nil {
		return fmt.Errorf("failed to create output file: %w", err)
	}
	defer out.Close()

	_, err = io.Copy(out, resp.Body)
	if err != nil {
		return fmt.Errorf("failed to save file: %w", err)
	}

	fmt.Println("Download completed successfully.")

	// Extract the VCF file
	fmt.Println("Extracting VCF file...")
	extractedPath := "data/demo_genome.vcf"

	err = extractGzipFile(outputPath, extractedPath)
	if err != nil {
		return fmt.Errorf("failed to extract file: %w", err)
	}

	fmt.Println("Extraction completed successfully.")
	return nil
}

func extractGzipFile(src, dst string) error {
	gzipFile, err := os.Open(src)
	if err != nil {
		return err
	}
	defer gzipFile.Close()

	gzipReader, err := gzip.NewReader(gzipFile)
	if err != nil {
		return err
	}
	defer gzipReader.Close()

	outputFile, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer outputFile.Close()

	_, err = io.Copy(outputFile, gzipReader)
	return err
}

func init() {
	rootCmd.AddCommand(demoDataDownloadCmd)
}
