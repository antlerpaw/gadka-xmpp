import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parse } = require("../config-parse.js");
const params = (query = "") => new URLSearchParams(query);
const base = {
  domain: "chat.example.net",
  mucDomain: "conference.example.net",
  room: "gadka",
  websocketUrl: "wss://chat.example.net/xmpp-websocket",
  boshUrl: "https://chat.example.net/http-bind"
};

function good(query = "", config = base) {
  const result = parse(params(query), config);
  assert.equal(result.ok, true, JSON.stringify(result));
  return result;
}

function bad(query, field, config = base) {
  const result = parse(params(query), config);
  assert.equal(result.ok, false, query + " should be rejected");
  assert.equal(result.field, field, JSON.stringify(result));
  assert.equal(typeof result.error, "string");
}

assert.deepEqual(good(), {
  ok: true,
  domain: "chat.example.net",
  mucDomain: "conference.example.net",
  room: "gadka",
  websocketUrl: "wss://chat.example.net/xmpp-websocket",
  boshUrl: "https://chat.example.net/http-bind",
  roomJid: "gadka@conference.example.net"
});

const overrides = good("domain=xmpp.other.org&muc=rooms.other.org&room=lounge&ws=ws%3A%2F%2Fxmpp.other.org%2Fws&bosh=http%3A%2F%2Fxmpp.other.org%2Fbind");
assert.equal(overrides.roomJid, "lounge@rooms.other.org");
assert.equal(overrides.websocketUrl, "ws://xmpp.other.org/ws");
assert.equal(overrides.boshUrl, "http://xmpp.other.org/bind");

const fallback = good("", {});
assert.equal(fallback.domain, "xmpp.example.org");
assert.equal(fallback.mucDomain, "conference.xmpp.example.org");
assert.equal(fallback.room, "gadka");
assert.equal(fallback.websocketUrl, "wss://xmpp.example.org/xmpp-websocket");
assert.equal(fallback.boshUrl, "https://xmpp.example.org/http-bind");
assert.equal(good("room=", base).room, "gadka", "empty query values use config fallback");

for (const value of ["-bad.example", "bad-.example", ".example.org", "a..b", "a_b.example", "a/b", "user@example.org", "a b.example", "a\n.example", "a\u0000.example", "a".repeat(254)]) {
  bad("domain=" + encodeURIComponent(value), "domain");
}
for (const value of ["bad domain.example", "https://example.org", "a@b.example", "a/b.example", "a".repeat(254)]) {
  bad("muc=" + encodeURIComponent(value), "muc");
}
for (const value of ["room@conference.example.net", "one two", "a/b", "a\\b", "x?y", "x#y", "x\t", "x\u007f", "r".repeat(1024)]) {
  bad("room=" + encodeURIComponent(value), "room");
}
for (const value of ["javascript:alert(1)", "data:text/plain,x", "https://chat.example.net/ws", "ftp://chat.example.net/ws", "//chat.example.net/ws", "wss://chat.example.net/a b", "wss://chat.example.net/\nws", "wss://user:pass@chat.example.net/ws", "wss://chat.example.net/" + "x".repeat(2048)]) {
  bad("ws=" + encodeURIComponent(value), "ws");
}
for (const value of ["javascript:alert(1)", "data:text/plain,x", "ws://chat.example.net/bind", "wss://chat.example.net/bind", "ftp://chat.example.net/bind", "https://chat.example.net/a b", "https://u:p@chat.example.net/bind", "https://chat.example.net/" + "x".repeat(2048)]) {
  bad("bosh=" + encodeURIComponent(value), "bosh");
}

for (const config of [
  { ...base, domain: "javascript:alert(1)" },
  { ...base, mucDomain: "room@host.example" },
  { ...base, room: "team@room" },
  { ...base, websocketUrl: "data:text/html,hi" },
  { ...base, boshUrl: "javascript:alert(1)" },
  { ...base, room: "r".repeat(1024) }
]) {
  assert.equal(parse(params(), config).ok, false, "invalid config.js value should fail safely");
}

console.log("config parser tests ok");
