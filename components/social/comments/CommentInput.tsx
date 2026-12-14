"use client";

import { useState } from "react";
import { SendIcon } from "./icons";

interface CommentInputProps {
  onSubmit: (body: string) => void;
  placeholder?: string;
  replyingTo?: string | null;
  onCancelReply?: () => void;
  submitLabel?: string;
}

export function CommentInput({
  onSubmit,
  placeholder = "Add a comment…",
  replyingTo,
  onCancelReply,
  submitLabel = "Post",
}: CommentInputProps) {
  const [text, setText] = useState("");

  const submit = () => {
    const clean = text.trim();
    if (!clean) return;
    onSubmit(clean);
    setText("");
  };

  return (
    <div className="vk-cmt-input">
      {replyingTo && (
        <div className="vk-cmt-input__replying">
          Replying to <strong>{replyingTo}</strong>
          {onCancelReply && (
            <button
              type="button"
              className="vk-cmt-input__cancel"
              onClick={onCancelReply}
            >
              Cancel
            </button>
          )}
        </div>
      )}
      <div className="vk-cmt-input__row">
        <input
          className="vk-input vk-cmt-input__field"
          value={text}
          placeholder={replyingTo ? `Reply to ${replyingTo}…` : placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          aria-label={replyingTo ? "Write a reply" : "Write a comment"}
        />
        <button
          type="button"
          className="vk-btn vk-btn--primary vk-btn--sm vk-cmt-input__send"
          onClick={submit}
          disabled={!text.trim()}
          aria-label={submitLabel}
        >
          <SendIcon size={16} />
          <span className="vk-cmt-input__send-label">{submitLabel}</span>
        </button>
      </div>
    </div>
  );
}