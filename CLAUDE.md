# ZKGenomics Monorepo Architecture

## Overview

This document outlines the architectural decisions and structure for the ZKGenomics monorepo consolidation. The goal is to unify all ZKGenomics repositories into a single monorepo that enables faster development while maintaining clear separation of concerns.

## Monorepo Structure

```
zkg-monorepo/
 web/
    app/                   # React web application - formerly zkgenomics-app
    marketing/             # Astro marketing site - formerly zkgenomics-marketing-site
    docs/                  # Docusaurus documentation - formerly zkgenomics-docs
 services/
    api/                   # Backend API (Go) - formerly zkgenomics-api
    cli/                   # Go CLI tool - formerly zkgenomics-cli
 packages/
    proofs/                # Core ZK proofs library (Go) - formerly zkgenomics-proofs
    shared-types/          # TypeScript type definitions (shared across web & services)
    ui-components/         # Shared React components
 libs/
    database/              # Database utilities & migrations (extracted from API)
    auth/                  # Shared auth logic (extracted from API/CLI)
    config/                # Configuration management utilities
 tools/
    scripts/               # Build & deployment scripts
    docker/                # Docker configurations and compose files
```

## Key Architectural Decisions

### Package Management Strategy

**JavaScript/TypeScript Projects:**
- **Decision**: Standardize on pnpm workspaces
- **Rationale**: Resolves current inconsistencies (npm/yarn/bun mixed usage)
- **Benefits**: Faster installs, better dependency deduplication, workspace support

**Go Projects:**
- **Decision**: Use Go workspaces (go.work file)
- **Rationale**: Native Go support for multi-module development
- **Benefits**: Simplified cross-module dependencies, unified versioning

### Build Orchestration

**Tool**: Turborepo
**Rationale**: 
- Language-agnostic build system
- Excellent caching and parallelization
- Works well with both Go and JavaScript ecosystems
- Supports incremental builds

### Dependency Management

**Internal Dependencies:**
- `packages/proofs` becomes internal dependency for `services/api` and `services/cli`
- Shared TypeScript types in `packages/shared-types`
- Common React components in `packages/ui-components`

**External Dependencies:**
- Go dependencies managed through go.work
- JavaScript dependencies managed through pnpm workspaces
- Docker configurations centralized in `tools/docker/`

## Migration Benefits

1. **Shared Code Reuse**: Core proofs library shared between API, CLI, and future apps
2. **Unified Development**: Single repository for all development workflow
3. **Consistent Tooling**: Standardized build tools, linting, and formatting
4. **Simplified CI/CD**: Single pipeline for all components
5. **Better Documentation**: Single source of truth for all documentation

## Current State Analysis

### Existing Tooling
- **Go**: Modern Go 1.24.3 across all projects
- **JavaScript**: React 19.x, modern build tools (Vite 6.x, Astro 5.x)
- **Package Managers**: Mixed usage (npm, yarn, bun) - needs standardization
- **Dependencies**: zkgenomics-proofs v0.0.4 used by API and CLI

### Migration Considerations
- Preserve existing Docker configurations
- Maintain current development workflows during transition
- Ensure backward compatibility for existing deployments
- Gradual migration to avoid disruption

## Next Steps

See TODO.md for specific implementation tasks and migration steps.

## Status

- **Created**: 2025-07-25
- **Status**: Planning Phase
- **Last Updated**: 2025-07-25
