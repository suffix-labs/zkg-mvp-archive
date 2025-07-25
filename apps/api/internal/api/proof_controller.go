package api

import (
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/errors"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/middleware"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"github.com/zkgenomics/zkgenomics-api/internal/response"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
	"github.com/zkgenomics/zkgenomics-api/internal/validation"
	"github.com/zkgenomics/zkgenomics-proofs/proofs"
	"go.uber.org/fx"
)

// ProofController handles proof-related operations
type ProofController struct {
	authService  service.AuthServiceInterface
	proofService service.ProofServiceInterface
	log          *logger.Logger
}

// ProofControllerParams for fx dependency injection
type ProofControllerParams struct {
	fx.In
	AuthService  service.AuthServiceInterface
	ProofService service.ProofServiceInterface
	Log          *logger.Logger
}

// NewProofController creates a new proof controller
func NewProofController(p ProofControllerParams) *ProofController {
	return &ProofController{
		authService:  p.AuthService,
		proofService: p.ProofService,
		log:          p.Log,
	}
}

// RegisterRoutes registers the proof routes to the gin engine
func (c *ProofController) RegisterRoutes(router *gin.Engine) {
	// Create a protected group with auth middleware
	proof := router.Group("/proof")
	protected := middleware.RequireAuth(proof, c.authService)

	// Protected routes
	protected.POST("/upload", c.Upload)
	protected.POST("/verify", c.Verify)
	protected.GET("/proofs", c.GetUserProofs)
	protected.GET("/proof/:id", c.GetProofByID)
	protected.DELETE("/proof/:id", c.DeleteProof)
}


// ProofUploadRequest represents the request structure for proof uploads
type ProofUploadRequest struct {
	ProofType string    `json:"proof_type" binding:"required"`
	QueryID   *string   `json:"query_id,omitempty"`
	ProofData ProofData `json:"proof_data" binding:"required"`
}

// ProofData represents the proof data structure
type ProofData struct {
	Proof         []byte `json:"proof" binding:"required"`
	VerifyingKey  []byte `json:"verifying_key" binding:"required"`
	PublicWitness []byte `json:"public_witness" binding:"required"`
}

// Upload handles uploading a ZK proof for storage
func (c *ProofController) Upload(ctx *gin.Context) {
	c.log.Info("Received proof upload request")
	
	var req ProofUploadRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		c.log.Error("Failed to bind JSON", "error", err)
		response.Error(ctx, errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid request format"))
		return
	}
	
	c.log.Info("Parsed upload request", "proofType", req.ProofType, 
		"queryID", req.QueryID,
		"proofSize", len(req.ProofData.Proof), 
		"vkSize", len(req.ProofData.VerifyingKey), 
		"witnessSize", len(req.ProofData.PublicWitness))

	// Get user ID from context (set by auth middleware)
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		response.Unauthorized(ctx, "Authentication required")
		return
	}
	
	// Convert to proofs.ProofData format
	proofData := &proofs.ProofData{
		Proof:         req.ProofData.Proof,
		VerifyingKey:  req.ProofData.VerifyingKey,
		PublicWitness: req.ProofData.PublicWitness,
	}

	c.log.Info("Storing proof in database", "userID", userID, "proofType", req.ProofType, "queryID", req.QueryID)
	if err := c.proofService.StoreProofWithQueryID(ctx, userID.(string), req.ProofType, proofData, req.QueryID); err != nil {
		c.log.Error("Failed to store proof", "error", err, "userID", userID, "proofType", req.ProofType)
		response.Error(ctx, err)
		return
	}

	c.log.Info("Proof stored successfully", "userID", userID, "proofType", req.ProofType, "queryID", req.QueryID)
	response.Success(ctx, "Proof stored successfully", map[string]interface{}{
		"id": "proof-uploaded",
	})
}

// Verify handles verifying ZK proofs by proof ID
func (c *ProofController) Verify(ctx *gin.Context) {
	var req validation.ProofVerificationRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		c.log.Error("Failed to bind JSON", "error", err)
		response.Error(ctx, errors.Wrap(err, errors.ErrCodeInvalidInput, "invalid request format"))
		return
	}

	// Validate request
	if err := req.Validate(); err != nil {
		c.log.Error("Request validation failed", "error", err)
		response.Error(ctx, err)
		return
	}

	// Get user ID from context for ownership validation
	userID, exists := ctx.Get("userID")
	if !exists {
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	// Validate proof ownership
	if err := c.proofService.ValidateProofOwnership(ctx, userID.(string), req.ProofID); err != nil {
		c.log.Error("Proof ownership validation failed", "error", err, "proofID", req.ProofID, "userID", userID)
		response.Error(ctx, err)
		return
	}

	// Get proof from database by ID
	proof, err := c.proofService.GetProofByID(ctx, req.ProofID)
	if err != nil {
		c.log.Error("Failed to get proof by ID", "error", err, "proofID", req.ProofID)
		response.Error(ctx, err)
		return
	}

	// Verify the proof
	if err := c.proofService.VerifyProof(ctx, proof); err != nil {
		c.log.Error("Failed to verify proof", "error", err, "proofID", req.ProofID)
		response.Error(ctx, err)
		return
	}

	c.log.Info("Proof verified successfully", "proofID", req.ProofID, "userID", userID)
	response.Success(ctx, "Proof verified successfully", map[string]interface{}{
		"proof_id": req.ProofID,
		"verified": true,
	})
}

