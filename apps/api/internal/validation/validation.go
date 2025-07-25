package validation

import (
	"fmt"
	"regexp"
	"strings"
	"unicode"

	"github.com/zkgenomics/zkgenomics-api/internal/errors"
)

const (
	// Size limits
	MaxProofSize         = 10 * 1024 * 1024 // 10MB
	MaxVerifyingKeySize  = 5 * 1024 * 1024  // 5MB
	MaxPublicWitnessSize = 1024 * 1024      // 1MB
	MinDataSize          = 1                // 1 byte minimum

	// String length limits
	MaxProofTypeLength = 50
	MaxUserIDLength    = 36 // UUID length
	MaxProofIDLength   = 36 // UUID length
)

var (
	// Regular expressions for validation
	uuidRegex     = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)
	proofTypeRegex = regexp.MustCompile(`^[a-z][a-z0-9_]*$`)
	
	// Valid proof types
	validProofTypes = map[string]bool{
		"chromosome": true,
		"eye_color":  true,
		"brca1":      true,
		"herc2":      true,
		"dynamic":    true,
	}
)

// ProofUploadRequest represents the request for uploading a proof
type ProofUploadRequest struct {
	ProofType string    `json:"proof_type"`
	ProofData ProofData `json:"proof_data"`
}

// ProofData represents the proof data structure
type ProofData struct {
	Proof         []byte `json:"proof"`
	VerifyingKey  []byte `json:"verifying_key"`
	PublicWitness []byte `json:"public_witness"`
}

// ProofVerificationRequest represents the request for verifying a proof
type ProofVerificationRequest struct {
	ProofID string `json:"proof_id"`
}

// QueryRequest represents the request for creating a query
type QueryRequest struct {
	Dataset    string                 `json:"dataset"`
	QueryType  string                 `json:"query_type"`
	QueryMode  string                 `json:"query_mode"`
	Trait      *string                `json:"trait,omitempty"`
	Position   *string                `json:"position,omitempty"`
	Ref        *string                `json:"ref,omitempty"`
	Alt        *string                `json:"alt,omitempty"`
	Parameters map[string]interface{} `json:"parameters,omitempty"`
}

// Validator interface defines validation methods
type Validator interface {
	Validate() error
}

// Validate validates the ProofUploadRequest
func (r *ProofUploadRequest) Validate() error {
	if err := ValidateProofType(r.ProofType); err != nil {
		return err
	}

	if err := r.ProofData.Validate(); err != nil {
		return err
	}

	return nil
}

// Validate validates the ProofData
func (pd *ProofData) Validate() error {
	if err := ValidateProofDataSize("proof", pd.Proof, MinDataSize, MaxProofSize); err != nil {
		return err
	}

	if err := ValidateProofDataSize("verifying_key", pd.VerifyingKey, MinDataSize, MaxVerifyingKeySize); err != nil {
		return err
	}

	if err := ValidateProofDataSize("public_witness", pd.PublicWitness, MinDataSize, MaxPublicWitnessSize); err != nil {
		return err
	}

	return nil
}

// Validate validates the ProofVerificationRequest
func (r *ProofVerificationRequest) Validate() error {
	return ValidateUUID("proof_id", r.ProofID)
}

// Validate validates the QueryRequest
func (r *QueryRequest) Validate() error {
	if err := ValidateRequired("dataset", r.Dataset); err != nil {
		return err
	}

	if err := ValidateRequired("query_type", r.QueryType); err != nil {
		return err
	}

	if err := ValidateQueryMode(r.QueryMode); err != nil {
		return err
	}

	// Validate based on query mode
	switch r.QueryMode {
	case "trait":
		if r.Trait == nil || *r.Trait == "" {
			return errors.New(errors.ErrCodeMissingField, "trait is required for trait queries").WithField("trait")
		}
		if err := ValidateTraitType(*r.Trait); err != nil {
			return err
		}
	case "dynamic":
		if r.Position == nil || *r.Position == "" {
			return errors.New(errors.ErrCodeMissingField, "position is required for dynamic queries").WithField("position")
		}
		if r.Ref == nil || *r.Ref == "" {
			return errors.New(errors.ErrCodeMissingField, "ref is required for dynamic queries").WithField("ref")
		}
		if r.Alt == nil || *r.Alt == "" {
			return errors.New(errors.ErrCodeMissingField, "alt is required for dynamic queries").WithField("alt")
		}

		if err := ValidateGenomicPosition(*r.Position); err != nil {
			return err
		}
		if err := ValidateNucleotide("ref", *r.Ref); err != nil {
			return err
		}
		if err := ValidateNucleotide("alt", *r.Alt); err != nil {
			return err
		}
	default:
		return errors.New(errors.ErrCodeInvalidInput, "invalid query_mode").WithField("query_mode")
	}

	return nil
}

