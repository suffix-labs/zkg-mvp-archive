package api

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// HealthResponse represents the response from the health check endpoint
type HealthResponse struct {
	Status  string `json:"status"`
	Version string `json:"version,omitempty"`
	Message string `json:"message,omitempty"`
}

// CheckHealth performs a health check against the API
func (c *Client) CheckHealth() (*HealthResponse, error) {
	resp, err := c.makeRequest("GET", "/health", nil)
	if err != nil {
		return nil, fmt.Errorf("health check request failed: %w", err)
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	if resp.StatusCode != http.StatusOK {
		var apiErr APIError
		if err := json.Unmarshal(respBody, &apiErr); err != nil {
			return nil, fmt.Errorf("health check failed with status %d", resp.StatusCode)
		}
		return nil, apiErr
	}

	var healthResp HealthResponse
	if err := json.Unmarshal(respBody, &healthResp); err != nil {
		return nil, fmt.Errorf("failed to parse health response: %w", err)
	}

	return &healthResp, nil
}

// Ping performs a simple connectivity test to the API
func (c *Client) Ping() error {
	resp, err := c.makeRequest("GET", "/ping", nil)
	if err != nil {
		return fmt.Errorf("ping request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("ping failed with status %d", resp.StatusCode)
	}

	return nil
}
