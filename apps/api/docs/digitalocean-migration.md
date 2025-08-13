# Digital Ocean Agent Configuration Migration Guide

## Overview

This guide helps you migrate from the old Digital Ocean configuration (which included `project_id` and `region`) to the simplified configuration that only requires the agent endpoint and access key.

## What Changed?

### Before (Old Configuration)

The old configuration mistakenly included Digital Ocean API-level settings that weren't needed for agent interactions:

```bash
# Old environment variables
DIGITALOCEAN_ACCESS_KEY=your-access-key
DIGITALOCEAN_AGENT_ENDPOINT=https://agent.ondigitalocean.app
DIGITALOCEAN_PROJECT_ID=some-project-id  # NOT NEEDED
DIGITALOCEAN_REGION=nyc1                 # NOT NEEDED
```

### After (New Configuration)

The new configuration only includes what's actually needed to interact with the agent:

```bash
# New environment variables
DIGITALOCEAN_AGENT_ACCESS_KEY=your-agent-access-key  # Note: renamed for clarity
DIGITALOCEAN_AGENT_ENDPOINT=https://agent.ondigitalocean.app
```

## Migration Steps

### 1. Update Environment Variables

#### For Docker Deployments

Update your `docker-compose.yml` or environment file:

```yaml
# Remove these lines:
# - DIGITALOCEAN_PROJECT_ID=...
# - DIGITALOCEAN_REGION=...

# Update this line:
# OLD: DIGITALOCEAN_ACCESS_KEY=...
# NEW:
- DIGITALOCEAN_AGENT_ACCESS_KEY=your-agent-access-key
```

#### For Kubernetes Deployments

Update your ConfigMap or Secret:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: api-secrets
stringData:
  # Remove these:
  # DIGITALOCEAN_PROJECT_ID: "..."
  # DIGITALOCEAN_REGION: "..."
  
  # Rename this:
  DIGITALOCEAN_AGENT_ACCESS_KEY: "your-agent-access-key"  # was DIGITALOCEAN_ACCESS_KEY
  DIGITALOCEAN_AGENT_ENDPOINT: "https://agent.ondigitalocean.app"
```

#### For Local Development

Update your `.env` file:

```bash
# Remove these lines
# DIGITALOCEAN_PROJECT_ID=...
# DIGITALOCEAN_REGION=...

# Rename this variable
DIGITALOCEAN_AGENT_ACCESS_KEY=your-agent-access-key  # was DIGITALOCEAN_ACCESS_KEY
```

### 2. Verify Your Access Key

**Important**: Make sure you're using the agent-specific access key, NOT your Digital Ocean API token.

To get the correct access key:

1. Log into [Digital Ocean Control Panel](https://cloud.digitalocean.com)
2. Navigate to **Agent Platform** → Your Workspace → Your Agent
3. Go to the **Settings** tab
4. In **Endpoint Access Keys**, create or copy an existing key

### 3. Update Configuration Files (if applicable)

If you're using YAML configuration files instead of environment variables:

#### Old Format (config.yaml)
```yaml
digitalocean:
  access_key: "your-key"
  agent_endpoint: "https://agent.ondigitalocean.app"
  project_id: "some-id"     # Remove this
  region: "nyc1"            # Remove this
```

#### New Format (config.yaml)
```yaml
digitalocean:
  agent_access_key: "your-agent-key"  # Note: renamed field
  agent_endpoint: "https://agent.ondigitalocean.app"
```

### 4. Deploy the Updated API

After updating your configuration:

```bash
# For Docker
docker-compose down
docker-compose up -d

# For Kubernetes
kubectl apply -f your-config.yaml
kubectl rollout restart deployment/api-deployment

# For local development
# Just restart your API server
```

### 5. Verify the Migration

Test that the agent integration still works:

```bash
# Test the agent endpoint
curl -X POST http://your-api/api/agent/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "message": "Test message",
    "user_id": "test-user-id"
  }'
```

You should receive a response from the AI agent if everything is configured correctly.

## Troubleshooting

### Error: "Digital Ocean agent not configured"

This means the environment variables aren't set correctly. Check:

1. The variable names are exactly `DIGITALOCEAN_AGENT_ACCESS_KEY` and `DIGITALOCEAN_AGENT_ENDPOINT`
2. Both variables have values
3. The API server was restarted after changing environment variables

### Error: "401 Unauthorized" from Agent

This means the access key is invalid. Verify:

1. You're using the agent access key, not the DO API token
2. The key hasn't been regenerated in the DO console
3. There are no extra spaces or characters in the key

### Error: "Cannot connect to agent"

Check that:

1. The agent endpoint URL is correct
2. The agent is still deployed and running in Digital Ocean
3. There are no network/firewall issues

## Rollback Instructions

If you need to rollback to the old configuration:

1. The old code still works but ignores `project_id` and `region`
2. Keep using the old environment variable names if needed
3. The system will function normally, just with unnecessary configuration

## Benefits of the New Configuration

1. **Simpler**: Only includes what's actually needed
2. **Clearer**: Variable names indicate these are agent-specific settings
3. **More Secure**: Reduces confusion about which credentials are needed
4. **Correct**: Aligns with how Digital Ocean agents actually work

## Questions?

If you encounter any issues during migration:

1. Check the [Digital Ocean Agent Documentation](./digitalocean-agent.md)
2. Review the agent logs in the Digital Ocean console
3. Verify your configuration with the `.env.example` file

## Timeline

- **Immediate**: New deployments should use the new configuration
- **30 days**: Existing deployments should migrate to the new configuration
- **Future**: The old field names may be deprecated in a future release