// ValidateRequired validates that a required field is not empty
func ValidateRequired(field, value string) error {
	if strings.TrimSpace(value) == "" {
		return errors.New(errors.ErrCodeMissingField, fmt.Sprintf("%s is required", field)).WithField(field)
	}
	return nil
}

// ValidateUUID validates that a string is a valid UUID
func ValidateUUID(field, value string) error {
	if value == "" {
		return errors.New(errors.ErrCodeMissingField, fmt.Sprintf("%s is required", field)).WithField(field)
	}

	value = strings.ToLower(strings.TrimSpace(value))
	if !uuidRegex.MatchString(value) {
		return errors.New(errors.ErrCodeInvalidFormat, fmt.Sprintf("%s must be a valid UUID", field)).WithField(field)
	}

	return nil
}

// ValidateProofType validates that a proof type is valid
func ValidateProofType(proofType string) error {
	if proofType == "" {
		return errors.New(errors.ErrCodeMissingField, "proof_type is required").WithField("proof_type")
	}

	if len(proofType) > MaxProofTypeLength {
		return errors.New(errors.ErrCodeInvalidFormat, 
			fmt.Sprintf("proof_type too long (max %d characters)", MaxProofTypeLength)).WithField("proof_type")
	}

	proofType = strings.ToLower(strings.TrimSpace(proofType))
	if !proofTypeRegex.MatchString(proofType) {
		return errors.New(errors.ErrCodeInvalidFormat, 
			"proof_type must contain only lowercase letters, numbers, and underscores").WithField("proof_type")
	}

	if !validProofTypes[proofType] {
		return errors.New(errors.ErrCodeInvalidProofType, 
			fmt.Sprintf("unsupported proof type: %s", proofType)).
			WithField("proof_type").
			WithDetails("supported types: chromosome, eye_color, brca1, herc2, dynamic")
	}

	return nil
}

// ValidateProofDataSize validates that proof data is within size limits
func ValidateProofDataSize(field string, data []byte, minSize, maxSize int) error {
	if len(data) < minSize {
		return errors.New(errors.ErrCodeInvalidInput, 
			fmt.Sprintf("%s cannot be empty", field)).WithField(field)
	}

	if len(data) > maxSize {
		return errors.New(errors.ErrCodeInvalidInput, 
			fmt.Sprintf("%s too large (max %d bytes, got %d bytes)", field, maxSize, len(data))).
			WithField(field)
	}

	return nil
}

// ValidateQueryMode validates query mode
func ValidateQueryMode(mode string) error {
	if mode == "" {
		return errors.New(errors.ErrCodeMissingField, "query_mode is required").WithField("query_mode")
	}

	mode = strings.ToLower(strings.TrimSpace(mode))
	if mode != "trait" && mode != "dynamic" {
		return errors.New(errors.ErrCodeInvalidInput, 
			"query_mode must be 'trait' or 'dynamic'").WithField("query_mode")
	}

	return nil
}

// ValidateTraitType validates trait type for trait queries
func ValidateTraitType(trait string) error {
	if trait == "" {
		return errors.New(errors.ErrCodeMissingField, "trait is required").WithField("trait")
	}

	validTraits := map[string]bool{
		"brca1":     true,
		"eye-color": true,
		"herc2":     true,
	}

	trait = strings.ToLower(strings.TrimSpace(trait))
	if !validTraits[trait] {
		return errors.New(errors.ErrCodeInvalidInput, 
			fmt.Sprintf("unsupported trait: %s", trait)).
			WithField("trait").
			WithDetails("supported traits: brca1, eye-color, herc2")
	}

	return nil
}

