import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { ChatMessage } from "@/lib/messages/types";
import type { SocialNotification } from "@/lib/social/types";

export interface DmBroadcastPayload {
  op?: string;
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  reply_to_id?: string | null;
  attachment_url?: string | null;
  attachment_kind?: "image" | "file" | null;
  attachment_name?: string | null;
  attachment_size_label?: string | null;
  deleted?: boolean;
  read_at?: string | null;
  created_at: string;
}

export function mapBroadcastToChatMessage(p: DmBroadcastPayload): ChatMessage {
  return {
    id: p.id,
    senderId: p.sender_id,
    body: p.body ?? "",
    createdAt: p.created_at,
    ...(p.reply_to_id ? { replyToId: p.reply_to_id } : {}),
    ...(p.attachment_url && p.attachment_kind
      ? {
          attachment: {
            url: p.attachment_url,
            kind: p.attachment_kind,
            ...(p.attachment_name ? { name: p.attachment_name } : {}),
            ...(p.attachment_size_label
              ? { sizeLabel: p.attachment_size_label }
              : {}),
          },
        }
      : {}),
    ...(p.deleted ? { deleted: true } : {}),
    ...(p.read_at ? { readAt: p.read_at } : {}),
  };
}

/**
 * Private campus-wide Presence channel so online dots reflect real active students.
 */
export function subscribeCampusPresence(
  supabase: SupabaseClient,
  userId: string,
  showOnline: boolean,
  onSync: (onlineIds: Set<string>) => void
): () => void {
  const channel: RealtimeChannel = supabase.channel("presence:campus:online", {
    config: {
      private: true,
      presence: { key: userId },
    },
  });

  const emitOnlineSet = () => {
    const state = channel.presenceState<{ user_id?: string; online?: boolean }>();
    const next = new Set<string>();
    for (const [key, entries] of Object.entries(state)) {
      if (entries.some((e) => e.online !== false)) {
        next.add(key);
      }
    }
    onSync(next);
  };

  channel
    .on("presence", { event: "sync" }, emitOnlineSet)
    .on("presence", { event: "join" }, emitOnlineSet)
    .on("presence", { event: "leave" }, emitOnlineSet)
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED" && showOnline) {
        await channel.track({ user_id: userId, online: true });
      }
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

/**
 * Private 1:1 DM channel for Broadcast messages & live typing indicators.
 * Requires RLS authorization on `realtime.messages` matching `topic`.
 */
export function subscribePrivateConversation(
  supabase: SupabaseClient,
  topic: string,
  currentUserId: string,
  handlers: {
    onMessage: (msg: ChatMessage, op: "insert" | "update") => void;
    onTyping?: (senderId: string, typing: boolean) => void;
  }
): { sendTyping: (typing: boolean) => void; cleanup: () => void } {
  const channel = supabase.channel(topic, {
    config: { private: true },
  });

  channel
    .on("broadcast", { event: "message_created" }, (evt) => {
      const payload = evt.payload as DmBroadcastPayload | undefined;
      if (!payload?.id) return;
      handlers.onMessage(mapBroadcastToChatMessage(payload), "insert");
    })
    .on("broadcast", { event: "message_updated" }, (evt) => {
      const payload = evt.payload as DmBroadcastPayload | undefined;
      if (!payload?.id) return;
      handlers.onMessage(mapBroadcastToChatMessage(payload), "update");
    })
    .on("broadcast", { event: "typing" }, (evt) => {
      const payload = evt.payload as
        | { sender_id?: string; typing?: boolean }
        | undefined;
      if (payload?.sender_id && payload.sender_id !== currentUserId) {
        handlers.onTyping?.(payload.sender_id, Boolean(payload.typing));
      }
    })
    .subscribe();

  return {
    sendTyping: (typing: boolean) => {
      void channel.send({
        type: "broadcast",
        event: "typing",
        payload: { sender_id: currentUserId, typing },
      });
    },
    cleanup: () => {
      void supabase.removeChannel(channel);
    },
  };
}

/**
 * Private per-user notifications channel fed by Postgres triggers via `realtime.send`.
 */
export function subscribePrivateNotifications(
  supabase: SupabaseClient,
  userId: string,
  onNotification: (notification: SocialNotification) => void
): () => void {
  const channel = supabase.channel(`user:${userId}:notifications`, {
    config: { private: true },
  });

  channel
    .on("broadcast", { event: "notification_created" }, (evt) => {
      const p = evt.payload as
        | {
            id?: string;
            actor_id?: string;
            category?: SocialNotification["category"];
            text?: string;
            post_id?: string;
            created_at?: string;
            read?: boolean;
          }
        | undefined;
      if (!p?.id || !p.category) return;
      onNotification({
        id: p.id,
        actorId: p.actor_id ?? "",
        category: p.category,
        text: p.text ?? "",
        createdAt: p.created_at ?? new Date().toISOString(),
        read: Boolean(p.read),
        ...(p.post_id ? { postId: p.post_id } : {}),
      });
    })
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

