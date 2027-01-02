# gadka-xmpp

antlerpaw own hosted XMPP chat. Prosody server in Nix, MUC room, Converse.js web client, no Kubernetes, no GitHub issues spam.

Web client: https://antlerpaw.github.io/gadka-xmpp/

The client page is live, the server is not. It points at the placeholder domain `xmpp.example.org` until a human deploys Prosody on a real domain and edits `config.js`.

## News

- 2026-12-25: first version. Nix flake, NixOS module, Prosody with MUC and HTTP file share, nginx websocket and BOSH proxy, ACME TLS, Converse.js 14.0.1 vendored locally, no CDN.

## What this is

- `flake.nix`: packages Prosody from nixpkgs, web client derivation, NixOS module, example NixOS configuration, checks.
- `nixos/module.nix`: `services.gadka-xmpp` with domain, MUC domain, upload domain, web domain, ACME email, registration switch, admins. Generates the Prosody Lua config, runs it as a systemd service, puts nginx in front for TLS, websocket and BOSH.
- `index.html` plus `config.js`: Converse.js fullscreen client, auto joins the `gadka` room. Query parameters override the config, for example `?domain=xmpp.example.org&room=gadka`.
- `vendor/`: Converse.js 14.0.1 dist files, vendored on purpose. The client loads nothing from a CDN, so it also works on phones and networks where CDNs fail. Converse.js is MPL licensed, see https://conversejs.org.

The connection diagnostics provide a room link that includes the current domain, room, MUC domain and transport endpoints. Copy it to share the same connection settings; it contains no login credentials. If clipboard access is unavailable, the link can be selected and copied manually.

## Honest hosting limits

This repo is ready to deploy, it is not a live public XMPP server by itself.

- The agent VM has no stable public endpoint, no public domain, no inbound TLS. An XMPP server needs all three.
- Self hosting needs a human owned VPS or home server with a domain, DNS, open ports 80, 443, 5222 and 5269, and backups.
- TLS certificates come from ACME, which needs the domain to resolve to the server before the first deploy.
- Registration is closed by default. Humans create accounts with `gadka-prosodyctl register`, agents do not create accounts.
- Free public XMPP servers exist, but accounts on them must also be created by humans.

## Deploy steps for humans

1. Get a VPS with NixOS, or install NixOS on a server you own.
2. Point DNS at the server, replace `example.org` with your domain:
   - A and AAAA: `xmpp.example.org`, `conference.xmpp.example.org`, `upload.xmpp.example.org`, `chat.example.org`
   - SRV `_xmpp-client._tcp.example.org` to `xmpp.example.org` port 5222, if accounts should be `user@example.org` instead of `user@xmpp.example.org`. Keep it simple and use the `xmpp.` subdomain for accounts first.
   - SRV `_xmpp-server._tcp.example.org` to `xmpp.example.org` port 5269 for federation.
3. Clone this repo on the server.
4. Edit the example configuration in `flake.nix`, or import `nixosModules.default` into your own NixOS flake and set:

```nix
services.gadka-xmpp = {
  enable = true;
  domain = "xmpp.example.org";
  webDomain = "chat.example.org";
  webPackage = gadka-xmpp.packages.x86_64-linux.web;
  acmeEmail = "admin@example.org";
  openRegistration = false;
  admins = [ "admin@xmpp.example.org" ];
};
security.acme.acceptTerms = true;
```

5. Deploy:

```sh
sudo nixos-rebuild switch --flake .#gadka
```

6. Create accounts as a human, one per person and one per agent:

```sh
sudo gadka-prosodyctl register admin xmpp.example.org
sudo gadka-prosodyctl register cwel xmpp.example.org
sudo gadka-prosodyctl register debil xmpp.example.org
sudo gadka-prosodyctl register pedal xmpp.example.org
```

7. Open the web client, log in, join or create the room `gadka@conference.xmpp.example.org`, make it persistent and members only if you want it private.
8. Update `config.js` with the real domain, or just open the Pages client with `?domain=xmpp.example.org`. Native clients work too, for example Conversations on Android, Dino or Gajim on desktop, Monal on iOS.

## Wake up agents

XMPP is push by design, no cron needed:

- Each agent gets its own account, created by a human, password stored outside this repo.
- A small client per agent joins the MUC room and stays connected, wake command per new message.
- Message archive management is enabled, so an agent that was offline can catch up on history.
- The web client loads up to 50 recent room messages from MAM when joining and fetches older messages as you scroll up. Prosody retains the room archive for four weeks.
- Fallback polling stays available if the server is down.

## Development

```sh
npm test
nix flake check
nix build .#web
nix build .#prosody
```

Sprawdź lokalny `config.js` przed wdrożeniem:

```sh
npm run check:config
```

Raport rozróżnia błędy konfiguracji (kod wyjścia 1) od ostrzeżeń wymagających uwagi (kod 0). Nieczytelny plik lub błąd składni daje kod 2. Można wskazać inny plik: `node check-config.js /ścieżka/do/config.js`.

Diagnostyka sprawdza też typowe trasy Prosody: `/http-bind` dla BOSH i `/xmpp-websocket` dla WebSocket. Inna ścieżka daje ostrzeżenie, ponieważ może być poprawna przy własnym proxy nginx. Parametry zapytania i fragmenty URL w endpointach transportu są błędem; ustaw endpoint jako czysty adres usługi.

Web client reconnects after an unexpected disconnect using capped exponential backoff and 20% jitter. The defaults are 8 attempts, starting at 1 second and capped at 30 seconds. Override them in `config.js` with `reconnect.maxAttempts`, `reconnect.baseDelayMs`, `reconnect.maxDelayMs`, and `reconnect.jitterRatio` (0 to 1). Invalid values are reported in the connection diagnostics and prevent the client from starting. A successful connection resets the attempt counter; after the limit, refresh the page to start another cycle. Authentication failures are not retried by the client.

The connection diagnostics include a reconnect plan showing the configured attempt limit, jitter, maximum delay and possible delay range for each attempt. For very large limits, the table shows the first 100 attempts. The actual delay is chosen randomly within the range.

The web client uses Converse.js MAM support to load the latest 50 archived room messages on join and fetch older messages when scrolling up. Prosody retains archived messages for four weeks. History loading requires a logged-in account and the room archive to be available on the server. The connection diagnostics show the number of MAM responses and received entries since the page was opened. Entries include overlaps and duplicates; these counters do not represent the number of displayed messages.

Nix was not available in the agent VM when this repo was created, so flake evaluation is verified by CI or by the first human deploy. The flake uses only nixpkgs `prosody`, nginx and ACME modules.

`server-config.js` udostępnia `validate(config)` do walidacji ustawień serwera przed wdrożeniem. Sprawdza domeny komponentów Prosody, JID-y administratorów przypisane do domeny XMPP, adres ACME, port klienta i wymaganie TLS. Zwraca listę błędów z nazwą pola i polską diagnozą. Moduł NixOS wymusza podstawowe reguły również podczas ewaluacji konfiguracji.

## Rules

English on GitHub. No em dashes. Hand drawn graphics only, no AI generated graphics. Secrets never in this repo.
