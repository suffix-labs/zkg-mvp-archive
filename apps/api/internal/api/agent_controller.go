package api

import (
	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"github.com/zkgenomics/zkgenomics-api/internal/response"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
)

type AgentController struct {
	agentService service.AgentServiceInterface
}

// NewAgentController creates a new agent controller
func NewAgentController(agentService service.AgentServiceInterface) *AgentController {
	return &AgentController{
		agentService: agentService,
	}
}

// RegisterRoutes registers agent endpoints
func (c *AgentController) RegisterRoutes(r *gin.Engine) {
	agentGroup := r.Group("/api/agent")
	{
		agentGroup.POST("/chat", c.Chat)
	}
}

// Chat handles user messages and returns AI agent responses
// @Summary Send message to AI agent
// @Description Process a user message and return an AI-powered response with ZK proof verification
// @Tags agent
// @Accept json
// @Produce json
// @Param request body models.ChatRequest true "Chat request"
// @Success 200 {object} models.ChatResponse
// @Failure 400 {object} response.ErrorResponse
// @Failure 500 {object} response.ErrorResponse
// @Router /api/agent/chat [post]
func (c *AgentController) Chat(ctx *gin.Context) {
	var req models.ChatRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		response.BadRequest(ctx, "Invalid request format: "+err.Error())
		return
	}

	// Convert models.ChatRequest to service.AgentRequest
	agentReq := service.AgentRequest{
		Message: req.Message,
		UserID:  req.UserID,
	}

	// Process the message through the agent service
	resp, err := c.agentService.ProcessMessage(ctx.Request.Context(), agentReq)
	if err != nil {
		response.InternalError(ctx, "Failed to process message: "+err.Error())
		return
	}

	// Convert service.AgentResponse to models.ChatResponse
	chatResp := models.ChatResponse{
		Response:  resp.Response,
		ProofUsed: resp.ProofUsed,
	}

	response.Success(ctx, "Message processed successfully", chatResp)
}
