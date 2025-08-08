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
pnpm install && go work sync
```

### Development
```bash
# Start all applications in development mode
pnpm dev

# Start individual apps
cd apps/web-app && pnpm dev        # React app at http://localhost:5173
cd apps/marketing-site && pnpm dev # Astro site at http://localhost:4321
cd apps/docs && pnpm dev          # Docusaurus at http://localhost:3000
cd apps/api && pnpm dev           # Go API server
cd apps/cli && go run main.go     # CLI tool
```

### Build & Test
```bash
# Build everything
pnpm build

# Test (JS/TS + Go)
pnpm test

# Test individual languages
pnpm test:js  # TypeScript/JavaScript tests only
pnpm test:go  # Go tests only

# Build specific apps/packages
pnpm build --filter=zkgenomics-app           # Web app only
pnpm build --filter=@zkgenomics/proofs       # Go ZK proofs package
cd apps/api && go build -o bin/api main.go   # API server binary
```

### Code Quality
```bash
# Lint and format everything
pnpm lint && pnpm format

# Type checking
pnpm type-check

# Go-specific linting
cd apps/api && golangci-lint run
cd packages/proofs && golangci-lint run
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

### Frontend Query Architecture (`apps/web-app`)
Modern React Query (TanStack) pattern in `src/queries/`:
- `queries.ts` - Query definitions
- `mutations.ts` - Mutation definitions  
- `hooks.ts` - Custom hooks
- `prefetch.ts` - Prefetching utilities
- `optimistic.ts` - Optimistic updates

## Testing Guidelines

### Go Testing
- Tests located alongside source files (`*_test.go`)
- Run workspace-wide: `go test ./...` from root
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
4. Run `go work sync`

### Adding New TypeScript Package  
1. Create in `packages/new-package/`
2. Add `package.json` with name `@zkgenomics/new-package`
3. Reference via `workspace:*` in consuming apps
4. Run `pnpm install`

### Database Changes
1. Create migration files in `libs/database/migrations/`
2. Also copy to `apps/api/internal/database/migrations/`
3. Test via seeder in development environment