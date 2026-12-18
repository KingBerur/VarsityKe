import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConnectionStatus, Post, PostTone, Student, StudyYear } from "@/lib/types";
import type {
  Comment,
  ConnectionRequest,
  SocialNotification,
} from "@/lib/social/types";
import type {
  Community,
  CommunityCategory,
  CommunityMember,
  CommunityPost,
  CommunityType,
  CommunityVisibility,
  MemberRole,
} from "@/lib/communities/types";
import type {
  ChatMessage as RichChatMessage,
  Conversation,
  MessageRequest,
} from "@/lib/messages/types";
import { makePairKey } from "./client";
import { POST_TTL_MS } from "@/lib/utils";

interface ProfileRow {
  id: string;
  username: string;
  name: string;
  age: number | null;
  email: string;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  avatar_variant: "gradient" | "elevated" | null;
  online: boolean | null;
  onboarded: boolean | null;
  show_active_status: boolean | null;
  read_receipts: boolean | null;
  academic_profiles?:
    | {
        institution?: string | null;
        course?: string | null;
        study_year?: string | null;
      }
    | Array<{
        institution?: string | null;
        course?: string | null;
        study_year?: string | null;
      }>
    | null;
}

export function mapProfileRowToStudent(
  row: ProfileRow,
  onlineOverrides?: Set<string>
): Student {
  const acad = Array.isArray(row.academic_profiles)
    ? row.academic_profiles[0]
    : row.academic_profiles;

  return {
    id: row.id,
    username: row.username,
    name: row.name || row.username,
    age: row.age ?? 19,
    email: row.email,
    institution: acad?.institution ?? "",
    course: acad?.course ?? "",
    year: (acad?.study_year as StudyYear) || "Year 1",
    online: onlineOverrides ? onlineOverrides.has(row.id) : Boolean(row.online),
    avatarVariant: row.avatar_variant ?? "gradient",
    ...(row.bio ? { bio: row.bio } : {}),
    ...(row.avatar_url ? { avatarImage: row.avatar_url } : {}),
    ...(row.cover_url ? { coverImage: row.cover_url } : {}),
  };
}

export async function fetchAllProfiles(
  supabase: SupabaseClient,
  onlineIds?: Set<string>
): Promise<{
  students: Student[];
  meRow: ProfileRow | null;
}> {
  const { data: authData } = await supabase.auth.getUser();
  const uid = authData.user?.id;

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, name, age, email, bio, avatar_url, cover_url, avatar_variant, online, onboarded, show_active_status, read_receipts, academic_profiles(institution, course, study_year)"
    )
    .order("created_at", { ascending: false });

  if (error || !data) {
    return { students: [], meRow: null };
  }

  const rows = data as unknown as ProfileRow[];
  const meRow = uid ? rows.find((r) => r.id === uid) ?? null : null;
  return {
    students: rows.map((r) => mapProfileRowToStudent(r, onlineIds)),
    meRow,
  };
}

export async function fetchPostsForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<Post[]> {
  const cutoffIso = new Date(Date.now() - POST_TTL_MS).toISOString();

  // Best-effort purge of the signed-in user's expired posts (>7 days old)
  void supabase
    .from("posts")
    .delete()
    .eq("author_id", userId)
    .lt("created_at", cutoffIso);

  const [{ data: postRows }, { data: likeRows }, { data: saveRows }] =
    await Promise.all([
      supabase
        .from("posts")
        .select(
          "id, author_id, body, tone, media_url, media_type, media_alt, likes_count, comments_count, created_at"
        )
        .gte("created_at", cutoffIso)
        .order("created_at", { ascending: false }),
      supabase.from("post_likes").select("post_id").eq("user_id", userId),
      supabase.from("post_saves").select("post_id").eq("user_id", userId),
    ]);

  const likedSet = new Set((likeRows ?? []).map((r) => String(r.post_id)));
  const savedSet = new Set((saveRows ?? []).map((r) => String(r.post_id)));

  return (postRows ?? []).map((r) => ({
    id: String(r.id),
    authorId: String(r.author_id),
    body: String(r.body ?? ""),
    tone: (r.tone as PostTone) ?? "aurora",
    createdAt: String(r.created_at),
    likes: Number(r.likes_count ?? 0),
    comments: Number(r.comments_count ?? 0),
    liked: likedSet.has(String(r.id)),
    saved: savedSet.has(String(r.id)),
    ...(r.media_url && r.media_type
      ? {
          media: {
            url: String(r.media_url),
            type: r.media_type as "image" | "video",
            ...(r.media_alt ? { alt: String(r.media_alt) } : {}),
          },
        }
      : {}),
  }));
}

