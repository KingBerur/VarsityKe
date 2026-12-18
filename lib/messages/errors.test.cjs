const assert = require("node:assert/strict");
const { test } = require("node:test");
const { getMessageError } = require("./errors.js");

test("uses the backend error message for failed sends", () => {
  assert.equal(
    getMessageError({ message: "new row violates row-level security policy" }, "fallback"),
    "new row violates row-level security policy"
  );
});

test("keeps the fallback for errors without a message", () => {
  assert.equal(getMessageError(null, "Could not send message."), "Could not send message.");
  assert.equal(getMessageError({ message: 42 }, "Could not send message."), "Could not send message.");
});
