"use client";

import { useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { useMessages } from "@/lib/messages/store";
import {
  REPORT_REASONS,
  type ReportReason,
} from "@/lib/messages/types";
import type { Student } from "@/lib/types";
import {
  BlockIcon,
  FlagIcon,
  LockIcon,
  MuteIcon,
  PinIcon,
  TrashIcon,
} from "./icons";
import { CloseIcon } from "@/components/ui/Icons";

interface ChatSettingsSheetProps {
  peer: Student;
  open: boolean;
  onClose: () => void;
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cn("vk-switch", checked && "is-on")}
      onClick={onChange}
    >
      <span className="vk-switch__thumb" />
    </button>
  );
}

export function ChatSettingsSheet({
  peer,
  open,
  onClose,
}: ChatSettingsSheetProps) {
  const {
    getConversation,
    toggleMute,
    togglePin,
    clearConversation,
    blockUser,
    unblockUser,
    isBlocked,
    reportUser,
    privacy,
    setPrivacy,
  } = useMessages();

  const [confirmClear, setConfirmClear] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  if (!open) return null;

  const conversation = getConversation(peer.id);
  const muted = conversation?.muted ?? false;
  const pinned = conversation?.pinned ?? false;
  const blocked = isBlocked(peer.id);

  const close = () => {
    setConfirmClear(false);
    setReportOpen(false);
    onClose();
  };

  const selectReason = (reason: ReportReason) => {
    reportUser(peer.id, reason);
    setReportOpen(false);
    close();
  };

  return (
    <div className="vk-sheet" role="dialog" aria-modal="true" aria-label="Chat settings">
      <button
        type="button"
        className="vk-sheet__backdrop"
        aria-label="Close settings"
        onClick={close}
      />
      <div className="vk-sheet__panel">
        <div className="vk-sheet__grabber" aria-hidden="true" />
        <div className="vk-sheet__head">
          <h2 className="vk-sheet__title">Chat settings</h2>
          <button
            type="button"
            className="vk-icon-btn"
            aria-label="Close"
            onClick={close}
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="vk-sheet__body">
          <div className="vk-chatinfo">
            <Avatar
              name={peer.name}
              size={64}
              variant={peer.avatarVariant}
              online={peer.online}
              src={peer.avatarImage}
            />
            <div className="vk-chatinfo__meta">
              <span className="vk-chatinfo__name">{peer.name}</span>
              <span className="vk-chatinfo__username">@{peer.username}</span>
              <span className="vk-chatinfo__sub">
                {peer.course} · {peer.year}
              </span>
              <span className="vk-chatinfo__sub">{peer.institution}</span>
            </div>
          </div>

          <Link
            href={`/profile?u=${encodeURIComponent(peer.username)}`}
            className="vk-btn vk-btn--secondary vk-btn--sm vk-btn--full vk-chatinfo__profile"
          >
            View profile
          </Link>

          <div className="vk-sheet__group">
            <div className="vk-sheet__row">
              <span className="vk-sheet__row-icon">
                <MuteIcon size={20} />
              </span>
              <div className="vk-sheet__row-text">
                <span className="vk-sheet__row-title">Mute notifications</span>
                <span className="vk-sheet__row-sub">
                  {muted ? "This chat is muted" : "Get notified about new messages"}
                </span>
              </div>
              <Toggle
                checked={muted}
                label="Mute notifications"
                onChange={() => toggleMute(peer.id)}
              />
            </div>
            <div className="vk-sheet__row">
              <span className="vk-sheet__row-icon">
                <PinIcon size={20} filled={pinned} />
              </span>
              <div className="vk-sheet__row-text">
                <span className="vk-sheet__row-title">Pin conversation</span>
                <span className="vk-sheet__row-sub">
                  {pinned ? "Kept at the top of your inbox" : "Keep this chat at the top"}
                </span>
              </div>
              <Toggle
                checked={pinned}
                label="Pin conversation"
                onChange={() => togglePin(peer.id)}
              />
            </div>
          </div>

          <div className="vk-sheet__group">
            <span className="vk-sheet__group-title">
              <LockIcon size={14} /> Privacy
            </span>
            <div className="vk-sheet__row">
              <div className="vk-sheet__row-text">
                <span className="vk-sheet__row-title">Show when you’re active</span>
                <span className="vk-sheet__row-sub">
                  Let contacts see your online status
                </span>
              </div>
              <Toggle
                checked={privacy.showActiveStatus}
                label="Show active status"
                onChange={() =>
                  setPrivacy({ showActiveStatus: !privacy.showActiveStatus })
                }
              />
            </div>
            <div className="vk-sheet__row">
              <div className="vk-sheet__row-text">
                <span className="vk-sheet__row-title">Read receipts</span>
                <span className="vk-sheet__row-sub">
                  Share when you’ve read messages
                </span>
              </div>
              <Toggle
                checked={privacy.readReceipts}
                label="Read receipts"
                onChange={() =>
                  setPrivacy({ readReceipts: !privacy.readReceipts })
                }
              />
            </div>
          </div>

          <div className="vk-sheet__group">
            {confirmClear ? (
              <div className="vk-sheet__confirm">
                <p className="vk-sheet__confirm-text">
                  Clear all messages with {peer.name.split(" ")[0]} on this device?
                </p>
                <div className="vk-sheet__confirm-actions">
                  <button
                    type="button"
                    className="vk-btn vk-btn--ghost vk-btn--sm"
                    onClick={() => setConfirmClear(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="vk-btn vk-btn--danger vk-btn--sm"
                    onClick={() => {
                      clearConversation(peer.id);
                      setConfirmClear(false);
                      close();
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="vk-sheet__row vk-sheet__row--action"
                onClick={() => setConfirmClear(true)}
              >
                <span className="vk-sheet__row-icon">
                  <TrashIcon size={20} />
                </span>
                <span className="vk-sheet__row-title">Clear local conversation</span>
                <ChevronRightInline />
              </button>
            )}
          </div>

          <div className="vk-sheet__group">
            {reportOpen ? (
              <div className="vk-sheet__reasons">
                <p className="vk-sheet__reasons-title">Why are you reporting?</p>
                {REPORT_REASONS.map((reason) => (
                  <button
                    key={reason.id}
                    type="button"
                    className="vk-sheet__reason"
                    onClick={() => selectReason(reason.id)}
                  >
                    {reason.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="vk-btn vk-btn--ghost vk-btn--sm vk-btn--full"
                  onClick={() => setReportOpen(false)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="vk-sheet__row vk-sheet__row--action"
                  onClick={() => setReportOpen(true)}
                >
                  <span className="vk-sheet__row-icon">
                    <FlagIcon size={20} />
                  </span>
                  <span className="vk-sheet__row-title">Report user</span>
                  <ChevronRightInline />
                </button>
                <button
                  type="button"
                  className={cn(
                    "vk-sheet__row vk-sheet__row--action",
                    blocked
                      ? "vk-sheet__row--accent"
                      : "vk-sheet__row--danger"
                  )}
                  onClick={() => {
                    if (blocked) unblockUser(peer.id);
                    else blockUser(peer.id);
                    close();
                  }}
                >
                  <span className="vk-sheet__row-icon">
                    <BlockIcon size={20} />
                  </span>
                  <span className="vk-sheet__row-title">
                    {blocked ? "Unblock user" : "Block user"}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChevronRightInline() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="vk-sheet__chevron"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}