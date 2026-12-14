import type { SVGProps } from "react";

type InfinityLoopProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

/**
 * A continuous dash travelling around an infinity path.
 * Inherits `currentColor`; tune speed with the `--duration` CSS variable.
 */
export function InfinityLoop({
  size = 48,
  className,
  style,
  ...props
}: InfinityLoopProps) {
  return (
    <svg
      viewBox="0 0 48 24"
      width={size}
      height={size / 2}
      fill="none"
      aria-hidden
      className={`vk-infinity ${className ?? ""}`}
      style={{ ...style, ["--duration" as string]: "1.4s" }}
      {...props}
    >
      <path
        pathLength={100}
        d="M24 12 C 21 8 17 5 12 5 C 8 5 5 8 5 12 C 5 16 8 19 12 19 C 17 19 21 16 24 12 C 27 8 31 5 36 5 C 40 5 43 8 43 12 C 43 16 40 19 36 19 C 31 19 27 16 24 12 Z"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}