export async function fetchConnectionsMap(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  statusMap: Record<string, ConnectionStatus>;
  requests: ConnectionRequest[];
}> {
  const { data } = await supabase
    .from("connections")
    .select("id, requester_id, addressee_id, status, created_at")
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  const statusMap: Record<string, ConnectionStatus> = {};
  const requests: ConnectionRequest[] = [];

  for (const row of data ?? []) {
    const incoming = row.addressee_id === userId;
    const peerId = incoming ? String(row.requester_id) : String(row.addressee_id);
    if (row.status === "accepted") {
      statusMap[peerId] = "connected";
    } else if (row.status === "requested") {
      statusMap[peerId] = incoming ? "incoming" : "requested";
    }
    requests.push({
      id: String(row.id),
      studentId: peerId,
      direction: incoming ? "incoming" : "outgoing",
      status:
        row.status === "requested"
          ? "pending"
          : (row.status as "accepted" | "declined"),
      createdAt: String(row.created_at),
    });
  }

  return { statusMap, requests };
}

export async function fetchNotificationsForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<SocialNotification[]> {
  const { data } = await supabase
    .from("notifications")
    .select("id, actor_id, category, text, post_id, read, created_at")
    .eq("recipient_id", userId)
    .order("created_at", { ascending: false })
    .limit(60);

  return (data ?? []).map((n) => ({
    id: String(n.id),
    actorId: String(n.actor_id ?? ""),
    category: n.category as SocialNotification["category"],
    text: String(n.text ?? ""),
    createdAt: String(n.created_at),
    read: Boolean(n.read),
    ...(n.post_id ? { postId: String(n.post_id) } : {}),
  }));
}

export async function fetchCommentsForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<Comment[]> {
  const [{ data: rows }, { data: likes }] = await Promise.all([
    supabase
      .from("comments")
      .select("id, post_id, author_id, parent_id, body, likes_count, created_at")
      .order("created_at", { ascending: true }),
    supabase.from("comment_likes").select("comment_id").eq("user_id", userId),
  ]);

  const likedSet = new Set((likes ?? []).map((l) => String(l.comment_id)));

  return (rows ?? []).map((c) => ({
    id: String(c.id),
    postId: String(c.post_id),
    authorId: String(c.author_id),
    body: String(c.body ?? ""),
    createdAt: String(c.created_at),
    likes: Number(c.likes_count ?? 0),
    liked: likedSet.has(String(c.id)),
    ...(c.parent_id ? { parentId: String(c.parent_id) } : {}),
  }));
}

