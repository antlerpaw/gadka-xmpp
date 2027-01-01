import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const cli = join(root, "check-config.js");
const dir = mkdtempSync(join(tmpdir(), "gadka-config-"));
const run = (file) => spawnSync(process.execPath, [cli, file], { encoding: "utf8" });
try {
  const good = join(dir, "good.js");
  writeFileSync(good, `window.GADKA_XMPP = { domain: "chat.example.net", websocketUrl: "wss://chat.example.net/xmpp-websocket", boshUrl: "https://chat.example.net/http-bind" };\n`);
  let result = run(good);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(result.stdout, /Status: OK/);

  const warning = join(dir, "warning.js");
  writeFileSync(warning, `window.GADKA_XMPP = { domain: "chat.example.net", websocketUrl: "ws://chat.example.net/ws", boshUrl: "https://chat.example.net/http-bind" };\n`);
  result = run(warning);
  assert.equal(result.status, 0, "warnings should not fail CLI");
  assert.match(result.stdout, /OSTRZEŻENIE \[mixed_content\]/);

  const bad = join(dir, "bad.js");
  writeFileSync(bad, `window.GADKA_XMPP = { domain: "chat.example.net", websocketUrl: "bad", boshUrl: "https://chat.example.net/http-bind" };\n`);
  result = run(bad);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /BŁĄD \[invalid_url\]/);

  const route = join(dir, "route.js");
  writeFileSync(route, `window.GADKA_XMPP = { domain: "chat.example.net", websocketUrl: "wss://chat.example.net/socket", boshUrl: "https://chat.example.net/http-bind" };\n`);
  result = run(route);
  assert.equal(result.status, 0, "custom proxy route is advisory");
  assert.match(result.stdout, /OSTRZEŻENIE \[unexpected_path\]/);

  const suffix = join(dir, "suffix.js");
  writeFileSync(suffix, `window.GADKA_XMPP = { domain: "chat.example.net", websocketUrl: "wss://chat.example.net/xmpp-websocket", boshUrl: "https://chat.example.net/http-bind?token=x" };\n`);
  result = run(suffix);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /BŁĄD \[endpoint_url_suffix\]/);

  result = run(join(dir, "missing.js"));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /BŁĄD \[config_read\]/);

  const syntax = join(dir, "syntax.js");
  writeFileSync(syntax, "window.GADKA_XMPP = ;\n");
  result = run(syntax);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /BŁĄD \[config_read\]/);

  for (const [name, source, expected] of [
    ["missing-assignment.js", "window.other = {};\n", /musi być obiektem konfiguracji/],
    ["null-config.js", "window.GADKA_XMPP = null;\n", /musi być obiektem konfiguracji/],
    ["array-config.js", "window.GADKA_XMPP = [];\n", /musi być obiektem konfiguracji/],
    ["primitive-config.js", "window.GADKA_XMPP = 'x';\n", /musi być obiektem konfiguracji/]
  ]) {
    const file = join(dir, name);
    writeFileSync(file, source);
    result = run(file);
    assert.equal(result.status, 2, name);
    assert.match(result.stderr, expected, name);
  }

  const isolated = join(dir, "isolated.js");
  writeFileSync(isolated, "window.GADKA_XMPP = { domain: 'chat.example.net', websocketUrl: 'wss://chat.example.net/xmpp-websocket', boshUrl: 'https://chat.example.net/http-bind' };\nif (typeof process !== 'undefined') throw new Error('process leaked');\n");
  result = run(isolated);
  assert.equal(result.status, 0, result.stderr + result.stdout);

  const oversized = join(dir, "oversized.js");
  writeFileSync(oversized, " ".repeat(65537));
  result = run(oversized);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /przekracza limit 64 KiB/);

  const loaded = readFileSync(isolated, "utf8");
  assert.ok(loaded.length < 65536, "valid fixture remains under the loader limit");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log("check-config tests ok");
