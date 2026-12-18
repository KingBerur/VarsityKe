"use client";

import { useEffect, useState } from "react";
import { CloseIcon, ShieldIcon } from "@/components/ui/Icons";
import { useStore } from "@/lib/store";

interface ChangePasswordSheetProps {
  open: boolean;
  onClose: () => void;
}

export function ChangePasswordSheet({
  open,
  onClose,
}: ChangePasswordSheetProps) {
  const { updatePassword } = useStore();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPassword("");
    setConfirm("");
    setError(null);
    setSaving(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (password.length < 6) {
      setError("Use at least 6 characters for your new password.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const err = await updatePassword(password);
      if (err) {
        setError(err);
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="vk-feedback-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Change password"
    >
      <button
        type="button"
        className="vk-feedback-sheet__backdrop"
        aria-label="Close change password"
        onClick={onClose}
      />
      <div className="vk-feedback-sheet__panel">
        <div className="vk-feedback-sheet__grabber" aria-hidden="true" />
        <div className="vk-feedback-sheet__head">
          <h2 className="vk-feedback-sheet__title">
            <ShieldIcon size={20} />
            Change password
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

        <form className="vk-feedback-sheet__body" onSubmit={handleSubmit}>
          {error && (
            <div className="vk-alert vk-alert--error" role="alert">
              {error}
            </div>
          )}

          <div className="vk-field">
            <label className="vk-label" htmlFor="settings-new-pw">
              New password
            </label>
            <input
              id="settings-new-pw"
              type="password"
              autoComplete="new-password"
              className="vk-input"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="vk-field">
            <label className="vk-label" htmlFor="settings-confirm-pw">
              Confirm new password
            </label>
            <input
              id="settings-confirm-pw"
              type="password"
              autoComplete="new-password"
              className="vk-input"
              placeholder="Re-enter password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>

          <div className="vk-feedback-sheet__foot">
            <button
              type="button"
              className="vk-btn vk-btn--ghost vk-btn--sm"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="vk-btn vk-btn--primary vk-btn--sm"
              disabled={saving}
            >
              {saving ? "Saving…" : "Update password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

