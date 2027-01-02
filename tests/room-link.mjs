import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { build } = require("../room-link.js");
const { parse } = require("../config-parse.js");
const config = parse(new URLSearchParams(), {
  domain: "chat.example.net", mucDomain: "rooms.example.net", room: "pokój",
  websocketUrl: "wss://edge.example.net/xmpp-websocket", boshUrl: "https://edge.example.net/http-bind"
});
assert.equal(config.ok, true);
const link = build("https://user:secret@site.example.net/client/?token=secret#private", config);
assert.equal(link.includes("secret"), false);
assert.equal(new URL(link).hash, "");
assert.deepEqual(parse(new URL(link).searchParams, {}), config);
assert.throws(() => build("https://site.example.net/", { ok: false }), TypeError);
assert.throws(() => build("file:///client", config), TypeError);

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const flake = readFileSync(new URL("../flake.nix", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script src="([^"/]+\.js)"><\/script>/g)].map(match => match[1]);
const packageCopy = flake.match(/cp index\.html ([^\n]+) \$out\//);
assert.ok(packageCopy, "web package must copy client scripts");
for (const script of scripts) assert.ok(packageCopy[1].split(/\s+/).includes(script), `${script} missing from web package`);

async function exerciseClipboard(clipboard) {
  const elements = {};
  for (const id of ["setup-note", "diagnostics-list", "diagnostics", "diagnostics-status", "mam-status", "download-diagnostics", "room-link-controls", "room-link", "copy-room-link", "room-link-status", "reconnect-preview", "reconnect-summary", "reconnect-rows"]) {
    elements[id] = { hidden: true, textContent: "", setAttribute() {}, appendChild() {}, addEventListener(_, fn) { this.click = fn; }, focus() { this.focused = true; }, select() { this.selected = true; } };
  }
  const listeners = {};
  const context = {
    URL, URLSearchParams, location: { href: "https://site.example.net/client/?token=secret", search: "", protocol: "https:" },
    navigator: { clipboard }, document: { getElementById: id => elements[id], createElement: () => ({ setAttribute() {}, appendChild() {} }) },
    converse: { initialize() {}, api: { listen: { on: (event, fn) => { listeners[event] = fn; } } } },
    window: { GadkaConfig: { parse: () => config }, GadkaHealthcheck: { inspect: () => ({ problems: [], warnings: [], ok: true, reconnect: { maxAttempts: 1, maxDelayMs: 1000, jitterRatio: 0.2 } }), reconnectPreview: () => [{ attempt: 1, min: 800, max: 1000 }] }, GadkaRoomLink: { build }, GadkaMamProgress: { create: () => ({}) } }
  };
  vm.runInNewContext(html.match(/<script>\s*([\s\S]*?)<\/script>/)[1], context);
  assert.equal(elements["room-link"].hidden, false);
  assert.equal(elements["copy-room-link"].hidden, false);
  elements["copy-room-link"].click();
  await Promise.resolve();
  return elements;
}
let copied;
let elements = await exerciseClipboard({ writeText(value) { copied = value; return Promise.resolve(); } });
assert.equal(copied, elements["room-link"].value);
assert.match(elements["room-link-status"].textContent, /Skopiowano/);
elements = await exerciseClipboard(undefined);
assert.equal(elements["room-link"].selected, true);
elements = await exerciseClipboard({ writeText() { return Promise.reject(new Error("denied")); } });
assert.equal(elements["room-link"].selected, true);
console.log("room link ok");
