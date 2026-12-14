"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useMessages } from "@/lib/messages/store";
import { listStamp } from "@/lib/messages/format";
import type { Conversation } from "@/lib/messages/types";
import { MessageThread } from "./MessageThread";
import {
  CloseIcon,
  ComposeIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { MuteIcon, PinIcon } from "./icons";

export function MessagesInbox() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const withParam = searchParams.get("with");

  const { students, currentUser } = useStore();
  const {
    conversations,
    requestsCount,
    unreadTotal,
    getStudent,
    isBlocked,
  } = useMessages();

  const [activePeerId, setActivePeerId] = useState<string | null>(withParam);
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (withParam) setActivePeerId(withParam);
  }, [withParam]);

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const closeThread = () => {
    setActivePeerId(null);
    if (withParam) router.replace("/chats");
  };

  const openThread = (peerId: string) => {
    setComposing(false);
    setActivePeerId(peerId);
  };

  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return conversations
      .filter((c) => {
        const peer = studentById.get(c.peerId);
        if (!peer) return false;
        if (!q) return true;
        return `${peer.name} ${peer.username} ${peer.institution} ${peer.course}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [conversations, studentById, q]);

  const pinned = filtered.filter((c) => c.pinned);
  const recent = filtered.filter((c) => !c.pinned);

  const suggested = useMemo(() => {
    if (!composing && !q) return [];
    const existing = new Set(conversations.map((c) => c.peerId));
    return students.filter((s) => {
      if (s.id === currentUser.id) return false;
      if (isBlocked(s.id)) return false;
      if (!composing && existing.has(s.id)) return false;
      if (!q) return true;
      return `${s.name} ${s.username} ${s.institution} ${s.course}`
        .toLowerCase()
        .includes(q);
    });
  }, [composing, q, conversations, students, currentUser.id, isBlocked]);

  if (activePeerId) {
    return <MessageThread peerId={activePeerId} onBack={closeThread} />;
  }

  const renderRow = (conversation: Conversation) => {
    const peer = studentById.get(conversation.peerId);
    if (!peer) return null;
    const last = conversation.messages[conversation.messages.length - 1];
    const unread = conversation.unreadCount > 0;
    const preview = last
      ? last.deleted
        ? "Message deleted"
        : `${last.senderId === currentUser.id ? "You: " : ""}${last.body || (last.attachment ? "Attachment" : "")}`
      : "No messages yet";

    return (
      <button
        key={conversation.peerId}
        type="button"
        className={cn("vk-inbox-row", unread && "is-unread")}
        onClick={() => openThread(peer.id)}
      >
        <Avatar
          name={peer.name}
          size={52}
          variant={peer.avatarVariant}
          online={peer.online}
          src={peer.avatarImage}
        />
        <div className="vk-inbox-row__body">
          <div className="vk-inbox-row__top">
            <span className="vk-inbox-row__name">{peer.name}</span>
            {conversation.pinned && (
              <span className="vk-inbox-row__pin" aria-label="Pinned">
                <PinIcon size={14} filled />
              </span>
            )}
            {conversation.muted && (
              <span className="vk-inbox-row__mute" aria-label="Muted">
                <MuteIcon size={15} />
              </span>
            )}
            {last && (
              <span
                className="vk-inbox-row__time"
                suppressHydrationWarning
              >
                {listStamp(last.createdAt)}
              </span>
            )}
          </div>
          <div className="vk-inbox-row__bottom">
            <span className="vk-inbox-row__preview">{preview}</span>
            {unread && (
              <span className="vk-inbox-row__badge">
                {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="vk-inbox">
      <section className="vk-inbox-hero">
        <div className="vk-inbox-hero__top">
          <div>
            <p className="vk-inbox-hero__eyebrow">Inbox</p>
            <h1 className="vk-inbox-hero__title">Messages</h1>
          </div>
          <button
            type="button"
            className="vk-icon-btn vk-inbox-hero__compose"
            aria-label={composing ? "Close new message" : "New message"}
            aria-pressed={composing}
            onClick={() => {
              const next = !composing;
              setComposing(next);
              if (next) window.setTimeout(() => searchRef.current?.focus(), 0);
            }}
          >
            {composing ? <CloseIcon size={20} /> : <ComposeIcon size={20} />}
          </button>
        </div>

        <div className="vk-inbox-search">
          <span className="vk-inbox-search__icon">
            <SearchIcon size={16} />
          </span>
          <input
            ref={searchRef}
            type="search"
            className="vk-inbox-search__input"
            placeholder={composing ? "Find a student…" : "Search conversations"}
            aria-label="Search conversations"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="vk-inbox-search__clear"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        {unreadTotal > 0 && !composing && (
          <p className="vk-inbox-hero__summary">
            {unreadTotal} unread {unreadTotal === 1 ? "message" : "messages"}
          </p>
        )}
      </section>

      {!composing && requestsCount > 0 && (
        <Link href="/chats/requests" className="vk-inbox-requests">
          <span className="vk-inbox-requests__icon">
            <ComposeIcon size={20} />
          </span>
          <div className="vk-inbox-requests__body">
            <span className="vk-inbox-requests__title">Message requests</span>
            <span className="vk-inbox-requests__sub">
              {requestsCount} {requestsCount === 1 ? "person wants" : "people want"} to
              message you
            </span>
          </div>
          <span className="vk-inbox-requests__badge">{requestsCount}</span>
        </Link>
      )}

      {composing ? (
        <div className="vk-inbox-section">
          <div className="vk-inbox-section__head">
            <span className="vk-inbox-section__title">New message</span>
            <button
              type="button"
              className="vk-btn vk-btn--ghost vk-btn--sm"
              onClick={() => setComposing(false)}
            >
              Done
            </button>
          </div>
          {suggested.length > 0 ? (
            <div className="vk-inbox-list">
              {suggested.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  className="vk-inbox-row"
                  onClick={() => openThread(stu.id)}
                >
                  <Avatar
                    name={stu.name}
                    size={52}
                    variant={stu.avatarVariant}
                    online={stu.online}
                    src={stu.avatarImage}
                  />
                  <div className="vk-inbox-row__body">
                    <div className="vk-inbox-row__top">
                      <span className="vk-inbox-row__name">{stu.name}</span>
                    </div>
                    <div className="vk-inbox-row__bottom">
                      <span className="vk-inbox-row__preview">
                        {stu.institution} · {stu.course}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="vk-empty">
              <h2 className="vk-empty__title">No students found</h2>
              <p className="vk-empty__body">
                Clear the search to browse everyone you can message.
              </p>
              <button
                type="button"
                className="vk-btn vk-btn--primary vk-btn--sm"
                onClick={() => setQuery("")}
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      ) : filtered.length === 0 ? (
        q ? (
          <div className="vk-empty">
            <h2 className="vk-empty__title">No matching conversations</h2>
            <p className="vk-empty__body">
              Try a different name, course, or campus.
            </p>
            <button
              type="button"
              className="vk-btn vk-btn--primary vk-btn--sm"
              onClick={() => setQuery("")}
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="vk-empty">
            <h2 className="vk-empty__title">No conversations yet</h2>
            <p className="vk-empty__body">
              Start a chat from Discover or tap the compose button above.
            </p>
            <Link href="/discover" className="vk-btn vk-btn--primary vk-btn--sm">
              Open Discover
            </Link>
          </div>
        )
      ) : (
        <>
          {pinned.length > 0 && (
            <div className="vk-inbox-section">
              <div className="vk-inbox-section__head">
                <span className="vk-inbox-section__title">
                  <PinIcon size={14} filled /> Pinned
                </span>
              </div>
              <div className="vk-inbox-list">{pinned.map(renderRow)}</div>
            </div>
          )}

          {recent.length > 0 && (
            <div className="vk-inbox-section">
              <div className="vk-inbox-section__head">
                <span className="vk-inbox-section__title">
                  {pinned.length > 0 ? "Recent" : "All messages"}
                </span>
              </div>
              <div className="vk-inbox-list">{recent.map(renderRow)}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}