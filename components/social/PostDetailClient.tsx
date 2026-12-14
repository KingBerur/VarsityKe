"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { SocialProvider } from "@/lib/social/store";
import { PostCard } from "@/components/home/PostCard";
import { CommentSection } from "@/components/social/comments/CommentSection";
import { BackIcon } from "@/components/ui/Icons";

function PostDetailInner({ postId }: { postId: string }) {
  const { posts, students, currentUser } = useStore();
  const post = posts.find((p) => p.id === postId);

  if (!post) {
    return (
      <div>
        <header className="vk-subbar">
          <h1 className="vk-subbar__title">Post</h1>
        </header>
        <div className="vk-empty">
          <h2 className="vk-empty__title">Post not found</h2>
          <p className="vk-empty__body">
            This post may have been removed.
          </p>
          <Link href="/" className="vk-btn vk-btn--primary vk-btn--sm">
            Back to feed
          </Link>
        </div>
      </div>
    );
  }

  const author = students.find((s) => s.id === post.authorId) ?? currentUser;

  return (
    <div>
      <header className="vk-subbar">
        <Link href="/" className="vk-subbar__back" aria-label="Back to feed">
          <BackIcon size={18} />
        </Link>
        <h1 className="vk-subbar__title">Post</h1>
      </header>

      <PostCard post={post} author={author} />
      <CommentSection postId={post.id} />
    </div>
  );
}

export function PostDetailClient({ postId }: { postId: string }) {
  return (
    <SocialProvider>
      <PostDetailInner postId={postId} />
    </SocialProvider>
  );
}

