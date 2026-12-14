"use client";

import { cn, getInitials } from "@/lib/utils";

interface AvatarProps {
  name: string;
  size?: number;
  variant?: "gradient" | "elevated";
  online?: boolean;
  src?: string;
  className?: string;
}

export function Avatar({
  name,
  size = 44,
  variant = "elevated",
  online = false,
  src,
  className,
}: AvatarProps) {
  const fontSize = Math.max(11, Math.round(size * 0.36));

  return (
    <span
      className={cn("vk-avatar-wrap", className)}
      style={{ width: size, height: size }}
    >
      <span
        className={cn(
          "vk-avatar",
          variant === "gradient" ? "vk-avatar--gradient" : "vk-avatar--elevated"
        )}
        style={{ width: size, height: size, fontSize }}
      >
        {src ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={src}
            alt={`${name}’s profile picture`}
            className="vk-avatar__img"
          />
        ) : (
          <span aria-hidden="true">{getInitials(name)}</span>
        )}
      </span>
      {online && <span className="vk-online-dot" aria-label="Online" />}
    </span>
  );
}
