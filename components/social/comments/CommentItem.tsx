"use client";

import type { Comment } from "@/lib/social/types";
import type { Student } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { HeartIcon } from "@/components/ui/Icons";
import { cn, timeAgo } from "@/lib/utils";

interface CommentItemProps {
  comment: Comment;
  author?: Student;
  isReply?: boolean;
  replying?: boolean;
  onLike: (id: string) => void;
  onReply: (comment: Comment) => void;
}

export function CommentItem({
  comment,
  author,
  isReply = false,
  replying = false,
  onLike,
  onReply,
}: CommentItemProps) {
  return (
    <li className={cn("vk-cmt", isReply && "vk-cmt--reply")}>
      {author ? (
        <Avatar
          name={author.name}
          size={isReply ? 32 : 38}
          variant={author.avatarVariant}
          src={author.avatarImage}
        />
      ) : (
        <span className="vk-cmt__avatar-fallback" aria-hidden="true">
          ?
        </span>
      )}

      <div className="vk-cmt__main">
        <div className="vk-cmt__head">
          <span className="vk-cmt__author">{author?.name ?? "Student"}</span>
          <span className="vk-cmt__time">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="vk-cmt__body">{comment.body}</p>
        <div className="vk-cmt__actions">
          <button
            type="button"
            className={cn("vk-cmt__action", comment.liked && "is-liked")}
            aria-pressed={comment.liked}
            onClick={() => onLike(comment.id)}
          >
            <HeartIcon filled={comment.liked} size={15} />
            {comment.likes > 0 && <span>{comment.likes}</span>}
          </button>
          <button
            type="button"
            className={cn("vk-cmt__action", replying && "is-active")}
            onClick={() => onReply(comment)}
          >
            Reply
          </button>
        </div>
      </div>
    </li>
  );
}