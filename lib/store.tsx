"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createInitialPosts,
  CURRENT_USER_ID,
  INITIAL_CHATS,
  INITIAL_STUDENTS,
} from "./data";
import { isPostExpired, POST_TTL_MS, pruneExpiredPosts } from "./utils";
import {
  getSupabaseClient,
  isSupabaseConfigured,
  isUuid,
} from "./supabase/client";
import {
  ensureConversation,
  fetchAllProfiles,
  fetchConnectionsMap,
  fetchConversationsForUser,
  fetchPostsForUser,
} from "./supabase/db";
import { subscribeCampusPresence } from "./supabase/realtime";
import {
  ACCOUNT_CHANGED_EVENT,
  activateAccount,
  createAccountKey,
  getActiveAccountKey,
  getSavedAccounts,
  saveAccount,
  type SavedAccount,
} from "./supabase/accounts";
import { uploadMediaAsset } from "./supabase/storage";
import type {
  AuthStage,
  ChatThread,
  ConnectionStatus,
  Post,
  PostMedia,
  PostTone,
  Student,
  StudyYear,
} from "./types";

type ConnectionMap = Record<string, ConnectionStatus>;

export interface ToastItem {
  id: number;
  message: string;
  tone: "info" | "error";
}

interface OnboardingPayload {
  name: string;
  age: number;
  institution: string;
  course: string;
  year: StudyYear;
}

interface PersistedState {
  authStage: AuthStage;
  students: Student[];
  currentUserId: string;
  posts: Post[];
  connections: ConnectionMap;
  chats: ChatThread[];
}

export interface SignUpResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

interface StoreValue {
  authStage: AuthStage;
  authReady: boolean;
  passwordRecovery: boolean;
  isLiveBackend: boolean;
  savedAccounts: SavedAccount[];
  activeAccountKey: string | null;
  theme: "dark" | "light";
  students: Student[];
  currentUser: Student;
  posts: Post[];
  connections: ConnectionMap;
  chats: ChatThread[];
  toasts: ToastItem[];
  toggleTheme: () => void;
  logIn: (email: string, password?: string) => Promise<string | null>;
  signUp: (email: string, password?: string) => Promise<SignUpResult>;
  verifySignUpOtp: (email: string, token: string) => Promise<string | null>;
  resendConfirmation: (email: string) => Promise<string | null>;
  requestPasswordReset: (email: string) => Promise<string | null>;
  updatePassword: (newPassword: string) => Promise<string | null>;
  completeOnboarding: (data: OnboardingPayload) => Promise<string | null>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<Student>) => Promise<void>;
  createPost: (
    body: string,
    tone: PostTone,
    media?: PostMedia
  ) => Promise<void>;
  toggleLike: (postId: string, forceLike?: boolean) => Promise<void>;
  toggleSave: (postId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  getConnectionStatus: (studentId: string) => ConnectionStatus;
  toggleConnect: (studentId: string) => Promise<void>;
  sendMessage: (peerId: string, body: string) => Promise<void>;
  resetDemoData: () => Promise<void>;
  addAccountProfile: () => void;
  switchAccountProfile: (key: string) => void;
  pushToast: (message: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: number) => void;
}

