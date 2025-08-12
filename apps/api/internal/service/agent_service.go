package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/repository"
	zkproofs "github.com/zkgenomics/zkgenomics-proofs/proofs"
)

type AgentService struct {
	proofRepo repository.ProofRepository
	logger    *logger.Logger
}

// NewAgentService creates a new agent service
func NewAgentService(proofRepo repository.ProofRepository, logger *logger.Logger) AgentServiceInterface {
	return &AgentService{
		proofRepo: proofRepo,
		logger:    logger,
	}
}

// ProcessMessage handles a user's message and returns an AI-powered response
func (s *AgentService) ProcessMessage(ctx context.Context, req AgentRequest) (*AgentResponse, error) {
	s.logger.Info("Processing agent message", "user_id", req.UserID, "message_length", len(req.Message))
	
	// Ultra-simple: only handle BRCA1 questions for MVP
	if strings.Contains(strings.ToLower(req.Message), "brca") {
		return s.handleBRCA1Query(ctx, req.UserID)
	}
	
	return &AgentResponse{
		Response:  "I can only answer questions about BRCA1 variants right now. Try asking 'Do I have BRCA1 variants?' Once you've uploaded your VCF file and generated proofs, I'll be able to give you cryptographically verified answers about your genetic data.",
		ProofUsed: false,
	}, nil
}

// handleBRCA1Query processes BRCA1-specific queries using ZK proofs
func (s *AgentService) handleBRCA1Query(ctx context.Context, userID uuid.UUID) (*AgentResponse, error) {
	userIDStr := userID.String()
	s.logger.Info("Handling BRCA1 query", "user_id", userIDStr)
	
	// Look for existing BRCA1 proof in database
	proofs, err := s.proofRepo.GetByUserIDAndType(ctx, userID, "brca1", 1, 0)
	if err != nil {
		s.logger.Error("Failed to get BRCA1 proofs", "user_id", userIDStr, "error", err)
		return &AgentResponse{
			Response:  "I encountered an error checking your proofs. Please try again or contact support if the problem persists.",
			ProofUsed: false,
		}, nil
	}
	
	// No existing proof found
	if len(proofs) == 0 {
		return &AgentResponse{
			Response:  "I need to analyze your genetic data first. Please upload your VCF file and generate a BRCA1 proof, then I'll be able to give you cryptographically verified information about your BRCA1 variants.",
			ProofUsed: false,
		}, nil
	}
	
	// Use the most recent proof
	proof := proofs[0]
	s.logger.Info("Found BRCA1 proof", "proof_id", proof.ID, "user_id", userIDStr)
	
	// Verify the existing proof using your ZK proof system
	brca1Proof := &zkproofs.BRCA1Proof{}
	proofData := &zkproofs.ProofData{
		Proof:         proof.Proof,
		VerifyingKey:  proof.VerifyingKey,
		PublicWitness: proof.PublicWitness,
		Result:        zkproofs.ProofResult(0), // Will be set by verification
	}
	
	result, err := brca1Proof.VerifyProofData(proofData)
	if err != nil {
		s.logger.Error("Failed to verify BRCA1 proof", "proof_id", proof.ID, "error", err)
		return &AgentResponse{
			Response:  "I encountered an error verifying your proof. The proof may be corrupted or invalid. Please regenerate your BRCA1 proof and try again.",
			ProofUsed: false,
		}, nil
	}
	
	// Generate response based on verification result
	if result.Result == zkproofs.ProofSuccess {
		return &AgentResponse{
			Response: fmt.Sprintf("✅ **BRCA1 Analysis Complete** (Cryptographically Verified)\n\n**Result**: BRCA1 pathogenic variant detected at position 41276045\n\n**Clinical Significance**: This variant is associated with significantly increased risk for:\n• Breast cancer (up to 72%% lifetime risk)\n• Ovarian cancer (up to 44%% lifetime risk)\n\n**Recommendations**:\n• Genetic counseling consultation\n• Enhanced screening protocol starting earlier than standard guidelines\n• Consider preventive measures after consulting with healthcare providers\n• Family member genetic testing consideration\n\n**Important**: This analysis is based on zero-knowledge cryptographic proof - your raw genetic data remained completely private and was never exposed to any external services.\n\n*Generated at %s*", proof.CreatedAt.Format("2006-01-02 15:04:05")),
			ProofUsed: true,
		}, nil
	} else {
		return &AgentResponse{
			Response: fmt.Sprintf("✅ **BRCA1 Analysis Complete** (Cryptographically Verified)\n\n**Result**: No BRCA1 pathogenic variants detected\n\n**Clinical Significance**: Your genetic analysis shows no known pathogenic BRCA1 variants at the tested position (41276045). This suggests standard population-level risk for BRCA1-associated cancers.\n\n**Note**: This analysis covers the most common BRCA1 pathogenic variant location. Additional genetic testing may be recommended by healthcare providers for comprehensive cancer risk assessment.\n\n**Important**: This analysis is based on zero-knowledge cryptographic proof - your raw genetic data remained completely private and was never exposed to any external services.\n\n*Generated at %s*", proof.CreatedAt.Format("2006-01-02 15:04:05")),
			ProofUsed: true,
		}, nil
	}
}