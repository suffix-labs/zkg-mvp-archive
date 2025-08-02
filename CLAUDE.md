# ZKGenomics Monorepo Architecture

## Overview

This document outlines the architectural decisions and structure for the ZKGenomics monorepo consolidation. The goal is to unify all ZKGenomics repositories into a single monorepo that enables faster development while maintaining clear separation of concerns.

## Current Monorepo Structure

```
zkg-monorepo/
├── apps/                     # Applications
│   ├── api/                  # Backend API (Go) - formerly zkgenomics-api
│   ├── cli/                  # CLI tool (Go) - formerly zkgenomics-cli  
│   ├── docs/                 # Docusaurus documentation - formerly zkgenomics-docs
│   ├── marketing-site/       # Astro marketing site - formerly zkgenomics-marketing-site
│   └── web-app/              # React web application - formerly zkgenomics-app
├── libs/                     # Shared Go libraries
│   ├── auth/                 # Authentication utilities (Go)
│   ├── config/               # Configuration management (Go)
│   └── database/             # Database utilities & migrations (Go)
├── packages/                 # Reusable packages
│   ├── proofs/               # Core ZK proofs library (Go) - formerly zkgenomics-proofs
│   └── shared-types/         # TypeScript type definitions
└── tools/                    # Build & deployment tools
    ├── docker/               # Docker configurations (currently empty)
    └── scripts/              # Build & deployment scripts (currently empty)
```

## Key Architectural Decisions

### Package Management Strategy ✅ IMPLEMENTED

**JavaScript/TypeScript Projects:**
- **Decision**: Standardize on pnpm workspaces
- **Status**: ✅ **Implemented** - Using pnpm@10.12.4 with workspace configuration
- **Configuration**: `pnpm-workspace.yaml` includes `apps/*`, `packages/*`, `libs/*`, `tools/*`
- **Benefits**: Faster installs, better dependency deduplication, workspace support

