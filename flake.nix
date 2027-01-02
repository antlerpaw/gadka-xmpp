{
  description = "antlerpaw gadka XMPP chat, Prosody in Nix, Converse.js web client, no Kubernetes";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-25.05";
  };

  outputs = { self, nixpkgs }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forAll = f: nixpkgs.lib.genAttrs systems (system: f system);
    in
    {
      packages = forAll (system:
        let pkgs = import nixpkgs { inherit system; };
        in {
          default = pkgs.prosody;
          prosody = pkgs.prosody;
          web = pkgs.stdenv.mkDerivation {
            pname = "gadka-xmpp-web";
            version = "0.1.0";
            src = ./.;
            installPhase = ''
              mkdir -p $out
              cp index.html config.js config-parse.js healthcheck.js mam-progress.js diagnostic-report.js room-link.js $out/
              cp -r vendor $out/
            '';
          };
        });

      nixosModules.default = import ./nixos/module.nix;
      nixosModules.gadka-xmpp = import ./nixos/module.nix;

      nixosConfigurations.gadka = nixpkgs.lib.nixosSystem {
        system = "x86_64-linux";
        modules = [
          self.nixosModules.default
          {
            services.gadka-xmpp = {
              enable = true;
              domain = "xmpp.example.org";
              webDomain = "chat.example.org";
              webPackage = self.packages.x86_64-linux.web;
              acmeEmail = "admin@example.org";
              openRegistration = false;
              admins = [ "admin@xmpp.example.org" ];
            };
            security.acme.acceptTerms = true;
            # Example only, replace with the real disk layout of the server.
            fileSystems."/" = {
              device = "/dev/disk/by-label/nixos";
              fsType = "ext4";
            };
            boot.loader.grub.devices = [ "/dev/sda" ];
            system.stateVersion = "25.05";
          }
        ];
      };

      checks = forAll (system:
        let pkgs = import nixpkgs { inherit system; };
        in {
          web-files = pkgs.runCommand "gadka-xmpp-web-check" { } ''
            test -f ${./index.html}
            test -f ${./config.js}
            test -f ${./vendor/converse.min.js}
            test -f ${./vendor/converse.min.css}
            grep -q "gadka" ${./index.html}
            grep -q "converse.initialize" ${./index.html}
            touch $out
          '';
        });
    };
}