// ValidateGenomicPosition validates genomic position format
func ValidateGenomicPosition(position string) error {
	if position == "" {
		return errors.New(errors.ErrCodeMissingField, "position is required").WithField("position")
	}

	position = strings.TrimSpace(position)
	
	// Accept formats like "Chr19:45411941" or "19:45411941" or "45411941"
	parts := strings.Split(position, ":")
	var posStr string
	
	if len(parts) == 1 {
		posStr = parts[0]
	} else if len(parts) == 2 {
		chromosome := strings.ToLower(parts[0])
		if !strings.HasPrefix(chromosome, "chr") && !isValidChromosome(chromosome) {
			return errors.New(errors.ErrCodeInvalidFormat, 
				"invalid chromosome format").WithField("position")
		}
		posStr = parts[1]
	} else {
		return errors.New(errors.ErrCodeInvalidFormat, 
			"position format should be 'position' or 'chr:position'").WithField("position")
	}

	// Validate position is numeric
	if !isNumeric(posStr) {
		return errors.New(errors.ErrCodeInvalidFormat, 
			"position must be numeric").WithField("position")
	}

	return nil
}

// ValidateNucleotide validates nucleotide sequences
func ValidateNucleotide(field, nucleotide string) error {
	if nucleotide == "" {
		return errors.New(errors.ErrCodeMissingField, 
			fmt.Sprintf("%s is required", field)).WithField(field)
	}

	nucleotide = strings.ToUpper(strings.TrimSpace(nucleotide))
	
	// Check if all characters are valid nucleotides
	validNucleotides := map[rune]bool{
		'A': true, 'T': true, 'G': true, 'C': true,
		'N': true, // Unknown nucleotide
	}

	for _, char := range nucleotide {
		if !validNucleotides[char] {
			return errors.New(errors.ErrCodeInvalidFormat, 
				fmt.Sprintf("%s contains invalid nucleotide: %c", field, char)).WithField(field)
		}
	}

	// Reasonable length limit for nucleotide sequences
	if len(nucleotide) > 1000 {
		return errors.New(errors.ErrCodeInvalidFormat, 
			fmt.Sprintf("%s too long (max 1000 characters)", field)).WithField(field)
	}

	return nil
}

// Helper functions

// isNumeric checks if a string contains only digits
func isNumeric(s string) bool {
	if s == "" {
		return false
	}
	for _, char := range s {
		if !unicode.IsDigit(char) {
			return false
		}
	}
	return true
}

// isValidChromosome checks if a chromosome identifier is valid
func isValidChromosome(chr string) bool {
	validChromosomes := map[string]bool{
		"1": true, "2": true, "3": true, "4": true, "5": true,
		"6": true, "7": true, "8": true, "9": true, "10": true,
		"11": true, "12": true, "13": true, "14": true, "15": true,
		"16": true, "17": true, "18": true, "19": true, "20": true,
		"21": true, "22": true, "x": true, "y": true, "mt": true,
	}
	return validChromosomes[strings.ToLower(chr)]
}

// SanitizeInput sanitizes input strings by trimming whitespace and removing control characters
func SanitizeInput(input string) string {
	// Remove control characters except for normal whitespace
	var result strings.Builder
	for _, r := range input {
		if unicode.IsControl(r) && r != '\t' && r != '\n' && r != '\r' {
			continue
		}
		result.WriteRune(r)
	}
	return strings.TrimSpace(result.String())
}

// ValidateAndSanitize validates and sanitizes a string field
func ValidateAndSanitize(field, value string, maxLength int) (string, error) {
	sanitized := SanitizeInput(value)
	
	if sanitized == "" {
		return "", errors.New(errors.ErrCodeMissingField, 
			fmt.Sprintf("%s is required", field)).WithField(field)
	}
	
	if len(sanitized) > maxLength {
		return "", errors.New(errors.ErrCodeInvalidFormat, 
			fmt.Sprintf("%s too long (max %d characters)", field, maxLength)).WithField(field)
	}
	
	return sanitized, nil
}