import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CommunityCoverProps {
  cover: string;
  className?: string;
  children?: ReactNode;
}

export function CommunityCover({ cover, className, children }: CommunityCoverProps) {
  const isImage = cover.startsWith("data:") || cover.startsWith("http");
  const style: CSSProperties | undefined = isImage
    ? {
        backgroundImage: `url(${cover})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : undefined;

  return (
    <div
      className={cn("vk-cover", !isImage && `vk-cover--${cover}`, className)}
      style={style}
    >
      {children}
    </div>
  );
}