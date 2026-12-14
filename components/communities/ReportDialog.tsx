"use client";

import { REPORT_REASONS } from "@/lib/communities/types";
import { CloseIcon } from "@/components/ui/Icons";

interface ReportDialogProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export function ReportDialog({
  open,
  title,
  description,
  onClose,
  onSubmit,
}: ReportDialogProps) {
  if (!open) return null;

  return (
    <div
      className="vk-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="vk-sheet__backdrop"
        aria-label="Close report dialog"
        onClick={onClose}
      />
      <div className="vk-sheet__panel">
        <div className="vk-sheet__grabber" aria-hidden="true" />
        <div className="vk-sheet__head">
          <h2 className="vk-sheet__title">{title}</h2>
          <button
            type="button"
            className="vk-icon-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="vk-sheet__body">
          {description && (
            <p className="vk-report__desc">{description}</p>
          )}
          <div className="vk-report__reasons">
            {REPORT_REASONS.map((reason) => (
              <button
                key={reason.id}
                type="button"
                className="vk-report__reason"
                onClick={() => onSubmit(reason.label)}
              >
                {reason.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="vk-btn vk-btn--ghost vk-btn--sm vk-btn--full"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}