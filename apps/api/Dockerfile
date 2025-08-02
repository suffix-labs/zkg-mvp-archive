# Nix builder stage - uses exact same environment as development
FROM nixos/nix:latest AS nix-builder

# Copy flake files and source
COPY flake.nix flake.lock ./
COPY . /src
WORKDIR /src

# Enable experimental features for flakes
RUN echo "experimental-features = nix-command flakes" >> /etc/nix/nix.conf

# Build in development environment to ensure exact same tools
RUN nix develop --command bash -c "cd apps/api && go build -o bin/api main.go"

# Copy binary and calculate runtime dependencies
RUN mkdir -p /tmp/nix-closure
RUN cp /src/apps/api/bin/api /tmp/nix-closure/

# Production stage - minimal runtime
FROM alpine:3.18

WORKDIR /app

# Add necessary runtime packages
RUN apk add --no-cache ca-certificates tzdata

# Copy the binary from the nix builder stage
COPY --from=nix-builder /tmp/nix-closure/api /app/api
RUN chmod +x /app/api

# Run the application
CMD ["/app/api"]
