export interface SavedAccount {
  key: string;
  userId: string;
  email: string;
  name?: string;
  username?: string;
}

export const DEFAULT_ACCOUNT_KEY = "primary";
export const ACTIVE_ACCOUNT_STORAGE_KEY = "varsityke.auth.active-account";
export const SAVED_ACCOUNTS_STORAGE_KEY = "varsityke.auth.accounts";
export const ACCOUNT_CHANGED_EVENT = "varsityke:active-account-changed";

export function getActiveAccountKey(): string {
  if (typeof window === "undefined") return DEFAULT_ACCOUNT_KEY;
  try {
    return window.localStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY) || DEFAULT_ACCOUNT_KEY;
  } catch {
    return DEFAULT_ACCOUNT_KEY;
  }
}

export function getSavedAccounts(): SavedAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(SAVED_ACCOUNTS_STORAGE_KEY) || "[]"
    ) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedAccount =>
        !!entry &&
        typeof entry === "object" &&
        typeof entry.key === "string" &&
        typeof entry.userId === "string" &&
        typeof entry.email === "string"
    );
  } catch {
    return [];
  }
}

export function saveAccount(account: SavedAccount): SavedAccount[] {
  const accounts = [
    account,
    ...getSavedAccounts().filter((saved) => saved.key !== account.key),
  ];
  try {
    window.localStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    /* Keep this device's active session usable if storage is unavailable. */
  }
  return accounts;
}

export function activateAccount(key: string): void {
  window.localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, key);
  window.dispatchEvent(new CustomEvent(ACCOUNT_CHANGED_EVENT, { detail: key }));
}

export function createAccountKey(): string {
  return `account-${crypto.randomUUID()}`;
}
