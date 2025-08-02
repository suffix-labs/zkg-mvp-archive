package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
	"go.uber.org/fx"
)

// BetaController handles beta signup operations
type BetaController struct {
	betaService service.BetaServiceInterface
}

// BetaControllerParams for fx dependency injection
type BetaControllerParams struct {
	fx.In
	BetaService service.BetaServiceInterface
}

// NewBetaController creates a new beta controller
func NewBetaController(p BetaControllerParams) *BetaController {
	return &BetaController{
		betaService: p.BetaService,
	}
}

// RegisterRoutes registers the beta routes to the gin engine
func (c *BetaController) RegisterRoutes(router *gin.Engine) {
	api := router.Group("/api")
	{
		beta := api.Group("/beta")
		{
			beta.POST("/signup", c.SignUp)
		}
	}
}

// SignUp handles beta signup requests
func (c *BetaController) SignUp(ctx *gin.Context) {
	var req service.BetaSignupRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid signup data: " + err.Error(),
		})
		return
	}

	resp, err := c.betaService.SignUp(ctx, req)
	if err != nil {
		switch err {
		case service.ErrBetaSignupExists:
			ctx.JSON(http.StatusConflict, gin.H{
				"error": "Email already registered for beta",
			})
		case service.ErrBadRequest:
			ctx.JSON(http.StatusBadRequest, gin.H{
				"error": err.Error(),
			})
		default:
			ctx.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to process beta signup",
			})
		}
		return
	}

	ctx.JSON(http.StatusCreated, resp)
}