export async function fetchCommunitiesForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<Community[]> {
  const [
    { data: commRows },
    { data: memberRows },
    { data: postRows },
    { data: likeRows },
  ] = await Promise.all([
    supabase
      .from("communities")
      .select(
        "id, name, description, category, type, institution, course, cover, visibility, rules, member_count"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("community_members")
      .select("community_id, user_id, role, status"),
    supabase
      .from("community_posts")
      .select("id, community_id, author_id, body, pinned, likes_count, comments_count, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("community_post_likes")
      .select("post_id")
      .eq("user_id", userId),
  ]);

  const likedPostIds = new Set((likeRows ?? []).map((l) => String(l.post_id)));

  return (commRows ?? []).map((c) => {
    const cid = String(c.id);
    const membersForComm = (memberRows ?? []).filter(
      (m) => String(m.community_id) === cid
    );
    const activeMembers: CommunityMember[] = membersForComm
      .filter((m) => m.status === "joined")
      .map((m) => ({
        studentId: String(m.user_id),
        role: m.role as MemberRole,
      }));
    const blockedMembers = membersForComm
      .filter((m) => m.status === "blocked")
      .map((m) => String(m.user_id));
    const meMembership = membersForComm.find((m) => String(m.user_id) === userId);

    const allPosts: CommunityPost[] = (postRows ?? [])
      .filter((p) => String(p.community_id) === cid)
      .map((p) => ({
        id: String(p.id),
        authorId: String(p.author_id),
        body: String(p.body ?? ""),
        createdAt: String(p.created_at),
        likes: Number(p.likes_count ?? 0),
        comments: Number(p.comments_count ?? 0),
        liked: likedPostIds.has(String(p.id)),
        pinned: Boolean(p.pinned),
      }));

    return {
      id: cid,
      name: String(c.name),
      description: String(c.description ?? ""),
      category: c.category as CommunityCategory,
      type: c.type as CommunityType,
      ...(c.institution ? { institution: String(c.institution) } : {}),
      ...(c.course ? { course: String(c.course) } : {}),
      cover: String(c.cover ?? "aurora"),
      memberCount: Number(c.member_count ?? activeMembers.length),
      visibility: (c.visibility as CommunityVisibility) ?? "public",
      rules: Array.isArray(c.rules) ? (c.rules as string[]) : [],
      members: activeMembers,
      posts: allPosts.filter((p) => !p.pinned),
      announcements: allPosts.filter((p) => p.pinned),
      joined: meMembership?.status === "joined",
      requested: meMembership?.status === "requested",
      blockedMembers,
    };
  });
}

export interface HydratedMessagesData {
  conversations: Conversation[];
  requests: MessageRequest[];
  blocked: string[];
  topicByPeer: Record<string, { conversationId: string; topic: string }>;
}

export async function fetchConversationsForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<HydratedMessagesData> {
  const [{ data: myParts }, { data: blockRows }] = await Promise.all([
    supabase
      .from("conversation_participants")
      .select("conversation_id, pinned, muted, unread_count, draft, cleared_at")
      .eq("user_id", userId),
    supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId),
  ]);

  const blocked = (blockRows ?? []).map((b) => String(b.blocked_id));
  const convIds = (myParts ?? []).map((p) => String(p.conversation_id));
  if (convIds.length === 0) {
    return { conversations: [], requests: [], blocked, topicByPeer: {} };
  }

  const [
    { data: convRows },
    { data: allParts },
    { data: msgRows },
  ] = await Promise.all([
    supabase
      .from("conversations")
      .select("id, topic, created_by, is_request, request_status, updated_at")
      .in("id", convIds)
      .order("updated_at", { ascending: false }),
    supabase
      .from("conversation_participants")
      .select("conversation_id, user_id")
      .in("conversation_id", convIds),
    supabase
      .from("messages")
      .select(
        "id, conversation_id, sender_id, body, reply_to_id, attachment_url, attachment_kind, attachment_name, attachment_size_label, deleted, read_at, created_at"
      )
      .in("conversation_id", convIds)
      .order("created_at", { ascending: true }),
  ]);

  const msgIds = (msgRows ?? []).map((m) => String(m.id));
  const { data: reactionRows } = msgIds.length
    ? await supabase
        .from("message_reactions")
        .select("message_id, user_id, emoji")
        .in("message_id", msgIds)
    : { data: [] };

  const reactionsByMsg = new Map<string, Record<string, string[]>>();
  for (const r of reactionRows ?? []) {
    const mid = String(r.message_id);
    const map = reactionsByMsg.get(mid) ?? {};
    const list = map[String(r.emoji)] ?? [];
    list.push(String(r.user_id));
    map[String(r.emoji)] = list;
    reactionsByMsg.set(mid, map);
  }

  const partMap = new Map((myParts ?? []).map((p) => [String(p.conversation_id), p]));
  const conversations: Conversation[] = [];
  const requests: MessageRequest[] = [];
  const topicByPeer: Record<string, { conversationId: string; topic: string }> = {};

  for (const conv of convRows ?? []) {
    const cid = String(conv.id);
    const otherPart = (allParts ?? []).find(
      (p) => String(p.conversation_id) === cid && String(p.user_id) !== userId
    );
    if (!otherPart) continue;
    const peerId = String(otherPart.user_id);
    const myPart = partMap.get(cid);
    const clearedAfter = myPart?.cleared_at
      ? new Date(String(myPart.cleared_at)).getTime()
      : 0;

    topicByPeer[peerId] = {
      conversationId: cid,
      topic: String(conv.topic),
    };

    const msgs: RichChatMessage[] = (msgRows ?? [])
      .filter(
        (m) =>
          String(m.conversation_id) === cid &&
          new Date(String(m.created_at)).getTime() > clearedAfter
      )
      .map((m) => {
        const reactions = reactionsByMsg.get(String(m.id));
        return {
          id: String(m.id),
          senderId: String(m.sender_id),
          body: String(m.body ?? ""),
          createdAt: String(m.created_at),
          ...(m.reply_to_id ? { replyToId: String(m.reply_to_id) } : {}),
          ...(reactions ? { reactions } : {}),
          ...(m.attachment_url && m.attachment_kind
            ? {
                attachment: {
                  url: String(m.attachment_url),
                  kind: m.attachment_kind as "image" | "file",
                  ...(m.attachment_name
                    ? { name: String(m.attachment_name) }
                    : {}),
                  ...(m.attachment_size_label
                    ? { sizeLabel: String(m.attachment_size_label) }
                    : {}),
                },
              }
            : {}),
          ...(m.deleted ? { deleted: true } : {}),
          ...(m.read_at ? { readAt: String(m.read_at) } : {}),
        };
      });

    if (conv.is_request && conv.request_status === "pending" && conv.created_by !== userId) {
      const firstMsg = msgs[msgs.length - 1] ?? {
        id: `req-${cid}`,
        senderId: peerId,
        body: "Sent you a message request.",
        createdAt: String(conv.updated_at),
      };
      requests.push({
        id: cid,
        senderId: peerId,
        message: firstMsg,
        createdAt: String(conv.updated_at),
        status: "pending",
      });
      continue;
    }

    conversations.push({
      peerId,
      messages: msgs,
      pinned: Boolean(myPart?.pinned),
      muted: Boolean(myPart?.muted),
      unreadCount: Number(myPart?.unread_count ?? 0),
      updatedAt: String(conv.updated_at),
      ...(myPart?.draft ? { draft: String(myPart.draft) } : {}),
    });
  }

  return { conversations, requests, blocked, topicByPeer };
}

/**
 * Ensures a 1:1 conversation row + both participant rows exist in Postgres
 * and returns its `id` and private Realtime `topic`.
 */
export async function ensureConversation(
  supabase: SupabaseClient,
  currentUserId: string,
  peerId: string
): Promise<{ id: string; topic: string } | null> {
  const pairKey = makePairKey(currentUserId, peerId);

  const { data: existing } = await supabase
    .from("conversations")
    .select("id, topic")
    .eq("pair_key", pairKey)
    .maybeSingle();

  if (existing?.id) {
    return { id: String(existing.id), topic: String(existing.topic) };
  }

  const { data: acceptedConnection } = await supabase
    .from("connections")
    .select("id")
    .eq("status", "accepted")
    .or(
      `and(requester_id.eq.${currentUserId},addressee_id.eq.${peerId}),and(requester_id.eq.${peerId},addressee_id.eq.${currentUserId})`
    )
    .maybeSingle();
  const isRequest = !acceptedConnection;

  const newId = crypto.randomUUID();
  const topic = `dm:${newId}:messages`;

  const { error: convErr } = await supabase.from("conversations").insert({
    id: newId,
    pair_key: pairKey,
    topic,
    created_by: currentUserId,
    is_request: isRequest,
    request_status: isRequest ? "pending" : "accepted",
  });

  if (convErr) {
    const { data: retry } = await supabase
      .from("conversations")
      .select("id, topic")
      .eq("pair_key", pairKey)
      .maybeSingle();
    return retry?.id
      ? { id: String(retry.id), topic: String(retry.topic) }
      : null;
  }

  const { error: participantsErr } = await supabase
    .from("conversation_participants")
    .upsert([
      { conversation_id: newId, user_id: currentUserId },
      { conversation_id: newId, user_id: peerId },
    ]);
  if (participantsErr) throw participantsErr;

  return { id: newId, topic };
}

