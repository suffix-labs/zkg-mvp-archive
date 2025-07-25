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

## TODO 

- [ ] change "genomics_controller" to "proof_controller" 
- [ ] remove/move VCF file management to CLI (will be done client side)
