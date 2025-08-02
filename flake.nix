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
        packages = {
          # Go API server
          api-server = pkgs.buildGoModule {
            pname = "zkgenomics-api";
            version = "1.0.0";
            src = ./apps/api;
            vendorHash = "sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="; # Will be updated with correct hash
            
            preBuild = ''
              export GOWORK=off
            '';
            
            buildPhase = ''
              go build -o bin/api main.go
            '';
            
            installPhase = ''
              mkdir -p $out/bin
              cp bin/api $out/bin/zkgenomics-api
            '';
          };

          # React web application
          web-app = pkgs.stdenv.mkDerivation {
            pname = "zkgenomics-web-app";
            version = "1.0.0";
            src = ./.;
            
            buildInputs = [ pkgs.nodejs_20 pkgs.pnpm ];
            
            buildPhase = ''
              export HOME=$TMPDIR
              pnpm config set store-dir $TMPDIR/pnpm-store
              pnpm install --frozen-lockfile
              pnpm turbo build --filter=zkgenomics-app
            '';
            
            installPhase = ''
              mkdir -p $out
              cp -r apps/web-app/dist/* $out/
            '';
          };

          # Docusaurus documentation
          docs = pkgs.stdenv.mkDerivation {
            pname = "zkgenomics-docs";
            version = "1.0.0";
            src = ./.;
            
            buildInputs = [ pkgs.nodejs_20 pkgs.pnpm ];
            
            buildPhase = ''
              export HOME=$TMPDIR
              pnpm config set store-dir $TMPDIR/pnpm-store
              pnpm install --frozen-lockfile
              pnpm build --filter=zkgenomics-docs
            '';
            
            installPhase = ''
              mkdir -p $out
              cp -r apps/docs/build/* $out/
            '';
          };

          # Astro marketing site
          marketing-site = pkgs.stdenv.mkDerivation {
            pname = "zkgenomics-marketing-site";
            version = "1.0.0";
            src = ./.;
            
            buildInputs = [ pkgs.nodejs_20 pkgs.pnpm ];
            
            buildPhase = ''
              export HOME=$TMPDIR
              pnpm config set store-dir $TMPDIR/pnpm-store
              pnpm install --frozen-lockfile
              pnpm turbo build --filter=zkgenmics-marketing-site
            '';
            
            installPhase = ''
              mkdir -p $out
              cp -r apps/marketing-site/dist/* $out/
            '';
          };
        };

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
          '';

          # Environment variables
          GOROOT = "${pkgs.go_1_24}/share/go";
          GO111MODULE = "on";
          
          # Node.js environment
          NODE_OPTIONS = "--max-old-space-size=4096";
        };
      });
}
