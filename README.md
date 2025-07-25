# ZKGenomics Monorepo

A unified monorepo for all ZKGenomics applications and packages, enabling privacy-preserving genomic data analysis using zero-knowledge proofs.

## 🏗️ Architecture

This monorepo consolidates all ZKGenomics repositories into a single workspace with clear separation of concerns:

```
zkg-monorepo/
├── apps/                    # Applications
│   ├── api/                 # Backend API (Go) - REST API with PostgreSQL
│   ├── cli/                 # CLI tool (Go) - Command-line interface
│   ├── docs/                # Documentation site (Docusaurus 3.8)
│   ├── marketing-site/      # Marketing website (Astro 5.x + React 19)
│   └── web-app/             # Web application (React 19 + Vite 6.x)
├── libs/                    # Shared Go libraries
│   ├── auth/                # Authentication & authorization utilities
│   ├── config/              # Configuration management
│   └── database/            # Database utilities, migrations & seeders
├── packages/                # Reusable packages
│   ├── proofs/              # Core ZK proofs library (Go + Consensys Gnark)
│   └── shared-types/        # TypeScript type definitions (@zkgenomics/shared-types)
└── tools/                   # Build & deployment tools
    ├── docker/              # Docker configurations (distributed per app)
    └── scripts/             # Build & deployment scripts
```

## 🚀 Quick Start

### Prerequisites

- **Node.js**: ≥20.0.0
- **pnpm**: ≥9.0.0 (currently using 10.12.4)
- **Go**: 1.24.4
- **Docker**: Latest stable version
- **PostgreSQL**: For API database (if running locally)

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

All scripts use Turborepo 2.5.5 for optimal caching and parallelization:

```bash
# Development
pnpm dev          # Start all applications in development mode
pnpm build        # Build all applications and packages
pnpm test         # Run tests across all packages
pnpm lint         # Lint all code (ESLint 9.x + gofmt)
pnpm format       # Format all code
pnpm type-check   # TypeScript type checking
pnpm clean        # Clean all build artifacts
```

**Note**: Turborepo intelligently handles mixed Go/JavaScript builds with proper dependency resolution and caching.

### Working with Specific Applications

#### Web Application (React 19 + Vite 6.x)
```bash
cd apps/web-app
pnpm dev          # Start development server (typically :5173)
pnpm build        # Build for production (outputs to dist/)
pnpm preview      # Preview production build
pnpm lint         # ESLint with React hooks plugin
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

#### Documentation (Docusaurus 3.8)
```bash
cd apps/docs
pnpm start        # Start development server (typically :3000)
pnpm build        # Build static site (outputs to build/)
pnpm serve        # Serve built site locally
pnpm type-check   # TypeScript checking
```

#### Marketing Site (Astro 5.x + React 19)
```bash
cd apps/marketing-site
pnpm dev          # Start development server (typically :4321)
pnpm build        # Build static site (outputs to dist/)
pnpm preview      # Preview production build
pnpm type-check   # TypeScript checking
```

### Go Workspace Management

This monorepo uses Go 1.24.4 workspaces for managing 6 Go modules:
- `apps/api` - REST API server
- `apps/cli` - Command-line tool  
- `libs/auth` - Authentication utilities
- `libs/config` - Configuration management
- `libs/database` - Database utilities & migrations
- `packages/proofs` - Core ZK proofs library

```bash
# Sync workspace dependencies
go work sync

# Add new module to workspace
go work use ./path/to/new/module

# Build all Go modules
go build ./...

# Test all Go modules
go test ./...

