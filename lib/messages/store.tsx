"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useStore as useSharedStore } from "@/lib/store";
import { getSupabaseClient, isUuid } from "@/lib/supabase/client";
import {
  ensureConversation,
  fetchConversationsForUser,
} from "@/lib/supabase/db";
import { subscribePrivateConversation } from "@/lib/supabase/realtime";
import { uploadMediaAsset } from "@/lib/supabase/storage";
import type { Student } from "@/lib/types";
import { INITIAL_CONVERSATIONS, INITIAL_REQUESTS } from "./data";
import type {
  ChatMessage,
  Conversation,
  MessageAttachment,
  MessagePrivacy,
  MessageRequest,
  MessagesState,
  ReportReason,
} from "./types";
import "@/app/messages.css";

interface SendOptions {
  replyToId?: string;
  attachment?: MessageAttachment;
}

interface MessagesValue {
  conversations: Conversation[];
  requests: MessageRequest[];
  blocked: string[];
  privacy: MessagePrivacy;
  unreadTotal: number;
  requestsCount: number;
  getStudent: (id: string) => Student | undefined;
  getConversation: (peerId: string) => Conversation | undefined;
  isBlocked: (peerId: string) => boolean;
  isPeerTyping: (peerId: string) => boolean;
  sendTyping: (peerId: string, typing: boolean) => void;
  sendMessage: (peerId: string, body: string, opts?: SendOptions) => void;
  markRead: (peerId: string) => void;
  reactToMessage: (peerId: string, messageId: string, emoji: string) => void;
  deleteMessage: (peerId: string, messageId: string) => void;
  togglePin: (peerId: string) => void;
  toggleMute: (peerId: string) => void;
  clearConversation: (peerId: string) => void;
  setDraft: (peerId: string, text: string) => void;
  acceptRequest: (id: string) => void;
  declineRequest: (id: string) => void;
  blockRequest: (id: string) => void;
  reportRequest: (id: string, reason: ReportReason) => void;
  blockUser: (peerId: string) => void;
  unblockUser: (peerId: string) => void;
  reportUser: (peerId: string, reason: ReportReason) => void;
  setPrivacy: (patch: Partial<MessagePrivacy>) => void;
}

const MessagesContext = createContext<MessagesValue | null>(null);
const STORAGE_KEY = "varsityke.messages.v1";

const SAMPLE_REPLIES = [
  "Got it — thanks for the heads up!",
  "Sounds good, let’s do it.",
  "I’m in. Send me the details when you can.",
  "Perfect timing, I was just about to message you.",
  "Haha nice one 😄",
  "Let me check and get back to you shortly.",
];

function pickReply(peer: Student | undefined, seed: number): string {
  const campus = peer?.institution ?? "campus";
  const options = [
    ...SAMPLE_REPLIES,
    `Let’s catch up around ${campus} soon.`,
  ];
  return options[Math.abs(seed) % options.length];
}

function upsertConversation(
  prev: Conversation[],
  peerId: string,
  transform: (c: Conversation | undefined) => Conversation
): Conversation[] {
  const existing = prev.find((c) => c.peerId === peerId);
  const next = transform(existing);
  if (existing) {
    return [next, ...prev.filter((c) => c.peerId !== peerId)];
  }
  return [next, ...prev];
}

