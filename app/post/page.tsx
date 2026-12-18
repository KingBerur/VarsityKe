import { Suspense } from "react";
import { PostQueryPage } from "@/components/social/PostQueryPage";

export default function PostPage() {
  return (
    <Suspense fallback={null}>
      <PostQueryPage />
    </Suspense>
  );
}
