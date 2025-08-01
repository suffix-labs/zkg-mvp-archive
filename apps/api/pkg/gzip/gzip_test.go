package gzip

import (
	"bufio"
	"bytes"
	"io"
	"strings"
	"testing"
)

func TestCompressDecompress_WithBufferedWriter(t *testing.T) {
	testCases := []struct {
		name      string
		input     string
		bufSize   int
		chunkSize int
	}{
		{
			name:      "Small data with small buffer",
			input:     "Hello, World!",
			bufSize:   16,
			chunkSize: 4,
		},
		{
			name:      "Medium data with medium buffer",
			input:     strings.Repeat("Lorem ipsum dolor sit amet. ", 50),
			bufSize:   256,
			chunkSize: 64,
		},
		{
			name:      "Large data with large buffer",
			input:     strings.Repeat("The quick brown fox jumps over the lazy dog. ", 200),
			bufSize:   1024,
			chunkSize: 128,
		},
		{
			name:      "Buffer smaller than data",
			input:     strings.Repeat("Testing with buffer smaller than data. ", 20),
			bufSize:   32,
			chunkSize: 16,
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			// Compress
			var compressedBuf bytes.Buffer

			// Create buffered writer with specified size
			bufferedWriter := bufio.NewWriterSize(&compressedBuf, tc.bufSize)

			// Get compressor that writes to the buffered writer
			compressor := CompressWriter(bufferedWriter)

			// Write data in chunks to test buffer behavior
			data := []byte(tc.input)
			for i := 0; i < len(data); i += tc.chunkSize {
				end := i + tc.chunkSize
				if end > len(data) {
					end = len(data)
				}

				_, err := compressor.Write(data[i:end])
				if err != nil {
					t.Fatalf("Error writing to compressor: %v", err)
				}
			}

			// Close the compressor
			if err := compressor.Close(); err != nil {
				t.Fatalf("Error closing compressor: %v", err)
			}

			// Flush the buffered writer
			if err := bufferedWriter.Flush(); err != nil {
				t.Fatalf("Error flushing buffer: %v", err)
			}

			// Decompress
			decompressor, err := DecompressReader(&compressedBuf)
			if err != nil {
				t.Fatalf("Error creating decompressor: %v", err)
			}
			defer func() {
				if closeErr := decompressor.Close(); closeErr != nil {
					t.Errorf("Error closing decompressor: %v", closeErr)
				}
			}()

			// Create buffered reader for decompressed data
			var result bytes.Buffer
			bufferedReader := bufio.NewReaderSize(decompressor, tc.bufSize)

			// Read in chunks
			buffer := make([]byte, tc.chunkSize)
			for {
				n, err := bufferedReader.Read(buffer)
				if err == io.EOF {
					break
				}
				if err != nil {
					t.Fatalf("Error reading decompressed data: %v", err)
				}

				result.Write(buffer[:n])
			}

			// Verify the decompressed data matches the original input
			if result.String() != tc.input {
				t.Errorf("Decompressed data does not match original input.\nExpected: %s\nGot: %s",
					tc.input[:min(50, len(tc.input))],
					result.String()[:min(50, result.Len())])
			}
		})
	}
}

func TestCompressDecompress_DirectWrites(t *testing.T) {
	inputText := "This is a test of direct compression without buffering."

	var compressedBuf bytes.Buffer
	compressor := CompressWriter(&compressedBuf)

	_, err := compressor.Write([]byte(inputText))
	if err != nil {
		t.Fatalf("Failed to write to compressor: %v", err)
	}

	err = compressor.Close()
	if err != nil {
		t.Fatalf("Failed to close compressor: %v", err)
	}

	// Now decompress
	decompressor, err := DecompressReader(&compressedBuf)
	if err != nil {
		t.Fatalf("Failed to create decompressor: %v", err)
	}
	defer func() {
		if closeErr := decompressor.Close(); closeErr != nil {
			t.Errorf("Error closing decompressor: %v", closeErr)
		}
	}()

	result, err := io.ReadAll(decompressor)
	if err != nil {
		t.Fatalf("Failed to read decompressed data: %v", err)
	}

	if string(result) != inputText {
		t.Errorf("Decompressed data doesn't match input.\nExpected: %s\nGot: %s",
			inputText, string(result))
	}
}

// Helper function to get the minimum of two integers
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
