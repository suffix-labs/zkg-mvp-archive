# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture Overview

This is a ZKGenomics monorepo with TypeScript/Go hybrid architecture:
- **Apps**: Frontend (React, Astro, Docusaurus) + Backend (Go API, CLI)
- **Packages**: Core ZK proofs library (Go) + shared TypeScript types
- **Libs**: Reusable Go libraries (auth, config, database)

Cross-language dependency flow:
- Go modules share code via workspace (`go.work`)
- TypeScript apps consume `packages/shared-types` via pnpm workspace
- Backend API (`apps/api`) uses shared Go libs and ZK proofs package

## Essential Commands

### Environment Setup
```bash
# Enter Nix development shell (preferred - provides all dependencies)
nix develop

# Alternative: Install dependencies manually
# Requires: Go 1.24.4+, Node.js 20+, pnpm 10.12.4+, golangci-lint

# Install all dependencies
nix develop --command bash -c "pnpm install && go work sync"
```

### Development
```bash
# Start all applications in development mode
nix develop --command pnpm dev

# Start individual apps
nix develop --command bash -c "cd apps/web-app && pnpm dev"        # React app at http://localhost:5173
nix develop --command bash -c "cd apps/marketing-site && pnpm dev" # Astro site at http://localhost:4321
nix develop --command bash -c "cd apps/docs && pnpm dev"          # Docusaurus at http://localhost:3000
nix develop --command bash -c "cd apps/api && pnpm dev"           # Go API server
nix develop --command bash -c "cd apps/cli && go run main.go"     # CLI tool
```

### Build & Test
```bash
# Build everything
nix develop --command pnpm build

# Test (JS/TS + Go)
nix develop --command pnpm test

# Test individual languages
nix develop --command pnpm test:js  # TypeScript/JavaScript tests only
nix develop --command pnpm test:go  # Go tests only

# Build specific apps/packages
nix develop --command pnpm build --filter=zkgenomics-app           # Web app only
nix develop --command pnpm build --filter=@zkgenomics/proofs       # Go ZK proofs package
nix develop --command bash -c "cd apps/api && go build -o bin/api main.go"   # API server binary
```

### Code Quality
```bash
# Lint and format everything
nix develop --command bash -c "pnpm lint && pnpm format"

# Type checking
nix develop --command pnpm type-check

# Go-specific linting
nix develop --command bash -c "cd apps/api && golangci-lint run"
nix develop --command bash -c "cd packages/proofs && golangci-lint run"
```

## Key Architecture Patterns

### Go Workspace Dependencies
All Go modules reference each other via workspace. When importing shared libraries:
```go
import (
    "github.com/zkgenomics/auth/service"           // libs/auth
    "github.com/zkgenomics/config"                 // libs/config  
    "github.com/zkgenomics/database"               // libs/database
    "github.com/zkgenomics/zkgenomics-proofs/core" // packages/proofs
)
```

### TypeScript Package Dependencies
Use workspace protocol for internal packages in `package.json`:
```json
{
  "dependencies": {
    "@zkgenomics/shared-types": "workspace:*"
  }
}
```

### Database Migrations & Seeders
Located in both `apps/api/internal/database/` and `libs/database/`:
- Migrations: `migrations/` directory with up/down SQL files
- Seeders: `seeders/` directory with Go seeder implementations
- Run via API server or directly with Go workspace tools

### API Architecture (`apps/api`)
- Controllers: `internal/api/` - HTTP handlers
- Services: `internal/service/` - Business logic  
- Models: `internal/models/` - Data structures
- Repository: `internal/repository/` - Data access patterns
- Middleware: `internal/middleware/` - Auth, logging, etc.

### Frontend Architecture (`apps/web-app`)
Simple, flat structure:
- `src/hooks/` - All React hooks including mutations (each hook in its own file)

## Testing Guidelines

### Go Testing
- Tests located alongside source files (`*_test.go`)
- Run workspace-wide: `nix develop --command go test ./...` from root
- ZK proof tests in `packages/proofs/*_test.go`

### TypeScript Testing
- Most apps don't have tests configured yet (returns placeholder messages)
- Future: Jest/Vitest setup planned via Turborepo

## Development Notes

- **Turborepo manages build orchestration** - use `pnpm build/dev/test` at root
- **Go 1.24.4+ required** - newer syntax and workspace features
- **React 19 + Vite 6** for modern frontend tooling  
- **Nix flakes provide reproducible environment** - strongly recommended
- **No sudo commands** - environment managed via Nix
- **Use `docker compose` over `docker-compose`**

## Common Workflows

### Adding New Shared Go Library
1. Create in `libs/new-lib/`
2. Add `go.mod` with module name `github.com/zkgenomics/new-lib`
3. Add to `go.work` file
4. Run `nix develop --command go work sync`

### Adding New TypeScript Package  
1. Create in `packages/new-package/`
2. Add `package.json` with name `@zkgenomics/new-package`
3. Reference via `workspace:*` in consuming apps
4. Run `nix develop --command pnpm install`

### Database Changes
1. Create migration files in `libs/database/migrations/`
2. Also copy to `apps/api/internal/database/migrations/`
3. Test via seeder in development environment