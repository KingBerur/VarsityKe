"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import type { Post, Student } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import {
  BookmarkIcon,
  CommentIcon,
  HeartIcon,
  MoreVerticalIcon,
  ShareIcon,
  TrashIcon,
} from "@/components/ui/Icons";

interface PostCardProps {
  post: Post;
  author: Student;
}

export function PostCard({ post, author }: PostCardProps) {
  const { students, currentUser, toggleLike, toggleSave, deletePost, pushToast } =
    useStore();
  const [heartFlash, setHeartFlash] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastTapRef = useRef<number>(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const isMe = author.id === currentUser.id;
  const avatarVariant = isMe ? "gradient" : author.avatarVariant;

  const sampleLikers = useMemo(
    () => students.filter((s) => s.id !== author.id).slice(0, 3),
    [students, author.id]
  );

  const triggerLikeFlash = () => {
    toggleLike(post.id, true);
    setHeartFlash(true);
    window.setTimeout(() => setHeartFlash(false), 650);
  };

  const handleMediaTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      triggerLikeFlash();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  const handleShare = async () => {
    const shareText = `${author.name} (${author.institution}): “${post.body}”`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      pushToast("Post copied to clipboard.");
    } catch {
      pushToast("Share ready.");
    }
  };

  return (
    <article className="vk-post">
      <div
        className={cn(
          "vk-post-media",
          `vk-post-media--${post.tone}`,
          post.media && "vk-post-media--has-media"
        )}
        onClick={handleMediaTap}
        onDoubleClick={triggerLikeFlash}
        role="region"
        aria-label={`Post by ${author.name}: ${post.body}. Double-tap to like.`}
      >
        {post.media ? (
          <>
            {post.media.type === "video" ? (
              <video
                className="vk-post-media__media"
                src={post.media.url}
                muted
                loop
                autoPlay
                playsInline
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="vk-post-media__media"
                src={post.media.url}
                alt={post.media.alt || `Photo by ${author.name}`}
              />
            )}
            <span className="vk-post-media__scrim" aria-hidden="true" />
          </>
        ) : null}

        <header className="vk-post-media__top">
          <div className="vk-post-media__author">
            <Link
              href={isMe ? "/profile" : `/profile?u=${encodeURIComponent(author.username)}`}
              aria-label={`View ${author.name}’s profile`}
              onClick={(e) => e.stopPropagation()}
            >
              <Avatar
                name={author.name}
                size={38}
                variant={avatarVariant}
                online={author.online}
                src={author.avatarImage}
              />
            </Link>
            <div className="vk-post__author">
              <Link
                href={isMe ? "/profile" : `/profile?u=${encodeURIComponent(author.username)}`}
                className="vk-post__name"
                onClick={(e) => e.stopPropagation()}
              >
                {author.name}
              </Link>
              <span className="vk-post__meta">
                {author.institution}, {author.course}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="vk-post-media__more"
            aria-label="Post options"
            aria-expanded={menuOpen}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
          >
            <MoreVerticalIcon size={16} />
          </button>
        </header>

        {menuOpen && (
          <div ref={menuRef} className="vk-post-menu">
            <Link
              href={`/posts/${post.id}`}
              className="vk-post-menu__item"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
              }}
            >
              <CommentIcon size={16} />
              <span>View post</span>
            </Link>
            <button
              type="button"
              className="vk-post-menu__item"
              aria-label="Share post"
              onClick={(e) => {
                e.stopPropagation();
                handleShare();
                setMenuOpen(false);
              }}
            >
              <ShareIcon size={16} />
              <span>Share</span>
            </button>
            {isMe && (
              <button
                type="button"
                className="vk-post-menu__item vk-post-menu__item--danger"
                aria-label="Delete post"
                onClick={(e) => {
                  e.stopPropagation();
                  deletePost(post.id);
                  setMenuOpen(false);
                }}
              >
                <TrashIcon size={16} />
                <span>Delete post</span>
              </button>
            )}
          </div>
        )}

        <div className="vk-post-media__center">
          <p className="vk-post-media__text">{post.body}</p>
        </div>

        <div className="vk-post-media__bottom">
          {post.likes > 0 && sampleLikers.length > 0 ? (
            <div className="vk-post-media__reactions" aria-hidden="true">
              {sampleLikers.slice(0, 2).map((liker) => (
                <span key={liker.id} className="vk-post-media__react-chip">
                  <Avatar
                    name={liker.name}
                    size={22}
                    variant={liker.avatarVariant}
                    src={liker.avatarImage}
                  />
                  <span className="vk-post-media__react-badge">
                    <HeartIcon filled size={9} />
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <span />
          )}
        </div>

        <span
          className={cn("vk-post-media__heart", heartFlash && "is-visible")}
          aria-hidden="true"
        >
          <HeartIcon filled size={64} />
        </span>
      </div>

      <div className="vk-post__actions">
        <div className="vk-post__actions-left">
          <button
            type="button"
            className="vk-action-btn"
            aria-label={post.liked ? "Unlike post" : "Like post"}
            aria-pressed={post.liked}
            onClick={() => toggleLike(post.id)}
          >
            <HeartIcon filled={post.liked} />
          </button>
          <Link
            href={`/posts/${post.id}`}
            className="vk-action-btn"
            aria-label="Comment on post"
          >
            <CommentIcon />
          </Link>
          <button
            type="button"
            className="vk-action-btn"
            aria-label="Share post"
            onClick={handleShare}
          >
            <ShareIcon />
          </button>
          <button
            type="button"
            className="vk-action-btn"
            aria-label={post.saved ? "Remove saved post" : "Save post"}
            aria-pressed={post.saved}
            onClick={() => toggleSave(post.id)}
          >
            <BookmarkIcon filled={post.saved} />
          </button>
        </div>

        <div className="vk-post__actions-right">
          <div className="vk-liker-stack">
            {post.likes > 0 && sampleLikers.length > 0 && (
              <span className="vk-liker-stack__avatars" aria-hidden="true">
                {sampleLikers.map((liker) => (
                  <span key={liker.id} className="vk-liker-stack__item">
                    <Avatar
                      name={liker.name}
                      size={20}
                      variant={liker.avatarVariant}
                      src={liker.avatarImage}
                    />
                  </span>
                ))}
              </span>
            )}
            <span className="vk-liker-stack__count">
              {post.likes} {post.likes === 1 ? "liked" : "liked"}
            </span>
          </div>
        </div>
      </div>

      <footer className="vk-post__footer">
        <time
          className="vk-post__time"
          dateTime={post.createdAt}
          suppressHydrationWarning
        >
          {timeAgo(post.createdAt)}
        </time>

        {post.likes > 0 && sampleLikers.length >= 2 && (
          <p className="vk-post__liked-by">
            <strong>@{sampleLikers[0].username}</strong>,{" "}
            <strong>@{sampleLikers[1].username}</strong> and others liked this
            post
          </p>
        )}

        <div className="vk-post__caption-line">
          <Link
            href={isMe ? "/profile" : `/profile?u=${encodeURIComponent(author.username)}`}
            className="vk-post__caption-handle"
          >
            @{author.username}
          </Link>
          <Link
            href={`/posts/${post.id}`}
            className="vk-post__comments-link"
          >
            View all {post.comments} comments
          </Link>
        </div>
      </footer>
    </article>
  );
}
