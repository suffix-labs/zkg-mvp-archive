# ZKGenomics Monorepo

A unified monorepo for all ZKGenomics applications and packages, enabling privacy-preserving genomic data analysis using zero-knowledge proofs.

## 🏗️ Architecture

This monorepo consolidates all ZKGenomics repositories into a single workspace with clear separation of concerns:

```
zkg-monorepo/
├── apps/                    # Applications
│   ├── api/                 # Backend API (Go)
│   ├── cli/                 # CLI tool (Go) 
│   ├── docs/                # Documentation site (Docusaurus)
│   ├── marketing-site/      # Marketing website (Astro)
│   └── web-app/             # Web application (React)
├── libs/                    # Shared libraries
│   ├── auth/                # Authentication utilities (Go)
│   ├── config/              # Configuration management (Go)
│   └── database/            # Database utilities & migrations (Go)
├── packages/                # Reusable packages
│   ├── proofs/              # Core ZK proofs library (Go)
│   └── shared-types/        # TypeScript type definitions
└── tools/                   # Build & deployment tools
    ├── docker/              # Docker configurations
    └── scripts/             # Build & deployment scripts
```

## 🚀 Quick Start

### Prerequisites

- **Node.js**: ≥20.0.0
- **pnpm**: ≥9.0.0 
- **Go**: 1.24.4
- **Docker**: Latest stable version

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd zkg-monorepo
```

2. Install JavaScript dependencies:
```bash
pnpm install
```

3. Initialize Go workspace:
```bash
go work sync
```

## 🛠️ Development

### Available Scripts

All scripts use Turborepo for optimal caching and parallelization:

```bash
# Development
pnpm dev          # Start all applications in development mode
pnpm build        # Build all applications and packages
pnpm test         # Run tests across all packages
pnpm lint         # Lint all code
pnpm format       # Format all code
pnpm type-check   # TypeScript type checking
pnpm clean        # Clean all build artifacts
```

### Working with Specific Applications

#### Web Application (React)
```bash
cd apps/web-app
pnpm dev          # Start development server
pnpm build        # Build for production
pnpm preview      # Preview production build
```

#### API Server (Go)
```bash
cd apps/api
go run main.go    # Start development server
go build          # Build binary
go test ./...     # Run tests
```

#### CLI Tool (Go)
```bash
cd apps/cli
go run cmd/main.go --help    # Show CLI help
go build -o zkgenomics cmd/main.go  # Build CLI binary
```

#### Documentation (Docusaurus)
```bash
cd apps/docs
pnpm start        # Start development server
pnpm build        # Build static site
```

#### Marketing Site (Astro)
```bash
cd apps/marketing-site
pnpm dev          # Start development server
pnmp build        # Build static site
```

### Go Workspace Management

This monorepo uses Go workspaces for managing Go modules:

```bash
# Sync workspace dependencies
go work sync

# Add new module to workspace
go work use ./path/to/new/module

# Build all Go modules
go build ./...

# Test all Go modules
go test ./...
```

## 📦 Package Management

### JavaScript/TypeScript
- **Package Manager**: pnpm with workspaces
- **Build System**: Turborepo
- **Dependencies**: Managed via `pnpm-workspace.yaml`

### Go
- **Module Management**: Go workspaces (`go.work`)
- **Dependencies**: Standard Go modules with `go.mod`
- **Cross-module**: Handled automatically by workspace

## 🧪 Testing

Run tests across the entire monorepo:

```bash
# All tests
pnpm test

# Go tests only
go test ./...

# JavaScript tests only  
pnpm test --filter="!apps/api" --filter="!apps/cli" --filter="!libs/*" --filter="!packages/proofs"
```

## 🏭 Production Build

Build all applications for production:

```bash
# Build everything
pnpm build

# Build specific app
pnpm build --filter=web-app
pnpm build --filter=docs
```

For Go applications:
```bash
# Build API server
cd apps/api && go build -o api main.go

# Build CLI tool
cd apps/cli && go build -o zkgenomics cmd/main.go
```

## 🐳 Docker

Docker configurations are centralized in `tools/docker/`:

```bash
# Start development environment
docker-compose up -d

# Build production images
docker-compose -f docker-compose.prod.yml build
```

## 🔧 Configuration

### Environment Variables
- Copy `.env.example` to `.env` in each application directory
- Configure database connections, API keys, and other secrets
- Never commit `.env` files to version control

### Application Configs
- API: `apps/api/config.yaml`
- CLI: `apps/cli/config.example.json`
- Web App: Environment variables and `vite.config.ts`

## 📁 Project Structure Details

### Applications (`apps/`)
- **api**: Go-based REST API server with PostgreSQL
- **cli**: Command-line interface for ZKGenomics operations
- **docs**: Technical documentation built with Docusaurus
- **marketing-site**: Public website built with Astro
- **web-app**: React-based user interface

### Libraries (`libs/`)
Shared Go libraries used across applications:
- **auth**: Authentication and authorization utilities
- **config**: Configuration management
- **database**: Database connections, migrations, and utilities

### Packages (`packages/`)
- **proofs**: Core zero-knowledge proof generation and verification
- **shared-types**: TypeScript type definitions shared across applications

## 🤝 Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Run tests: `pnpm test`
4. Run linting: `pnpm lint`
5. Build to ensure no breakages: `pnpm build`
6. Submit a pull request

### Code Style
- JavaScript/TypeScript: ESLint + Prettier
- Go: `gofmt` + `golint`
- Commit messages: Conventional Commits format

## 📚 Additional Resources

- [Architecture Documentation](./CLAUDE.md)
- [API Documentation](./apps/docs/)
- [ZK Proofs Library](./packages/proofs/README.md)
- [Deployment Guide](./tools/docker/README.md)

## 📄 License

MIT License - see [LICENSE](./LICENSE) for details.

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/zkgenomics/monorepo/issues)
- **Documentation**: [docs/](./apps/docs/)
- **Discussions**: [GitHub Discussions](https://github.com/zkgenomics/monorepo/discussions)