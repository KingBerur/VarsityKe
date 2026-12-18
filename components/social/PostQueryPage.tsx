"use client";

import { useSearchParams } from "next/navigation";
import { PostDetailClient } from "@/components/social/PostDetailClient";

export function PostQueryPage() {
  const id = useSearchParams().get("id") ?? "";
  return <PostDetailClient postId={id} />;
}
