# Database Seeders

This directory contains database seeders for the ZK Genomics API. Seeders are used to populate the database with test data for development and testing purposes.

## Overview

The seeder system is designed to:
- Create consistent test data for development
- Support multiple seeder types (users, genomic data, etc.)
- Only run in development environment for safety
- Handle existing data gracefully (skip if already exists)
- Provide both CLI and automatic seeding options

## Available Seeders

### UserSeeder
Creates test users with hashed passwords for authentication testing.

**Test Users Created:**
- `test@example.com` / `password123` - Basic test user
- `admin@zkgenomics.com` / `admin123` - Admin user
- `researcher@zkgenomics.com` / `research123` - Research user  
- `demo@zkgenomics.com` / `demo123` - Demo user

## Usage

### Option 1: Automatic Seeding (Recommended for Development)

When you run the main application in development mode, seeding happens automatically:

```bash
go run cmd/main.go
```

To skip automatic seeding, set the environment variable:
```bash
SKIP_SEEDING=true go run cmd/main.go
```

### Option 2: Manual CLI Seeding

Use the dedicated seed command for more control:

```bash
# Seed all data
go run cmd/seed.go

# Seed only users
go run cmd/seed.go -action=seed -type=users

# Clear all seeded data
go run cmd/seed.go -action=clear

# Show help
go run cmd/seed.go -help
```

## Environment Requirements

- Seeding only works in `development` environment
- Database must be accessible and migrations must be run first
- PostgreSQL connection must be properly configured

## Adding New Seeders

To add a new seeder:

1. Create a new seeder file (e.g., `genomic_data_seeder.go`)
2. Implement the `Seeder` interface:
   ```go
   type Seeder interface {
       Seed(ctx context.Context) error
       Clear(ctx context.Context) error
   }
   ```
3. Register it in `seeder.go` in the `registerSeeders()` method
4. Add CLI support in `cmd/seed.go` if needed

## Example New Seeder

```go
package seeders

import (
    "context"
    "github.com/zkgenomics/zkgenomics-api/internal/database"
)

type GenomicDataSeeder struct {
    db *database.DB
}

func NewGenomicDataSeeder(db *database.DB) *GenomicDataSeeder {
    return &GenomicDataSeeder{db: db}
}

func (s *GenomicDataSeeder) Seed(ctx context.Context) error {
    // Implementation here
    return nil
}

func (s *GenomicDataSeeder) Clear(ctx context.Context) error {
    // Implementation here  
    return nil
}
```

## Safety Features

- **Environment Check**: Only runs in development mode
- **Idempotent**: Won't create duplicate data if run multiple times
- **Non-blocking**: Application starts even if seeding fails
- **Timeout Protection**: Operations have reasonable timeouts
- **Graceful Cleanup**: Provides clear operations for test cleanup

## Testing Your Seeds

After seeding, you can test the created users:

```bash
# Test login with curl
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'
```

## Troubleshooting

**Seeding doesn't run:**
- Check that `SERVER_ENV=development` in your config
- Ensure database connection is working
- Verify migrations have been run

**Users already exist:**
- This is normal - seeders skip existing data
- Use `go run cmd/seed.go -action=clear` to reset

**Permission errors:**
- Ensure your database user has INSERT/DELETE permissions
- Check database connection string is correct