# Build stage
FROM golang:1.24-alpine AS builder

WORKDIR /app

# Install required dependencies
RUN apk add --no-cache git

# Copy go mod and sum files
COPY go.mod go.sum ./

# Download dependencies
RUN go mod download

# Copy source code
COPY . .

# Build the application with verbose output
RUN CGO_ENABLED=0 GOOS=linux go build -v -a -installsuffix cgo -o main ./cmd
RUN ls -la
RUN chmod +x main

# Final stage
FROM alpine:3.18

WORKDIR /app

# Add necessary runtime packages
RUN apk add --no-cache ca-certificates tzdata

# Copy the binary from the builder stage
COPY --from=builder /app/main /app/main
RUN ls -la /app && chmod +x /app/main

# Run the application with full path
CMD ["/app/main"]
