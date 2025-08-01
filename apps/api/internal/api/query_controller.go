package api

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
	"github.com/zkgenomics/zkgenomics-api/internal/middleware"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"github.com/zkgenomics/zkgenomics-api/internal/service"
	"go.uber.org/fx"
)

// QueryController handles query-related operations
type QueryController struct {
	authService  service.AuthServiceInterface
	queryService service.QueryServiceInterface
	log          *logger.Logger
}

// QueryControllerParams for fx dependency injection
type QueryControllerParams struct {
	fx.In
	AuthService  service.AuthServiceInterface
	QueryService service.QueryServiceInterface
	Log          *logger.Logger
}

// QueryRequest represents the structure of incoming query requests
type QueryRequest struct {
	Dataset    string                 `json:"dataset"`
	QueryType  string                 `json:"query_type"`
	QueryMode  string                 `json:"query_mode"`
	SnpRegion  string                 `json:"snp_region"`
	Trait      *string                `json:"trait,omitempty"`
	Position   *string                `json:"position,omitempty"`
	Ref        *string                `json:"ref,omitempty"`
	Alt        *string                `json:"alt,omitempty"`
	Parameters map[string]interface{} `json:"parameters,omitempty"`
}

// CLIQueryRequest represents the request structure sent to CLI server
type CLIQueryRequest struct {
	QueryRequest
	QueryID string `json:"query_id"`
}

// CLIQueryResponse represents the response from CLI server
type CLIQueryResponse struct {
	ProofID string                 `json:"proof_id"`
	Message string                 `json:"message"`
	Results map[string]interface{} `json:"results,omitempty"`
	Summary string                 `json:"summary,omitempty"`
	Error   string                 `json:"error,omitempty"`
}

// NewQueryController creates a new query controller
func NewQueryController(p QueryControllerParams) *QueryController {
	return &QueryController{
		authService:  p.AuthService,
		queryService: p.QueryService,
		log:          p.Log,
	}
}

// RegisterRoutes registers the query routes to the gin engine
func (c *QueryController) RegisterRoutes(router *gin.Engine) {
	// Create a protected group with auth middleware
	query := router.Group("/query")
	protected := middleware.RequireAuth(query, c.authService)

	// Protected routes
	protected.POST("/new", c.NewQuery)
	protected.GET("/userQueries", c.GetUserQueries)
	protected.GET("/:id/details", c.GetQueryDetails)
}

