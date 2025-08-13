package service

import (
	"context"
	"strings"

	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/config"
	"github.com/zkgenomics/zkgenomics-api/internal/errors"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/repository"
	zkproofs "github.com/zkgenomics/zkgenomics-proofs/proofs"
)

type AgentService struct {
	proofRepo repository.ProofRepository
	logger    *logger.Logger
	doClient  *DigitalOceanAgentClient
	config    *config.DigitalOceanConfig
}

// NewAgentService creates a new agent service
func NewAgentService(proofRepo repository.ProofRepository, logger *logger.Logger, cfg *config.Config) AgentServiceInterface {
	var doClient *DigitalOceanAgentClient

	// Initialize DO client if configured
	if cfg.DigitalOcean.IsConfigured() {
		doClient = NewDigitalOceanClient(
			cfg.DigitalOcean.AgentAccessKey,
			cfg.DigitalOcean.AgentEndpoint,
			logger,
		)
		logger.Info("Digital Ocean agent client initialized", "agent_endpoint", cfg.DigitalOcean.AgentEndpoint)
	} else {
		logger.Info("Digital Ocean agent client not configured")
	}

	return &AgentService{
		proofRepo: proofRepo,
		logger:    logger,
		doClient:  doClient,
		config:    &cfg.DigitalOcean,
	}
}

// ProcessMessage handles a user's message and returns an AI-powered response
func (s *AgentService) ProcessMessage(ctx context.Context, req AgentRequest) (*AgentResponse, error) {
	s.logger.Info("Processing agent message", "user_id", req.UserID, "message_length", len(req.Message))

	if s.doClient == nil {
		s.logger.Error("Digital Ocean agent not configured")
		return nil, errors.ErrAgentNotConfigured
	}

	// Check if this is a BRCA1 query for ZK proof processing
	if strings.Contains(strings.ToLower(req.Message), "brca") {
		return s.handleBRCA1QueryWithDO(ctx, req.UserID, req.Message)
	}

	// Use Digital Ocean agent for general queries
	return s.handleWithDigitalOcean(ctx, req.Message, nil)
}

// handleBRCA1QueryWithDO processes BRCA1-specific queries with Digital Ocean agent enhancement
func (s *AgentService) handleBRCA1QueryWithDO(ctx context.Context, userID uuid.UUID, message string) (*AgentResponse, error) {
	userIDStr := userID.String()
	s.logger.Info("Handling BRCA1 query with DO enhancement", "user_id", userIDStr)

	// First, get ZK proof verification results
	proofs, err := s.proofRepo.GetByUserIDAndType(ctx, userID, "brca1", 1, 0)
	if err != nil {
		s.logger.Error("Failed to get BRCA1 proofs", "user_id", userIDStr, "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeDatabaseError, "failed to retrieve ZK proof data")
	}

	// Prepare context for Digital Ocean agent
	context := map[string]interface{}{
		"user_id":            userIDStr,
		"query_type":         "brca1_analysis",
		"zk_proof_available": len(proofs) > 0,
	}

	if len(proofs) == 0 {
		context["proof_status"] = "no_proof_found"
		context["message"] = "User needs to upload VCF file and generate BRCA1 proof"
		return s.handleWithDigitalOcean(ctx, message, context)
	}

	// Verify the existing proof
	proof := proofs[0]
	s.logger.Info("Found BRCA1 proof", "proof_id", proof.ID, "user_id", userIDStr)

	brca1Proof := &zkproofs.BRCA1Proof{}
	proofData := &zkproofs.ProofData{
		Proof:         proof.Proof,
		VerifyingKey:  proof.VerifyingKey,
		PublicWitness: proof.PublicWitness,
		Result:        zkproofs.ProofResult(0),
	}

	result, err := brca1Proof.VerifyProofData(proofData)
	if err != nil {
		s.logger.Error("Failed to verify BRCA1 proof", "proof_id", proof.ID, "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeProofVerificationFailed, "ZK proof verification failed")
	}

	// Add verified proof results to context
	context["proof_status"] = "verified"
	context["proof_result"] = result.Result == zkproofs.ProofSuccess
	context["proof_timestamp"] = proof.CreatedAt.Format("2006-01-02 15:04:05")
	context["variant_detected"] = result.Result == zkproofs.ProofSuccess

	// Use Digital Ocean agent with rich ZK proof context
	response, err := s.handleWithDigitalOcean(ctx, message, context)
	if err != nil {
		s.logger.Error("Digital Ocean agent failed", "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeAgentError, "failed to get response from Digital Ocean agent")
	}

	response.ProofUsed = true // Mark that ZK proof was used
	return response, nil
}

// handleWithDigitalOcean processes messages using the Digital Ocean agent
func (s *AgentService) handleWithDigitalOcean(ctx context.Context, message string, contextData map[string]interface{}) (*AgentResponse, error) {
	s.logger.Info("Processing message with Digital Ocean agent", "message_length", len(message))

	// Add system context for the agent
	if contextData == nil {
		contextData = make(map[string]interface{})
	}

	contextData["system"] = "ZKGenomics platform"
	contextData["capabilities"] = []string{"genetic analysis", "BRCA1 variants", "zero-knowledge proofs", "privacy-preserving genomics"}
	contextData["instructions"] = "You are a specialized AI assistant for ZKGenomics, focused on genetic analysis and privacy-preserving genomic insights. Always emphasize the cryptographic verification and privacy aspects when ZK proofs are involved."

	response, err := s.doClient.SendMessage(ctx, message, contextData)
	if err != nil {
		s.logger.Error("Digital Ocean agent request failed", "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeAgentError, "Digital Ocean agent request failed")
	}

	return &AgentResponse{
		Response:  response.Choices[0].Message.Content,
		ProofUsed: contextData["zk_proof_available"] == true && contextData["proof_status"] == "verified",
	}, nil
}
