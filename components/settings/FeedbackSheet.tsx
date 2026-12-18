"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useStore } from "@/lib/store";
import { CloseIcon, FeedbackIcon } from "@/components/ui/Icons";

const FEEDBACK_EMAIL = "ryanberur77@gmail.com";

interface FeedbackSheetProps {
  open: boolean;
  onClose: () => void;
}

export function FeedbackSheet({ open, onClose }: FeedbackSheetProps) {
  const { currentUser, pushToast } = useStore();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setMessage("");
    setError("");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = message.trim();
    if (!text) {
      setError("Please write a short message before sending.");
      return;
    }
    const subject = `VarsityKe feedback from ${currentUser.name}`;
    const body = `Name: ${currentUser.name}\nEmail: ${currentUser.email}\n\n${text}`;
    const mailto = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    setMessage("");
    setError("");
    onClose();
    pushToast(
      "Opening your mail app to send feedback to ryanberur77@gmail.com"
    );
  };

  return (
    <div
      className="vk-feedback-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Send feedback"
    >
      <button
        type="button"
        className="vk-feedback-sheet__backdrop"
        aria-label="Close feedback"
        onClick={onClose}
      />
      <div className="vk-feedback-sheet__panel">
        <div className="vk-feedback-sheet__grabber" aria-hidden="true" />
        <div className="vk-feedback-sheet__head">
          <h2 className="vk-feedback-sheet__title">
            <FeedbackIcon size={20} />
            Send feedback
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

        <form className="vk-feedback-sheet__body" onSubmit={send}>
          <p className="vk-feedback-sheet__hint">
            Your message is sent to {FEEDBACK_EMAIL}. This opens your email app
            with the message ready to send.
          </p>

          <label
            className="vk-feedback-sheet__label"
            htmlFor="feedback-message"
          >
            Your message
          </label>
          <textarea
            id="feedback-message"
            className="vk-feedback-sheet__textarea"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (error) setError("");
            }}
            placeholder="What would you like to tell us?"
            rows={5}
            maxLength={1000}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "feedback-error" : undefined}
            autoFocus
          />
          {error && (
            <p id="feedback-error" className="vk-feedback-sheet__error" role="alert">
              {error}
            </p>
          )}

          <div className="vk-feedback-sheet__foot">
            <button
              type="button"
              className="vk-btn vk-btn--ghost vk-btn--sm"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="vk-btn vk-btn--primary vk-btn--sm">
              Send to ryanberur77@gmail.com
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}