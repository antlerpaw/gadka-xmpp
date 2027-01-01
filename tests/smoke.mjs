import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

for (const f of [
  "index.html",
  "config.js",
  "config-parse.js",
  "server-config.js",
  "flake.nix",
  "nixos/module.nix",
  "README.md",
  "vendor/converse.min.js",
  "vendor/converse.min.css",
  "vendor/emoji.json",
  "vendor/webfonts/baumans.ttf",
  "vendor/webfonts/muli.ttf"
]) {
  assert.ok(existsSync(new URL("../" + f, import.meta.url)), "missing " + f);
}

const html = read("index.html");
assert.match(html, /converse\.initialize/);
assert.match(html, /vendor\/converse\.min\.js/);
assert.match(html, /config-parse\.js/);
assert.match(html, /textContent/);
assert.doesNotMatch(html, /innerHTML/);
assert.match(html, /auto_join_rooms/);
assert.match(html, /message_archiving: "always"/);
assert.match(html, /archived_messages_page_size: 50/);
assert.match(html, /auto_reconnect: false/);
assert.match(html, /api\.listen\.on\("disconnected", function \(\)/);
assert.match(html, /if \(!connectionWasEstablished\)/);
assert.match(html, /reconnectAttempt > reconnectPolicy\.maxAttempts/);
assert.doesNotMatch(html, /cdn\.|unpkg|jsdelivr/, "client must not load from a CDN");

const config = read("config.js");
assert.match(config, /xmpp\.example\.org/, "placeholder domain stays until a human deploys");
assert.match(config, /jitterRatio: 0\.2/);

const flake = read("flake.nix");
assert.match(flake, /pkgs\.prosody/);
assert.match(flake, /nixosModules/);

const module = read("nixos/module.nix");
assert.match(module, /"muc"/);
assert.match(module, /xmpp-websocket/);
assert.match(module, /openRegistration/);

for (const f of ["index.html", "config.js", "flake.nix", "nixos/module.nix", "README.md"]) {
  assert.ok(!read(f).includes("\u2014"), "em dash found in " + f);
}

console.log("smoke ok");
