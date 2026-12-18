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
import { fetchCommunitiesForUser } from "@/lib/supabase/db";
import { uploadMediaAsset } from "@/lib/supabase/storage";
import type { Student } from "@/lib/types";
import { INITIAL_COMMUNITIES } from "./data";
import type {
  Community,
  CommunityCategory,
  CommunityPost,
  CommunityType,
  CommunityVisibility,
  MemberRole,
} from "./types";
import "@/app/communities.css";

export interface CreateCommunityInput {
  name: string;
  description: string;
  category: CommunityCategory;
  type: CommunityType;
  institution?: string;
  course?: string;
  cover: string;
  visibility: CommunityVisibility;
  rules: string[];
}

interface CommunitiesValue {
  communities: Community[];
  getCommunity: (id: string) => Community | undefined;
  getStudent: (id: string) => Student | undefined;
  myRole: (communityId: string) => MemberRole | "none";
  isBlockedMember: (communityId: string, studentId: string) => boolean;
  joinCommunity: (id: string) => void;
  leaveCommunity: (id: string) => void;
  requestJoin: (id: string) => void;
  createCommunity: (input: CreateCommunityInput) => string;
  addPost: (id: string, body: string) => void;
  toggleLikePost: (id: string, postId: string) => void;
  togglePinPost: (id: string, postId: string) => void;
  reportCommunity: (id: string, reason: string) => void;
  reportMember: (id: string, studentId: string, reason: string) => void;
  blockMember: (id: string, studentId: string) => void;
  unblockMember: (id: string, studentId: string) => void;
  removeMember: (id: string, studentId: string) => void;
}

const CommunitiesContext = createContext<CommunitiesValue | null>(null);
const STORAGE_KEY = "varsityke.communities.v1";

