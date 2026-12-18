"use client";

import { useCallback, useEffect, useState } from "react";
import { Wordmark } from "./Wordmark";
import { InfinityLoop } from "@/components/loading-ui/infinity";
import { cn } from "@/lib/utils";

const SEEN_KEY = "varsityke.splash.seen";
const HOLD_MS = 1900;
const FADE_MS = 550;

type Phase = "show" | "leaving" | "done";

export function SplashScreen() {
  const [phase, setPhase] = useState<Phase>("show");

  const dismiss = useCallback(() => {
    setPhase((p) => (p === "done" ? p : "leaving"));
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(SEEN_KEY) === "1";
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* ignore storage errors */
    }
    if (seen) {
      setPhase("done");
      return;
    }
    const t1 = window.setTimeout(dismiss, HOLD_MS);
    return () => window.clearTimeout(t1);
  }, [dismiss]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const t = window.setTimeout(() => setPhase("done"), FADE_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div
      className={cn("vk-splash", phase === "leaving" && "is-leaving")}
      role="status"
      aria-live="polite"
      aria-label="Loading VarsityKe"
      onClick={dismiss}
    >
      <div className="vk-splash__mark" aria-hidden="true">
        <svg viewBox="0 0 64 64" width="46" height="46" fill="none">
          <path
            d="M32 13 L55 23.5 L32 34 L9 23.5 Z"
            fill="#ffffff"
          />
          <path
            d="M19 30 L19 40.5 C19 45.5 45 45.5 45 40.5 L45 30 L32 36.2 Z"
            fill="#ffffff"
            opacity="0.92"
          />
          <rect
            x="52.5"
            y="23.5"
            width="3.2"
            height="13"
            rx="1.6"
            fill="#ffffff"
            opacity="0.85"
          />
        </svg>
      </div>

      <Wordmark large className="vk-splash__wordmark" />

      <p className="vk-splash__tagline">Your campus, connected.</p>

      <InfinityLoop className="vk-splash__infinity" size={64} />

      <span className="vk-splash__hint">Loading VarsityKe…</span>

      <div className="vk-splash__from">
        <span className="vk-splash__from-label">from</span>
        <span className="vk-splash__from-brand">
          Pomade<sup className="vk-splash__from-tm">TM</sup>
        </span>
      </div>
    </div>
  );
}