// NewQuery handles creating new query requests
func (c *QueryController) NewQuery(ctx *gin.Context) {
	c.log.Info("Received query request")

	// Get user ID from context (set by auth middleware)
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		ctx.JSON(http.StatusUnauthorized, gin.H{
			"message": "Unauthorized",
			"status":  "error",
		})
		return
	}
	c.log.Info("✅ User authenticated", "userID", userID)

	// Parse request body
	var queryReq QueryRequest
	if err := ctx.ShouldBindJSON(&queryReq); err != nil {
		c.log.Error("❌ Failed to parse request body", "error", err)
		ctx.JSON(http.StatusBadRequest, gin.H{
			"message": "Invalid request body",
			"status":  "error",
		})
		return
	}

	// Create query details from request
	queryDetails := &models.QueryDetails{
		Dataset:    queryReq.Dataset,
		QueryType:  queryReq.QueryType,
		QueryMode:  models.QueryMode(queryReq.QueryMode),
		SnpRegion:  queryReq.SnpRegion,
		Trait:      queryReq.Trait,
		Position:   queryReq.Position,
		Ref:        queryReq.Ref,
		Alt:        queryReq.Alt,
		Parameters: queryReq.Parameters,
	}

	// Store query in database with complete details
	queryID, err := c.queryService.CreateQueryWithDetails(ctx, userID.(string), "Demo Responder", queryReq.QueryType, queryDetails)
	if err != nil {
		c.log.Error("❌ Failed to create query in database", "error", err, "userID", userID)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"message": "Failed to create query",
			"status":  "error",
		})
		return
	}

	c.log.Info("✅ Created query in database", "queryID", queryID, "userID", userID)

	// Update query status to processing
	err = c.queryService.UpdateQueryStatus(ctx, queryID, "processing")
	if err != nil {
		c.log.Error("⚠️ Failed to update query status to processing", "error", err, "queryID", queryID)
	} else {
		c.log.Info("✅ Updated query status to processing", "queryID", queryID)
	}

	// Prepare request for CLI server with query ID
	cliRequest := CLIQueryRequest{
		QueryRequest: queryReq,
		QueryID:      queryID,
	}

	requestBody, err := json.Marshal(cliRequest)
	if err != nil {
		c.log.Error("❌ Failed to marshal CLI request", "error", err, "queryID", queryID)
		if updateErr := c.queryService.UpdateQueryWithError(ctx, queryID, "Failed to prepare query request"); updateErr != nil {
			c.log.Error("Failed to update query with error", "error", updateErr, "queryID", queryID)
		}
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"message": "Failed to process query",
			"status":  "error",
		})
		return
	}

	c.log.Info("📤 Making request to CLI server", "url", "http://localhost:9000/query", "queryID", queryID)

	// Make request to localhost:9000/query
	resp, err := http.Post("http://localhost:9000/query", "application/json", bytes.NewReader(requestBody))
	if err != nil {
		c.log.Error("❌ Failed to make request to CLI server", "error", err, "url", "http://localhost:9000/query")
		
		// Update query status to failed with user-friendly error
		updateErr := c.queryService.UpdateQueryWithError(ctx, queryID, err.Error())
		if updateErr != nil {
			c.log.Error("❌ Failed to update query status to failed", "error", updateErr, "queryID", queryID)
		}

		ctx.JSON(http.StatusInternalServerError, gin.H{
			"message": "Failed to process query",
			"status":  "error",
		})
		return
	}
	defer func() {
		if closeErr := resp.Body.Close(); closeErr != nil {
			c.log.Error("Failed to close response body", "error", closeErr)
		}
	}()

	c.log.Info("📥 Received response from CLI server", "statusCode", resp.StatusCode, "queryID", queryID)

	// Read response body
	responseBody, err := io.ReadAll(resp.Body)
	if err != nil {
		c.log.Error("❌ Failed to read response from CLI server", "error", err)
		
		// Update query status to failed
		updateErr := c.queryService.UpdateQueryWithError(ctx, queryID, "Failed to read query response")
		if updateErr != nil {
			c.log.Error("❌ Failed to update query status to failed", "error", updateErr, "queryID", queryID)
		}

		ctx.JSON(http.StatusInternalServerError, gin.H{
			"message": "Failed to read query response",
			"status":  "error",
		})
		return
	}

	c.log.Info("✅ Read CLI server response", "responseSize", len(responseBody), "queryID", queryID)

	// Handle response based on status code
	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		// Parse successful response
		var cliResponse CLIQueryResponse
		if err := json.Unmarshal(responseBody, &cliResponse); err != nil {
			c.log.Error("❌ Failed to parse CLI response", "error", err, "queryID", queryID)
			if updateErr := c.queryService.UpdateQueryWithError(ctx, queryID, "Failed to parse proof response"); updateErr != nil {
				c.log.Error("Failed to update query with error", "error", updateErr, "queryID", queryID)
			}
		} else {
			// Create proof results from CLI response
			proofResults := &models.ProofResults{
				ProofID:   cliResponse.ProofID,
				ProofType: c.getProofTypeFromQuery(queryReq),
				QueryMode: models.QueryMode(queryReq.QueryMode),
				Results:   cliResponse.Results,
				Summary:   cliResponse.Summary,
			}

			// Update query with proof results
			err = c.queryService.UpdateQueryWithProofResults(ctx, queryID, proofResults)
			if err != nil {
				c.log.Error("❌ Failed to update query with proof results", "error", err, "queryID", queryID)
			} else {
				c.log.Info("✅ Updated query with proof results", "queryID", queryID, "proofID", cliResponse.ProofID)
			}
		}
	} else {
		// Handle error response
		var cliResponse CLIQueryResponse
		if err := json.Unmarshal(responseBody, &cliResponse); err != nil {
			c.log.Error("❌ CLI server returned error and failed to parse response", "statusCode", resp.StatusCode, "queryID", queryID)
			if updateErr := c.queryService.UpdateQueryWithError(ctx, queryID, "Query processing failed"); updateErr != nil {
				c.log.Error("Failed to update query with error", "error", updateErr, "queryID", queryID)
			}
		} else {
			c.log.Error("❌ CLI server returned error", "statusCode", resp.StatusCode, "error", cliResponse.Error, "queryID", queryID)
			if updateErr := c.queryService.UpdateQueryWithError(ctx, queryID, cliResponse.Error); updateErr != nil {
				c.log.Error("Failed to update query with error", "error", updateErr, "queryID", queryID)
			}
		}
	}

	c.log.Info("📤 Forwarding response to client", "statusCode", resp.StatusCode, "queryID", queryID)

	// Forward the response status and body
	ctx.Data(resp.StatusCode, resp.Header.Get("Content-Type"), responseBody)
}