const STORAGE_KEY = "varsityke.state.v2";
const THEME_KEY = "varsityke.theme";

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const isLiveBackend = isSupabaseConfigured();
  const [authStage, setAuthStage] = useState<AuthStage>("logged_out");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [students, setStudents] = useState<Student[]>(
    isLiveBackend ? [] : INITIAL_STUDENTS
  );
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [posts, setPosts] = useState<Post[]>(() =>
    isLiveBackend ? [] : createInitialPosts()
  );
  const [connections, setConnections] = useState<ConnectionMap>(
    isLiveBackend ? {} : { "stu-2": "requested" }
  );
  const [chats, setChats] = useState<ChatThread[]>(
    isLiveBackend ? [] : INITIAL_CHATS
  );
  const [onlineIds, setOnlineIds] = useState<Set<string>>(() => new Set());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [activeAccountKey, setActiveAccountKey] = useState<string | null>(null);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);

  useEffect(() => {
    setActiveAccountKey(getActiveAccountKey());
    setSavedAccounts(getSavedAccounts());

    const handleAccountChanged = () => {
      setAuthStage("logged_out");
      setHydrated(false);
      setPasswordRecovery(false);
      setStudents([]);
      setCurrentUserId("");
      setPosts([]);
      setConnections({});
      setChats([]);
      setOnlineIds(new Set());
      setActiveAccountKey(getActiveAccountKey());
      setSavedAccounts(getSavedAccounts());
    };
    window.addEventListener(ACCOUNT_CHANGED_EVENT, handleAccountChanged);
    return () =>
      window.removeEventListener(ACCOUNT_CHANGED_EVENT, handleAccountChanged);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastItem["tone"] = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  const hydrateFromSupabase = useCallback(
    async (uid: string, emailHint?: string, accountKeyOverride?: string) => {
      const targetKey =
        accountKeyOverride ?? activeAccountKey ?? getActiveAccountKey();
      const supabase = getSupabaseClient(targetKey);
      if (!supabase) return;

      try {
        const [profileRes, postList, connRes, msgData] = await Promise.all([
          fetchAllProfiles(supabase),
          fetchPostsForUser(supabase, uid),
          fetchConnectionsMap(supabase, uid),
          fetchConversationsForUser(supabase, uid),
        ]);

        const resolvedEmail = emailHint || profileRes.meRow?.email || "";
        const saved = saveAccount({
          key: targetKey,
          userId: uid,
          email: resolvedEmail,
          ...(profileRes.meRow?.name ? { name: profileRes.meRow.name } : {}),
          ...(profileRes.meRow?.username
            ? { username: profileRes.meRow.username }
            : {}),
        });
        setSavedAccounts(saved);

        let nextStudents = profileRes.students;
        if (!profileRes.meRow) {
          const handle =
            (resolvedEmail || "student")
              .split("@")[0]
              .replace(/[^a-z0-9._-]/g, "") || "student";
          const fallbackMe: Student = {
            id: uid,
            username: handle,
            name: "",
            age: 19,
            email: resolvedEmail,
            institution: "",
            course: "",
            year: "Year 1",
            online: true,
            avatarVariant: "gradient",
          };
          nextStudents = [fallbackMe, ...nextStudents];
        }

        setStudents(nextStudents);
        setCurrentUserId(uid);
        setPosts(pruneExpiredPosts(postList));
        setConnections(connRes.statusMap);
        setChats(
          msgData.conversations.map((c) => ({
            peerId: c.peerId,
            messages: c.messages.map((m) => ({
              id: m.id,
              senderId: m.senderId,
              body: m.body,
              createdAt: m.createdAt,
            })),
          }))
        );

        const needsOnboarding =
          !profileRes.meRow?.onboarded || !profileRes.meRow?.name;
        setAuthStage(needsOnboarding ? "onboarding" : "authenticated");
      } catch (err) {
        pushToast(
          err instanceof Error
            ? err.message
            : "Could not load your account data.",
          "error"
        );
      }
    },
    [activeAccountKey, pushToast]
  );

  // Initial hydration (Supabase session OR local prototype storage)
  useEffect(() => {
    const attr = document.documentElement.getAttribute("data-theme");
    setTheme(attr === "light" ? "light" : "dark");

    if (!activeAccountKey) return;
    const supabase = getSupabaseClient(activeAccountKey);
    if (!supabase) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (parsed.authStage) setAuthStage(parsed.authStage);
          if (Array.isArray(parsed.students) && parsed.students.length) {
            setStudents(parsed.students);
          }
          if (parsed.currentUserId) setCurrentUserId(parsed.currentUserId);
          if (Array.isArray(parsed.posts)) {
            setPosts(pruneExpiredPosts(parsed.posts));
          } else {
            setPosts(createInitialPosts());
          }
          if (parsed.connections) setConnections(parsed.connections);
          if (Array.isArray(parsed.chats)) setChats(parsed.chats);
        } else {
          setPosts(createInitialPosts());
        }
      } catch {
        /* ignore corrupt storage */
      }
      setHydrated(true);
      return;
    }

    let cancelled = false;
    const isRecoveryHash =
      typeof window !== "undefined" &&
      window.location.hash.includes("type=recovery");
    if (isRecoveryHash) {
      setPasswordRecovery(true);
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        if (isRecoveryHash) {
          setPasswordRecovery(true);
          setAuthStage("logged_out");
          setHydrated(true);
          return;
        }
        const user = data.session?.user;
        if (user) {
          return hydrateFromSupabase(user.id, user.email, activeAccountKey).finally(() => {
            if (!cancelled) setHydrated(true);
          });
        }
        setAuthStage("logged_out");
        setHydrated(true);
      })
      .catch(() => {
        if (!cancelled) {
          setAuthStage("logged_out");
          setHydrated(true);
        }
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      if (event === "PASSWORD_RECOVERY") {
        setPasswordRecovery(true);
        setAuthStage("logged_out");
        setHydrated(true);
        return;
      }
      const user = session?.user;
      if (user && (event === "SIGNED_IN" || event === "USER_UPDATED")) {
        void hydrateFromSupabase(user.id, user.email, activeAccountKey);
      } else if (event === "SIGNED_OUT" || !user) {
        setPasswordRecovery(false);
        setAuthStage("logged_out");
        setStudents([]);
        setCurrentUserId("");
        setPosts([]);
        setConnections({});
        setChats([]);
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [hydrateFromSupabase, activeAccountKey]);

  // Automatically prune posts older than 7 days on an interval and on window focus
  useEffect(() => {
    if (!hydrated) return;

    const purgeExpired = () => {
      const now = Date.now();
      setPosts((prev) => {
        if (!prev.some((p) => isPostExpired(p.createdAt, now))) {
          return prev;
        }
        return pruneExpiredPosts(prev, now);
      });

      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId)) {
        const cutoffIso = new Date(now - POST_TTL_MS).toISOString();
        void supabase
          .from("posts")
          .delete()
          .eq("author_id", currentUserId)
          .lt("created_at", cutoffIso);
      }
    };

    const intervalId = window.setInterval(purgeExpired, 60_000);
    window.addEventListener("focus", purgeExpired);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", purgeExpired);
    };
  }, [hydrated, currentUserId]);

  // Persist demo localStorage only when running without Supabase
  useEffect(() => {
    if (!hydrated || isLiveBackend) return;
    try {
      const payload: PersistedState = {
        authStage,
        students,
        currentUserId,
        posts,
        connections,
        chats,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota errors */
    }
  }, [
    authStage,
    students,
    currentUserId,
    posts,
    connections,
    chats,
    hydrated,
    isLiveBackend,
  ]);

  const currentUser = useMemo<Student>(() => {
    const found = students.find((s) => s.id === currentUserId) ?? students[0];
    if (found) return found;
    return {
      id: currentUserId,
      username: "student",
      name: "VarsityKe Student",
      age: 19,
      email: "",
      institution: "",
      course: "",
      year: "Year 1",
      online: true,
      avatarVariant: "gradient",
    };
  }, [students, currentUserId]);

  // Subscribe to private campus Presence channel when authenticated on Supabase
  useEffect(() => {
    if (!isLiveBackend || authStage !== "authenticated" || !isUuid(currentUserId)) {
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const unsubscribe = subscribeCampusPresence(
      supabase,
      currentUserId,
      currentUser.online,
      (nextOnline) => {
        setOnlineIds(nextOnline);
      }
    );
    return unsubscribe;
  }, [isLiveBackend, authStage, currentUserId, currentUser.online]);

  const studentsWithPresence = useMemo(() => {
    if (!isLiveBackend) return students;
    return students.map((s) => ({
      ...s,
      online: s.id === currentUserId ? s.online : onlineIds.has(s.id),
    }));
  }, [students, onlineIds, isLiveBackend, currentUserId]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const logIn = useCallback(
    async (email: string, password = ""): Promise<string | null> => {
      const normalized = email.trim().toLowerCase();
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalized,
          password,
        });
        if (error) {
          return error.message;
        }
        if (data.user) {
          await hydrateFromSupabase(data.user.id, data.user.email);
          pushToast("Welcome back to VarsityKe.");
        }
        return null;
      }

      const existing = students.find(
        (s) => s.email.toLowerCase() === normalized
      );
      if (existing) {
        setCurrentUserId(existing.id);
      } else {
        setCurrentUserId(CURRENT_USER_ID);
      }
      setAuthStage("authenticated");
      pushToast("Welcome back to VarsityKe.");
      return null;
    },
    [students, hydrateFromSupabase, pushToast]
  );

  const signUp = useCallback(
    async (email: string, password = ""): Promise<SignUpResult> => {
      const cleanEmail = email.trim().toLowerCase();
      const supabase = getSupabaseClient();

      if (supabase) {
        const emailRedirectTo =
          typeof window !== "undefined" ? window.location.origin : undefined;
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: emailRedirectTo ? { emailRedirectTo } : undefined,
        });
        if (error) {
          return { error: error.message };
        }
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          return {
            error:
              "An account with this email already exists. Log in instead.",
          };
        }
        if (data.session && data.user) {
          await hydrateFromSupabase(data.user.id, data.user.email);
          setAuthStage("onboarding");
          return { error: null };
        }
        pushToast(
          "Account created. Check your email inbox to verify before signing in."
        );
        return { error: null, needsEmailConfirmation: true };
      }

      const handle =
        cleanEmail.split("@")[0].replace(/[^a-z0-9._-]/g, "") || "student";
      const newId = `stu-me-${Date.now()}`;
      const newUser: Student = {
        id: newId,
        username: handle,
        name: "",
        age: 19,
        email: cleanEmail,
        institution: "",
        course: "",
        year: "Year 1",
        online: true,
        avatarVariant: "gradient",
      };
      setStudents((prev) => [newUser, ...prev.filter((s) => s.id !== newId)]);
      setCurrentUserId(newId);
      setAuthStage("onboarding");
      return { error: null };
    },
    [hydrateFromSupabase, pushToast]
  );

  const verifySignUpOtp = useCallback(
    async (email: string, token: string): Promise<string | null> => {
      const supabase = getSupabaseClient();
      if (!supabase) return null;
      const cleanEmail = email.trim().toLowerCase();
      const cleanToken = token.trim();
      if (!cleanToken) {
        return "Enter the verification code from your email.";
      }
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: "signup",
      });
      if (error) return error.message;
      if (data.user) {
        await hydrateFromSupabase(data.user.id, data.user.email);
        pushToast("Email verified. Welcome to VarsityKe.");
      }
      return null;
    },
    [hydrateFromSupabase, pushToast]
  );

  const resendConfirmation = useCallback(
    async (email: string): Promise<string | null> => {
      const supabase = getSupabaseClient();
      if (!supabase) return null;
      const emailRedirectTo =
        typeof window !== "undefined" ? window.location.origin : undefined;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: emailRedirectTo ? { emailRedirectTo } : undefined,
      });
      if (error) return error.message;
      pushToast("Verification email sent.");
      return null;
    },
    [pushToast]
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<string | null> => {
      const cleanEmail = email.trim().toLowerCase();
      const supabase = getSupabaseClient();
      if (!supabase) {
        pushToast("Password reset emails require Supabase Auth to be configured.");
        return null;
      }
      const redirectTo =
        typeof window !== "undefined" ? window.location.origin : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo,
      });
      if (error) return error.message;
      pushToast("Password reset link sent. Check your inbox.");
      return null;
    },
    [pushToast]
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<string | null> => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setPasswordRecovery(false);
        return null;
      }
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) return error.message;
      setPasswordRecovery(false);
      if (data.user) {
        await hydrateFromSupabase(data.user.id, data.user.email);
      }
      pushToast("Password updated.");
      return null;
    },
    [hydrateFromSupabase, pushToast]
  );

  const completeOnboarding = useCallback(
    async (data: OnboardingPayload): Promise<string | null> => {
      const slug = data.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.|\.$/g, "");

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: authData, error: authErr } =
          await supabase.auth.getUser();
        const uid = authData.user?.id ?? currentUserId;
        const userEmail = authData.user?.email ?? currentUser.email;
        if (authErr || !isUuid(uid)) {
          return "Your session expired. Please log in again.";
        }

        const uniqueUsername = `${slug || "student"}-${uid.replace(/-/g, "").slice(0, 6)}`;
        let { error: pErr } = await supabase.from("profiles").upsert({
          id: uid,
          username: uniqueUsername,
          name: data.name.trim(),
          age: data.age,
          email: userEmail,
          onboarded: true,
          online: true,
        });

        if (pErr?.code === "23505") {
          const fallbackUsername = `${slug || "student"}-${uid.replace(/-/g, "").slice(0, 10)}`;
          ({ error: pErr } = await supabase.from("profiles").upsert({
            id: uid,
            username: fallbackUsername,
            name: data.name.trim(),
            age: data.age,
            email: userEmail,
            onboarded: true,
            online: true,
          }));
        }

        const { error: aErr } = await supabase.from("academic_profiles").upsert({
          profile_id: uid,
          institution: data.institution,
          course: data.course.trim(),
          study_year: data.year,
        });

        if (pErr || aErr) {
          const msg =
            (pErr ?? aErr)?.message ?? "Could not save onboarding profile.";
          pushToast(msg, "error");
          return msg;
        }
        await hydrateFromSupabase(uid, userEmail);
        setAuthStage("authenticated");
        pushToast("Profile ready. Welcome to VarsityKe.");
        return null;
      }

      setStudents((prev) =>
        prev.map((s) =>
          s.id === currentUserId
            ? {
                ...s,
                name: data.name.trim(),
                username: slug || s.username,
                age: data.age,
                institution: data.institution,
                course: data.course.trim(),
                year: data.year,
                online: true,
                avatarVariant: "gradient",
              }
            : s
        )
      );
      setAuthStage("authenticated");
      pushToast("Profile ready. Welcome to VarsityKe.");
      return null;
    },
    [currentUserId, currentUser.email, hydrateFromSupabase, pushToast]
  );

  const logout = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setPasswordRecovery(false);
    setAuthStage("logged_out");
    setStudents([]);
    setCurrentUserId("");
    setPosts([]);
    setConnections({});
    setChats([]);
    setOnlineIds(new Set());
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Student>) => {
      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId)) {
        try {
          let avatarUrl = patch.avatarImage;
          let coverUrl = patch.coverImage;

          if (avatarUrl && avatarUrl.startsWith("data:")) {
            avatarUrl = await uploadMediaAsset(
              supabase,
              "avatars",
              currentUserId,
              avatarUrl,
              "avatar"
            );
          }
          if (coverUrl && coverUrl.startsWith("data:")) {
            coverUrl = await uploadMediaAsset(
              supabase,
              "covers",
              currentUserId,
              coverUrl,
              "cover"
            );
          }

          const resolvedPatch: Partial<Student> = {
            ...patch,
            ...(avatarUrl !== undefined ? { avatarImage: avatarUrl } : {}),
            ...(coverUrl !== undefined ? { coverImage: coverUrl } : {}),
          };

          const profileUpdate: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
          };
          if (resolvedPatch.name !== undefined)
            profileUpdate.name = resolvedPatch.name;
          if (resolvedPatch.age !== undefined)
            profileUpdate.age = resolvedPatch.age;
          if (resolvedPatch.bio !== undefined)
            profileUpdate.bio = resolvedPatch.bio;
          if (resolvedPatch.online !== undefined)
            profileUpdate.online = resolvedPatch.online;
          if ("avatarImage" in patch)
            profileUpdate.avatar_url = avatarUrl ?? null;
          if ("coverImage" in patch)
            profileUpdate.cover_url = coverUrl ?? null;

          await supabase
            .from("profiles")
            .update(profileUpdate)
            .eq("id", currentUserId);

          if (
            patch.institution !== undefined ||
            patch.course !== undefined ||
            patch.year !== undefined
          ) {
            await supabase.from("academic_profiles").upsert({
              profile_id: currentUserId,
              institution: patch.institution ?? currentUser.institution,
              course: patch.course ?? currentUser.course,
              study_year: patch.year ?? currentUser.year,
              updated_at: new Date().toISOString(),
            });
          }

          setStudents((prev) =>
            prev.map((s) =>
              s.id === currentUserId ? { ...s, ...resolvedPatch } : s
            )
          );
          pushToast("Profile saved.");
          return;
        } catch (err) {
          pushToast(
            err instanceof Error ? err.message : "Could not save profile.",
            "error"
          );
          return;
        }
      }

      setStudents((prev) =>
        prev.map((s) => (s.id === currentUserId ? { ...s, ...patch } : s))
      );
      pushToast("Profile saved.");
    },
    [
      currentUserId,
      currentUser.institution,
      currentUser.course,
      currentUser.year,
      pushToast,
    ]
  );

  const createPost = useCallback(
    async (body: string, tone: PostTone, media?: PostMedia) => {
      const clean = body.trim().slice(0, 140);
      if (!clean && !media) return;

      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId)) {
        try {
          let storedMedia = media;
          if (media?.url && media.url.startsWith("data:")) {
            const url = await uploadMediaAsset(
              supabase,
              "post-media",
              currentUserId,
              media.url,
              media.alt ?? "post"
            );
            storedMedia = { ...media, url };
          }
          const { data, error } = await supabase
            .from("posts")
            .insert({
              author_id: currentUserId,
              body: clean,
              tone,
              media_url: storedMedia?.url ?? null,
              media_type: storedMedia?.type ?? null,
              media_alt: storedMedia?.alt ?? null,
            })
            .select(
              "id, author_id, body, tone, media_url, media_type, media_alt, likes_count, comments_count, created_at"
            )
            .single();

          if (error || !data) {
            pushToast(error?.message ?? "Could not share post.", "error");
            return;
          }

          const created: Post = {
            id: String(data.id),
            authorId: String(data.author_id),
            body: String(data.body ?? ""),
            tone: (data.tone as PostTone) ?? tone,
            createdAt: String(data.created_at),
            likes: Number(data.likes_count ?? 0),
            comments: Number(data.comments_count ?? 0),
            liked: false,
            saved: false,
            ...(data.media_url && data.media_type
              ? {
                  media: {
                    url: String(data.media_url),
                    type: data.media_type as "image" | "video",
                    ...(data.media_alt
                      ? { alt: String(data.media_alt) }
                      : {}),
                  },
                }
              : {}),
          };
          setPosts((prev) => [created, ...prev]);
          pushToast("Post shared.");
          return;
        } catch (err) {
          pushToast(
            err instanceof Error ? err.message : "Could not upload media.",
            "error"
          );
          return;
        }
      }

      const newPost: Post = {
        id: `post-${Date.now()}`,
        authorId: currentUserId,
        body: clean,
        tone,
        createdAt: new Date().toISOString(),
        likes: 0,
        comments: 0,
        liked: false,
        saved: false,
        ...(media ? { media } : {}),
      };
      setPosts((prev) => [newPost, ...prev]);
      pushToast("Post shared.");
    },
    [currentUserId, pushToast]
  );

  const toggleLike = useCallback(
    async (postId: string, forceLike?: boolean) => {
      const target = posts.find((p) => p.id === postId);
      if (!target) return;
      const nextLiked = forceLike ? true : !target.liked;
      if (nextLiked === target.liked) return;

      const prevLiked = target.liked;
      const prevLikes = target.likes;

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                liked: nextLiked,
                likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
              }
            : p
        )
      );

      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId) && isUuid(postId)) {
        const { error } = nextLiked
          ? await supabase
              .from("post_likes")
              .upsert(
                { post_id: postId, user_id: currentUserId },
                { onConflict: "post_id,user_id", ignoreDuplicates: true }
              )
          : await supabase
              .from("post_likes")
              .delete()
              .eq("post_id", postId)
              .eq("user_id", currentUserId);

        if (error) {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId ? { ...p, liked: prevLiked, likes: prevLikes } : p
            )
          );
          pushToast(error.message || "Could not update like.", "error");
        }
      }
    },
    [posts, currentUserId, pushToast]
  );

  const toggleSave = useCallback(
    async (postId: string) => {
      const target = posts.find((p) => p.id === postId);
      if (!target) return;
      const prevSaved = target.saved;
      const nextSaved = !prevSaved;

      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, saved: nextSaved } : p))
      );

      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId) && isUuid(postId)) {
        const { error } = nextSaved
          ? await supabase
              .from("post_saves")
              .upsert(
                { post_id: postId, user_id: currentUserId },
                { onConflict: "post_id,user_id", ignoreDuplicates: true }
              )
          : await supabase
              .from("post_saves")
              .delete()
              .eq("post_id", postId)
              .eq("user_id", currentUserId);

        if (error) {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId ? { ...p, saved: prevSaved } : p
            )
          );
          pushToast(error.message || "Could not save post.", "error");
          return;
        }
      }

      pushToast(nextSaved ? "Post saved." : "Removed from saved posts.");
    },
    [posts, currentUserId, pushToast]
  );

  const deletePost = useCallback(
    async (postId: string) => {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId) && isUuid(postId)) {
        await supabase
          .from("posts")
          .delete()
          .eq("id", postId)
          .eq("author_id", currentUserId);
      }
      pushToast("Post deleted.");
    },
    [currentUserId, pushToast]
  );

  const getConnectionStatus = useCallback(
    (studentId: string): ConnectionStatus => connections[studentId] ?? "none",
    [connections]
  );

  const toggleConnect = useCallback(
    async (studentId: string) => {
      if (studentId === currentUserId) return;
      const previous = connections[studentId] ?? "none";
      if (previous === "connected") return;
      const next: ConnectionStatus =
        previous === "incoming"
          ? "connected"
          : previous === "requested"
            ? "none"
            : "requested";

      setConnections((prev) => ({ ...prev, [studentId]: next }));

      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId) && isUuid(studentId)) {
        try {
          const result =
            previous === "incoming"
              ? await supabase
                  .from("connections")
                  .update({ status: "accepted", updated_at: new Date().toISOString() })
                  .eq("requester_id", studentId)
                  .eq("addressee_id", currentUserId)
              : previous === "requested"
                ? await supabase
                    .from("connections")
                    .delete()
                    .eq("requester_id", currentUserId)
                    .eq("addressee_id", studentId)
                : await supabase.from("connections").upsert({
                    requester_id: currentUserId,
                    addressee_id: studentId,
                    status: "requested",
                  });
          if (result.error) throw result.error;
        } catch (err) {
          setConnections((prev) => ({ ...prev, [studentId]: previous }));
          pushToast(
            err instanceof Error ? err.message : "Could not update connection.",
            "error"
          );
        }
      }
    },
    [currentUserId, connections, pushToast]
  );

  const sendMessage = useCallback(
    async (peerId: string, body: string) => {
      const clean = body.trim();
      if (!clean) return;
      const nowIso = new Date().toISOString();

      const supabase = getSupabaseClient();
      if (supabase && isUuid(currentUserId) && isUuid(peerId)) {
        try {
          const conv = await ensureConversation(supabase, peerId);
          const { data, error } = await supabase
            .from("messages")
            .insert({
              conversation_id: conv.id,
              sender_id: currentUserId,
              body: clean,
            })
            .select("id, sender_id, body, created_at")
            .single();
          if (error) throw error;

          const outgoing = {
            id: String(data.id),
            senderId: currentUserId,
            body: clean,
            createdAt: String(data.created_at),
          };
          setChats((prev) => {
            const existing = prev.find((t) => t.peerId === peerId);
            if (existing) {
              return [
                { ...existing, messages: [...existing.messages, outgoing] },
                ...prev.filter((t) => t.peerId !== peerId),
              ];
            }
            return [{ peerId, messages: [outgoing] }, ...prev];
          });
        } catch (err) {
          pushToast(
            err instanceof Error ? err.message : "Could not send message.",
            "error"
          );
        }
        return;
      }

      const outgoing = {
        id: `msg-${Date.now()}`,
        senderId: currentUserId,
        body: clean,
        createdAt: nowIso,
      };

      setChats((prev) => {
        const existing = prev.find((t) => t.peerId === peerId);
        if (existing) {
          return [
            { ...existing, messages: [...existing.messages, outgoing] },
            ...prev.filter((t) => t.peerId !== peerId),
          ];
        }
        return [{ peerId, messages: [outgoing] }, ...prev];
      });

    },
    [currentUserId, pushToast]
  );

  const resetDemoData = useCallback(async () => {
    if (isLiveBackend && isUuid(currentUserId)) {
      await hydrateFromSupabase(currentUserId, currentUser.email);
      pushToast("Synced latest data from Supabase.");
      return;
    }

    setStudents(INITIAL_STUDENTS);
    setCurrentUserId(CURRENT_USER_ID);
    setPosts(createInitialPosts());
    setConnections({ "stu-2": "requested" });
    setChats(INITIAL_CHATS);
    setAuthStage("authenticated");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    pushToast("Sample data restored.");
  }, [isLiveBackend, currentUserId, currentUser.email, hydrateFromSupabase, pushToast]);

  const addAccountProfile = useCallback(() => {
    try {
      activateAccount(createAccountKey());
      pushToast("Sign in to add another profile on this device.");
    } catch {
      pushToast("Could not add another profile on this device.", "error");
    }
  }, [pushToast]);

  const switchAccountProfile = useCallback(
    (key: string) => {
      if (key === activeAccountKey) return;
      if (!savedAccounts.some((account) => account.key === key)) return;
      try {
        activateAccount(key);
      } catch {
        pushToast("Could not switch profiles.", "error");
      }
    },
    [activeAccountKey, savedAccounts, pushToast]
  );

  const value: StoreValue = {
    authStage,
    authReady: hydrated,
    passwordRecovery,
    isLiveBackend,
    savedAccounts,
    activeAccountKey,
    theme,
    students: studentsWithPresence,
    currentUser,
    posts,
    connections,
    chats,
    toasts,
    toggleTheme,
    logIn,
    signUp,
    verifySignUpOtp,
    resendConfirmation,
    requestPasswordReset,
    updatePassword,
    completeOnboarding,
    logout,
    updateProfile,
    createPost,
    toggleLike,
    toggleSave,
    deletePost,
    getConnectionStatus,
    toggleConnect,
    sendMessage,
    resetDemoData,
    addAccountProfile,
    switchAccountProfile,
    pushToast,
    dismissToast,
  };

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}