export function CommunitiesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const shared = useSharedStore();
  const { students, currentUser, isLiveBackend, pushToast } = shared;
  const currentUserId = currentUser.id;

  const [communities, setCommunities] = useState<Community[]>(
    isLiveBackend ? [] : INITIAL_COMMUNITIES
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !isLiveBackend) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { communities?: Community[] };
          if (Array.isArray(parsed.communities) && parsed.communities.length) {
            setCommunities(parsed.communities);
          }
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
    fetchCommunitiesForUser(supabase, currentUserId).then((list) => {
      if (cancelled) return;
      setCommunities(list);
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, [isLiveBackend, currentUserId]);

  useEffect(() => {
    if (!hydrated || isLiveBackend) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ communities })
      );
    } catch {
      /* ignore quota errors */
    }
  }, [communities, hydrated, isLiveBackend]);

  const getStudent = useCallback(
    (id: string) => students.find((s) => s.id === id),
    [students]
  );

  const getCommunity = useCallback(
    (id: string) => communities.find((c) => c.id === id),
    [communities]
  );

  const myRole = useCallback(
    (communityId: string): MemberRole | "none" => {
      const community = communities.find((c) => c.id === communityId);
      const me = community?.members.find((m) => m.studentId === currentUserId);
      return me?.role ?? "none";
    },
    [communities, currentUserId]
  );

  const isBlockedMember = useCallback(
    (communityId: string, studentId: string) => {
      const community = communities.find((c) => c.id === communityId);
      return community?.blockedMembers.includes(studentId) ?? false;
    },
    [communities]
  );

  const joinCommunity = useCallback(
    (id: string) => {
      setCommunities((prev) =>
        prev.map((c) => {
          if (c.id !== id || c.joined || c.requested) return c;
          if (c.members.some((m) => m.studentId === currentUserId)) {
            return { ...c, joined: true, memberCount: c.memberCount + 1 };
          }
          return {
            ...c,
            joined: true,
            memberCount: c.memberCount + 1,
            members: [
              ...c.members,
              { studentId: currentUserId, role: "member" as MemberRole },
            ],
          };
        })
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(id)) {
        void supabase.from("community_members").upsert({
          community_id: id,
          user_id: currentUserId,
          role: "member",
          status: "joined",
        });
      }
      pushToast("You joined the community.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const leaveCommunity = useCallback(
    (id: string) => {
      setCommunities((prev) =>
        prev.map((c) => {
          if (c.id !== id || !c.joined) return c;
          return {
            ...c,
            joined: false,
            memberCount: Math.max(0, c.memberCount - 1),
            members: c.members.filter((m) => m.studentId !== currentUserId),
          };
        })
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(id)) {
        void supabase
          .from("community_members")
          .delete()
          .eq("community_id", id)
          .eq("user_id", currentUserId);
      }
      pushToast("You left the community.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const requestJoin = useCallback(
    (id: string) => {
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === id && !c.joined && !c.requested
            ? { ...c, requested: true }
            : c
        )
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(id)) {
        void supabase.from("community_members").upsert({
          community_id: id,
          user_id: currentUserId,
          role: "member",
          status: "requested",
        });
      }
      pushToast("Join request sent to the admins.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const createCommunity = useCallback(
    (input: CreateCommunityInput) => {
      const id = isLiveBackend ? crypto.randomUUID() : `comm-${Date.now()}`;
      const cleanRules = input.rules.map((r) => r.trim()).filter(Boolean);
      const newCommunity: Community = {
        id,
        name: input.name.trim(),
        description: input.description.trim(),
        category: input.category,
        type: input.type,
        ...(input.institution ? { institution: input.institution } : {}),
        ...(input.course ? { course: input.course } : {}),
        cover: input.cover,
        memberCount: 1,
        visibility: input.visibility,
        rules: cleanRules,
        members: [{ studentId: currentUserId, role: "admin" }],
        posts: [],
        announcements: [],
        joined: true,
        requested: false,
        blockedMembers: [],
      };
      setCommunities((prev) => [newCommunity, ...prev]);

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId)) {
        void (async () => {
          let storedCover = newCommunity.cover;
          if (storedCover.startsWith("data:")) {
            try {
              storedCover = await uploadMediaAsset(
                supabase,
                "covers",
                currentUserId,
                storedCover,
                "community-cover"
              );
            } catch {
              /* keep fallback cover string if upload fails */
            }
          }
          const { error } = await supabase.from("communities").insert({
            id,
            name: newCommunity.name,
            description: newCommunity.description,
            category: newCommunity.category,
            type: newCommunity.type,
            institution: newCommunity.institution ?? null,
            course: newCommunity.course ?? null,
            cover: storedCover,
            visibility: newCommunity.visibility,
            rules: cleanRules,
            created_by: currentUserId,
          });
          if (!error) {
            await supabase.from("community_members").upsert({
              community_id: id,
              user_id: currentUserId,
              role: "admin",
              status: "joined",
            });
          }
        })();
      }

      pushToast("Community created. You’re the admin.");
      return id;
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const addPost = useCallback(
    (id: string, body: string) => {
      const clean = body.trim();
      if (!clean) return;
      const postId = isLiveBackend ? crypto.randomUUID() : `cp-${Date.now()}`;
      const newPost: CommunityPost = {
        id: postId,
        authorId: currentUserId,
        body: clean,
        createdAt: new Date().toISOString(),
        likes: 0,
        comments: 0,
        liked: false,
        pinned: false,
      };
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, posts: [newPost, ...c.posts] } : c
        )
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(id)) {
        void supabase.from("community_posts").insert({
          id: postId,
          community_id: id,
          author_id: currentUserId,
          body: clean,
        });
      }
      pushToast("Posted to the community.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const toggleLikePost = useCallback(
    (id: string, postId: string) => {
      let nextLiked = true;
      setCommunities((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const update = (p: CommunityPost): CommunityPost => {
            if (p.id !== postId) return p;
            const liked = !p.liked;
            nextLiked = liked;
            return { ...p, liked, likes: Math.max(0, p.likes + (liked ? 1 : -1)) };
          };
          return {
            ...c,
            posts: c.posts.map(update),
            announcements: c.announcements.map(update),
          };
        })
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId) && isUuid(postId)) {
        if (nextLiked) {
          void supabase
            .from("community_post_likes")
            .upsert(
              { post_id: postId, user_id: currentUserId },
              { onConflict: "post_id,user_id", ignoreDuplicates: true }
            );
        } else {
          void supabase
            .from("community_post_likes")
            .delete()
            .eq("post_id", postId)
            .eq("user_id", currentUserId);
        }
      }
    },
    [currentUserId, isLiveBackend]
  );

  const togglePinPost = useCallback(
    (id: string, postId: string) => {
      let nextPinned = true;
      setCommunities((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const pinned = c.announcements.find((p) => p.id === postId);
          if (pinned) {
            nextPinned = false;
            return {
              ...c,
              announcements: c.announcements.filter((p) => p.id !== postId),
              posts: [{ ...pinned, pinned: false }, ...c.posts],
            };
          }
          const target = c.posts.find((p) => p.id === postId);
          if (!target) return c;
          nextPinned = true;
          return {
            ...c,
            posts: c.posts.filter((p) => p.id !== postId),
            announcements: [{ ...target, pinned: true }, ...c.announcements],
          };
        })
      );

      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(postId)) {
        void supabase
          .from("community_posts")
          .update({ pinned: nextPinned })
          .eq("id", postId);
      }
      pushToast("Announcement updated.");
    },
    [isLiveBackend, pushToast]
  );

  const reportCommunity = useCallback(
    (id: string, reason: string) => {
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId)) {
        void supabase.from("reports").insert({
          reporter_id: currentUserId,
          target_type: "community",
          target_id: id,
          community_id: isUuid(id) ? id : null,
          reason,
        });
      }
      pushToast("Community reported. Our moderators will review it.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const reportMember = useCallback(
    (id: string, studentId: string, reason: string) => {
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(currentUserId)) {
        void supabase.from("reports").insert({
          reporter_id: currentUserId,
          target_type: "community_member",
          target_id: studentId,
          community_id: isUuid(id) ? id : null,
          reason,
        });
      }
      pushToast("Member reported. Our moderators will review it.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const blockMember = useCallback(
    (id: string, studentId: string) => {
      if (studentId === currentUserId) return;
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === id && !c.blockedMembers.includes(studentId)
            ? { ...c, blockedMembers: [...c.blockedMembers, studentId] }
            : c
        )
      );
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(id) && isUuid(studentId)) {
        void supabase.from("community_members").upsert({
          community_id: id,
          user_id: studentId,
          status: "blocked",
        });
      }
      pushToast("Member blocked from this community.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const unblockMember = useCallback(
    (id: string, studentId: string) => {
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                blockedMembers: c.blockedMembers.filter((s) => s !== studentId),
              }
            : c
        )
      );
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(id) && isUuid(studentId)) {
        void supabase
          .from("community_members")
          .delete()
          .eq("community_id", id)
          .eq("user_id", studentId)
          .eq("status", "blocked");
      }
      pushToast("Member unblocked.");
    },
    [isLiveBackend, pushToast]
  );

  const removeMember = useCallback(
    (id: string, studentId: string) => {
      if (studentId === currentUserId) return;
      setCommunities((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const removing = c.members.find((m) => m.studentId === studentId);
          return {
            ...c,
            members: c.members.filter((m) => m.studentId !== studentId),
            memberCount: removing ? Math.max(0, c.memberCount - 1) : c.memberCount,
          };
        })
      );
      const supabase = getSupabaseClient();
      if (supabase && isLiveBackend && isUuid(id) && isUuid(studentId)) {
        void supabase
          .from("community_members")
          .delete()
          .eq("community_id", id)
          .eq("user_id", studentId);
      }
      pushToast("Member removed.");
    },
    [currentUserId, isLiveBackend, pushToast]
  );

  const value = useMemo<CommunitiesValue>(
    () => ({
      communities,
      getCommunity,
      getStudent,
      myRole,
      isBlockedMember,
      joinCommunity,
      leaveCommunity,
      requestJoin,
      createCommunity,
      addPost,
      toggleLikePost,
      togglePinPost,
      reportCommunity,
      reportMember,
      blockMember,
      unblockMember,
      removeMember,
    }),
    [
      communities,
      getCommunity,
      getStudent,
      myRole,
      isBlockedMember,
      joinCommunity,
      leaveCommunity,
      requestJoin,
      createCommunity,
      addPost,
      toggleLikePost,
      togglePinPost,
      reportCommunity,
      reportMember,
      blockMember,
      unblockMember,
      removeMember,
    ]
  );

  return (
    <CommunitiesContext.Provider value={value}>
      {children}
    </CommunitiesContext.Provider>
  );
}

export function useCommunities() {
  const ctx = useContext(CommunitiesContext);
  if (!ctx) {
    throw new Error("useCommunities must be used within a CommunitiesProvider");
  }
  return ctx;
}
