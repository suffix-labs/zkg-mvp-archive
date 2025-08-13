# Changelog

All notable changes to the ZKGenomics API will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

#### Digital Ocean Agent Configuration Simplified

The Digital Ocean Gradient Platform agent integration has been significantly simplified to align with how DO agents actually work.

**Breaking Changes:**

- **Renamed Environment Variable**: `DIGITALOCEAN_ACCESS_KEY` → `DIGITALOCEAN_AGENT_ACCESS_KEY` for clarity
- **Removed Unnecessary Fields**: 
  - `DIGITALOCEAN_PROJECT_ID` - not needed for agent API calls
  - `DIGITALOCEAN_REGION` - not needed for agent API calls
- **Config Structure Updated**: The `DigitalOceanConfig` struct now only contains:
  - `AgentAccessKey` (was `AccessKey`)
  - `AgentEndpoint` (unchanged)

**Why This Change:**

After reviewing the [Digital Ocean Gradient Platform documentation](https://docs.digitalocean.com/products/gradient-platform/how-to/use-agents/), we discovered that:
- Agents run as standalone services with their own endpoints
- They only require agent-specific access keys (not DO API tokens)
- Project IDs and regions are not needed for agent API interactions
- The agent endpoints are self-contained and follow OpenAI-compatible API format

**Migration Guide:**

See [docs/digitalocean-migration.md](docs/digitalocean-migration.md) for detailed migration instructions.

**Benefits:**

1. **Clearer Configuration**: Variable names now clearly indicate these are agent-specific settings
2. **Simpler Setup**: Only the essential configuration is required
3. **Reduced Confusion**: No mixing of DO API credentials with agent credentials
4. **Correct Implementation**: Aligns with actual DO agent architecture

### Added

- Created comprehensive documentation for Digital Ocean agent integration ([docs/digitalocean-agent.md](docs/digitalocean-agent.md))
- Added migration guide for existing deployments ([docs/digitalocean-migration.md](docs/digitalocean-migration.md))
- Added `.env.example` file with complete configuration examples
- Updated README with Digital Ocean agent setup instructions

### Fixed

- Updated tests to match new `DigitalOceanClient` constructor signature
- Corrected validation logic for Digital Ocean configuration in production environments

### Internal

- Simplified `DigitalOceanClient` struct - removed unused `projectID` and `region` fields
- Updated `NewDigitalOceanClient` function signature to accept only required parameters
- Cleaned up configuration validation to focus on essential fields only

## [Previous Versions]

_(Earlier changelog entries would go here)_