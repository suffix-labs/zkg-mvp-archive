package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
	"go.uber.org/fx"
)

// AuthController handles authentication operations
type AuthController struct {
	authService service.AuthServiceInterface
}

// AuthControllerParams for fx dependency injection
type AuthControllerParams struct {
	fx.In
	AuthService service.AuthServiceInterface
}

// NewAuthController creates a new auth controller
func NewAuthController(p AuthControllerParams) *AuthController {
	return &AuthController{
		authService: p.AuthService,
	}
}

// RegisterRoutes registers the auth routes to the gin engine
func (c *AuthController) RegisterRoutes(router *gin.Engine) {
	auth := router.Group("/auth")
	{
		auth.POST("/register", c.Register)
		auth.POST("/login", c.Login)
	}
}

// Register handles user registration
func (c *AuthController) Register(ctx *gin.Context) {
	var req service.RegisterRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid registration data: " + err.Error(),
		})
		return
	}

	resp, err := c.authService.Register(ctx, req)
	if err != nil {
		switch err {
		case service.ErrUserExists:
			ctx.JSON(http.StatusConflict, gin.H{
				"error": "User with this email already exists",
			})
		case service.ErrBadRequest:
			ctx.JSON(http.StatusBadRequest, gin.H{
				"error": err.Error(),
			})
		default:
			ctx.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to register user",
			})
		}
		return
	}

	ctx.JSON(http.StatusCreated, resp)
}

// Login handles user login
func (c *AuthController) Login(ctx *gin.Context) {
	var req service.LoginRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid login data: " + err.Error(),
		})
		return
	}

	resp, err := c.authService.Login(ctx, req)
	if err != nil {
		switch err {
		case service.ErrInvalidCredentials:
			ctx.JSON(http.StatusUnauthorized, gin.H{
				"error": "Invalid email or password",
			})
		default:
			ctx.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to authenticate user",
			})
		}
		return
	}

	ctx.JSON(http.StatusOK, resp)
}
