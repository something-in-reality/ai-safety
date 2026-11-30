{
  description = "After The Pause: interactive map of ways to hold a pause on AI development";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

    # bun2nix 2.1.2 with nix-community/bun2nix#110, which accepts the bun.lock versions bun 1.3+ writes.
    bun2nix.url = "github:nix-community/bun2nix/0456acb1b7394fc14c414b056aa889df5124943a";
    bun2nix.inputs.nixpkgs.follows = "nixpkgs";
  };

  outputs =
    {
      self,
      nixpkgs,
      bun2nix,
    }:
    let
      inherit (nixpkgs) lib;
      systems = [
        "aarch64-darwin"
        "x86_64-darwin"
        "aarch64-linux"
        "x86_64-linux"
      ];
      forAllSystems =
        f:
        lib.genAttrs systems (
          system:
          f (
            import nixpkgs {
              inherit system;
              overlays = [ bun2nix.overlays.default ];
            }
          )
        );
      manifest = lib.importJSON ./package.json;

      # A derivation over the project sources with node_modules installed by bun from bun.nix.
      mkProject =
        pkgs: attrs:
        pkgs.stdenv.mkDerivation (
          {
            inherit (manifest) version;

            src = lib.fileset.toSource {
              root = ./.;
              fileset = lib.fileset.unions [
                ./package.json
                ./bun.lock
                ./index.html
                ./vite.config.ts
                ./svelte.config.js
                ./tsconfig.json
                ./after-the-pause-data.json
                ./src
              ];
            };

            nativeBuildInputs = [ pkgs.bun2nix.hook ];
            bunDeps = pkgs.bun2nix.fetchBunDeps { bunNix = ./bun.nix; };
          }
          // attrs
        );
    in
    {
      # Static site: $out/index.html is self-contained and opens from disk.
      packages = forAllSystems (pkgs: {
        default = mkProject pkgs {
          pname = manifest.name;
          buildPhase = ''
            runHook preBuild
            bun run build
            runHook postBuild
          '';
          installPhase = ''
            runHook preInstall
            cp -r dist $out
            runHook postInstall
          '';
        };
      });

      apps = forAllSystems (
        pkgs:
        let
          inherit (pkgs.stdenv.hostPlatform) isLinux system;
          app = description: script: {
            type = "app";
            program = lib.getExe (pkgs.writeShellApplication script);
            meta = { inherit description; };
          };
        in
        {
          default = app "Open the built map in the default browser" {
            name = manifest.name;
            runtimeInputs = lib.optional isLinux pkgs.xdg-utils;
            text = "${if isLinux then "xdg-open" else "open"} ${self.packages.${system}.default}/index.html";
          };

          dev = app "Serve the working directory with live reload" {
            name = "${manifest.name}-dev";
            runtimeInputs = [
              pkgs.bun
              pkgs.bun2nix
            ];
            text = ''
              bun install --frozen-lockfile
              exec bun run dev --open "$@"
            '';
          };
        }
      );

      checks = forAllSystems (pkgs: {
        # Svelte and TypeScript diagnostics.
        types = mkProject pkgs {
          pname = "${manifest.name}-types";
          buildPhase = "bun run check";
          installPhase = "touch $out";
        };
      });

      # bun and the bun.nix generator.
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = [
            pkgs.bun
            pkgs.bun2nix
          ];
          shellHook = ''
            bun install --frozen-lockfile
          '';
        };
      });
    };
}
