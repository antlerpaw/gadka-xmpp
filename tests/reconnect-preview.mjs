import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const health = require("../healthcheck.js");
const policy = { maxAttempts: 4, baseDelayMs: 1000, maxDelayMs: 2500, jitterRatio: 0.2 };
assert.deepEqual(health.reconnectPreview(policy), [
  { attempt: 1, min: 800, max: 1200 }, { attempt: 2, min: 1600, max: 2400 },
  { attempt: 3, min: 2000, max: 2500 }, { attempt: 4, min: 2000, max: 2500 }
]);
assert.deepEqual(health.reconnectPreview({ ...policy, maxAttempts: 1, jitterRatio: 0 }), [{ attempt: 1, min: 1000, max: 1000 }]);
assert.equal(health.reconnectPreview({ ...policy, maxAttempts: 1000 }).length, 100);
assert.throws(() => health.reconnectPreview({ ...policy, jitterRatio: 2 }), RangeError);

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
function run(reconnect) {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, { hidden: true, textContent: "", children: [], setAttribute() {}, appendChild(child) { this.children.push(child); }, addEventListener() {} });
    return elements.get(id);
  }
  const config = { ok: true, domain: "chat.example.net", roomJid: "room@example.net", boshUrl: "https://chat.example.net/http-bind", websocketUrl: "wss://chat.example.net/xmpp-websocket" };
  const context = {
    window: { GadkaConfig: { parse: () => config }, GADKA_XMPP: { reconnect }, GadkaHealthcheck: health, GadkaMamProgress: { create: () => ({}) }, GadkaRoomLink: { build: () => "link" } },
    document: { getElementById: element, createElement: () => ({ children: [], setAttribute() {}, appendChild(child) { this.children.push(child); } }) },
    location: { search: "", protocol: "https:", href: "https://example.net" }, URLSearchParams,
    converse: { initialize() {}, api: { listen: { on() {} } } }
  };
  vm.runInNewContext(script, context);
  return elements;
}
const elements = run(policy);
assert.equal(elements.get("reconnect-preview").hidden, false);
assert.match(elements.get("reconnect-summary").textContent, /Limit prób: 4; maksymalne opóźnienie: 2500 ms; jitter: 20%/);
const rows = elements.get("reconnect-rows").children;
assert.equal(rows.length, 4);
assert.equal(rows[0].children[0].textContent, 1);
assert.equal(rows[0].children[1].textContent, "800–1200");
assert.match(run({ ...policy, maxAttempts: 101 }).get("reconnect-summary").textContent, /pierwsze 100 prób/);
assert.equal(run({ ...policy, jitterRatio: 2 }).has("reconnect-preview"), false);
console.log("reconnect preview ok");
