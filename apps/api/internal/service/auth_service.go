package service

import (
	"context"
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/zkgenomics/zkgenomics-api/internal/config"
	"github.com/zkgenomics/zkgenomics-api/internal/database"
	"github.com/zkgenomics/zkgenomics-api/internal/models"
	"go.uber.org/fx"
	"golang.org/x/crypto/bcrypt"
)

var (
	ErrInvalidCredentials = errors.New("invalid credentials")
	ErrUserExists         = errors.New("user already exists")
	ErrInternalServer     = errors.New("internal server error")
	ErrBadRequest         = errors.New("bad request")
)

// AuthService handles authentication related operations
type AuthService struct {
	db        *database.DB
	jwtSecret string
	jwtExpiry time.Duration
}

// AuthParams for fx dependency injection
type AuthParams struct {
	fx.In
	DB     *database.DB
	Config *config.Config
}

// NewAuthService creates a new auth service
func NewAuthService(p AuthParams) *AuthService {
	return &AuthService{
		db:        p.DB,
		jwtSecret: p.Config.Auth.JWTSecret,
		jwtExpiry: p.Config.Auth.JWTExpiration,
	}
}

// Register creates a new user
func (s *AuthService) Register(ctx context.Context, req RegisterRequest) (*AuthResponse, error) {
	// Check if user already exists
	var existingUser models.User
	err := s.db.NewSelect().
		Model(&existingUser).
		Where("email = ?", req.Email).
		Scan(ctx)

	if err == nil {
		// User already exists
		return nil, ErrUserExists
	}

	// Hash the password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, ErrInternalServer
	}

	// Create new user
	user := models.User{
		Email:        req.Email,
		Name:         req.Name,
		PasswordHash: string(hashedPassword),
	}

	_, err = s.db.NewInsert().
		Model(&user).
		Returning("*").
		Exec(ctx, &user)

	if err != nil {
		return nil, ErrInternalServer
	}

	// Generate JWT token
	token, err := s.generateToken(user)
	if err != nil {
		return nil, ErrInternalServer
	}

	return &AuthResponse{
		Token: token,
		User:  user,
	}, nil
}

// Login authenticates a user
func (s *AuthService) Login(ctx context.Context, req LoginRequest) (*AuthResponse, error) {
	var user models.User
	err := s.db.NewSelect().
		Model(&user).
		Where("email = ?", req.Email).
		Scan(ctx)

	if err != nil {
		return nil, ErrInvalidCredentials
	}

	// Compare password
	err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password))
	if err != nil {
		return nil, ErrInvalidCredentials
	}

	// Generate JWT token
	token, err := s.generateToken(user)
	if err != nil {
		return nil, ErrInternalServer
	}

	return &AuthResponse{
		Token: token,
		User:  user,
	}, nil
}

// generateToken creates a new JWT token for a user
func (s *AuthService) generateToken(user models.User) (string, error) {
	claims := jwt.MapClaims{
		"sub":      user.ID,
		"exp":      time.Now().Add(s.jwtExpiry).Unix(),
		"iat":      time.Now().Unix(),
		"email":    user.Email,
		"name":     user.Name,
		"is_admin": user.IsAdmin,
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(s.jwtSecret))
}

// ValidateToken validates a JWT token
func (s *AuthService) ValidateToken(tokenString string) (*jwt.Token, error) {
	return jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method")
		}
		return []byte(s.jwtSecret), nil
	})
}
