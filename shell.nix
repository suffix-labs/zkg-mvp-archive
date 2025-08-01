# Legacy Nix shell for backward compatibility
# Use `nix develop` (flake.nix) for the modern experience
{ pkgs ? import <nixpkgs> {} }:

pkgs.mkShell {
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
    echo "🚀 ZKGenomics development environment loaded (legacy shell.nix)!"
    echo "Consider using 'nix develop' for the modern flake experience."
    echo ""
    echo "Go version: $(go version)"
    echo "Node.js version: $(node --version)"
    echo "pnpm version: $(pnpm --version)"
    echo "golangci-lint version: $(golangci-lint --version)"
  '';

  # Environment variables
  GOROOT = "${pkgs.go_1_24}/share/go";
  GO111MODULE = "on";
  
  # Node.js environment
  NODE_OPTIONS = "--max-old-space-size=4096";
}