# Run specific module
cd apps/api && go run main.go
cd apps/cli && go run cmd/main.go
```

## 📦 Package Management

### JavaScript/TypeScript (4 projects)
- **Package Manager**: pnpm 10.12.4 with workspaces
- **Build System**: Turborepo 2.5.5
- **Workspace Config**: `pnpm-workspace.yaml` includes `apps/*`, `packages/*`, `libs/*`, `tools/*`
- **Dependencies**: Centralized lockfile (`pnpm-lock.yaml`) with workspace protocol
- **Shared Types**: `@zkgenomics/shared-types` consumed via `workspace:*`

### Go (6 modules)
- **Module Management**: Go 1.24.4 workspaces (`go.work`)
- **Dependencies**: Individual `go.mod` files with shared workspace resolution
- **Cross-module**: Automatic dependency resolution between internal modules
- **Shared Libraries**: `libs/*` available to all applications via workspace

## 🧪 Testing

Run tests across the entire monorepo:

```bash
# All tests (Turborepo handles mixed JS/Go intelligently)
pnpm test

# Go tests only (all workspace modules)
go test ./...

# JavaScript/TypeScript tests only
pnpm test --filter="apps/web-app" --filter="apps/docs" --filter="apps/marketing-site" --filter="packages/shared-types"

# Test specific application
pnpm test --filter="web-app"  # React app tests
cd apps/api && go test ./...   # API tests
cd packages/proofs && go test ./...  # ZK proofs tests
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

# Build ZK proofs library (if needed)
cd packages/proofs && go build ./...

# Build all Go modules
go build ./...  # From monorepo root
```

## 🐳 Docker

Each application has its own Dockerfile:
- `apps/api/Dockerfile` - Go API server
- `apps/web-app/Dockerfile` - React application  
- `apps/docs/Dockerfile` - Docusaurus documentation
- `apps/marketing-site/Dockerfile` - Astro marketing site

```bash
# API server with database
cd apps/api && docker compose up -d

# Build individual application
cd apps/web-app && docker build -t zkgenomics-web .
cd apps/api && docker build -t zkgenomics-api .
```

**Note**: Centralized Docker configurations in `tools/docker/` are planned but not yet implemented.

## 🔧 Configuration

### Environment Variables
- Copy `.env.example` to `.env` in each application directory (where available)
- Configure database connections, API keys, and other secrets
- Never commit `.env` files to version control

### Application Configs
- **API**: `apps/api/config.yaml` - Server configuration, database settings
- **CLI**: `apps/cli/config.example.json` - CLI tool configuration template
- **Web App**: Environment variables and `vite.config.ts` - Vite build configuration
- **Docs**: `docusaurus.config.ts` - Documentation site configuration
- **Marketing**: `astro.config.mjs` - Astro build configuration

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
- **proofs**: Core zero-knowledge proof generation and verification (Go + Consensys Gnark)
  - Supports BRCA1, eye color, chromosome analysis, and dynamic proofs
  - VCF file processing capabilities
- **shared-types**: TypeScript type definitions shared across applications
  - Comprehensive types for auth, genomic data, API responses, React components
  - Currently consumed by web-app, available for all TypeScript projects

## 🤝 Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Run tests: `pnpm test`
4. Run linting: `pnpm lint`
5. Build to ensure no breakages: `pnpm build`
6. Submit a pull request

### Code Style
- **JavaScript/TypeScript**: ESLint 9.x + TypeScript-ESLint 8.x (Prettier configuration available)
- **Go**: `gofmt` (automatic formatting) + standard Go conventions
- **Commit messages**: Conventional Commits format recommended
- **Linting**: Run `pnpm lint` for comprehensive linting across all projects

## 📚 Additional Resources

- [Architecture Documentation](./CLAUDE.md) - Detailed monorepo architecture and implementation status
- [API Documentation](./apps/docs/) - Technical documentation (Docusaurus)
- [ZK Proofs Library](./packages/proofs/) - Core zero-knowledge proofs implementation
- [Shared Types](./packages/shared-types/) - TypeScript type definitions
- [Project Tasks](./TODO.md) - Current development tasks and roadmap

## 📄 License

MIT License - see [LICENSE](./LICENSE) for details.

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/zkgenomics/monorepo/issues)
- **Documentation**: [docs/](./apps/docs/)
- **Discussions**: [GitHub Discussions](https://github.com/zkgenomics/monorepo/discussions)