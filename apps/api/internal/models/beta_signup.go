package models

import (
	"time"

	"github.com/uptrace/bun"
)

// BetaSignup represents a beta signup request
type BetaSignup struct {
	bun.BaseModel `bun:"table:beta_signups,alias:bs"`

	ID           string    `bun:"id,pk,type:uuid,default:uuid_generate_v4()" json:"id"`
	Name         string    `bun:"name,notnull" json:"name"`
	Email        string    `bun:"email,notnull" json:"email"`
	Organization string    `bun:"organization" json:"organization"`
	Interest     string    `bun:"interest,notnull" json:"interest"`
	Referral     string    `bun:"referral" json:"referral"`
	Newsletter   bool      `bun:"newsletter,default:false" json:"newsletter"`
	CreatedAt    time.Time `bun:"created_at,notnull,default:current_timestamp" json:"created_at"`
	UpdatedAt    time.Time `bun:"updated_at,notnull,default:current_timestamp" json:"updated_at"`
}
