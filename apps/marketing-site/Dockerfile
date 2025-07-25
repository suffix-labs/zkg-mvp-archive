# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Enable corepack for pnpm
RUN corepack enable

# Copy package manager files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./

# Copy app-specific package.json
COPY apps/marketing-site/package.json ./apps/marketing-site/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build the marketing site
RUN pnpm --filter=zkgenmics-marketing-site build

# Production stage - serve with nginx
FROM nginx:alpine

# Copy built site to nginx html directory
COPY --from=builder /app/apps/marketing-site/dist /usr/share/nginx/html

# Copy nginx config for SPA routing
RUN echo 'server { \
    listen 80; \
    server_name localhost; \
    root /usr/share/nginx/html; \
    index index.html; \
    location / { \
        try_files $uri $uri/ /index.html; \
    } \
    error_page 404 /index.html; \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]