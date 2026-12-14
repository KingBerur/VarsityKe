"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useStore as useSharedStore } from "@/lib/store";
import { getSupabaseClient, isUuid } from "@/lib/supabase/client";
import {
  fetchCommentsForUser,
  fetchConnectionsMap,
  fetchNotificationsForUser,
} from "@/lib/supabase/db";
import { subscribePrivateNotifications } from "@/lib/supabase/realtime";
import type { Student } from "@/lib/types";
import {
  INITIAL_COMMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REQUESTS,
} from "./data";
import type {
  Comment,
  ConnectionRequest,
  NotificationCategory,
  SocialNotification,
} from "./types";
import "@/app/social.css";

interface SocialValue {
  notifications: SocialNotification[];
  requests: ConnectionRequest[];
  comments: Comment[];
  unreadCount: number;
  unreadByCategory: Record<NotificationCategory, number>;
  getStudent: (id: string) => Student | undefined;
  markRead: (id: string) => void;
  markAllRead: () => void;
  markCategoryRead: (category: NotificationCategory) => void;
  acceptRequest: (id: string) => void;
  declineRequest: (id: string) => void;
  addComment: (postId: string, body: string, parentId?: string) => void;
  toggleCommentLike: (id: string) => void;
  commentsFor: (postId: string) => Comment[];
}

const SocialContext = createContext<SocialValue | null>(null);
const STORAGE_KEY = "varsityke.social.v1";

