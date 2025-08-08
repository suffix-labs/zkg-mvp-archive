package models

import (
	"context"
	"time"

	"github.com/uptrace/bun"
)

// User represents a user in the system
type User struct {
	bun.BaseModel `bun:"table:users,alias:u"`

	ID           string    `bun:"id,pk,type:uuid,default:uuid_generate_v4()" json:"id"`
	Email        string    `bun:"email,unique,notnull" json:"email"`
	Name         string    `bun:"name,notnull" json:"name"`
	PasswordHash string    `bun:"password_hash,notnull" json:"-"` // Exclude from JSON for security
	IsAdmin      bool      `bun:"is_admin,notnull,default:false" json:"is_admin"`
	CreatedAt    time.Time `bun:"created_at,notnull,default:current_timestamp" json:"created_at"`
	UpdatedAt    time.Time `bun:"updated_at,notnull,default:current_timestamp" json:"updated_at"`

	// Relations can be defined here, e.g.:
	// GenomicData []GenomicData `bun:"rel:has-many,join:id=user_id"`
}

// BeforeUpdate hook is called before the model is updated
func (u *User) BeforeUpdate(ctx context.Context) error {
	u.UpdatedAt = time.Now()
	return nil
}

// FindByEmail finds a user by email
func (u *User) FindByEmail(ctx context.Context, db *bun.DB, email string) error {
	return db.NewSelect().
		Model(u).
		Where("email = ?", email).
		Scan(ctx)
}

// FindByID finds a user by ID
func (u *User) FindByID(ctx context.Context, db *bun.DB, id string) error {
	return db.NewSelect().
		Model(u).
		Where("id = ?", id).
		Scan(ctx)
}
