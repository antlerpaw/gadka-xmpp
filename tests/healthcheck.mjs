import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { inspect } = require("../healthcheck.js");
const base = {
  domain: "chat.example.net",
  websocketUrl: "wss://chat.example.net/xmpp-websocket",
  boshUrl: "https://chat.example.net/http-bind"
};

assert.equal(inspect(base, "https:").problems.length, 0, "valid endpoints have no problems");
assert.ok(inspect({ ...base, websocketUrl: "ws://chat.example.net/ws" }, "https:").problems.some((p) => p.message.includes("mixed-content")));
assert.ok(inspect({ ...base, boshUrl: "https://other.example.net/http-bind" }, "https:").problems.some((p) => p.message.includes("nie zgadza się z domeną")));
const missing = inspect({ domain: base.domain, websocketUrl: base.websocketUrl }, "https:").problems;
assert.ok(missing.some((p) => p.message.includes("brak endpointu") && p.message.includes("boshUrl")));
for (const problem of [
  ...inspect({ ...base, websocketUrl: "ws://chat.example.net/ws" }, "https:").problems,
  ...inspect({ ...base, boshUrl: "https://other.example.net/http-bind" }, "https:").problems,
  ...missing
]) assert.match(problem.message, /(?:Zmień|Ustaw|Popraw|Uzupełnij)/, "every diagnostic includes a repair step");

console.log("healthcheck tests ok");