**Go Projects:**
- **Decision**: Use Go workspaces (go.work file)
- **Status**: ✅ **Implemented** - Using Go 1.24.4 with workspace configuration
- **Modules**: All Go modules (apps/api, apps/cli, libs/*, packages/proofs) managed in workspace
- **Benefits**: Simplified cross-module dependencies, unified versioning

### Build Orchestration ✅ IMPLEMENTED

**Tool**: Turborepo
**Status**: ✅ **Implemented** - Using Turbo 2.5.5 with comprehensive task configuration
**Configuration**: 
- Caching and dependency management configured in `turbo.json`
- Tasks: build, dev, test, lint, format, type-check, clean
- Special handling for Go packages (e.g., `@zkgenomics/proofs#build`)
**Benefits**: 
- Language-agnostic build system
- Excellent caching and parallelization
- Works well with both Go and JavaScript ecosystems
- Supports incremental builds

### Dependency Management ✅ PARTIALLY IMPLEMENTED

**Internal Dependencies:**
- ✅ `packages/proofs` - Core ZK proofs library available to all Go modules via workspace
- ✅ `packages/shared-types` - TypeScript types used by `apps/web-app`
- ❌ `packages/ui-components` - **Not yet created**
- ✅ `libs/*` - Shared Go libraries (auth, config, database) available to all Go modules

**External Dependencies:**
- ✅ Go dependencies managed through go.work and individual go.mod files
- ✅ JavaScript dependencies managed through pnpm workspaces
- ⚠️ Docker configurations distributed across apps (not centralized in `tools/docker/`)

## Implementation Status

### ✅ Successfully Implemented

1. **Monorepo Structure**: Complete migration to unified repository structure
2. **Package Management**: 
   - pnpm workspaces for JavaScript/TypeScript projects
   - Go workspaces for Go modules
   - Proper workspace configurations and dependency resolution
3. **Build Orchestration**: Turborepo fully configured with comprehensive task definitions
4. **Shared Libraries**: 
   - Go libraries (`libs/auth`, `libs/config`, `libs/database`) available across modules
   - TypeScript shared types (`packages/shared-types`) consumed by web applications
   - Core ZK proofs library (`packages/proofs`) available to all Go modules
5. **Modern Tooling Stack**:
   - Go 1.24.4 across all projects
   - React 19, Vite 6.x, Astro 5.x for frontend applications
   - Docusaurus for documentation

### 🔄 Currently Available Applications

1. **API Server** (`apps/api`): Go-based REST API with PostgreSQL integration
2. **CLI Tool** (`apps/cli`): Command-line interface for ZKGenomics operations
3. **Web Application** (`apps/web-app`): React-based user interface with modern tooling
4. **Documentation** (`apps/docs`): Docusaurus-based technical documentation
5. **Marketing Site** (`apps/marketing-site`): Astro-based public website

### ⚠️ Areas for Improvement

1. **Docker Centralization**: Individual Dockerfiles exist per app, but centralized configurations in `tools/docker/` are empty
2. **Build Scripts**: `tools/scripts/` directory is empty - opportunity for shared build utilities
3. **UI Components Package**: Planned `packages/ui-components` not yet implemented
4. **Cross-App Type Sharing**: Only web-app currently uses shared-types package

## Migration Benefits Realized

1. ✅ **Shared Code Reuse**: Core proofs library and shared utilities successfully shared
2. ✅ **Unified Development**: Single repository workflow implemented
3. ✅ **Consistent Tooling**: Standardized build tools, linting, and formatting via Turborepo
4. 🔄 **Simplified CI/CD**: Foundation in place for unified pipeline
5. ✅ **Better Documentation**: Single source of truth established

## Technology Stack Summary

### Development Environment
- **Nix Flakes**: Reproducible development environment with all dependencies
- **Go 1.24.5**: Backend development (managed by Nix)
- **Node.js 20.19.4**: Frontend development (managed by Nix)
- **pnpm 10.12.4**: Package management (managed by Nix)
- **golangci-lint**: Go linting (managed by Nix)
- **Docker & docker-compose**: Containerization (managed by Nix)

### Frontend Applications
- **Web App**: React 19 + Vite 6.x + TypeScript 5.8 + Tailwind CSS 4.x
- **Marketing Site**: Astro 5.x + React 19 + Tailwind CSS 4.x
- **Documentation**: Docusaurus 3.8 + React 19 + TypeScript 5.6

### Backend Services
- **API**: Go 1.24.5 + Database integration + RESTful endpoints
- **CLI**: Go 1.24.5 + Command-line interface + Configuration management

### Shared Libraries & Packages
- **ZK Proofs**: Go 1.24.5 + Consensys Gnark + VCF processing
- **Shared Types**: TypeScript 5.6 + React 19 peer dependencies
- **Auth Library**: Go 1.24.5 + Authentication utilities
- **Database Library**: Go 1.24.5 + Migration system + Seeders
- **Config Library**: Go 1.24.5 + Configuration management

### Development Tools
- **Environment Management**: Nix flakes with reproducible shell
- **Package Management**: pnpm 10.12.4 (JS/TS), Go workspaces (Go)
- **Build System**: Turborepo 2.5.5 with comprehensive task configuration
- **Linting & Formatting**: ESLint 9.x, TypeScript-ESLint 8.x, Prettier 3.3.3, golangci-lint
- **Type Checking**: TypeScript 5.6+ across all JS/TS projects
- **CI/CD**: GitHub Actions with Nix + Cachix binary caching

## Development Environment

### Nix Development Environment (Recommended)

This monorepo uses Nix flakes to provide a reproducible development environment with all required dependencies.

#### Quick Start with Nix
```bash
# Enter Nix development shell (installs all dependencies automatically)
nix develop

# Or use direnv for automatic shell activation (if configured)
# The .envrc file will automatically activate when entering the directory

# Install JavaScript/TypeScript dependencies
pnpm install && go work sync

# Start all applications in development
pnpm dev

# Build everything
pnpm build

# Run tests across all packages
pnpm test

# Lint and format code
pnpm lint && pnpm format
```

#### What's Included in the Nix Environment
- **Go 1.24.5** - Backend development
- **Node.js 20.19.4** - Frontend development
- **pnpm 10.12.4** - Package management
- **golangci-lint** - Go linting
- **Git, curl, jq** - Development utilities
- **Docker & docker-compose** - Containerization

#### Alternative: Legacy Development Setup

If you prefer not to use Nix, you can install dependencies manually:
- Go 1.24.4+
- Node.js 20+
- pnpm 10.12.4+
- golangci-lint (for Go linting)

### Development Commands
```bash
# Install all dependencies
pnpm install && go work sync

# Start all applications in development
pnpm dev

# Build everything
pnpm build

# Run tests across all packages
pnpm test

# Lint and format code
pnpm lint && pnpm format
```

### Individual Application Development
- Each app can be developed independently with `cd apps/<app-name> && pnpm dev`
- Go modules benefit from workspace-wide dependency resolution
- Shared types automatically resolve via workspace protocol

## Status

- **Created**: 2025-07-25
- **Status**: ✅ **Production Ready** - Monorepo fully functional and operational
- **Last Updated**: 2025-07-25
- **Implementation**: ~90% complete (core functionality operational)
