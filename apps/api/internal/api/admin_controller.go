package api

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/middleware"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
	"go.uber.org/fx"
)

// AdminController handles admin operations
type AdminController struct {
	betaService service.BetaServiceInterface
	authService service.AuthServiceInterface
}

// AdminControllerParams for fx dependency injection
type AdminControllerParams struct {
	fx.In
	BetaService service.BetaServiceInterface
	AuthService service.AuthServiceInterface
}

// NewAdminController creates a new admin controller
func NewAdminController(p AdminControllerParams) *AdminController {
	return &AdminController{
		betaService: p.BetaService,
		authService: p.AuthService,
	}
}

// RegisterRoutes registers the admin routes to the gin engine
func (c *AdminController) RegisterRoutes(router *gin.Engine) {
	api := router.Group("/api")
	{
		admin := api.Group("/admin")

		// Apply auth middleware and admin middleware
		protected := middleware.RequireAuth(admin, c.authService)
		protected.Use(c.adminMiddleware())

		// Beta signup management
		beta := protected.Group("/beta-signups")
		{
			beta.GET("", c.GetBetaSignups)
			beta.GET("/stats", c.GetBetaSignupStats)
			beta.GET("/export", c.ExportBetaSignups)
			beta.DELETE("/:id", c.DeleteBetaSignup)
		}
	}
}

// adminMiddleware checks if the user has admin privileges
func (c *AdminController) adminMiddleware() gin.HandlerFunc {
	return func(ctx *gin.Context) {
		// Get admin status from auth middleware context
		isAdminInterface, exists := ctx.Get("is_admin")
		if !exists {
			ctx.JSON(http.StatusUnauthorized, gin.H{
				"error": "Authentication required",
			})
			ctx.Abort()
			return
		}

		isAdmin, ok := isAdminInterface.(bool)
		if !ok || !isAdmin {
			ctx.JSON(http.StatusForbidden, gin.H{
				"error": "Admin access required",
			})
			ctx.Abort()
			return
		}

		ctx.Next()
	}
}

// GetBetaSignups handles retrieving beta signups with filtering
func (c *AdminController) GetBetaSignups(ctx *gin.Context) {
	// Parse query parameters
	filter := service.BetaSignupFilter{}

	if email := ctx.Query("email"); email != "" {
		filter.Email = &email
	}
	if interest := ctx.Query("interest"); interest != "" {
		filter.Interest = &interest
	}
	if organization := ctx.Query("organization"); organization != "" {
		filter.Organization = &organization
	}
	if newsletter := ctx.Query("newsletter"); newsletter != "" {
		if newsletterBool, err := strconv.ParseBool(newsletter); err == nil {
			filter.Newsletter = &newsletterBool
		}
	}
	if startDate := ctx.Query("start_date"); startDate != "" {
		filter.StartDate = &startDate
	}
	if endDate := ctx.Query("end_date"); endDate != "" {
		filter.EndDate = &endDate
	}

	// Parse pagination
	if limitStr := ctx.Query("limit"); limitStr != "" {
		if limit, err := strconv.Atoi(limitStr); err == nil && limit > 0 {
			filter.Limit = limit
		} else {
			filter.Limit = 50 // Default limit
		}
	} else {
		filter.Limit = 50 // Default limit
	}

	if offsetStr := ctx.Query("offset"); offsetStr != "" {
		if offset, err := strconv.Atoi(offsetStr); err == nil && offset >= 0 {
			filter.Offset = offset
		}
	}

	// Get signups
	signups, total, err := c.betaService.GetBetaSignups(ctx, filter)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to retrieve beta signups",
		})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"data":   signups,
		"total":  total,
		"limit":  filter.Limit,
		"offset": filter.Offset,
	})
}

// GetBetaSignupStats handles retrieving beta signup statistics
func (c *AdminController) GetBetaSignupStats(ctx *gin.Context) {
	stats, err := c.betaService.GetBetaSignupStats(ctx)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to retrieve beta signup statistics",
		})
		return
	}

	ctx.JSON(http.StatusOK, stats)
}

// ExportBetaSignups handles exporting beta signups
func (c *AdminController) ExportBetaSignups(ctx *gin.Context) {
	// Parse query parameters for filtering
	filter := service.BetaSignupFilter{}

	if email := ctx.Query("email"); email != "" {
		filter.Email = &email
	}
	if interest := ctx.Query("interest"); interest != "" {
		filter.Interest = &interest
	}
	if organization := ctx.Query("organization"); organization != "" {
		filter.Organization = &organization
	}
	if newsletter := ctx.Query("newsletter"); newsletter != "" {
		if newsletterBool, err := strconv.ParseBool(newsletter); err == nil {
			filter.Newsletter = &newsletterBool
		}
	}
	if startDate := ctx.Query("start_date"); startDate != "" {
		filter.StartDate = &startDate
	}
	if endDate := ctx.Query("end_date"); endDate != "" {
		filter.EndDate = &endDate
	}

	// Get format (default to CSV)
	format := ctx.Query("format")
	if format == "" {
		format = "csv"
	}

	// Export data
	data, err := c.betaService.ExportBetaSignups(ctx, filter, format)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to export beta signups: " + err.Error(),
		})
		return
	}

	// Set appropriate headers
	var contentType, filename string
	switch strings.ToLower(format) {
	case "csv":
		contentType = "text/csv"
		filename = "beta_signups.csv"
	case "json":
		contentType = "application/json"
		filename = "beta_signups.json"
	default:
		ctx.JSON(http.StatusBadRequest, gin.H{
			"error": "Unsupported format. Use 'csv' or 'json'",
		})
		return
	}

	ctx.Header("Content-Type", contentType)
	ctx.Header("Content-Disposition", "attachment; filename="+filename)
	ctx.Data(http.StatusOK, contentType, data)
}

// DeleteBetaSignup handles deleting a beta signup by ID
func (c *AdminController) DeleteBetaSignup(ctx *gin.Context) {
	signupID := ctx.Param("id")
	if signupID == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"error": "Signup ID is required",
		})
		return
	}

	// Delete the signup
	err := c.betaService.DeleteBetaSignup(ctx, signupID)
	if err != nil {
		if strings.Contains(err.Error(), "not found") {
			ctx.JSON(http.StatusNotFound, gin.H{
				"error": "Beta signup not found",
			})
			return
		}

		ctx.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to delete beta signup",
		})
		return
	}

	// Return success with no content
	ctx.Status(http.StatusNoContent)
}
