package api

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// Client represents the API client for zkgenomics
type Client struct {
	BaseURL    string
	HTTPClient *http.Client
	AuthToken  string
}

// NewClient creates a new API client
func NewClient(baseURL string) *Client {
	return &Client{
		BaseURL: baseURL,
		HTTPClient: &http.Client{
			Timeout: time.Second * 30,
		},
	}
}

// SetAuthToken sets the authentication token for the client
func (c *Client) SetAuthToken(token string) {
	c.AuthToken = token
}

// LoginRequest represents the login request payload
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginResponse represents the login response
type LoginResponse struct {
	Token   string `json:"token"`
	User    User   `json:"user"`
	Message string `json:"message,omitempty"`
}

// User represents user information
type User struct {
	ID    string `json:"id"`
	Email string `json:"email"`
	Name  string `json:"name"`
}

// APIError represents an API error response
type APIError struct {
	Message string `json:"message"`
	Code    int    `json:"code"`
}

func (e APIError) Error() string {
	return fmt.Sprintf("API Error %d: %s", e.Code, e.Message)
}

// makeRequest makes an HTTP request to the API
func (c *Client) makeRequest(method, endpoint string, body interface{}) (*http.Response, error) {
	url := c.BaseURL + endpoint

	var reqBody io.Reader
	if body != nil {
		jsonBody, err := json.Marshal(body)
		if err != nil {
			return nil, fmt.Errorf("failed to marshal request body: %w", err)
		}
		reqBody = bytes.NewBuffer(jsonBody)
	}

	req, err := http.NewRequest(method, url, reqBody)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "zkgenomics-cli")

	if c.AuthToken != "" {
		req.Header.Set("Authorization", "Bearer "+c.AuthToken)
	}

	return c.HTTPClient.Do(req)
}

// Login authenticates with the API and returns user information
func (c *Client) Login(email, password string) (*LoginResponse, error) {
	loginReq := LoginRequest{
		Email:    email,
		Password: password,
	}

	resp, err := c.makeRequest("POST", "/auth/login", loginReq)
	if err != nil {
		return nil, fmt.Errorf("login request failed: %w", err)
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	if resp.StatusCode != http.StatusOK {
		var apiErr APIError
		if err := json.Unmarshal(respBody, &apiErr); err != nil {
			return nil, fmt.Errorf("login failed with status %d", resp.StatusCode)
		}
		return nil, apiErr
	}

	var loginResp LoginResponse
	if err := json.Unmarshal(respBody, &loginResp); err != nil {
		return nil, fmt.Errorf("failed to parse login response: %w", err)
	}

	// Set the auth token for future requests
	c.SetAuthToken(loginResp.Token)

	return &loginResp, nil
}

// ProofData represents the proof data structure
type ProofData struct {
	Proof         []byte `json:"proof"`
	VerifyingKey  []byte `json:"verifying_key"`
	PublicWitness []byte `json:"public_witness"`
}

// UploadProofRequest contains all necessary data for verification
type UploadProofRequest struct {
	ProofType string    `json:"proof_type"`
	ProofData ProofData `json:"proof_data"`
}

// UploadProofResponse represents the proof upload response
type UploadProofResponse struct {
	ID      string `json:"id"`
	Message string `json:"message"`
}

// UploadProof uploads proof data to the API
func (c *Client) UploadProof(request *UploadProofRequest) (*UploadProofResponse, error) {
	fmt.Printf("📤 Starting proof upload to API: %s/proof/upload\n", c.BaseURL)
	fmt.Printf("📋 Proof type: %s\n", request.ProofType)
	fmt.Printf("📊 Proof data sizes - Proof: %d bytes, VK: %d bytes, Witness: %d bytes\n", 
		len(request.ProofData.Proof), len(request.ProofData.VerifyingKey), len(request.ProofData.PublicWitness))

	resp, err := c.makeRequest("POST", "/proof/upload", request)
	if err != nil {
		fmt.Printf("❌ Upload request failed: %v\n", err)
		return nil, fmt.Errorf("upload request failed: %w", err)
	}
	defer resp.Body.Close()

	fmt.Printf("📥 Received response from API - Status: %d\n", resp.StatusCode)

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		fmt.Printf("❌ Failed to read response body: %v\n", err)
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	fmt.Printf("📄 Response body: %s\n", string(respBody))

	if resp.StatusCode != http.StatusOK {
		fmt.Printf("❌ API returned error status: %d\n", resp.StatusCode)
		var apiErr APIError
		if err := json.Unmarshal(respBody, &apiErr); err != nil {
			fmt.Printf("❌ Failed to parse error response: %v\n", err)
			return nil, fmt.Errorf("upload failed with status %d: %s", resp.StatusCode, string(respBody))
		}
		fmt.Printf("❌ API Error: %s\n", apiErr.Message)
		return nil, apiErr
	}

	var uploadResp UploadProofResponse
	if err := json.Unmarshal(respBody, &uploadResp); err != nil {
		fmt.Printf("❌ Failed to parse upload response: %v\n", err)
		return nil, fmt.Errorf("failed to parse upload response: %w", err)
	}

	fmt.Printf("✅ Proof uploaded successfully with ID: %s\n", uploadResp.ID)
	return &uploadResp, nil
}
