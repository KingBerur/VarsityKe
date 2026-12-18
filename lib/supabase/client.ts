import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_ACCOUNT_KEY, getActiveAccountKey } from "./accounts";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  "";

const cachedClients = new Map<string, SupabaseClient>();

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Returns true when public Supabase project credentials are configured.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(isValidHttpUrl(SUPABASE_URL) && SUPABASE_KEY);
}

/**
 * Singleton browser Supabase client for static Next.js export and Capacitor APK.
 */
export function getSupabaseClient(accountKey = getActiveAccountKey()): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (typeof window === "undefined") return null;

  let client = cachedClients.get(accountKey);
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        ...(accountKey !== DEFAULT_ACCOUNT_KEY
          ? { storageKey: `varsityke.auth.${accountKey}` }
          : {}),
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
    cachedClients.set(accountKey, client);
  }

  return client;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined | null): boolean {
  return Boolean(value && UUID_RE.test(value));
}

/**
 * Deterministic direct-message pair key and private Realtime topic.
 */
export function makePairKey(userA: string, userB: string): string {
  return userA < userB ? `${userA}::${userB}` : `${userB}::${userA}`;
}