// GetUserQueries handles retrieving all queries for the authenticated user
func (c *QueryController) GetUserQueries(ctx *gin.Context) {
	// Get user ID from context (set by auth middleware)
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		ctx.JSON(http.StatusUnauthorized, gin.H{
			"message": "Unauthorized",
			"status":  "error",
		})
		return
	}

	queries, err := c.queryService.GetQueriesByUserID(ctx, userID.(string))
	if err != nil {
		c.log.Error("Failed to get user queries", "error", err, "userID", userID)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"message": "Failed to retrieve queries",
			"status":  "error",
		})
		return
	}

	c.log.Info("Retrieved user queries successfully", "userID", userID, "count", len(queries))
	ctx.JSON(http.StatusOK, gin.H{
		"queries": queries,
		"count":   len(queries),
		"status":  "success",
	})
}

// GetQueryDetails handles retrieving detailed information for a specific query
func (c *QueryController) GetQueryDetails(ctx *gin.Context) {
	// Get user ID from context (set by auth middleware)
	userID, exists := ctx.Get("userID")
	if !exists {
		c.log.Error("User ID not found in context")
		ctx.JSON(http.StatusUnauthorized, gin.H{
			"message": "Unauthorized",
			"status":  "error",
		})
		return
	}

	queryID := ctx.Param("id")
	if queryID == "" {
		c.log.Error("Query ID not provided")
		ctx.JSON(http.StatusBadRequest, gin.H{
			"message": "Query ID is required",
			"status":  "error",
		})
		return
	}

	query, err := c.queryService.GetQueryByID(ctx, queryID, userID.(string))
	if err != nil {
		c.log.Error("Failed to get query details", "error", err, "queryID", queryID, "userID", userID)
		ctx.JSON(http.StatusNotFound, gin.H{
			"message": "Query not found",
			"status":  "error",
		})
		return
	}

	c.log.Info("Retrieved query details successfully", "queryID", queryID, "userID", userID)
	ctx.JSON(http.StatusOK, gin.H{
		"query":  query,
		"status": "success",
	})
}

// getProofTypeFromQuery determines the proof type based on query parameters
func (c *QueryController) getProofTypeFromQuery(queryReq QueryRequest) string {
	if queryReq.QueryMode == "trait" && queryReq.Trait != nil {
		switch *queryReq.Trait {
		case "brca1":
			return "brca1"
		case "eye-color":
			return "eye_color"
		case "herc2":
			return "herc2"
		default:
			return "trait"
		}
	} else if queryReq.QueryMode == "dynamic" {
		return "dynamic"
	}
	return "unknown"
}