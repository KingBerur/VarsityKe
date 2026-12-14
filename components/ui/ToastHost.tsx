"use client";

import { useStore } from "@/lib/store";
import { CloseIcon } from "./Icons";
import { cn } from "@/lib/utils";

export function ToastHost() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="vk-toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn("vk-toast", t.tone === "error" && "vk-toast--error")}
          role="status"
        >
          <span>{t.message}</span>
          <button
            type="button"
            className="vk-toast__close"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
