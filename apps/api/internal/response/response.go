package response

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/errors"
)

// APIResponse represents a standardized API response
type APIResponse struct {
	Success bool        `json:"success"`
	Message string      `json:"message,omitempty"`
	Data    interface{} `json:"data,omitempty"`
	Error   *ErrorInfo  `json:"error,omitempty"`
}

// ErrorInfo represents error information in API responses
type ErrorInfo struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Details string `json:"details,omitempty"`
	Field   string `json:"field,omitempty"`
}

// PaginatedResponse represents a paginated API response
type PaginatedResponse struct {
	Success    bool        `json:"success"`
	Message    string      `json:"message,omitempty"`
	Data       interface{} `json:"data"`
	Pagination Pagination  `json:"pagination"`
	Error      *ErrorInfo  `json:"error,omitempty"`
}

// Pagination represents pagination metadata
type Pagination struct {
	Page       int  `json:"page"`
	Limit      int  `json:"limit"`
	Total      int  `json:"total"`
	TotalPages int  `json:"total_pages"`
	HasNext    bool `json:"has_next"`
	HasPrev    bool `json:"has_prev"`
}

// Success sends a successful API response
func Success(ctx *gin.Context, message string, data interface{}) {
	ctx.JSON(http.StatusOK, APIResponse{
		Success: true,
		Message: message,
		Data:    data,
	})
}

// SuccessWithStatus sends a successful API response with custom status code
func SuccessWithStatus(ctx *gin.Context, status int, message string, data interface{}) {
	ctx.JSON(status, APIResponse{
		Success: true,
		Message: message,
		Data:    data,
	})
}

// Created sends a 201 Created response
func Created(ctx *gin.Context, message string, data interface{}) {
	ctx.JSON(http.StatusCreated, APIResponse{
		Success: true,
		Message: message,
		Data:    data,
	})
}

// NoContent sends a 204 No Content response
func NoContent(ctx *gin.Context) {
	ctx.Status(http.StatusNoContent)
}

// Error sends an error response
func Error(ctx *gin.Context, err error) {
	// Check if it's an APIError
	if apiErr := errors.GetAPIError(err); apiErr != nil {
		ctx.JSON(apiErr.HTTPStatusCode(), APIResponse{
			Success: false,
			Error: &ErrorInfo{
				Code:    string(apiErr.Code),
				Message: apiErr.Message,
				Details: apiErr.Details,
				Field:   apiErr.Field,
			},
		})
		return
	}

	// Default to internal server error for unknown errors
	ctx.JSON(http.StatusInternalServerError, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeInternalError),
			Message: "An internal error occurred",
			Details: err.Error(),
		},
	})
}

// ErrorWithStatus sends an error response with custom status code
func ErrorWithStatus(ctx *gin.Context, status int, code errors.ErrorCode, message string) {
	ctx.JSON(status, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(code),
			Message: message,
		},
	})
}

// ValidationError sends a validation error response
func ValidationError(ctx *gin.Context, field, message string) {
	ctx.JSON(http.StatusBadRequest, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeInvalidInput),
			Message: message,
			Field:   field,
		},
	})
}

// BadRequest sends a 400 Bad Request response
func BadRequest(ctx *gin.Context, message string) {
	ctx.JSON(http.StatusBadRequest, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeInvalidInput),
			Message: message,
		},
	})
}

// Unauthorized sends a 401 Unauthorized response
func Unauthorized(ctx *gin.Context, message string) {
	ctx.JSON(http.StatusUnauthorized, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeUnauthorized),
			Message: message,
		},
	})
}

// Forbidden sends a 403 Forbidden response
func Forbidden(ctx *gin.Context, message string) {
	ctx.JSON(http.StatusForbidden, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeForbidden),
			Message: message,
		},
	})
}

// NotFound sends a 404 Not Found response
func NotFound(ctx *gin.Context, message string) {
	ctx.JSON(http.StatusNotFound, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeNotFound),
			Message: message,
		},
	})
}

// Conflict sends a 409 Conflict response
func Conflict(ctx *gin.Context, message string) {
	ctx.JSON(http.StatusConflict, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeDuplicateEntry),
			Message: message,
		},
	})
}

// InternalError sends a 500 Internal Server Error response
func InternalError(ctx *gin.Context, message string) {
	ctx.JSON(http.StatusInternalServerError, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeInternalError),
			Message: message,
		},
	})
}

// ServiceUnavailable sends a 503 Service Unavailable response
func ServiceUnavailable(ctx *gin.Context, message string) {
	ctx.JSON(http.StatusServiceUnavailable, APIResponse{
		Success: false,
		Error: &ErrorInfo{
			Code:    string(errors.ErrCodeServiceUnavailable),
			Message: message,
		},
	})
}

// Paginated sends a paginated response
func Paginated(ctx *gin.Context, message string, data interface{}, pagination Pagination) {
	ctx.JSON(http.StatusOK, PaginatedResponse{
		Success:    true,
		Message:    message,
		Data:       data,
		Pagination: pagination,
	})
}

// CalculatePagination calculates pagination metadata
func CalculatePagination(page, limit, total int) Pagination {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}

	totalPages := (total + limit - 1) / limit // Ceiling division
	if totalPages < 1 {
		totalPages = 1
	}

	return Pagination{
		Page:       page,
		Limit:      limit,
		Total:      total,
		TotalPages: totalPages,
		HasNext:    page < totalPages,
		HasPrev:    page > 1,
	}
}

// DefaultPaginationLimits defines default pagination limits
const (
	DefaultPageSize = 20
	MaxPageSize     = 100
	MinPageSize     = 1
)

// ValidatePaginationParams validates and normalizes pagination parameters
func ValidatePaginationParams(page, limit int) (int, int) {
	if page < 1 {
		page = 1
	}

	if limit < MinPageSize {
		limit = DefaultPageSize
	} else if limit > MaxPageSize {
		limit = MaxPageSize
	}

	return page, limit
}

// HealthResponse represents a health check response
type HealthResponse struct {
	Status    string                 `json:"status"`
	Timestamp string                 `json:"timestamp"`
	Version   string                 `json:"version,omitempty"`
	Services  map[string]interface{} `json:"services,omitempty"`
}

// Health sends a health check response
func Health(ctx *gin.Context, status string, services map[string]interface{}) {
	ctx.JSON(http.StatusOK, HealthResponse{
		Status:   status,
		Services: services,
	})
}
