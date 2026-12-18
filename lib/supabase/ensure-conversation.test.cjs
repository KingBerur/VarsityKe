const assert = require("node:assert/strict");
const { test } = require("node:test");
const { ensureConversation } = require("./ensure-conversation.js");

test("ensures a conversation through the authenticated database function", async () => {
  const calls = [];
  const supabase = {
    async rpc(name, args) {
      calls.push({ name, args });
      return {
        data: [{ conversation_id: "conversation-id", topic: "dm:topic:messages" }],
        error: null,
      };
    },
  };

  assert.deepEqual(await ensureConversation(supabase, "peer-id"), {
    id: "conversation-id",
    topic: "dm:topic:messages",
  });
  assert.deepEqual(calls, [
    { name: "ensure_direct_conversation", args: { p_peer_id: "peer-id" } },
  ]);
});

test("surfaces errors from the database function", async () => {
  const error = new Error("row-level security policy violation");
  const supabase = { async rpc() { return { data: null, error }; } };

  await assert.rejects(ensureConversation(supabase, "peer-id"), (received) => {
    assert.equal(received, error);
    return true;
  });
});

test("rejects a successful response without a conversation row", async () => {
  const supabase = { async rpc() { return { data: [], error: null }; } };

  await assert.rejects(
    ensureConversation(supabase, "peer-id"),
    /Could not open this conversation/
  );
});
