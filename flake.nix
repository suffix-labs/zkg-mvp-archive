{
  description = "ZKGenomics monorepo development environment";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
      in
      {
        devShells.default = pkgs.mkShell {
          buildInputs = with pkgs; [
            # Go development
            go_1_24
            golangci-lint
            
            # Node.js development  
            nodejs_20
            pnpm
            
            # Additional tools
            git
            curl
            jq
            
            # Docker for containerization
            docker
            docker-compose
          ];

          shellHook = ''
            echo "🚀 ZKGenomics development environment loaded!"
            echo "Go version: $(go version)"
            echo "Node.js version: $(node --version)"
            echo "pnpm version: $(pnpm --version)"
            echo "golangci-lint version: $(golangci-lint --version)"
            echo ""
            echo "Available commands:"
            echo "  pnpm dev     - Start all applications in development"
            echo "  pnpm build   - Build all packages"
            echo "  pnpm test    - Run all tests"
            echo "  pnpm lint    - Run linting"
            echo "  pnpm format  - Format code"
            echo ""
          '';

          # Environment variables
          GOROOT = "${pkgs.go_1_24}/share/go";
          GO111MODULE = "on";
          
          # Node.js environment
          NODE_OPTIONS = "--max-old-space-size=4096";
        };
      });
}