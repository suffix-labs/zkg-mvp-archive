package api

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// VerifyTokenResponse represents the response from token verification
type VerifyTokenResponse struct {
	Valid bool `json:"valid"`
	User  User `json:"user"`
}

// VerifyToken verifies if the current auth token is still valid
func (c *Client) VerifyToken() (*VerifyTokenResponse, error) {
	if c.AuthToken == "" {
		return nil, fmt.Errorf("no auth token set")
	}

	resp, err := c.makeRequest("GET", "/auth/verify", nil)
	if err != nil {
		return nil, fmt.Errorf("token verification request failed: %w", err)
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	if resp.StatusCode == http.StatusUnauthorized {
		return &VerifyTokenResponse{Valid: false}, nil
	}

	if resp.StatusCode != http.StatusOK {
		var apiErr APIError
		if err := json.Unmarshal(respBody, &apiErr); err != nil {
			return nil, fmt.Errorf("token verification failed with status %d", resp.StatusCode)
		}
		return nil, apiErr
	}

	var verifyResp VerifyTokenResponse
	if err := json.Unmarshal(respBody, &verifyResp); err != nil {
		return nil, fmt.Errorf("failed to parse verification response: %w", err)
	}

	return &verifyResp, nil
}
