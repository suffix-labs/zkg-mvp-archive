package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
)

// AuthMiddleware creates a Gin middleware for JWT authentication
func AuthMiddleware(authService service.AuthServiceInterface) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Get the Authorization header
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Authorization header is required",
			})
			return
		}

		// Check if the header has the Bearer prefix
		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Authorization header must be in the format 'Bearer {token}'",
			})
			return
		}

		// Get the token
		tokenString := parts[1]

		// Validate the token
		token, err := authService.ValidateToken(tokenString)
		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Invalid or expired token",
			})
			return
		}

		// Extract claims from the token
		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Failed to extract claims from token",
			})
			return
		}

		// Add user ID and other claims to the context
		c.Set("userID", claims["sub"])
		c.Set("email", claims["email"])
		c.Set("is_admin", claims["is_admin"])
		c.Set("claims", claims)

		c.Next()
	}
}

// RequireAuth is a shorthand for applying auth middleware to a route group
func RequireAuth(router *gin.RouterGroup, authService service.AuthServiceInterface) *gin.RouterGroup {
	router.Use(AuthMiddleware(authService))
	return router
}
