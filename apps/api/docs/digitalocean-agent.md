# Digital Ocean Gradient Platform Agent Integration

## Overview

The ZKGenomics API integrates with Digital Ocean's Gradient Platform to provide AI-powered responses for genetic queries. The agent runs as a standalone service on Digital Ocean's infrastructure and is accessed via its own endpoint.

## Architecture

The Digital Ocean agent integration follows a simple client-server model:

1. **Agent Deployment**: The AI agent is deployed on Digital Ocean's Gradient Platform
2. **Endpoint Access**: Each agent gets its own unique endpoint URL (e.g., `https://agent-abc123.ondigitalocean.app`)
3. **Authentication**: Access is controlled via agent-specific access keys (not DO API tokens)
4. **API Format**: The agent endpoints follow the OpenAI-compatible API format

## Configuration

### Environment Variables

The agent integration requires only two configuration values:

```bash
# Agent-specific access key (NOT your Digital Ocean API token)
DIGITALOCEAN_AGENT_ACCESS_KEY=your-agent-access-key-here

# Agent endpoint URL
DIGITALOCEAN_AGENT_ENDPOINT=https://your-agent-id.ondigitalocean.app
```

### Important Notes

- **No DO API Token Needed**: The agent runs independently once deployed. You don't need your Digital Ocean API credentials.
- **Agent Access Keys**: These are created specifically for the agent endpoint, not your general DO account.
- **No Project ID/Region**: The agent endpoint is self-contained and doesn't require project or region configuration.

## Setting Up an Agent

### 1. Create an Agent in Digital Ocean

1. Log into the [Digital Ocean Control Panel](https://cloud.digitalocean.com)
2. Navigate to **Agent Platform** in the left menu
3. Create a new agent workspace or select an existing one
4. Create a new agent with your desired configuration
5. Note the agent's endpoint URL

### 2. Set Agent Endpoint Availability

By default, agent endpoints are private. To use them from your API:

1. In the agent's **Overview** tab, scroll to the **ENDPOINT** section
2. Click **Edit** and set availability as needed:
   - **Private**: Only accessible with access keys (recommended)
   - **Public**: Allows chatbot embedding, but API calls still require access keys

### 3. Create an Access Key

1. In the agent's **Settings** tab
2. Go to **Endpoint Access Keys** section
3. Click **Create Key**
4. Provide a name for the key
5. Copy and securely store the generated key (it won't be shown again)

### 4. Configure Your API

Add the configuration to your `.env` file:

```bash
DIGITALOCEAN_AGENT_ACCESS_KEY=your-generated-access-key
DIGITALOCEAN_AGENT_ENDPOINT=https://agent-abc123.ondigitalocean.app
```

## API Integration

### How It Works

The `AgentService` in the API:

1. Checks if a message contains genetic queries (e.g., BRCA1)
2. Retrieves relevant ZK proof data if available
3. Sends the message with context to the Digital Ocean agent
4. Returns the AI-generated response

### Request Flow

```mermaid
graph LR
    A[Client Request] --> B[API AgentController]
    B --> C[AgentService]
    C --> D{Check Query Type}
    D -->|BRCA Query| E[Get ZK Proofs]
    E --> F[Add Proof Context]
    D -->|General Query| G[Basic Context]
    F --> H[DO Agent Client]
    G --> H
    H --> I[Agent Endpoint]
    I --> J[AI Response]
    J --> K[Client Response]
```

### Example Request

```bash
curl -X POST http://localhost:8080/api/agent/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "message": "What does my BRCA1 status mean?",
    "user_id": "user-uuid-here"
  }'
```

### Example Response

```json
{
  "response": "Based on your verified ZK proof from 2024-01-15, your BRCA1 analysis shows...",
  "proof_used": true
}
```

## Code Structure

### Key Files

- `internal/service/agent_service.go` - Main agent service logic
- `internal/service/digitalocean_client.go` - DO agent API client
- `internal/api/agent_controller.go` - HTTP endpoint handlers
- `internal/config/config.go` - Configuration structures

### Configuration Model

```go
type DigitalOceanConfig struct {
    AgentAccessKey string // Agent-specific access key
    AgentEndpoint  string // Agent's standalone endpoint URL
}
```

## Troubleshooting

### Agent Not Configured Error

If you see "Digital Ocean agent not configured" errors:

1. Verify both environment variables are set
2. Check that the access key is valid
3. Ensure the agent endpoint URL is correct

### Authentication Failures

If requests fail with 401/403 errors:

1. Verify the access key is correct
2. Ensure you're using the agent access key, not the DO API token
3. Check that the key hasn't been revoked or regenerated

### Connection Issues

If the agent doesn't respond:

1. Verify the agent is deployed and running in DO
2. Check the endpoint URL is correct
3. Test the endpoint directly with curl:

```bash
curl -X POST https://your-agent.ondigitalocean.app/api/v1/chat/completions \
  -H "Authorization: Bearer YOUR_AGENT_ACCESS_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "test"}],
    "stream": false
  }'
```

## Security Considerations

1. **Keep Access Keys Secure**: Never commit access keys to version control
2. **Use Environment Variables**: Always load keys from environment variables
3. **Rotate Keys Regularly**: Periodically regenerate access keys
4. **Monitor Usage**: Check agent logs in DO for suspicious activity
5. **Use Private Endpoints**: Unless you need public chatbot embedding, keep endpoints private

## Future Enhancements

- [ ] Add response caching for common queries
- [ ] Implement retry logic with exponential backoff
- [ ] Add metrics and monitoring for agent performance
- [ ] Support for streaming responses
- [ ] Include retrieval information for citations