interface Persisted {
  notifications: SocialNotification[];
  requests: ConnectionRequest[];
  comments: Comment[];
}

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const shared = useSharedStore();
  const { students, currentUser, isLiveBackend, pushToast } = shared;
  const currentUserId = currentUser.id;

  const [notifications, setNotifications] = useState<SocialNotification[]>(
    isLiveBackend ? [] : INITIAL_NOTIFICATIONS
  );
  const [requests, setRequests] = useState<ConnectionRequest[]>(
    isLiveBackend ? [] : INITIAL_REQUESTS
  );
  const [comments, setComments] = useState<Comment[]>(
    isLiveBackend ? [] : INITIAL_COMMENTS
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !isLiveBackend) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Persisted>;
          if (Array.isArray(parsed.notifications))
            setNotifications(parsed.notifications);
          if (Array.isArray(parsed.requests)) setRequests(parsed.requests);
          if (Array.isArray(parsed.comments)) setComments(parsed.comments);
        }
      } catch {
        /* ignore */
      }
      setHydrated(true);
      return;
    }

    if (!isUuid(currentUserId)) {
      setHydrated(true);
      return;
    }

    let cancelled = false;
    Promise.all([
      fetchNotificationsForUser(supabase, currentUserId),
      fetchConnectionsMap(supabase, currentUserId),
      fetchCommentsForUser(supabase, currentUserId),
    ]).then(([notifs, conn, cmt]) => {
      if (cancelled) return;
      setNotifications(notifs);
      setRequests(conn.requests);
      setComments(cmt);
      setHydrated(true);
    });

    const unsub = subscribePrivateNotifications(
      supabase,
      currentUserId,
      (incoming) => {
        setNotifications((prev) =>
          prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]
        );
      }
    );

    return () => {
      cancelled = true;
      unsub();
    };
  }, [isLiveBackend, currentUserId]);

  useEffect(() => {
    if (!hydrated || isLiveBackend) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ notifications, requests, comments })
      );
    } catch {
      /* ignore */
    }
  }, [notifications, requests, comments, hydrated, isLiveBackend]);

  const getStudent = useCallback(
    (id: string) => students.find((s) => s.id === id),
    [students]
  );

  const markRead = useCallback(
    (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id && !n.read ? { ...n, read: true } : n))
      );
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(id)) {
        void supabase
          .from("notifications")
          .update({ read: true })
          .eq("id", id);
      }
    },
    [isLiveBackend]
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) =>
      prev.every((n) => n.read)
        ? prev
        : prev.map((n) => (n.read ? n : { ...n, read: true }))
    );
    const supabase = getSupabaseClient();
    if (supabase && isLiveBackend && isUuid(currentUserId)) {
      void supabase
        .from("notifications")
        .update({ read: true })
        .eq("recipient_id", currentUserId)
        .eq("read", false);
    }
  }, [isLiveBackend, currentUserId]);

  const markCategoryRead = useCallback(
    (category: NotificationCategory) => {
      setNotifications((prev) =>
        prev.map((n) =>
          n.category === category && !n.read ? { ...n, read: true } : n
        )
      );
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId)) {
        void supabase
          .from("notifications")
          .update({ read: true })
          .eq("recipient_id", currentUserId)
          .eq("category", category)
          .eq("read", false);
      }
    },
    [isLiveBackend, currentUserId]
  );

  const acceptRequest = useCallback(
    (id: string) => {
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "accepted" } : r))
      );
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(id)) {
        void supabase
          .from("connections")
          .update({ status: "accepted", updated_at: new Date().toISOString() })
          .eq("id", id);
      }
      pushToast("Connection request accepted.");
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
          .from("connections")
          .update({ status: "declined", updated_at: new Date().toISOString() })
          .eq("id", id);
      }
      pushToast("Connection request declined.");
    },
    [isLiveBackend, pushToast]
  );

  const addComment = useCallback(
    (postId: string, body: string, parentId?: string) => {
      const clean = body.trim();
      if (!clean) return;
      const newId = isLiveBackend ? crypto.randomUUID() : `c-${Date.now()}`;
      const newComment: Comment = {
        id: newId,
        postId,
        authorId: currentUserId,
        body: clean,
        createdAt: new Date().toISOString(),
        likes: 0,
        liked: false,
        ...(parentId ? { parentId } : {}),
      };
      setComments((prev) => [...prev, newComment]);

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(postId)) {
        void supabase.from("comments").insert({
          id: newId,
          post_id: postId,
          author_id: currentUserId,
          body: clean,
          parent_id: parentId && isUuid(parentId) ? parentId : null,
        });
      }
      pushToast(parentId ? "Reply posted." : "Comment posted.");
    },
    [isLiveBackend, pushToast, currentUserId]
  );

  const toggleCommentLike = useCallback(
    (id: string) => {
      let nextLiked = true;
      setComments((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          nextLiked = !c.liked;
          return {
            ...c,
            liked: nextLiked,
            likes: Math.max(0, c.likes + (nextLiked ? 1 : -1)),
          };
        })
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(id)) {
        if (nextLiked) {
          void supabase
            .from("comment_likes")
            .upsert({ comment_id: id, user_id: currentUserId });
        } else {
          void supabase
            .from("comment_likes")
            .delete()
            .eq("comment_id", id)
            .eq("user_id", currentUserId);
        }
      }
    },
    [isLiveBackend, currentUserId]
  );

  const commentsFor = useCallback(
    (postId: string) => comments.filter((c) => c.postId === postId),
    [comments]
  );

  const unreadByCategory = useMemo(() => {
    const base: Record<NotificationCategory, number> = {
      followers: 0,
      connections: 0,
      likes: 0,
      comments: 0,
      mentions: 0,
      messages: 0,
      groups: 0,
    };
    for (const n of notifications) {
      if (!n.read) base[n.category] += 1;
    }
    return base;
  }, [notifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value: SocialValue = {
    notifications,
    requests,
    comments,
    unreadCount,
    unreadByCategory,
    getStudent,
    markRead,
    markAllRead,
    markCategoryRead,
    acceptRequest,
    declineRequest,
    addComment,
    toggleCommentLike,
    commentsFor,
  };

  return (
    <SocialContext.Provider value={value}>{children}</SocialContext.Provider>
  );
}

export function useSocial() {
  const ctx = useContext(SocialContext);
  if (!ctx) {
    throw new Error("useSocial must be used within a SocialProvider");
  }
  return ctx;
}
