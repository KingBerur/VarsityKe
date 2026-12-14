"use client";

import { useMemo, useState } from "react";
import { useSocial } from "@/lib/social/store";
import type { Comment } from "@/lib/social/types";
import { CommentList } from "./CommentList";
import { CommentInput } from "./CommentInput";

interface CommentSectionProps {
  postId: string;
  title?: string;
}

/**
 * Reusable comment thread for a post. Drop into any post view with a postId.
 * Integrates with the shared feed data via the social store.
 */
export function CommentSection({
  postId,
  title = "Comments",
}: CommentSectionProps) {
  const { commentsFor, addComment, toggleCommentLike, getStudent } =
    useSocial();
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);

  const ordered = useMemo(() => {
    const list = commentsFor(postId);
    const top = list
      .filter((c) => !c.parentId)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    const replies = list.filter((c) => c.parentId);
    return [...top, ...replies];
  }, [commentsFor, postId]);

  const handleSubmit = (body: string) => {
    addComment(postId, body, replyingTo?.id);
    setReplyingTo(null);
  };

  const replyingToName = replyingTo
    ? getStudent(replyingTo.authorId)?.name ?? "student"
    : null;

  return (
    <section className="vk-cmt-section" aria-label={title}>
      <div className="vk-cmt-section__head">
        <h2 className="vk-cmt-section__title">{title}</h2>
        <span className="vk-cmt-section__count">{ordered.length}</span>
      </div>

      <CommentList
        comments={ordered}
        getAuthor={getStudent}
        replyingToId={replyingTo?.id ?? null}
        onLike={toggleCommentLike}
        onReply={(c) => setReplyingTo(c)}
      />

      <CommentInput
        onSubmit={handleSubmit}
        replyingTo={replyingToName}
        onCancelReply={() => setReplyingTo(null)}
      />
    </section>
  );
}