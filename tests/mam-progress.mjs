import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { create } = createRequire(import.meta.url)("../mam-progress.js");
const progress = create();
assert.match(progress.text(), /odpowiedzi 0, otrzymane pozycje 0/);
assert.equal(progress.record(null), false);
assert.equal(progress.record({ messages: null }), false);
assert.match(progress.text(), /odpowiedzi 0, otrzymane pozycje 0/);
const messages = [{ id: "a" }, { id: "a" }, {}];
assert.equal(progress.record({ messages }), true);
assert.equal(progress.record({ messages: [] }), true);
assert.equal(progress.record({ messages: [{ id: "a" }] }), true);
assert.match(progress.text(), /odpowiedzi 3, otrzymane pozycje 4/);
assert.deepEqual(messages, [{ id: "a" }, { id: "a" }, {}]);
assert.match(create().text(), /odpowiedzi 0, otrzymane pozycje 0/);
console.log("mam progress ok");
