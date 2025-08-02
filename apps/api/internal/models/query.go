package models

import (
	"time"

	"github.com/google/uuid"
)

// QueryStatus represents the status of a query
type QueryStatus string

const (
	QueryStatusRequested  QueryStatus = "requested"
	QueryStatusProcessing QueryStatus = "processing"
	QueryStatusCompleted  QueryStatus = "completed"
	QueryStatusFailed     QueryStatus = "failed"
)

// QueryProvider represents the provider for a query
type QueryProvider string

const (
	QueryProviderDemo QueryProvider = "demo"
)

// QueryType represents the type of query
type QueryType string

const (
	QueryTypeAlleleFrequency QueryType = "Allele Frequency"
	QueryTypeDemo            QueryType = "demo"
)

// QueryMode represents the mode of query
type QueryMode string

const (
	QueryModeTrait   QueryMode = "trait"
	QueryModeDynamic QueryMode = "dynamic"
)

// QueryDetails represents the detailed parameters of a query
type QueryDetails struct {
	Dataset    string                 `json:"dataset"`
	QueryType  string                 `json:"query_type"`
	QueryMode  QueryMode              `json:"query_mode"`
	SnpRegion  string                 `json:"snp_region"`
	Trait      *string                `json:"trait,omitempty"`
	Position   *string                `json:"position,omitempty"`
	Ref        *string                `json:"ref,omitempty"`
	Alt        *string                `json:"alt,omitempty"`
	Parameters map[string]interface{} `json:"parameters,omitempty"`
}

// ProofResults represents the interpreted results of a proof
type ProofResults struct {
	ProofID     string                 `json:"proof_id,omitempty"`
	ProofType   string                 `json:"proof_type,omitempty"`
	QueryMode   QueryMode              `json:"query_mode"`
	Results     map[string]interface{} `json:"results,omitempty"`
	Summary     string                 `json:"summary,omitempty"`
	GeneratedAt *time.Time             `json:"generated_at,omitempty"`
}

// Query represents a query request in the system
type Query struct {
	ID           uuid.UUID     `bun:"type:uuid,default:gen_random_uuid()"`
	UserID       uuid.UUID     `bun:"type:uuid,notnull"`
	Provider     QueryProvider `bun:"type:varchar(50),notnull"`
	Type         QueryType     `bun:"type:varchar(50),notnull"`
	Status       QueryStatus   `bun:"type:varchar(20),notnull,default:'requested'"`
	QueryDetails *QueryDetails `bun:"type:jsonb"`
	ProofResults *ProofResults `bun:"type:jsonb"`
	ErrorMessage *string       `bun:"type:text"`
	CompletedAt  *time.Time    `bun:"type:timestamptz"`
	CreatedAt    time.Time     `bun:"default:now()"`
	UpdatedAt    time.Time     `bun:"default:now()"`
}
