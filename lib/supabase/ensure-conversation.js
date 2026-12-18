/**
 * @param {import("@supabase/supabase-js").SupabaseClient} supabase
 * @param {string} peerId
 * @returns {Promise<{id: string, topic: string}>}
 */
async function ensureConversation(supabase, peerId) {
  const { data, error } = await supabase.rpc("ensure_direct_conversation", {
    p_peer_id: peerId,
  });
  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;
  if (
    typeof row !== "object" ||
    row === null ||
    !("conversation_id" in row) ||
    !("topic" in row) ||
    typeof row.conversation_id !== "string" ||
    typeof row.topic !== "string"
  ) {
    throw new Error("Could not open this conversation.");
  }

  return { id: row.conversation_id, topic: row.topic };
}

module.exports = { ensureConversation };
