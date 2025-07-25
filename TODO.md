# ZKGenomics Monorepo Migration TODO

## 🎉 LATEST UPDATE - 2025-07-25

**Migration Status**: **NEARLY COMPLETE** ✅

### ✅ What's Done:
- **Directory Structure**: All apps migrated to monorepo structure
- **Package Management**: pnpm workspaces + Turborepo fully configured
- **Shared Libraries**: Created `packages/shared-types` and `packages/ui-components`
- **Go Workspace**: All Go modules in `go.work` with internal dependencies
- **JavaScript Builds**: All JS/TS apps (web-app, marketing-site, docs) build successfully
- **Dependencies**: Updated web-app to use shared types from workspace

### ⚠️ Known Issues:
- **Go Builds**: API build fails due to `github.com/uptrace/bun/migrate@v1.2.11` version conflict
  - Need to resolve bun migrate dependency version mismatch
  - CLI builds successfully, API and proofs package have the issue

### 🔄 Next Steps:
- Fix Go build issues (mainly bun migrate version)
- Test development workflows
- Update CI/CD pipelines

---

## Phase 1: Foundation Setup

### Directory Structure
- [ ] Create `apps/` directory
- [ ] Create `packages/` directory
- [ ] Create `libs/` directory
- [ ] Create `tools/` directory
- [ ] Create `docs/` directory

### Package Management Setup
- [ ] Install pnpm globally if not present
- [ ] Create root `package.json` with pnpm workspace configuration
- [ ] Create `pnpm-workspace.yaml` file
- [ ] Initialize `go.work` file for Go workspace management
- [ ] Install Turborepo globally and initialize config

## Phase 2: Repository Migration

### Move Existing Repositories
- [ ] Move `zkgenomics-api/` � `apps/api/`
- [ ] Move `zkgenomics-app/` � `apps/web-app/`
- [ ] Move `zkgenomics-cli/` � `apps/cli/`
- [ ] Move `zkgenomics-docs/` � `apps/docs/`
- [ ] Move `zkgenomics-marketing-site/` � `apps/marketing-site/`
- [ ] Move `zkgenomics-proofs/` � `packages/proofs/`

### Clean Up Lock Files
- [ ] Remove duplicate lock files from migrated apps (keep only pnpm-lock.yaml)
- [ ] Update all JavaScript projects to use pnpm
- [ ] Verify all Go modules are properly referenced in go.work

## Phase 3: Dependency Updates

### Go Module Updates
- [ ] Update `apps/api/go.mod` to reference `../packages/proofs` instead of external version
- [ ] Update `apps/cli/go.mod` to reference `../packages/proofs` instead of external version
- [ ] Add all Go modules to `go.work` file
- [ ] Test Go build across all modules

### JavaScript Dependency Management
- [ ] Update all `package.json` files to remove version conflicts
- [ ] Consolidate shared dependencies to root `package.json`
- [ ] Create shared TypeScript config in root
- [ ] Create shared ESLint/Prettier configs

## Phase 4: Shared Libraries Creation

### Extract Shared Code
- [ ] Create `packages/shared-types/` for TypeScript interfaces
- [ ] Extract common React components to `packages/ui-components/`
- [ ] Move database utilities from API to `libs/database/`
- [ ] Extract auth logic to `libs/auth/`
- [ ] Create `libs/config/` for shared configuration utilities

### Update Import Paths
- [ ] Update imports in `apps/web-app/` to use shared packages
- [ ] Update imports in `apps/marketing-site/` to use shared packages
- [ ] Update imports in `apps/docs/` to use shared packages
- [ ] Update Go imports to use workspace modules

## Phase 5: Build System Configuration

### Turborepo Setup
- [ ] Create `turbo.json` with build pipeline configuration
- [ ] Define build dependencies between packages
- [ ] Set up caching strategies for different project types
- [ ] Configure development and production pipelines

### Script Unification
- [ ] Create root `package.json` scripts for common operations
- [ ] Add `build`, `test`, `lint`, `dev` commands
- [ ] Create `Makefile` for Go-specific operations
- [ ] Set up Docker configurations in `tools/docker/`

## Phase 6: Development Environment

### Configuration Files
- [ ] Create root `.gitignore` combining all existing ones
- [ ] Set up `.env.example` for environment variables
- [ ] Create VSCode workspace configuration
- [ ] Set up development Docker compose

### Documentation Updates
- [ ] Update README.md with monorepo setup instructions
- [ ] Create development guide in `docs/development/`
- [ ] Document build and deployment processes
- [ ] Create migration guide for existing developers

## Phase 7: Testing & Validation

### Build Verification
- [ ] Test all Go applications build successfully
- [ ] Test all JavaScript applications build successfully
- [ ] Verify dependency resolution works correctly
- [ ] Test development servers start properly

### Integration Testing
- [ ] Test API with updated proofs package
- [ ] Test CLI with updated proofs package
- [ ] Verify web app connects to API correctly
- [ ] Test Docker builds for all applications

## Phase 8: CI/CD Updates

### Pipeline Configuration
- [ ] Update CI/CD to work with monorepo structure
- [ ] Set up build caching for faster pipelines
- [ ] Configure deployment for each application
- [ ] Set up automated testing across all packages

### Branch Protection
- [ ] Update branch protection rules
- [ ] Set up required checks for all applications
- [ ] Configure automated dependency updates
- [ ] Set up security scanning for monorepo

## Phase 9: Cleanup & Optimization

### File Cleanup
- [ ] Remove unused files from migration
- [ ] Consolidate duplicate configurations
- [ ] Clean up temporary migration artifacts
- [ ] Optimize Docker images

### Performance Optimization
- [ ] Optimize build times with better caching
- [ ] Set up development hot reload
- [ ] Configure production bundle optimization
- [ ] Set up monitoring for build performance

## Completion Criteria

### Must Have
- [ ] All applications build and run successfully
- [ ] Internal dependencies resolve correctly
- [ ] Development workflow is faster than before
- [ ] CI/CD pipeline works with new structure

### Nice to Have
- [ ] Shared component library is being used
- [ ] Build times are improved with caching
- [ ] Development setup is streamlined
- [ ] Documentation is comprehensive

## Notes

- Keep original repositories as backup until migration is fully validated
- Test each phase thoroughly before moving to the next
- Coordinate with team members during migration to avoid conflicts
- Consider feature freeze during migration period

## Status

**Current Phase**: Phase 8 - Nearly Complete (Go build fixes remaining)
**Started**: 2025-07-25
**Monorepo Core**: ✅ Complete
**JavaScript Apps**: ✅ All building successfully
**Go Apps**: ⚠️ One build issue remaining
**Last Updated**: 2025-07-25