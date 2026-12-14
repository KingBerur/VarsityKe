"use client";

import type { Comment } from "@/lib/social/types";
import type { Student } from "@/lib/types";
import { CommentItem } from "./CommentItem";

interface CommentListProps {
  comments: Comment[];
  getAuthor: (id: string) => Student | undefined;
  replyingToId?: string | null;
  onLike: (id: string) => void;
  onReply: (comment: Comment) => void;
}

export function CommentList({
  comments,
  getAuthor,
  replyingToId,
  onLike,
  onReply,
}: CommentListProps) {
  if (comments.length === 0) {
    return (
      <p className="vk-cmt__empty">
        No comments yet. Start the conversation.
      </p>
    );
  }

  return (
    <ul className="vk-cmt__list">
      {comments.map((c) => (
        <CommentItem
          key={c.id}
          comment={c}
          author={getAuthor(c.authorId)}
          isReply={Boolean(c.parentId)}
          replying={replyingToId === c.id}
          onLike={onLike}
          onReply={onReply}
        />
      ))}
    </ul>
  );
}