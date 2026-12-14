"use client";

import { useRef, useState } from "react";
import { cn, readImageFile } from "@/lib/utils";
import type { ChatMessage, MessageAttachment } from "@/lib/messages/types";
import { AttachIcon, EmojiIcon, SendIcon } from "./icons";
import { CloseIcon } from "@/components/ui/Icons";

const EMOJIS = [
  "😀", "😂", "🥰", "😎", "😢", "😮", "👍", "🔥",
  "❤️", "🎉", "🙌", "👀", "💯", "🚀", "☕", "📚",
  "✅", "🙏", "😅", "🤝", "💡", "🎯", "⭐", "😴",
];

const MAX_FILE_BYTES = 20 * 1024 * 1024;

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (body: string, attachment?: MessageAttachment) => void;
  replyTo?: ChatMessage | null;
  replyAuthorName?: string;
  onCancelReply: () => void;
  disabled?: boolean;
  placeholder?: string;
}

function fileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Composer({
  value,
  onChange,
  onSend,
  replyTo,
  replyAuthorName,
  onCancelReply,
  disabled,
  placeholder = "Message…",
}: ComposerProps) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachment, setAttachment] = useState<MessageAttachment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_FILE_BYTES) {
      setError("That file is too large (max 20 MB).");
      return;
    }
    try {
      if (file.type.startsWith("image/")) {
        const url = await readImageFile(file, 1280);
        setAttachment({ url, kind: "image", name: file.name });
      } else {
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error("Could not read file."));
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(file);
        });
        setAttachment({
          url,
          kind: "file",
          name: file.name,
          sizeLabel: fileSizeLabel(file.size),
        });
      }
    } catch {
      setError("Could not attach that file.");
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    if (!value.trim() && !attachment) return;
    onSend(value, attachment ?? undefined);
    setAttachment(null);
    setEmojiOpen(false);
  };

  const canSend = !disabled && (!!value.trim() || !!attachment);

  return (
    <form
      className="vk-composer2"
      onSubmit={submit}
      aria-label="Message composer"
    >
      {replyTo && (
        <div className="vk-composer2__reply">
          <span className="vk-composer2__reply-bar" aria-hidden="true" />
          <div className="vk-composer2__reply-body">
            <span className="vk-composer2__reply-name">
              Replying to {replyAuthorName ?? "message"}
            </span>
            <span className="vk-composer2__reply-text">
              {replyTo.body || "Attachment"}
            </span>
          </div>
          <button
            type="button"
            className="vk-composer2__reply-close"
            aria-label="Cancel reply"
            onClick={onCancelReply}
          >
            <CloseIcon size={16} />
          </button>
        </div>
      )}

      {attachment && (
        <div className="vk-composer2__attachment">
          {attachment.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={attachment.url}
              alt={attachment.name ?? "Attachment preview"}
              className="vk-composer2__attachment-thumb"
            />
          ) : (
            <span className="vk-composer2__attachment-file">
              <AttachIcon size={18} />
              <span>{attachment.name ?? "File"}</span>
            </span>
          )}
          <button
            type="button"
            className="vk-composer2__attachment-remove"
            aria-label="Remove attachment"
            onClick={() => setAttachment(null)}
          >
            <CloseIcon size={14} />
          </button>
        </div>
      )}

      {error && <p className="vk-composer2__error">{error}</p>}

      <div className="vk-composer2__row">
        <div className="vk-composer2__tool-wrap">
          <button
            type="button"
            className={cn("vk-composer2__tool", emojiOpen && "is-active")}
            aria-label="Add emoji"
            aria-expanded={emojiOpen}
            disabled={disabled}
            onClick={() => setEmojiOpen((v) => !v)}
          >
            <EmojiIcon size={22} />
          </button>
          {emojiOpen && (
            <div className="vk-composer2__emoji" role="dialog" aria-label="Emoji picker">
              <div className="vk-composer2__emoji-grid">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="vk-composer2__emoji-btn"
                    onClick={() => {
                      onChange(value + emoji);
                      setEmojiOpen(false);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          className="vk-visually-hidden"
          tabIndex={-1}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          className="vk-composer2__tool"
          aria-label="Attach a file"
          disabled={disabled}
          onClick={() => fileRef.current?.click()}
        >
          <AttachIcon size={22} />
        </button>

        <input
          type="text"
          className="vk-composer2__input"
          placeholder={disabled ? "You’re blocked from messaging this person" : placeholder}
          aria-label="Message text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />

        <button
          type="submit"
          className="vk-composer2__send"
          disabled={!canSend}
          aria-label="Send message"
        >
          <SendIcon size={18} />
        </button>
      </div>
    </form>
  );
}