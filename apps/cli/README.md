# zkgenomics CLI

A command-line interface tool for interacting with the zkgenomics platform. This CLI provides authentication, data management, and genomics operations from the command line.

## Features

- **Authentication**: Secure login/logout with token-based authentication
- **Configuration Management**: Automatic configuration and credential storage
- **API Integration**: Built-in HTTP client for zkgenomics API
- **Interactive Commands**: User-friendly prompts and confirmations
- **Status Monitoring**: Check authentication status and user information

## Installation

### From Source

```bash
git clone https://github.com/zkgenomics/zkgenomics-cli.git
cd zkgenomics-cli
go build -o zkgenomics ./cmd
```

### Using Go Install

```bash
go install github.com/zkgenomics/zkgenomics-cli/cmd@latest
```

## Quick Start

1. **Check your status**:
   ```bash
   ./zkgenomics status
   ```

2. **Login to your account**:
   ```bash
   ./zkgenomics login
   ```
   You'll be prompted for your email and password.

3. **Verify you're logged in**:
   ```bash
   ./zkgenomics whoami
   ```

4. **Logout when done**:
   ```bash
   ./zkgenomics logout
   ```

## Available Commands

### Authentication Commands

- **`login`** - Login to zkgenomics with your credentials
  ```bash
  zkgenomics login
  ```
  Interactive command that prompts for email and password.

- **`logout`** - Logout and clear stored credentials
  ```bash
  zkgenomics logout
  ```

- **`status`** / **`whoami`** - Show current authentication status
  ```bash
  zkgenomics status
  zkgenomics whoami  # alias
  ```

### General Commands

- **`version`** - Show version information
  ```bash
  zkgenomics version
  ```

- **`help`** - Show help for any command
  ```bash
  zkgenomics help
  zkgenomics help login
  ```

## Configuration

The CLI automatically manages configuration in `~/.zkgenomics/config.json`. This file contains:

- API base URL
- Authentication token (when logged in)
- User information

### Default Configuration

```json
{
  "api_base_url": "https://api.zkgenomics.xyz"
}
```

### Authenticated Configuration

```json
{
  "api_base_url": "https://api.zkgenomics.xyz",
  "auth_token": "your-jwt-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "name": "User Name"
  }
}
```

## API Integration

The CLI includes a comprehensive API client package (`pkg/api/`) with the following features:

### Client Features

- **HTTP Client**: Configurable timeout and request handling
- **Authentication**: Bearer token authentication
- **Error Handling**: Structured API error responses
- **Request/Response**: JSON marshaling/unmarshaling

### Available API Methods

- `Login(email, password)` - Authenticate user
- `VerifyToken()` - Verify current token validity
- `CheckHealth()` - API health check
- `Ping()` - Simple connectivity test

### Usage Example

```go
import "github.com/zkgenomics/zkgenomics-cli/pkg/api"

client := api.NewClient("https://api.zkgenomics.xyz")
loginResp, err := client.Login("user@example.com", "password")
if err != nil {
    log.Fatal(err)
}
fmt.Printf("Welcome %s!\n", loginResp.User.Name)
```

## Package Structure

```
zkgenomics-cli/
├── cmd/                    # Command-line interface
│   ├── main.go
│   └── zkgenomics/
│       ├── root.go         # Root command
│       ├── login.go        # Login command
│       ├── logout.go       # Logout command
│       ├── status.go       # Status command
│       └── version.go      # Version command
├── pkg/                    # Reusable packages
│   ├── api/                # API client
│   │   ├── client.go       # HTTP client and auth
│   │   ├── auth.go         # Token verification
│   │   └── health.go       # Health checks
│   ├── config/             # Configuration management
│   │   └── config.go       # Config load/save
│   └── utils/              # Utilities
│       └── input.go        # User input helpers
├── go.mod
├── go.sum
└── README.md
```

## Development

### Prerequisites

- Go 1.21 or later
- Access to zkgenomics API

### Building

```bash
# Install dependencies
go mod tidy

# Build the CLI
go build -o zkgenomics ./cmd

# Run tests
go test ./...
```

### Adding New Commands

1. Create a new file in `cmd/zkgenomics/`
2. Define your command using Cobra
3. Add the command to the root command in `init()`

Example:
```go
var myCmd = &cobra.Command{
    Use:   "mycmd",
    Short: "My new command",
    RunE:  runMyCmd,
}

func init() {
    rootCmd.AddCommand(myCmd)
}
```

### Extending the API Client

Add new methods to the appropriate files in `pkg/api/`:

```go
func (c *Client) MyAPICall() (*MyResponse, error) {
    resp, err := c.makeRequest("GET", "/my-endpoint", nil)
    // ... handle response
    return result, nil
}
```

## Security

- **Token Storage**: Tokens are stored with restricted file permissions (0600)
- **Password Input**: Passwords are not echoed to the terminal
- **HTTPS**: All API communication uses HTTPS
- **Token Validation**: Tokens are verified before use

## Troubleshooting

### Common Issues

1. **"failed to load configuration"**
   - Check if you have permission to write to your home directory
   - Verify the `~/.zkgenomics/` directory exists

2. **"login failed"**
   - Verify your email and password
   - Check your internet connection
   - Ensure the API URL is correct

3. **"token verification failed"**
   - Your session may have expired, try logging in again
   - Check if the API is accessible

### Debug Mode

Set environment variable for verbose output:
```bash
export ZKGENOMICS_DEBUG=true
zkgenomics login
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, please contact:
- Email: support@zkgenomics.xyz
- Documentation: https://docs.zkgenomics.xyz
- Issues: https://github.com/zkgenomics/zkgenomics-cli/issues