export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const shared = useSharedStore();
  const { students, currentUser, isLiveBackend, pushToast } = shared;
  const currentUserId = currentUser.id;

  const [conversations, setConversations] = useState<Conversation[]>(
    isLiveBackend ? [] : INITIAL_CONVERSATIONS
  );
  const [requests, setRequests] = useState<MessageRequest[]>(
    isLiveBackend ? [] : INITIAL_REQUESTS
  );
  const [blocked, setBlocked] = useState<string[]>([]);
  const [privacy, setPrivacyState] = useState<MessagePrivacy>({
    showActiveStatus: true,
    readReceipts: true,
  });
  const [topicByPeer, setTopicByPeer] = useState<
    Record<string, { conversationId: string; topic: string }>
  >({});
  const [typingPeers, setTypingPeers] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);

  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  const privacyRef = useRef(privacy);
  privacyRef.current = privacy;
  const topicByPeerRef = useRef(topicByPeer);
  topicByPeerRef.current = topicByPeer;
  const typingSenderByPeerRef = useRef<
    Record<string, (typing: boolean) => void>
  >({});

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !isLiveBackend) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<MessagesState>;
          if (Array.isArray(parsed.conversations))
            setConversations(parsed.conversations);
          if (Array.isArray(parsed.requests)) setRequests(parsed.requests);
          if (Array.isArray(parsed.blocked)) setBlocked(parsed.blocked);
          if (parsed.privacy) setPrivacyState(parsed.privacy);
        }
      } catch {
        /* ignore corrupt storage */
      }
      setHydrated(true);
      return;
    }

    if (!isUuid(currentUserId)) {
      setHydrated(true);
      return;
    }

    let cancelled = false;
    fetchConversationsForUser(supabase, currentUserId).then((res) => {
      if (cancelled) return;
      setConversations(res.conversations);
      setRequests(res.requests);
      setBlocked(res.blocked);
      setTopicByPeer(res.topicByPeer);
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, [isLiveBackend, currentUserId]);

  useEffect(() => {
    if (!hydrated || isLiveBackend) return;
    try {
      const payload: MessagesState = {
        conversations,
        requests,
        blocked,
        privacy,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota errors */
    }
  }, [conversations, requests, blocked, privacy, hydrated, isLiveBackend]);

  // Subscribe to private Realtime channels (Broadcast + typing) per conversation
  useEffect(() => {
    if (!isLiveBackend || !isUuid(currentUserId)) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const cleanups: Array<() => void> = [];
    const senders: Record<string, (typing: boolean) => void> = {};

    for (const [peerId, meta] of Object.entries(topicByPeer)) {
      const sub = subscribePrivateConversation(
        supabase,
        meta.topic,
        currentUserId,
        {
          onMessage: (msg, op) => {
            setConversations((prev) =>
              upsertConversation(prev, peerId, (c) => {
                const list = c?.messages ?? [];
                const exists = list.some((m) => m.id === msg.id);
                const nextMessages =
                  op === "update" || exists
                    ? list.map((m) => (m.id === msg.id ? { ...m, ...msg } : m))
                    : [...list, msg];

                return {
                  peerId,
                  pinned: c?.pinned ?? false,
                  muted: c?.muted ?? false,
                  unreadCount:
                    op === "insert" &&
                    !exists &&
                    msg.senderId !== currentUserId
                      ? (c?.unreadCount ?? 0) + 1
                      : (c?.unreadCount ?? 0),
                  updatedAt: msg.createdAt,
                  draft: c?.draft,
                  messages: nextMessages,
                };
              })
            );
          },
          onTyping: (_senderId, typing) => {
            setTypingPeers((prev) =>
              prev[peerId] === typing ? prev : { ...prev, [peerId]: typing }
            );
          },
        }
      );
      senders[peerId] = sub.sendTyping;
      cleanups.push(sub.cleanup);
    }

    typingSenderByPeerRef.current = senders;
    return () => {
      for (const cleanup of cleanups) cleanup();
      typingSenderByPeerRef.current = {};
    };
  }, [isLiveBackend, currentUserId, topicByPeer]);

  const getStudent = useCallback(
    (id: string) => students.find((s) => s.id === id),
    [students]
  );

  const getConversation = useCallback(
    (peerId: string) => conversations.find((c) => c.peerId === peerId),
    [conversations]
  );

  const isBlocked = useCallback(
    (peerId: string) => blocked.includes(peerId),
    [blocked]
  );

  const isPeerTyping = useCallback(
    (peerId: string) => Boolean(typingPeers[peerId]),
    [typingPeers]
  );

  const sendTyping = useCallback((peerId: string, typing: boolean) => {
    typingSenderByPeerRef.current[peerId]?.(typing);
  }, []);

  const markRead = useCallback(
    (peerId: string) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.peerId === peerId && c.unreadCount !== 0
            ? { ...c, unreadCount: 0 }
            : c
        )
      );

      const supabase = getSupabaseClient();
      const meta = topicByPeerRef.current[peerId];
      if (supabase && isLiveBackend && isUuid(currentUserId) && meta) {
        const nowIso = new Date().toISOString();
        void supabase
          .from("conversation_participants")
          .update({ unread_count: 0, last_read_at: nowIso })
          .eq("conversation_id", meta.conversationId)
          .eq("user_id", currentUserId);

        if (privacyRef.current.readReceipts) {
          void supabase
            .from("messages")
            .update({ read_at: nowIso })
            .eq("conversation_id", meta.conversationId)
            .neq("sender_id", currentUserId)
            .is("read_at", null);
        }
      }
    },
    [isLiveBackend, currentUserId]
  );

  const sendMessage = useCallback(
    (peerId: string, body: string, opts?: SendOptions) => {
      const clean = body.trim();
      if (!clean && !opts?.attachment) return;
      if (blockedRef.current.includes(peerId)) return;

      const nowIso = new Date().toISOString();
      const tempId = isLiveBackend ? crypto.randomUUID() : `m-${Date.now()}`;
      const outgoing: ChatMessage = {
        id: tempId,
        senderId: currentUserId,
        body: clean,
        createdAt: nowIso,
        ...(opts?.replyToId ? { replyToId: opts.replyToId } : {}),
        ...(opts?.attachment ? { attachment: opts.attachment } : {}),
      };

      setConversations((prev) =>
        upsertConversation(prev, peerId, (c) => ({
          peerId,
          pinned: c?.pinned ?? false,
          muted: c?.muted ?? false,
          unreadCount: c?.unreadCount ?? 0,
          updatedAt: nowIso,
          draft: "",
          messages: [...(c?.messages ?? []), outgoing],
        }))
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(peerId)) {
        void (async () => {
          try {
            let meta = topicByPeerRef.current[peerId];
            if (!meta) {
              const created = await ensureConversation(
                supabase,
                currentUserId,
                peerId
              );
              if (!created) return;
              meta = { conversationId: created.id, topic: created.topic };
              setTopicByPeer((prev) => ({ ...prev, [peerId]: meta! }));
            }

            let attachment = opts?.attachment;
            if (attachment?.url && attachment.url.startsWith("data:")) {
              const url = await uploadMediaAsset(
                supabase,
                "chat-attachments",
                currentUserId,
                attachment.url,
                attachment.name ?? "attachment"
              );
              attachment = { ...attachment, url };
            }

            await supabase.from("messages").insert({
              id: tempId,
              conversation_id: meta.conversationId,
              sender_id: currentUserId,
              body: clean,
              reply_to_id:
                opts?.replyToId && isUuid(opts.replyToId)
                  ? opts.replyToId
                  : null,
              attachment_url: attachment?.url ?? null,
              attachment_kind: attachment?.kind ?? null,
              attachment_name: attachment?.name ?? null,
              attachment_size_label: attachment?.sizeLabel ?? null,
            });
          } catch (err) {
            pushToast(
              err instanceof Error ? err.message : "Could not send message.",
              "error"
            );
          }
        })();
        return;
      }

      const peer = students.find((s) => s.id === peerId);
      const seed = Date.now();

      if (privacyRef.current.readReceipts) {
        window.setTimeout(() => {
          setConversations((prev) =>
            prev.map((c) =>
              c.peerId === peerId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === outgoing.id && !m.readAt
                        ? { ...m, readAt: new Date().toISOString() }
                        : m
                    ),
                  }
                : c
            )
          );
        }, 900);
      }

      window.setTimeout(() => {
        if (blockedRef.current.includes(peerId)) return;
        const reply: ChatMessage = {
          id: `m-${Date.now()}-r`,
          senderId: peerId,
          body: pickReply(peer, seed),
          createdAt: new Date().toISOString(),
        };
        setConversations((prev) =>
          prev.map((c) =>
            c.peerId === peerId
              ? {
                  ...c,
                  updatedAt: reply.createdAt,
                  unreadCount: c.unreadCount + 1,
                  messages: [...c.messages, reply],
                }
              : c
          )
        );
      }, 1700);
    },
    [currentUserId, students, isLiveBackend, pushToast]
  );

  const reactToMessage = useCallback(
    (peerId: string, messageId: string, emoji: string) => {
      let added = true;
      setConversations((prev) =>
        prev.map((c) => {
          if (c.peerId !== peerId) return c;
          return {
            ...c,
            messages: c.messages.map((m) => {
              if (m.id !== messageId) return m;
              const reactions = { ...(m.reactions ?? {}) };
              const current = reactions[emoji] ?? [];
              const has = current.includes(currentUserId);
              added = !has;
              const next = has
                ? current.filter((id) => id !== currentUserId)
                : [...current, currentUserId];
              if (next.length) reactions[emoji] = next;
              else delete reactions[emoji];
              return { ...m, reactions };
            }),
          };
        })
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(messageId)) {
        if (added) {
          void supabase.from("message_reactions").upsert({
            message_id: messageId,
            user_id: currentUserId,
            emoji,
          });
        } else {
          void supabase
            .from("message_reactions")
            .delete()
            .eq("message_id", messageId)
            .eq("user_id", currentUserId)
            .eq("emoji", emoji);
        }
      }
    },
    [currentUserId, isLiveBackend]
  );

  const deleteMessage = useCallback(
    (peerId: string, messageId: string) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.peerId !== peerId) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === messageId && m.senderId === currentUserId
                ? {
                    ...m,
                    deleted: true,
                    body: "",
                    reactions: undefined,
                    attachment: undefined,
                  }
                : m
            ),
          };
        })
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(messageId)) {
        void supabase
          .from("messages")
          .update({
            deleted: true,
            body: "",
            attachment_url: null,
            attachment_kind: null,
            attachment_name: null,
            attachment_size_label: null,
          })
          .eq("id", messageId)
          .eq("sender_id", currentUserId);
      }
    },
    [currentUserId, isLiveBackend]
  );

  const togglePin = useCallback(
    (peerId: string) => {
      let nextPinned = true;
      setConversations((prev) =>
        upsertConversation(prev, peerId, (c) => {
          nextPinned = !(c?.pinned ?? false);
          return {
            peerId,
            messages: c?.messages ?? [],
            unreadCount: c?.unreadCount ?? 0,
            updatedAt: c?.updatedAt ?? new Date().toISOString(),
            muted: c?.muted ?? false,
            pinned: nextPinned,
            draft: c?.draft,
          };
        })
      );

      const supabase = getSupabaseClient();
      const meta = topicByPeerRef.current[peerId];
      if (supabase && isLiveBackend && isUuid(currentUserId) && meta) {
        void supabase
          .from("conversation_participants")
          .update({ pinned: nextPinned })
          .eq("conversation_id", meta.conversationId)
          .eq("user_id", currentUserId);
      }
    },
    [isLiveBackend, currentUserId]
  );

  const toggleMute = useCallback(
    (peerId: string) => {
      let nextMuted = true;
      setConversations((prev) =>
        upsertConversation(prev, peerId, (c) => {
          nextMuted = !(c?.muted ?? false);
          return {
            peerId,
            messages: c?.messages ?? [],
            unreadCount: c?.unreadCount ?? 0,
            updatedAt: c?.updatedAt ?? new Date().toISOString(),
            pinned: c?.pinned ?? false,
            muted: nextMuted,
            draft: c?.draft,
          };
        })
      );

      const supabase = getSupabaseClient();
      const meta = topicByPeerRef.current[peerId];
      if (supabase && isLiveBackend && isUuid(currentUserId) && meta) {
        void supabase
          .from("conversation_participants")
          .update({ muted: nextMuted })
          .eq("conversation_id", meta.conversationId)
          .eq("user_id", currentUserId);
      }
    },
    [isLiveBackend, currentUserId]
  );

  const clearConversation = useCallback(
    (peerId: string) => {
      const nowIso = new Date().toISOString();
      setConversations((prev) =>
        prev.map((c) =>
          c.peerId === peerId
            ? { ...c, messages: [], unreadCount: 0, updatedAt: nowIso }
            : c
        )
      );

      const supabase = getSupabaseClient();
      const meta = topicByPeerRef.current[peerId];
      if (supabase && isLiveBackend && isUuid(currentUserId) && meta) {
        void supabase
          .from("conversation_participants")
          .update({ cleared_at: nowIso, unread_count: 0 })
          .eq("conversation_id", meta.conversationId)
          .eq("user_id", currentUserId);
      }
      pushToast("Conversation cleared on this device.");
    },
    [isLiveBackend, currentUserId, pushToast]
  );

  const setDraft = useCallback((peerId: string, text: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.peerId === peerId ? { ...c, draft: text } : c))
    );
  }, []);

  const acceptRequest = useCallback(
    (id: string) => {
      setRequests((prev) => {
        const target = prev.find((r) => r.id === id);
        if (target) {
          const msg = target.message;
          setConversations((convs) =>
            upsertConversation(convs, target.senderId, (c) => ({
              peerId: target.senderId,
              pinned: c?.pinned ?? false,
              muted: c?.muted ?? false,
              unreadCount: 0,
              updatedAt: msg.createdAt,
              messages: c?.messages?.length
                ? c.messages
                : [{ ...msg, readAt: new Date().toISOString() }],
            }))
          );
        }
        return prev.map((r) =>
          r.id === id ? { ...r, status: "accepted" } : r
        );
      });

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(id)) {
        void supabase
          .from("conversations")
          .update({ request_status: "accepted", is_request: false })
          .eq("id", id);
      }
      pushToast("Message request accepted.");
    },
    [isLiveBackend, pushToast]
  );

  const declineRequest = useCallback(
    (id: string) => {
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "declined" } : r))
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(id)) {
        void supabase
          .from("conversations")
          .update({ request_status: "declined" })
          .eq("id", id);
      }
      pushToast("Message request declined.");
    },
    [isLiveBackend, pushToast]
  );

  const blockUser = useCallback(
    (peerId: string) => {
      setBlocked((prev) =>
        prev.includes(peerId) ? prev : [...prev, peerId]
      );
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(peerId)) {
        void supabase
          .from("user_blocks")
          .upsert({ blocker_id: currentUserId, blocked_id: peerId });
      }
      pushToast("User blocked.");
    },
    [isLiveBackend, currentUserId, pushToast]
  );

  const unblockUser = useCallback(
    (peerId: string) => {
      setBlocked((prev) => prev.filter((id) => id !== peerId));
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(peerId)) {
        void supabase
          .from("user_blocks")
          .delete()
          .eq("blocker_id", currentUserId)
          .eq("blocked_id", peerId);
      }
      pushToast("User unblocked.");
    },
    [isLiveBackend, currentUserId, pushToast]
  );

  const reportUser = useCallback(
    (peerId: string, reason: ReportReason) => {
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId)) {
        void supabase.from("reports").insert({
          reporter_id: currentUserId,
          target_type: "user",
          target_id: peerId,
          reason,
        });
      }
      pushToast("Report submitted. Thanks for keeping VarsityKe safe.");
    },
    [isLiveBackend, currentUserId, pushToast]
  );

  const blockRequest = useCallback(
    (id: string) => {
      setRequests((prev) => {
        const target = prev.find((r) => r.id === id);
        if (target) blockUser(target.senderId);
        return prev.map((r) =>
          r.id === id ? { ...r, status: "declined" } : r
        );
      });
    },
    [blockUser]
  );

  const reportRequest = useCallback(
    (id: string, reason: ReportReason) => {
      setRequests((prev) => {
        const target = prev.find((r) => r.id === id);
        if (target) reportUser(target.senderId, reason);
        return prev.map((r) =>
          r.id === id ? { ...r, status: "declined" } : r
        );
      });
    },
    [reportUser]
  );

  const setPrivacy = useCallback(
    (patch: Partial<MessagePrivacy>) => {
      setPrivacyState((prev) => {
        const next = { ...prev, ...patch };
        const supabase = getSupabaseClient();
        if (supabase && isLiveBackend && isUuid(currentUserId)) {
          void supabase
            .from("profiles")
            .update({
              show_active_status: next.showActiveStatus,
              read_receipts: next.readReceipts,
            })
            .eq("id", currentUserId);
        }
        return next;
      });
    },
    [isLiveBackend, currentUserId]
  );

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations]
  );

  const requestsCount = useMemo(
    () => requests.filter((r) => r.status === "pending").length,
    [requests]
  );

  const value: MessagesValue = {
    conversations,
    requests,
    blocked,
    privacy,
    unreadTotal,
    requestsCount,
    getStudent,
    getConversation,
    isBlocked,
    isPeerTyping,
    sendTyping,
    sendMessage,
    markRead,
    reactToMessage,
    deleteMessage,
    togglePin,
    toggleMute,
    clearConversation,
    setDraft,
    acceptRequest,
    declineRequest,
    blockRequest,
    reportRequest,
    blockUser,
    unblockUser,
    reportUser,
    setPrivacy,
  };

  return (
    <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>
  );
}

export function useMessages() {
  const ctx = useContext(MessagesContext);
  if (!ctx) {
    throw new Error("useMessages must be used within a MessagesProvider");
  }
  return ctx;
}
