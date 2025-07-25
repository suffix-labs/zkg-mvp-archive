package middleware

import (
	"time"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
)

// Logger returns a Gin middleware for logging HTTP requests using slog
func Logger(log *logger.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Start timer
		start := time.Now()
		path := c.Request.URL.Path
		raw := c.Request.URL.RawQuery

		// Set logger in context
		c.Request = c.Request.WithContext(log.WithContext(c.Request.Context()))

		// Process request
		c.Next()

		// Calculate response time
		latency := time.Since(start)

		// Get log context from the request
		reqLogger := logger.FromContext(c.Request.Context())

		// Log request details
		reqLogger.Info("HTTP Request",
			"status", c.Writer.Status(),
			"method", c.Request.Method,
			"path", path,
			"query", raw,
			"ip", c.ClientIP(),
			"user-agent", c.Request.UserAgent(),
			"latency", latency.String(),
			"errors", c.Errors.String(),
		)
	}
}
