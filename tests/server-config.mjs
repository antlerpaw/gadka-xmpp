import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { validate, format } = require("../server-config.js");
const base = {
  domain: "xmpp.example.org",
  mucDomain: "conference.xmpp.example.org",
  uploadDomain: "upload.xmpp.example.org",
  webDomain: "chat.example.org",
  acmeEmail: "ops@example.org",
  admins: ["admin@xmpp.example.org"],
  port: 5222,
  tls: true
};

assert.deepEqual(validate(base), []);
assert.deepEqual(validate({ ...base, port: undefined }), []);
assert.match(format([{ field: "domain", message: "przykładowy błąd." }]), /^BŁĄD \[domain\]/);
assert.deepEqual(validate(null).map((item) => item.field), ["config"]);

for (const [key, value, field] of [
  ["domain", "https://xmpp.example.org", "domain"],
  ["domain", "bad-.example.org", "domain"],
  ["domain", "a".repeat(254), "domain"],
  ["mucDomain", "xmpp.example.org/path", "mucDomain"],
  ["uploadDomain", "bad..example.org", "uploadDomain"],
  ["webDomain", "-bad.example.org", "webDomain"],
  ["acmeEmail", "not-an-email", "acmeEmail"],
  ["acmeEmail", "x@bad_.example", "acmeEmail"],
  ["admins", ["admin@example.org"], "admins[0]"],
  ["admins", ["two@xmpp.example.net"], "admins[0]"],
  ["admins", ["a@@xmpp.example.org"], "admins[0]"],
  ["admins", ["a b@xmpp.example.org"], "admins[0]"]
]) {
  const errors = validate({ ...base, [key]: value });
  assert.ok(errors.some((item) => item.field === field), `${key}=${JSON.stringify(value)} should fail`);
  assert.ok(errors.every((item) => typeof item.message === "string" && item.message.length > 0));
}

for (const port of [0, -1, 65536, 5222.5, "5222", null]) {
  assert.ok(validate({ ...base, port }).some((item) => item.field === "port"), `port ${port} should fail`);
}
for (const tls of [false, "true", 1, null]) {
  assert.ok(validate({ ...base, tls }).some((item) => item.field === "tls"), `TLS ${tls} should fail`);
}
assert.ok(validate({ ...base, mucDomain: base.domain }).some((item) => item.field === "mucDomain"));
assert.ok(validate({ ...base, mucDomain: base.uploadDomain }).some((item) => item.field === "uploadDomain"));
assert.ok(validate({ ...base, admins: ["admin@xmpp.example.org", "ADMIN@xmpp.example.org"] }).some((item) => item.field === "admins[1]"));
assert.ok(validate({ ...base, admins: "admin@xmpp.example.org" }).some((item) => item.field === "admins"));
assert.ok(validate({ ...base, domain: undefined }).some((item) => item.field === "domain"));

console.log("server config tests ok");