// GetUserProofs handles retrieving all proofs for the authenticated user
func (c *ProofController) GetUserProofs(ctx *gin.Context) {
	// Get user ID from context (set by auth middleware)
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	// Parse pagination parameters
	page, limit := c.parsePaginationParams(ctx)
	offset := (page - 1) * limit

	// Get proof type filter if provided
	proofType := ctx.Query("proof_type")

	var proofs []models.Proof
	var total int
	var err error

	if proofType != "" {
		// Validate proof type
		if err := validation.ValidateProofType(proofType); err != nil {
			response.Error(ctx, err)
			return
		}
		proofs, total, err = c.proofService.GetProofsByUserIDAndType(ctx, userID.(string), proofType, limit, offset)
	} else {
		proofs, total, err = c.proofService.GetProofsByUserID(ctx, userID.(string), limit, offset)
	}

	if err != nil {
		c.log.Error("Failed to get user proofs", "error", err, "userID", userID)
		response.Error(ctx, err)
		return
	}

	c.log.Info("Retrieved user proofs successfully", "userID", userID, "count", len(proofs), "total", total)
	
	pagination := response.CalculatePagination(page, limit, total)
	response.Paginated(ctx, "Proofs retrieved successfully", map[string]interface{}{
		"proofs": proofs,
	}, pagination)
}

// GetProofByID handles retrieving a specific proof by ID
func (c *ProofController) GetProofByID(ctx *gin.Context) {
	proofID := ctx.Param("id")
	if proofID == "" {
		response.BadRequest(ctx, "Proof ID is required")
		return
	}

	// Validate proof ID format
	if err := validation.ValidateUUID("proof_id", proofID); err != nil {
		response.Error(ctx, err)
		return
	}

	// Get user ID from context for ownership validation
	userID, exists := ctx.Get("userID")
	if !exists {
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	// Validate proof ownership
	if err := c.proofService.ValidateProofOwnership(ctx, userID.(string), proofID); err != nil {
		c.log.Error("Proof ownership validation failed", "error", err, "proofID", proofID, "userID", userID)
		response.Error(ctx, err)
		return
	}

	// Get proof from database
	proof, err := c.proofService.GetProofByID(ctx, proofID)
	if err != nil {
		c.log.Error("Failed to get proof by ID", "error", err, "proofID", proofID)
		response.Error(ctx, err)
		return
	}

	c.log.Info("Retrieved proof by ID", "proofID", proofID, "userID", userID)
	response.Success(ctx, "Proof retrieved successfully", proof)
}

// DeleteProof handles deleting a proof by ID
func (c *ProofController) DeleteProof(ctx *gin.Context) {
	proofID := ctx.Param("id")
	if proofID == "" {
		response.BadRequest(ctx, "Proof ID is required")
		return
	}

	// Validate proof ID format
	if err := validation.ValidateUUID("proof_id", proofID); err != nil {
		response.Error(ctx, err)
		return
	}

	// Get user ID from context
	userID, exists := ctx.Get("userID")
	if !exists {
		response.Unauthorized(ctx, "Authentication required")
		return
	}

	// Delete proof (ownership validation is done in service)
	if err := c.proofService.DeleteProof(ctx, userID.(string), proofID); err != nil {
		c.log.Error("Failed to delete proof", "error", err, "proofID", proofID, "userID", userID)
		response.Error(ctx, err)
		return
	}

	c.log.Info("Proof deleted successfully", "proofID", proofID, "userID", userID)
	response.Success(ctx, "Proof deleted successfully", nil)
}

// Helper methods

// parsePaginationParams parses and validates pagination parameters from query string
func (c *ProofController) parsePaginationParams(ctx *gin.Context) (page, limit int) {
	page = 1
	limit = 20 // default

	if pageStr := ctx.Query("page"); pageStr != "" {
		if p, err := strconv.Atoi(pageStr); err == nil && p > 0 {
			page = p
		}
	}

	if limitStr := ctx.Query("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 && l <= 100 {
			limit = l
		}
	}

	return page, limit
}
