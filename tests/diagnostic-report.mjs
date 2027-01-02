import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const { build } = require("../diagnostic-report.js");
const { inspect } = require("../healthcheck.js");
const time = "2027-01-02T12:00:00.000Z";
const sensitive = "private-person-secret-token";
const health = inspect({ domain: `${sensitive}.example`, boshUrl: `https://other.example/${sensitive}?token=${sensitive}`, websocketUrl: `wss://user:${sensitive}@other.example/xmpp-websocket` });
const input = { state: "warning", status: "connected", mam: { responses: 2, entries: 9, messages: [sensitive] }, diagnostics: [...health.problems, ...health.warnings, { code: sensitive, endpoint: sensitive, message: sensitive }] , password: sensitive };
const copy = structuredClone(input);
const report = build(input, time);
assert.deepEqual(input, copy);
assert.equal(report.timestamp, time);
assert.equal(report.state, "warning");
assert.equal(report.status, "Połączono z serwerem XMPP.");
assert.deepEqual(report.mam, { responses: 2, entries: 9 });
assert.ok(report.diagnostics.some((issue) => issue.code === "host_mismatch"));
assert.ok(report.diagnostics.some((issue) => issue.code === "unexpected_path"));
assert.doesNotMatch(JSON.stringify(report), new RegExp(sensitive));
assert.equal(report.diagnostics.at(-1).code, "unknown");
assert.equal(build({ status: "__proto__", mam: { responses: -1, entries: NaN } }, time).status, "Oczekiwanie na połączenie.");
assert.deepEqual(build({ mam: { responses: -1, entries: NaN } }, time).mam, { responses: 0, entries: 0 });

// Exercise the real page handler, including the early return on invalid configuration.
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const inline = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
let downloaded, blob, revoked;
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, { textContent: "", attrs: {}, children: [], setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, appendChild(x) { this.children.push(x); }, addEventListener(k, fn) { this[k] = fn; } });
  return elements.get(id);
}
const document = { getElementById: element, createElement(tag) { return tag === "a" ? { click() { downloaded = this.download; }, remove() {} } : {}; }, body: { appendChild() {} } };
const URLMock = Object.assign(URL, { createObjectURL(value) { blob = value; return "blob:test"; }, revokeObjectURL(value) { revoked = value; } });
const window = { GadkaConfig: { parse: () => ({ ok: false }) }, GadkaHealthcheck: require("../healthcheck.js"), GadkaMamProgress: require("../mam-progress.js"), GadkaDiagnosticReport: { build }, setTimeout(fn) { fn(); } };
vm.runInNewContext(inline, { window, document, location: { search: "", protocol: "https:" }, URLSearchParams, URL: URLMock, Blob });
element("download-diagnostics").click();
assert.equal(downloaded, "diagnostyka-xmpp.json");
assert.equal(revoked, "blob:test");
assert.equal(blob.type, "application/json");
const downloadedReport = JSON.parse(await blob.text());
assert.equal(downloadedReport.state, "problem");
assert.equal(downloadedReport.status, "Nieprawidłowa konfiguracja połączenia.");
assert.ok(downloadedReport.diagnostics.length);
console.log("diagnostic report tests ok");
