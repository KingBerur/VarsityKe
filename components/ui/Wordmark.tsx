import { cn } from "@/lib/utils";

interface WordmarkProps {
  large?: boolean;
  className?: string;
}

export function Wordmark({ large = false, className }: WordmarkProps) {
  return (
    <span
      className={cn("vk-wordmark", large && "vk-wordmark--lg", className)}
      aria-label="VarsityKe"
    >
      <span className="vk-wordmark__varsity">Varsity</span>
      <span className="vk-wordmark__ke">Ke</span>
    </span>
  );
}

