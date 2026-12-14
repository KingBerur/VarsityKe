"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { clockTime } from "@/lib/messages/format";
import {
  REACTION_OPTIONS,
  type ChatMessage,
  type MessageAttachment,
} from "@/lib/messages/types";
import type { Student } from "@/lib/types";
import {
  CheckIcon,
  DoubleCheckIcon,
  EmojiIcon,
  FileIcon,
  ReplyIcon,
  TrashIcon,
} from "./icons";

interface MessageBubbleProps {
  message: ChatMessage;
  peer: Student;
  mine: boolean;
  currentUserId: string;
  firstInGroup: boolean;
  lastInGroup: boolean;
  replyTo?: ChatMessage;
  replyAuthorName?: string;
  highlight?: string;
  readReceipts: boolean;
  onReply: (message: ChatMessage) => void;
  onReact: (messageId: string, emoji: string) => void;
  onDelete: (messageId: string) => void;
}

function Highlighted({ text, query }: { text: string; query?: string }) {
  const q = query?.trim();
  if (!q) return <>{text}</>;
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const parts: React.ReactNode[] = [];
  let index = 0;
  let key = 0;
  while (index < text.length) {
    const found = lower.indexOf(needle, index);
    if (found === -1) {
      parts.push(text.slice(index));
      break;
    }
    if (found > index) parts.push(text.slice(index, found));
    parts.push(
      <mark key={key++} className="vk-msg__mark">
        {text.slice(found, found + q.length)}
      </mark>
    );
    index = found + q.length;
  }
  return <>{parts}</>;
}

function AttachmentView({ attachment }: { attachment: MessageAttachment }) {
  if (attachment.kind === "image") {
    return (
      <span className="vk-msg__attachment-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={attachment.url} alt={attachment.name ?? "Shared image"} />
      </span>
    );
  }
  return (
    <span className="vk-msg__attachment-file">
      <FileIcon size={22} />
      <span className="vk-msg__attachment-file-meta">
        <span className="vk-msg__attachment-file-name">
          {attachment.name ?? "Attachment"}
        </span>
        {attachment.sizeLabel && (
          <span className="vk-msg__attachment-file-size">
            {attachment.sizeLabel}
          </span>
        )}
      </span>
    </span>
  );
}

export function MessageBubble({
  message,
  peer,
  mine,
  currentUserId,
  firstInGroup,
  lastInGroup,
  replyTo,
  replyAuthorName,
  highlight,
  readReceipts,
  onReply,
  onReact,
  onDelete,
}: MessageBubbleProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const reactions = Object.entries(message.reactions ?? {}).filter(
    ([, users]) => users.length > 0
  );

  if (message.deleted) {
    return (
      <div
        className={cn(
          "vk-msg",
          mine ? "vk-msg--me" : "vk-msg--them",
          firstInGroup && "is-first",
          lastInGroup && "is-last"
        )}
      >
        <div
          className={cn(
            "vk-bubble",
            mine ? "vk-bubble--me" : "vk-bubble--them",
            "vk-bubble--deleted"
          )}
        >
          <em>This message was deleted</em>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "vk-msg",
        mine ? "vk-msg--me" : "vk-msg--them",
        firstInGroup && "is-first",
        lastInGroup && "is-last"
      )}
    >
      {!mine && (
        <span className="vk-msg__avatar-slot">
          {lastInGroup && (
            <Avatar
              name={peer.name}
              size={28}
              variant={peer.avatarVariant}
              src={peer.avatarImage}
            />
          )}
        </span>
      )}

      <div className="vk-msg__stack">
        <div
          className={cn(
            "vk-bubble",
            mine ? "vk-bubble--me" : "vk-bubble--them",
            firstInGroup && "is-first-in-group",
            lastInGroup && "is-last-in-group"
          )}
        >
          {replyTo && (
            <span className="vk-msg__reply">
              <span className="vk-msg__reply-name">
                {replyAuthorName ?? "Reply"}
              </span>
              <span className="vk-msg__reply-body">
                {replyTo.body || "Attachment"}
              </span>
            </span>
          )}

          {message.attachment && (
            <AttachmentView attachment={message.attachment} />
          )}

          {message.body && (
            <span className="vk-msg__text">
              <Highlighted text={message.body} query={highlight} />
            </span>
          )}
        </div>

        <div className="vk-msg__hover-actions">
          <button
            type="button"
            className="vk-msg__hover-btn"
            aria-label="React to message"
            onClick={() => setPaletteOpen((v) => !v)}
          >
            <EmojiIcon size={16} />
          </button>
          <button
            type="button"
            className="vk-msg__hover-btn"
            aria-label="Reply to message"
            onClick={() => onReply(message)}
          >
            <ReplyIcon size={16} />
          </button>
          {mine && (
            <button
              type="button"
              className="vk-msg__hover-btn vk-msg__hover-btn--danger"
              aria-label="Delete message"
              onClick={() => onDelete(message.id)}
            >
              <TrashIcon size={16} />
            </button>
          )}
        </div>

        {paletteOpen && (
          <div className="vk-msg__palette" role="menu">
            {REACTION_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="vk-msg__palette-btn"
                aria-label={`React with ${emoji}`}
                onClick={() => {
                  onReact(message.id, emoji);
                  setPaletteOpen(false);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {reactions.length > 0 && (
          <div className="vk-msg__reactions">
            {reactions.map(([emoji, users]) => {
              const active = users.includes(currentUserId);
              return (
                <button
                  key={emoji}
                  type="button"
                  className={cn("vk-reaction", active && "is-active")}
                  aria-pressed={active}
                  onClick={() => onReact(message.id, emoji)}
                >
                  <span>{emoji}</span>
                  {users.length > 1 && (
                    <span className="vk-reaction__count">{users.length}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {lastInGroup && (
          <span
            className={cn(
              "vk-msg__meta",
              mine ? "vk-msg__meta--me" : "vk-msg__meta--them"
            )}
            suppressHydrationWarning
          >
            {clockTime(message.createdAt)}
            {mine && readReceipts && (
              <span
                className={cn(
                  "vk-msg__receipt",
                  message.readAt && "is-read"
                )}
                aria-label={message.readAt ? "Seen" : "Sent"}
              >
                {message.readAt ? (
                  <DoubleCheckIcon size={14} />
                ) : (
                  <CheckIcon size={14} />
                )}
              </span>
            )}
          </span>
        )}
      </div>
    </div>
  );
}