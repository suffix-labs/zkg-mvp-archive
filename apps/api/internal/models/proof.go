package models

import (
	"time"

	"github.com/google/uuid"
)

// Proof represents a ZK proof stored in the database
type Proof struct {
	ID            uuid.UUID  `bun:"type:uuid,default:gen_random_uuid()"`
	UserID        uuid.UUID  `bun:"type:uuid,notnull"`
	QueryID       *uuid.UUID `bun:"type:uuid"`
	ProofType     string     `bun:"type:varchar(50),notnull"`
	Proof         []byte     `bun:"type:bytea,notnull"`
	VerifyingKey  []byte     `bun:"type:bytea,notnull"`
	PublicWitness []byte     `bun:"type:bytea,notnull"`
	CreatedAt     time.Time  `bun:"default:now()"`
	UpdatedAt     time.Time  `bun:"default:now()"`
}
