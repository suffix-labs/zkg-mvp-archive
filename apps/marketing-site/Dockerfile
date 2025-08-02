# Nix builder stage - uses exact same environment as development
FROM nixos/nix:latest AS nix-builder

# Copy flake files and source
COPY flake.nix flake.lock ./
COPY . /src
WORKDIR /src

# Enable experimental features for flakes
RUN echo "experimental-features = nix-command flakes" >> /etc/nix/nix.conf

# Build using the same Nix environment as development
RUN nix develop --command bash -c "pnpm install --frozen-lockfile && pnpm turbo build --filter=zkgenmics-marketing-site"

# Production stage - serve with nginx
FROM nginx:alpine

# Copy built site to nginx html directory
COPY --from=nix-builder /src/apps/marketing-site/dist /usr/share/nginx/html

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