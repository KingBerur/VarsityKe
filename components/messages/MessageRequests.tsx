"use client";

import { useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { useMessages } from "@/lib/messages/store";
import { listStamp } from "@/lib/messages/format";
import { REPORT_REASONS } from "@/lib/messages/types";
import { BackIcon, MoreVerticalIcon } from "@/components/ui/Icons";
import { BlockIcon, FlagIcon } from "./icons";

export function MessageRequests() {
  const {
    requests,
    getStudent,
    acceptRequest,
    declineRequest,
    blockRequest,
    reportRequest,
  } = useMessages();

  const [menuId, setMenuId] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);

  const pending = requests.filter((r) => r.status === "pending");

  return (
    <div className="vk-requests">
      <header className="vk-requests__header">
        <Link
          href="/chats"
          className="vk-icon-btn"
          aria-label="Back to inbox"
        >
          <BackIcon />
        </Link>
        <div className="vk-requests__header-text">
          <h1 className="vk-requests__title">Message requests</h1>
          <p className="vk-requests__sub">
            {pending.length > 0
              ? `${pending.length} pending`
              : "You’re all caught up"}
          </p>
        </div>
      </header>

      {pending.length === 0 ? (
        <div className="vk-empty">
          <h2 className="vk-empty__title">No message requests</h2>
          <p className="vk-empty__body">
            When someone new wants to message you, they’ll show up here.
          </p>
          <Link href="/chats" className="vk-btn vk-btn--primary vk-btn--sm">
            Back to inbox
          </Link>
        </div>
      ) : (
        <ul className="vk-requests__list">
          {pending.map((request) => {
            const sender = getStudent(request.senderId);
            if (!sender) return null;
            const menuOpen = menuId === request.id;
            const reportOpen = reportId === request.id;

            return (
              <li key={request.id} className="vk-request">
                <div className="vk-request__top">
                  <Link
                    href={`/profile?u=${encodeURIComponent(sender.username)}`}
                    className="vk-request__person"
                  >
                    <Avatar
                      name={sender.name}
                      size={48}
                      variant={sender.avatarVariant}
                      online={sender.online}
                      src={sender.avatarImage}
                    />
                    <span className="vk-request__info">
                      <span className="vk-request__name">{sender.name}</span>
                      <span className="vk-request__meta">
                        @{sender.username} · {sender.institution}
                      </span>
                    </span>
                  </Link>
                  <span
                    className="vk-request__time"
                    suppressHydrationWarning
                  >
                    {listStamp(request.createdAt)}
                  </span>
                </div>

                <p className="vk-request__preview">{request.message.body}</p>

                {reportOpen ? (
                  <div className="vk-request__reasons">
                    <p className="vk-request__reasons-title">Report reason</p>
                    {REPORT_REASONS.map((reason) => (
                      <button
                        key={reason.id}
                        type="button"
                        className="vk-request__reason"
                        onClick={() => {
                          reportRequest(request.id, reason.id);
                          setReportId(null);
                          setMenuId(null);
                        }}
                      >
                        {reason.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="vk-btn vk-btn--ghost vk-btn--sm vk-btn--full"
                      onClick={() => setReportId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="vk-request__actions">
                      <button
                        type="button"
                        className="vk-btn vk-btn--primary vk-btn--sm vk-request__accept"
                        onClick={() => acceptRequest(request.id)}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="vk-btn vk-btn--secondary vk-btn--sm"
                        onClick={() => declineRequest(request.id)}
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        className={cn(
                          "vk-icon-btn vk-request__more",
                          menuOpen && "is-active"
                        )}
                        aria-label="More options"
                        aria-expanded={menuOpen}
                        onClick={() =>
                          setMenuId(menuOpen ? null : request.id)
                        }
                      >
                        <MoreVerticalIcon size={18} />
                      </button>
                    </div>

                    {menuOpen && (
                      <div className="vk-request__menu">
                        <button
                          type="button"
                          className="vk-request__menu-item"
                          onClick={() => {
                            blockRequest(request.id);
                            setMenuId(null);
                          }}
                        >
                          <BlockIcon size={18} />
                          Block
                        </button>
                        <button
                          type="button"
                          className="vk-request__menu-item"
                          onClick={() => {
                            setReportId(request.id);
                            setMenuId(null);
                          }}
                        >
                          <FlagIcon size={18} />
                          Report
                        </button>
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}