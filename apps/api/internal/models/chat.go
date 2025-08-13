package models

import "github.com/google/uuid"

// ChatRequest represents a user's message to the AI agent
type ChatRequest struct {
	Message string    `json:"message" binding:"required"`
	UserID  uuid.UUID `json:"user_id" binding:"required"`
}

// ChatResponse represents the AI agent's response
type ChatResponse struct {
	Response  string `json:"response"`
	ProofUsed bool   `json:"proof_used"`
}
