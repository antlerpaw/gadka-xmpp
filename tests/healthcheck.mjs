import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { inspect, formatReport } = require("../healthcheck.js");
const base = {
  domain: "chat.example.net",
  websocketUrl: "wss://chat.example.net/xmpp-websocket",
  boshUrl: "https://chat.example.net/http-bind"
};

let report = inspect(base, "https:");
assert.equal(report.ok, true);
assert.deepEqual(report.problems, []);
assert.deepEqual(report.warnings, []);
assert.match(formatReport(report), /Brak błędów i ostrzeżeń/);

report = inspect({ ...base, websocketUrl: "ws://chat.example.net/ws" }, "https:");
assert.equal(report.problems.length, 0, "mixed content is recoverable advice");
assert.ok(report.warnings.some((p) => p.code === "mixed_content"));
assert.match(report.warnings[0].message, /Zmień/);

report = inspect({ ...base, boshUrl: "https://other.example.net/http-bind" }, "https:");
assert.ok(report.warnings.some((p) => p.code === "host_mismatch"));
assert.ok(report.warnings[0].message.includes("nie zgadza się z domeną"));

report = inspect({ ...base, websocketUrl: "https://chat.example.net/" }, "https:");
assert.ok(report.problems.some((p) => p.code === "wrong_protocol"));
assert.ok(report.warnings.some((p) => p.code === "unexpected_path"));
assert.equal(report.ok, false);

report = inspect({ ...base, websocketUrl: "wss://chat.example.net/socket" }, "https:");
assert.equal(report.ok, true, "custom proxy routes remain usable with an advisory");
assert.ok(report.warnings.some((p) => p.code === "unexpected_path" && p.endpoint === "WebSocket"));
assert.match(report.warnings.find((p) => p.code === "unexpected_path").message, /proxy nginx/);

report = inspect({ ...base, boshUrl: "https://chat.example.net/http-bind?token=private" }, "https:");
assert.equal(report.ok, false, "transport URLs with query strings must be corrected");
assert.ok(report.problems.some((p) => p.code === "endpoint_url_suffix" && p.endpoint === "BOSH"));

report = inspect({ ...base, websocketUrl: "wss://chat.example.net/xmpp-websocket#section" }, "https:");
assert.ok(report.problems.some((p) => p.code === "endpoint_url_suffix"));

report = inspect({ domain: base.domain, websocketUrl: base.websocketUrl }, "https:");
assert.ok(report.problems.some((p) => p.code === "missing_endpoint" && p.message.includes("boshUrl")));
assert.ok(report.problems.every((p) => p.severity === "error"));

for (const [key, value, code] of [
  ["websocketUrl", "not a url", "invalid_url"],
  ["boshUrl", "ftp://chat.example.net/bind", "wrong_protocol"],
  ["websocketUrl", "wss://user:pass@chat.example.net/ws", "embedded_credentials"],
  ["websocketUrl", "wss://chat.example.net:65536/ws", "invalid_port"],
  ["domain", "", "missing_endpoint"]
]) {
  const bad = inspect({ ...base, [key]: value }, "https:");
  assert.ok(bad.problems.some((p) => p.code === code), `${key} ${value}: ${code}`);
  assert.ok(bad.problems.every((p) => p.message.length > 0));
}

assert.equal(inspect(null).ok, false, "non-object input is diagnosed safely");
assert.equal(inspect(base, "http:").warnings.length, 0, "HTTP page does not warn about mixed content");
const formatted = formatReport(inspect({ domain: base.domain }, "https:"));
assert.match(formatted, /^Diagnostyka konfiguracji gadka-xmpp/);
assert.match(formatted, /BŁĄD \[missing_endpoint\]/);

console.log("healthcheck tests ok");
