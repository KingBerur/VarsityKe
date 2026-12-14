const DAY_MS = 86_400_000;

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function dayLabel(iso: string): string {
  const then = new Date(iso);
  const today = new Date();
  const diffDays = Math.round(
    (startOfDay(today) - startOfDay(then)) / DAY_MS
  );
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) {
    return then.toLocaleDateString("en-KE", { weekday: "long" });
  }
  return then.toLocaleDateString("en-KE", {
    month: "short",
    day: "numeric",
    year: then.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

export function isSameDay(aIso: string, bIso: string): boolean {
  return startOfDay(new Date(aIso)) === startOfDay(new Date(bIso));
}

export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-KE", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function listStamp(iso: string): string {
  const then = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - then.getTime();
  const mins = Math.max(0, Math.round(diffMs / 60_000));
  if (mins < 1) return "Now";
  if (mins < 60) return `${mins}m`;
  const sameDay = isSameDay(iso, now.toISOString());
  if (sameDay) return clockTime(iso);
  const diffDays = Math.round(
    (startOfDay(now) - startOfDay(then)) / DAY_MS
  );
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) {
    return then.toLocaleDateString("en-KE", { weekday: "short" });
  }
  return then.toLocaleDateString("en-KE", {
    month: "short",
    day: "numeric",
  });
}