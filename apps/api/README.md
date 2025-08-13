# ZKGenomics API

## Getting Started with Docker Compose

This project uses Docker Compose to run both the API and PostgreSQL database in containers.

### Prerequisites

- Docker and Docker Compose installed on your machine
- Git (to clone the repository)

### Setup and Run

1. Clone the repository:

   ```
   git clone https://github.com/zkgenomics/zkgenomics-api.git
   cd zkgenomics-api
   ```

2. Start the services:

   ```
   docker-compose up -d
   ```

3. Check service status:

   ```
   docker-compose ps
   ```

4. View logs:

   ```
   docker-compose logs -f
   ```

5. Access the API:

   - The API will be available at `http://localhost:8080`
   - Health check endpoint: `http://localhost:8080/health`

6. Stop the services:
   ```
   docker-compose down
   ```

### Database Connection

PostgreSQL will be available at:

- Host: localhost
- Port: 5433
- Username: zkgenomics
- Password: zkgenomics_password
- Database: zkgenomics

### Development

For local development, you can start just the database:

```
docker-compose up -d postgres
```

## Digital Ocean AI Agent Integration (Optional)

The API can integrate with Digital Ocean's Gradient Platform AI agents to provide intelligent responses for genetic queries.

### Configuration

To enable the AI agent integration, set these environment variables:

```bash
# Agent-specific access key (create in DO console for your agent)
DIGITALOCEAN_AGENT_ACCESS_KEY=your-agent-access-key

# Agent endpoint URL (provided when you deploy an agent)
DIGITALOCEAN_AGENT_ENDPOINT=https://your-agent-id.ondigitalocean.app
```

### Setup Steps

1. Create an agent in [Digital Ocean Control Panel](https://cloud.digitalocean.com) → Agent Platform
2. Create an access key for the agent in its Settings tab
3. Copy the agent endpoint URL from the Overview tab
4. Add the configuration to your `.env` file or docker-compose.yml

### Important Notes

- The agent access key is NOT your Digital Ocean API token
- The agent runs independently - no project ID or region needed
- See [docs/digitalocean-agent.md](docs/digitalocean-agent.md) for detailed setup

### Testing the Agent

Once configured, test the agent endpoint:

```bash
curl -X POST http://localhost:8080/api/agent/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "message": "What is BRCA1?",
    "user_id": "test-user-id"
  }'
```

## TODO

- [ ] change "genomics_controller" to "proof_controller" 
- [ ] remove/move VCF file management to CLI (will be done client side)
