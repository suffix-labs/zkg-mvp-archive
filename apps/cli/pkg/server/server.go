package server

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"

	"github.com/zkgenomics/zkgenomics-cli/pkg/api"
	"github.com/zkgenomics/zkgenomics-cli/pkg/config"
	zkgenomics "github.com/zkgenomics/zkgenomics-proofs"
	"github.com/zkgenomics/zkgenomics-proofs/proofs"
)

type Server struct {
	port   string
	config *config.Config
}

type QueryRequest struct {
	Dataset    string `json:"dataset"`
	QueryType  string `json:"query_type"`
	QueryMode  string `json:"query_mode"`  // "trait" or "dynamic"
	SnpRegion  string `json:"snp_region"`
	// For trait queries
	Trait *string `json:"trait,omitempty"`
	// For dynamic queries
	Position *string `json:"position,omitempty"`
	Ref      *string `json:"ref,omitempty"`
	Alt      *string `json:"alt,omitempty"`
	// Additional parameters
	Parameters map[string]interface{} `json:"parameters,omitempty"`
}

type QueryResponse struct {
	ProofID string `json:"proof_id"`
	Message string `json:"message"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

func NewServer(port string, cfg *config.Config) *Server {
	return &Server{
		port:   port,
		config: cfg,
	}
}

func (s *Server) handleQuery(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	w.Header().Set("Content-Type", "application/json")

	// Parse request body
	var req QueryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		log.Printf("❌ Failed to parse request body: %v", err)
		s.writeErrorResponse(w, http.StatusBadRequest, fmt.Sprintf("Invalid request body: %v", err))
		return
	}
	log.Printf("✅ Parsed request: mode=%s, trait=%v, position=%v, ref=%v, alt=%v", 
		req.QueryMode, req.Trait, req.Position, req.Ref, req.Alt)

	// Validate request
	if req.QueryMode == "" {
		log.Printf("❌ Validation failed: query_mode is required")
		s.writeErrorResponse(w, http.StatusBadRequest, "query_mode is required")
		return
	}

	// Check authentication
	if !s.config.IsAuthenticated() {
		log.Printf("❌ Authentication check failed")
		s.writeErrorResponse(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	log.Printf("✅ Authentication check passed")

	// Generate proof based on query type
	vcfPath := "data/demo_genome.vcf"
	proofGen := zkgenomics.NewProofGenerator()
	
	var proofData *zkgenomics.ProofData
	var proofType string
	var err error

	if req.QueryMode == "trait" {
		// Handle trait queries
		if req.Trait == nil || *req.Trait == "" {
			log.Printf("❌ Trait query validation failed: trait is required")
			s.writeErrorResponse(w, http.StatusBadRequest, "trait is required for trait queries")
			return
		}

		var zkProofType zkgenomics.ProofType
		switch *req.Trait {
		case "brca1":
			zkProofType = zkgenomics.BRCA1ProofType
			proofType = "brca1"
		case "eye-color":
			zkProofType = zkgenomics.EyeColorProofType
			proofType = "eye_color"
		case "herc2":
			zkProofType = zkgenomics.HERC2ProofType
			proofType = "herc2"
		default:
			log.Printf("❌ Unsupported trait: %s", *req.Trait)
			s.writeErrorResponse(w, http.StatusBadRequest, fmt.Sprintf("Unsupported trait: %s", *req.Trait))
			return
		}

		log.Printf("Generating proof for trait: %s (type: %s)", *req.Trait, zkProofType)
		proofData, err = proofGen.GenerateProof(zkProofType, vcfPath, "", "")

	} else if req.QueryMode == "dynamic" {
		// Handle dynamic queries
		if req.Position == nil || req.Ref == nil || req.Alt == nil {
			log.Printf("❌ Dynamic query validation failed: position=%v, ref=%v, alt=%v", req.Position, req.Ref, req.Alt)
			s.writeErrorResponse(w, http.StatusBadRequest, "position, ref, and alt are required for dynamic queries")
			return
		}

		log.Printf("Generating dynamic proof for position: %s, ref: %s, alt: %s", *req.Position, *req.Ref, *req.Alt)
		
		// Parse position to extract numeric value
		// Expected format: "Chr19:45411941" or just "45411941"
		positionStr := *req.Position
		if strings.Contains(positionStr, ":") {
			parts := strings.Split(positionStr, ":")
			if len(parts) >= 2 {
				positionStr = parts[1]
			}
		}
		
		position, err := strconv.ParseUint(positionStr, 10, 64)
		if err != nil {
			log.Printf("❌ Failed to parse position '%s': %v", *req.Position, err)
			s.writeErrorResponse(w, http.StatusBadRequest, fmt.Sprintf("Invalid position format: %s", *req.Position))
			return
		}
		log.Printf("✅ Parsed position: %d from '%s'", position, *req.Position)

		// Create and use DynamicProof with the provided parameters
		dynamicProof := proofs.NewDynamicProof(position, *req.Ref, *req.Alt)
		
		proofData, err = dynamicProof.GenerateDynamic(vcfPath, "", "", position, *req.Ref, *req.Alt)
		proofType = string(zkgenomics.DynamicProofType)

	} else {
		log.Printf("❌ Unsupported query_mode: %s", req.QueryMode)
		s.writeErrorResponse(w, http.StatusBadRequest, fmt.Sprintf("Unsupported query_mode: %s", req.QueryMode))
		return
	}

	if err != nil {
		log.Printf("❌ Proof generation failed: %v", err)
		s.writeErrorResponse(w, http.StatusInternalServerError, fmt.Sprintf("Failed to generate proof: %v", err))
		return
	}
	log.Printf("✅ Proof generated successfully with type: %s", proofType)

	// Create the proof data structure for upload with proof type
	uploadProofRequest := &api.UploadProofRequest{
		ProofType: proofType,
		ProofData: api.ProofData{
			Proof:         proofData.Proof,
			VerifyingKey:  proofData.VerifyingKey,
			PublicWitness: proofData.PublicWitness,
		},
	}

	// Upload the generated proof
	log.Printf("📤 Uploading proof to API: %s", s.config.APIBaseURL)
	client := api.NewClient(s.config.APIBaseURL)
	client.SetAuthToken(s.config.AuthToken)

	uploadResp, err := client.UploadProof(uploadProofRequest)
	if err != nil {
		log.Printf("❌ Failed to upload proof to API: %v", err)
		s.writeErrorResponse(w, http.StatusInternalServerError, fmt.Sprintf("Failed to upload proof: %v", err))
		return
	}
	log.Printf("✅ Proof uploaded successfully with ID: %s", uploadResp.ID)

	log.Printf("Successfully generated and uploaded proof. Query mode: %s, Proof ID: %s", req.QueryMode, uploadResp.ID)

	// Return success response
	response := QueryResponse{
		ProofID: uploadResp.ID,
		Message: fmt.Sprintf("Proof generated and uploaded successfully for %s query", req.QueryMode),
	}

	json.NewEncoder(w).Encode(response)
}

func (s *Server) writeErrorResponse(w http.ResponseWriter, statusCode int, message string) {
	log.Printf("🔴 Returning error response: %d - %s", statusCode, message)
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(ErrorResponse{Error: message})
}

func (s *Server) Start() error {
	http.HandleFunc("/query", s.handleQuery)
	
	log.Printf("Starting server on port %s", s.port)
	log.Printf("Query endpoint available at: http://localhost:%s/query", s.port)
	
	return http.ListenAndServe(":"+s.port, nil)
}