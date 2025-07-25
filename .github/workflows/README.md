# CI/CD Workflows

This directory contains GitHub Actions workflows for deploying different parts of the ZKGenomics monorepo to Digital Ocean.

## Workflows

### 1. `deploy-api.yml`
- **Triggers**: Changes to `apps/api/`, `libs/`, `packages/proofs/`, or Go workspace files
- **Deploys**: Go API server to DO App Platform
- **Environment**: Requires `DO_API_APP_ID` and `DIGITALOCEAN_ACCESS_TOKEN` secrets

### 2. `deploy-web-app.yml`
- **Triggers**: Changes to `apps/web-app/`, `packages/shared-types/`, or root package files
- **Deploys**: React web application to DO App Platform or DO Spaces
- **Environment**: Requires `DO_WEBAPP_APP_ID`, `VITE_API_URL` secrets

### 3. `deploy-docs.yml`
- **Triggers**: Changes to `apps/docs/` or root package files
- **Deploys**: Docusaurus documentation site to DO App Platform
- **Environment**: Requires `DO_DOCS_APP_ID` secret

### 4. `deploy-marketing-site.yml`
- **Triggers**: Changes to `apps/marketing-site/` or root package files
- **Deploys**: Astro marketing site to DO App Platform
- **Environment**: Requires `DO_MARKETING_APP_ID` secret

## Required GitHub Secrets

Set these in your GitHub repository settings:

### Digital Ocean
- `DIGITALOCEAN_ACCESS_TOKEN`: Your DO API token
- `DO_API_APP_ID`: App Platform ID for API
- `DO_WEBAPP_APP_ID`: App Platform ID for web app
- `DO_DOCS_APP_ID`: App Platform ID for docs
- `DO_MARKETING_APP_ID`: App Platform ID for marketing site

### Environment Variables
- `VITE_API_URL`: API endpoint for web app builds

## Alternative: DO Spaces Deployment

Uncommented sections in workflows show how to deploy static sites to DO Spaces instead of App Platform. Required additional secrets:

- `DO_SPACES_ACCESS_KEY`
- `DO_SPACES_SECRET_KEY`
- `DO_SPACE_NAME`
- `DO_SPACE_REGION`

## Setup Steps

1. **Create DO App Platform apps** using the configs in `.do/` directory
2. **Add GitHub secrets** listed above
3. **Update repository references** in `.do/app-*.yaml` files
4. **Push to main branch** to trigger deployments

## Path-Based Deployment

Each workflow only runs when files in specific paths change:
- API: Go modules and shared libraries
- Web App: React app and shared TypeScript types
- Docs: Documentation files
- Marketing: Marketing site files

This ensures efficient deployments - only changed applications are rebuilt and deployed.