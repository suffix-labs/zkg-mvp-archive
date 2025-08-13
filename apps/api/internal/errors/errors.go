package errors

import (
	"errors"
	"fmt"
	"net/http"
)

// ErrorCode represents standardized error codes
type ErrorCode string

const (
	// Validation errors
	ErrCodeInvalidInput     ErrorCode = "INVALID_INPUT"
	ErrCodeMissingField     ErrorCode = "MISSING_FIELD"
	ErrCodeInvalidFormat    ErrorCode = "INVALID_FORMAT"
	ErrCodeInvalidProofType ErrorCode = "INVALID_PROOF_TYPE"

	// Authentication/Authorization errors
	ErrCodeUnauthorized ErrorCode = "UNAUTHORIZED"
	ErrCodeForbidden    ErrorCode = "FORBIDDEN"
	ErrCodeInvalidToken ErrorCode = "INVALID_TOKEN"
	ErrCodeTokenExpired ErrorCode = "TOKEN_EXPIRED"

	// Database errors
	ErrCodeDatabaseError       ErrorCode = "DATABASE_ERROR"
	ErrCodeNotFound            ErrorCode = "NOT_FOUND"
	ErrCodeDuplicateEntry      ErrorCode = "DUPLICATE_ENTRY"
	ErrCodeConstraintViolation ErrorCode = "CONSTRAINT_VIOLATION"

	// Business logic errors
	ErrCodeProofVerificationFailed ErrorCode = "PROOF_VERIFICATION_FAILED"
	ErrCodeProofGenerationFailed   ErrorCode = "PROOF_GENERATION_FAILED"
	ErrCodeInvalidProofData        ErrorCode = "INVALID_PROOF_DATA"

	// System errors
	ErrCodeInternalError      ErrorCode = "INTERNAL_ERROR"
	ErrCodeServiceUnavailable ErrorCode = "SERVICE_UNAVAILABLE"
	ErrCodeTimeout            ErrorCode = "TIMEOUT"

	// Agent errors
	ErrCodeAgentNotConfigured ErrorCode = "AGENT_NOT_CONFIGURED"
	ErrCodeAgentError         ErrorCode = "AGENT_ERROR"
)

// APIError represents a structured API error
type APIError struct {
	Code       ErrorCode `json:"code"`
	Message    string    `json:"message"`
	Details    string    `json:"details,omitempty"`
	Field      string    `json:"field,omitempty"`
	StatusCode int       `json:"-"`
	Err        error     `json:"-"`
}

// Error implements the error interface
func (e *APIError) Error() string {
	if e.Err != nil {
		return fmt.Sprintf("%s: %s: %v", e.Code, e.Message, e.Err)
	}
	return fmt.Sprintf("%s: %s", e.Code, e.Message)
}

// Unwrap returns the underlying error
func (e *APIError) Unwrap() error {
	return e.Err
}

// HTTPStatusCode returns the appropriate HTTP status code
func (e *APIError) HTTPStatusCode() int {
	if e.StatusCode != 0 {
		return e.StatusCode
	}
	return errorCodeToHTTPStatus(e.Code)
}

// New creates a new APIError
func New(code ErrorCode, message string) *APIError {
	return &APIError{
		Code:       code,
		Message:    message,
		StatusCode: errorCodeToHTTPStatus(code),
	}
}

// Newf creates a new APIError with formatted message
func Newf(code ErrorCode, format string, args ...interface{}) *APIError {
	return &APIError{
		Code:       code,
		Message:    fmt.Sprintf(format, args...),
		StatusCode: errorCodeToHTTPStatus(code),
	}
}

// Wrap wraps an existing error with APIError context
func Wrap(err error, code ErrorCode, message string) *APIError {
	return &APIError{
		Code:       code,
		Message:    message,
		Err:        err,
		StatusCode: errorCodeToHTTPStatus(code),
	}
}

// Wrapf wraps an existing error with formatted message
func Wrapf(err error, code ErrorCode, format string, args ...interface{}) *APIError {
	return &APIError{
		Code:       code,
		Message:    fmt.Sprintf(format, args...),
		Err:        err,
		StatusCode: errorCodeToHTTPStatus(code),
	}
}

// WithField adds a field name to the error (useful for validation errors)
func (e *APIError) WithField(field string) *APIError {
	e.Field = field
	return e
}

// WithDetails adds additional details to the error
func (e *APIError) WithDetails(details string) *APIError {
	e.Details = details
	return e
}

// WithStatusCode overrides the default status code
func (e *APIError) WithStatusCode(code int) *APIError {
	e.StatusCode = code
	return e
}

// IsAPIError checks if an error is an APIError
func IsAPIError(err error) bool {
	var apiErr *APIError
	return errors.As(err, &apiErr)
}

// GetAPIError extracts an APIError from an error chain
func GetAPIError(err error) *APIError {
	var apiErr *APIError
	if errors.As(err, &apiErr) {
		return apiErr
	}
	return nil
}

// errorCodeToHTTPStatus maps error codes to HTTP status codes
func errorCodeToHTTPStatus(code ErrorCode) int {
	switch code {
	case ErrCodeInvalidInput, ErrCodeMissingField, ErrCodeInvalidFormat, ErrCodeInvalidProofType, ErrCodeInvalidProofData:
		return http.StatusBadRequest
	case ErrCodeUnauthorized, ErrCodeInvalidToken, ErrCodeTokenExpired:
		return http.StatusUnauthorized
	case ErrCodeForbidden:
		return http.StatusForbidden
	case ErrCodeNotFound:
		return http.StatusNotFound
	case ErrCodeDuplicateEntry:
		return http.StatusConflict
	case ErrCodeConstraintViolation:
		return http.StatusUnprocessableEntity
	case ErrCodeProofVerificationFailed, ErrCodeProofGenerationFailed:
		return http.StatusBadRequest
	case ErrCodeTimeout:
		return http.StatusRequestTimeout
	case ErrCodeServiceUnavailable, ErrCodeAgentNotConfigured:
		return http.StatusServiceUnavailable
	case ErrCodeDatabaseError, ErrCodeInternalError, ErrCodeAgentError:
		return http.StatusInternalServerError
	default:
		return http.StatusInternalServerError
	}
}

// Common validation errors
var (
	ErrInvalidUserID      = New(ErrCodeInvalidInput, "invalid user ID format")
	ErrInvalidProofID     = New(ErrCodeInvalidInput, "invalid proof ID format")
	ErrEmptyProofType     = New(ErrCodeMissingField, "proof type is required")
	ErrEmptyProofData     = New(ErrCodeMissingField, "proof data is required")
	ErrProofNotFound      = New(ErrCodeNotFound, "proof not found")
	ErrUserNotFound       = New(ErrCodeNotFound, "user not found")
	ErrUnauthorized       = New(ErrCodeUnauthorized, "authentication required")
	ErrForbidden          = New(ErrCodeForbidden, "insufficient permissions")
	ErrAgentNotConfigured = New(ErrCodeAgentNotConfigured, "agent service not configured")
)
