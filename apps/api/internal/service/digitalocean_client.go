package service

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/zkgenomics/zkgenomics-api/internal/errors"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
)

// DigitalOceanAgentClient handles interactions with Digital Ocean Gradient Platform Agent
type DigitalOceanAgentClient struct {
	accessKey     string // Agent-specific access key (not DO API token)
	agentEndpoint string // Agent's standalone endpoint URL
	logger        *logger.Logger
	client        *http.Client
}

// NewDigitalOceanClient creates a new Digital Ocean agent client
func NewDigitalOceanClient(accessKey, agentEndpoint string, logger *logger.Logger) *DigitalOceanAgentClient {
	return &DigitalOceanAgentClient{
		accessKey:     accessKey,
		agentEndpoint: agentEndpoint,
		logger:        logger,
		client: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// Message represents a single message in the conversation
type Message struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// ChatRequest represents a request to the Digital Ocean agent (OpenAI-compatible format)
type ChatRequest struct {
	Messages              []Message `json:"messages"`
	Stream                bool      `json:"stream"`
	IncludeFunctionsInfo  bool      `json:"include_functions_info"`
	IncludeRetrievalInfo  bool      `json:"include_retrieval_info"`
	IncludeGuardrailsInfo bool      `json:"include_guardrails_info"`
}

// Choice represents a single choice in the response
type Choice struct {
	Message Message `json:"message"`
}

// ChatResponse represents a response from the Digital Ocean agent (OpenAI-compatible format)
type ChatResponse struct {
	Choices []Choice `json:"choices"`
	Usage   struct {
		PromptTokens     int `json:"prompt_tokens"`
		CompletionTokens int `json:"completion_tokens"`
		TotalTokens      int `json:"total_tokens"`
	} `json:"usage,omitempty"`
}

// SendMessage sends a message to the Digital Ocean agent
func (c *DigitalOceanAgentClient) SendMessage(ctx context.Context, message string, context map[string]interface{}) (*ChatResponse, error) {
	c.logger.Info("Sending message to Digital Ocean agent", "agent_endpoint", c.agentEndpoint, "message_length", len(message))

	// Build system message with context if provided
	var messages []Message
	if context != nil {
		contextJSON, _ := json.Marshal(context)
		systemContent := fmt.Sprintf("Context: %s", string(contextJSON))
		messages = append(messages, Message{
			Role:    "system",
			Content: systemContent,
		})
	}

	// Add user message
	messages = append(messages, Message{
		Role:    "user",
		Content: message,
	})

	// Construct the request payload
	reqBody := ChatRequest{
		Messages:              messages,
		Stream:                false,
		IncludeFunctionsInfo:  false,
		IncludeRetrievalInfo:  false,
		IncludeGuardrailsInfo: false,
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		c.logger.Error("Failed to marshal request", "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeInternalError, "failed to marshal request")
	}

	// Create the HTTP request using correct endpoint format
	url := fmt.Sprintf("%s/api/v1/chat/completions", c.agentEndpoint)
	req, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		c.logger.Error("Failed to create request", "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeInternalError, "failed to create HTTP request")
	}

	// Set headers with correct authentication
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.accessKey)

	// Send the request
	resp, err := c.client.Do(req)
	if err != nil {
		c.logger.Error("Failed to send request to Digital Ocean", "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeServiceUnavailable, "Digital Ocean service unavailable")
	}
	defer func() {
		if closeErr := resp.Body.Close(); closeErr != nil {
			c.logger.Error("Failed to close response body", "error", closeErr)
		}
	}()

	// Read the response
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		c.logger.Error("Failed to read response body", "error", err)
		return nil, errors.Wrap(err, errors.ErrCodeServiceUnavailable, "failed to read Digital Ocean response")
	}

	// Check for HTTP errors
	if resp.StatusCode != http.StatusOK {
		c.logger.Error("Digital Ocean API returned error", "status_code", resp.StatusCode, "response", string(body))
		return nil, errors.Newf(errors.ErrCodeServiceUnavailable, "Digital Ocean API error (status %d): %s", resp.StatusCode, string(body))
	}

	// Parse the response
	var chatResp ChatResponse
	if err := json.Unmarshal(body, &chatResp); err != nil {
		c.logger.Error("Failed to unmarshal response", "error", err, "response", string(body))
		return nil, errors.Wrap(err, errors.ErrCodeServiceUnavailable, "failed to parse Digital Ocean response")
	}

	// Validate response has choices
	if len(chatResp.Choices) == 0 {
		c.logger.Error("Digital Ocean agent returned no choices")
		return nil, errors.New(errors.ErrCodeServiceUnavailable, "Digital Ocean agent returned empty response")
	}

	c.logger.Info("Successfully received response from Digital Ocean agent", "choices", len(chatResp.Choices))
	return &chatResp, nil
}

// HealthCheck verifies connectivity to Digital Ocean Gradient Platform
func (c *DigitalOceanAgentClient) HealthCheck(ctx context.Context) error {
	c.logger.Info("Performing Digital Ocean agent health check", "agent_endpoint", c.agentEndpoint)

	// Create a context with timeout for health check
	healthCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	// Send a simple test message
	testResp, err := c.SendMessage(healthCtx, "Health check - please respond with 'OK'", nil)
	if err != nil {
		c.logger.Error("Digital Ocean health check failed", "error", err)
		return errors.Wrap(err, errors.ErrCodeServiceUnavailable, "Digital Ocean health check failed")
	}

	if len(testResp.Choices) == 0 || testResp.Choices[0].Message.Content == "" {
		c.logger.Error("Digital Ocean agent returned empty response")
		return errors.New(errors.ErrCodeServiceUnavailable, "Digital Ocean agent returned empty response")
	}

	c.logger.Info("Digital Ocean agent health check passed", "response_length", len(testResp.Choices[0].Message.Content))
	return nil
}

// IsConfigured checks if the client is properly configured
func (c *DigitalOceanAgentClient) IsConfigured() bool {
	return c.accessKey != "" && c.agentEndpoint != ""
}

// GetAgentInfo returns basic agent configuration info (without sensitive data)
func (c *DigitalOceanAgentClient) GetAgentInfo() map[string]string {
	return map[string]string{
		"agent_endpoint": c.agentEndpoint,
		"configured":     fmt.Sprintf("%t", c.IsConfigured()),
	}
}
