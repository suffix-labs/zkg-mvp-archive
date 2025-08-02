---
sidebar_position: 2
---

# System Architecture

ZKGenomics uses a distributed architecture where genomic data remains with data providers while enabling secure research queries through zero-knowledge proofs.

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Researchers   │    │  ZKGenomics     │    │ Data Providers  │
│   (Web App)     │◄──►│   Platform      │◄──►│   (Local CLI)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │                        │
                              ▼                        ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │   Blockchain    │    │   Genomic Data  │
                       │  (Future)       │    │  (Stays Local)  │
                       └─────────────────┘    └─────────────────┘
```

## Core Components

### Web Application

**Purpose**: Research interface for query submission and result analysis

**Key Features**:

- Query builder supporting trait-based and dynamic genomic queries
- Real-time query status tracking and progress monitoring
- Cryptographic proof verification and result visualization
- Multi-provider dataset access and management

**Technology**: React/TypeScript frontend with secure authentication

### API Platform

**Purpose**: Central coordination layer connecting researchers with data providers

**Key Features**:

- Query routing and load balancing across data providers
- User authentication and session management
- Proof storage, retrieval, and verification
- Comprehensive audit logging and compliance tracking

**Endpoints**:

- `POST /query/new` - Submit genomic queries
- `GET /query/userQueries` - Track query status
- `POST /proof/upload` - Store generated proofs
- `GET /proof/proofs` - Retrieve user proofs
- `POST /proof/verify` - Verify proof validity

### CLI Integration Tool

**Purpose**: Local software for data providers to process queries securely

**Key Features**:

- HTTP server mode for receiving queries from platform
- Integration with existing VCF files and genomic databases
- Local zero-knowledge proof generation
- Secure communication with coordination platform

**Operation**:

```bash
# Start local server to accept queries
./zkgenomics serve --port 9000

# Authenticate with platform
./zkgenomics login
```

### Cryptographic Engine

**Purpose**: Zero-knowledge proof generation and verification

**Capabilities**:

- zk-SNARK proof generation using gnark library
- VCF file parsing and variant extraction
- Support for multiple proof types (trait, dynamic, chromosome)
- Efficient circuit compilation and witness generation

## Data Flow

### Query Processing

1. **Submission**: Researcher submits query via web interface
2. **Authentication**: Platform validates user credentials and permissions
3. **Routing**: Query routed to appropriate data provider based on dataset availability
4. **Processing**: Data provider CLI processes query against local VCF files
5. **Proof Generation**: Zero-knowledge proof generated without transmitting raw data
6. **Verification**: Platform verifies proof validity before storage
7. **Delivery**: Verified proof returned to researcher for analysis

### Proof Types

- **Trait Proofs**: Pre-defined genetic traits (BRCA1, HERC2, eye color)
- **Dynamic Proofs**: Custom genomic positions with ref/alt alleles
- **Chromosome Proofs**: Chromosome-specific variant analysis

### Authentication Flow

- JWT-based authentication for all system participants
- Token-based authorization for API access
- Secure session management with automatic refresh
- Role-based access control (researcher vs. data provider)

## Security Architecture

### Data Protection

- **Local Processing**: All genomic data processing occurs within data provider's environment
- **Zero-Knowledge Proofs**: Only mathematical proofs transmitted, not raw data
- **Encryption**: All communications secured with HTTPS/TLS
- **Access Control**: Fine-grained permissions for query types and data access

### Privacy Guarantees

- **No Data Leakage**: Proofs mathematically guarantee no genomic information disclosure
- **Selective Disclosure**: Only query-specific results revealed
- **Data Sovereignty**: Data providers maintain complete control over their datasets
- **Audit Trail**: Complete record of all system interactions

### Security Measures

- Input validation and sanitization
- Rate limiting and abuse prevention
- Comprehensive security logging
- Regular security audits and updates

## Database Design

### Current State

PostgreSQL database with the following key entities:

- **Users**: Authentication and profile information
- **Queries**: Query metadata, status, and tracking
- **Proofs**: Cryptographic proofs with verification data

### Proof Storage

Proofs stored as binary data with associated metadata:

- Proof type and generation parameters
- Verification key and public witness
- Timestamp and ownership information
- Query association and result status

## Blockchain Integration

### Current Implementation

- PostgreSQL for proof and metadata storage
- Centralized API coordination
- Traditional authentication and authorization

### Future Architecture

Migration to Starknet-based appchain providing:

**Smart Contract Features**:

- Immutable proof storage and retrieval
- Automated access control and permissions
- Transparent audit trail and governance
- Decentralized proof verification

**Benefits**:

- Eliminates central point of failure
- Provides transparent, tamper-proof records
- Enables community governance and protocol evolution
- Reduces trust requirements between parties

### Migration Strategy

1. **Phase 1**: Develop and test smart contracts on testnet
2. **Phase 2**: Implement hybrid architecture with dual storage
3. **Phase 3**: Migrate existing proofs to blockchain
4. **Phase 4**: Full decentralization with community governance

## Scalability Considerations

### Horizontal Scaling

- Multiple API instances behind load balancer
- Database partitioning by user or proof type
- Distributed proof generation across multiple data providers
- CDN integration for static content delivery

### Performance Optimization

- Parallel proof generation for multiple queries
- Optimized zk-SNARK circuits for genomic data
- Efficient VCF parsing and variant extraction
- Caching layer for frequently accessed proofs

### Network Growth

- Easy onboarding for new data providers
- Standardized integration protocols
- Support for diverse genomic data formats
- Automated scaling based on query volume

## Integration Requirements

### Data Provider Setup

- Compatible operating system (Linux, macOS, Windows)
- Minimum 4GB RAM for proof generation
- Network access to ZKGenomics platform
- Standard VCF format genomic data

### Researcher Access

- Modern web browser with JavaScript enabled
- Stable internet connection
- Valid researcher account credentials

### API Integration

- RESTful API with JSON request/response format
- JWT-based authentication
- Rate limiting and usage quotas
- Comprehensive error handling and status codes

## Monitoring and Observability

### Metrics Collection

- Query processing times and success rates
- Proof generation performance metrics
- System resource utilization
- User activity and usage patterns

### Logging Strategy

- Structured logging with correlation IDs
- Security event monitoring and alerting
- Error tracking and exception handling
- Compliance audit trail maintenance

### Health Monitoring

- Service health checks and status monitoring
- Database performance and availability tracking
- Network connectivity and latency monitoring
- Automated alerting for system issues

This architecture provides a robust foundation for privacy-preserving genomic research while maintaining the flexibility to evolve with advancing cryptographic and blockchain technologies.
