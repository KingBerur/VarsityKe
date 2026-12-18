"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useMessages } from "@/lib/messages/store";
import type { Post, Student } from "@/lib/types";
import { copyToClipboard } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { CloseIcon, SearchIcon, ShareIcon } from "@/components/ui/Icons";

interface ShareSheetProps {
  post: Post;
  author: Student;
  open: boolean;
  onClose: () => void;
}

export function ShareSheet({ post, author, open, onClose }: ShareSheetProps) {
  const { students, currentUser, pushToast } = useStore();
  const { sendMessage } = useMessages();
  const [query, setQuery] = useState("");
  const [sentIds, setSentIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSentIds([]);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const peers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => s.id !== currentUser.id)
      .filter((s) => {
        if (!q) return true;
        return `${s.name} ${s.username} ${s.institution} ${s.course}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 12);
  }, [students, currentUser.id, query]);

  if (!open) return null;

  const postPath = `/post?id=${encodeURIComponent(post.id)}`;
  const postUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${postPath}`
      : postPath;
  const snippet = post.body
    ? `${author.name} (${author.institution}): “${post.body}”`
    : `Post by ${author.name} (${author.institution})`;
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${author.name} on VarsityKe`,
        text: snippet,
        url: postUrl,
      });
      onClose();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      const ok = await copyToClipboard(`${snippet}\n${postUrl}`);
      pushToast(
        ok ? "Post link copied to clipboard." : "Could not share this post.",
        ok ? "info" : "error"
      );
      if (ok) onClose();
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(postUrl);
    pushToast(
      ok ? "Post link copied to clipboard." : "Could not copy link.",
      ok ? "info" : "error"
    );
    if (ok) onClose();
  };

  const handleCopyText = async () => {
    const ok = await copyToClipboard(`${snippet}\n${postUrl}`);
    pushToast(
      ok ? "Post copied to clipboard." : "Could not copy post.",
      ok ? "info" : "error"
    );
    if (ok) onClose();
  };

  const handleSendToStudent = (peer: Student) => {
    if (sentIds.includes(peer.id)) return;
    sendMessage(peer.id, `Shared a post from ${author.name}: “${post.body || "View post"}”\n${postUrl}`);
    setSentIds((prev) => [...prev, peer.id]);
    pushToast(`Sent to ${peer.name}.`);
  };

  return (
    <div
      className="vk-feedback-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Share post"
    >
      <button
        type="button"
        className="vk-feedback-sheet__backdrop"
        aria-label="Close share sheet"
        onClick={onClose}
      />
      <div className="vk-feedback-sheet__panel">
        <div className="vk-feedback-sheet__grabber" aria-hidden="true" />
        <div className="vk-feedback-sheet__head">
          <h2 className="vk-feedback-sheet__title">
            <ShareIcon size={19} />
            Share post
          </h2>
          <button
            type="button"
            className="vk-icon-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="vk-feedback-sheet__body vk-share-sheet__body">
          <div className="vk-share-sheet__actions">
            {canNativeShare && (
              <button
                type="button"
                className="vk-btn vk-btn--primary vk-btn--sm"
                onClick={handleNativeShare}
              >
                Share via device…
              </button>
            )}
            <button
              type="button"
              className="vk-btn vk-btn--secondary vk-btn--sm"
              onClick={handleCopyLink}
            >
              Copy link
            </button>
            <button
              type="button"
              className="vk-btn vk-btn--secondary vk-btn--sm"
              onClick={handleCopyText}
            >
              Copy text
            </button>
          </div>

          <div className="vk-share-sheet__send">
            <span className="vk-feedback-sheet__label">Send in chat</span>
            <div className="vk-search-wrap">
              <span className="vk-search-wrap__icon">
                <SearchIcon size={16} />
              </span>
              <input
                type="search"
                className="vk-input vk-search-input"
                placeholder="Search students…"
                aria-label="Search students to share with"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            {peers.length > 0 ? (
              <div className="vk-share-sheet__peers">
                {peers.map((peer) => {
                  const sent = sentIds.includes(peer.id);
                  return (
                    <div key={peer.id} className="vk-share-sheet__peer">
                      <div className="vk-share-sheet__peer-info">
                        <Avatar
                          name={peer.name}
                          size={38}
                          variant={peer.avatarVariant}
                          online={peer.online}
                          src={peer.avatarImage}
                        />
                        <div className="vk-share-sheet__peer-meta">
                          <strong>{peer.name}</strong>
                          <span>{peer.institution || peer.course}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={
                          sent
                            ? "vk-btn vk-btn--secondary vk-btn--sm"
                            : "vk-btn vk-btn--primary vk-btn--sm"
                        }
                        disabled={sent}
                        onClick={() => handleSendToStudent(peer)}
                      >
                        {sent ? "Sent" : "Send"}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="vk-hint">No matching students found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

