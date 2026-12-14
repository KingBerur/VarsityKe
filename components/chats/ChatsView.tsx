"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { cn, formatTime, timeAgo } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import {
  BackIcon,
  CloseIcon,
  ComposeIcon,
  InfoIcon,
  SearchIcon,
} from "@/components/ui/Icons";

export function ChatsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const withParam = searchParams.get("with");

  const { students, currentUser, chats, sendMessage } = useStore();
  const [activePeerId, setActivePeerId] = useState<string | null>(withParam);
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const [readPeers, setReadPeers] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState("");
  const [awaitingReply, setAwaitingReply] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (withParam) {
      setActivePeerId(withParam);
    }
  }, [withParam]);

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const activePeer = activePeerId ? studentById.get(activePeerId) : undefined;
  const activeThread = useMemo(
    () => chats.find((c) => c.peerId === activePeerId),
    [chats, activePeerId]
  );

  useEffect(() => {
    if (!activePeerId) return;
    const count = activeThread?.messages.length ?? 0;
    setReadPeers((prev) =>
      prev[activePeerId] === count ? prev : { ...prev, [activePeerId]: count }
    );
  }, [activePeerId, activeThread?.messages.length]);

  useEffect(() => {
    if (!activeThread?.messages.length) return;
    const last = activeThread.messages[activeThread.messages.length - 1];
    if (last.senderId !== currentUser.id) {
      setAwaitingReply(false);
    }
  }, [activeThread?.messages, currentUser.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length, activePeerId, awaitingReply]);

  const onlinePeers = useMemo(
    () => students.filter((s) => s.online && s.id !== currentUser.id),
    [students, currentUser.id]
  );

  const q = query.trim().toLowerCase();

  const filteredThreads = useMemo(() => {
    return chats.filter((thread) => {
      const peer = studentById.get(thread.peerId);
      if (!peer) return false;
      if (!q) return true;
      return `${peer.name} ${peer.username} ${peer.institution} ${peer.course}`
        .toLowerCase()
        .includes(q);
    });
  }, [chats, studentById, q]);

  const suggestedPeople = useMemo(() => {
    const existingIds = new Set(chats.map((c) => c.peerId));
    return students.filter((s) => {
      if (s.id === currentUser.id) return false;
      if (!composing && !q) return false;
      if (existingIds.has(s.id) && !composing) return false;
      if (!q) return true;
      return `${s.name} ${s.username} ${s.institution} ${s.course}`
        .toLowerCase()
        .includes(q);
    });
  }, [students, currentUser.id, chats, composing, q]);

  const openThread = (peerId: string) => {
    setComposing(false);
    setActivePeerId(peerId);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeerId || !draft.trim()) return;
    sendMessage(activePeerId, draft);
    setDraft("");
    setAwaitingReply(true);
  };

  if (activePeer) {
    const messages = activeThread?.messages ?? [];
    return (
      <div className="vk-thread">
        <header className="vk-thread__header">
          <div className="vk-thread__peer">
            <button
              type="button"
              className="vk-icon-btn"
              aria-label="Back to chats"
              onClick={() => {
                setActivePeerId(null);
                setAwaitingReply(false);
                if (withParam) router.replace("/chats");
              }}
            >
              <BackIcon />
            </button>
            <Link
              href={`/profile?u=${encodeURIComponent(activePeer.username)}`}
              className="vk-thread__peer"
              aria-label={`View ${activePeer.name}’s profile`}
            >
              <Avatar
                name={activePeer.name}
                size={36}
                variant={activePeer.avatarVariant}
                online={activePeer.online}
                src={activePeer.avatarImage}
              />
              <div className="vk-thread__peer-meta">
                <span className="vk-post__name">{activePeer.name}</span>
                <span className="vk-post__meta">
                  {activePeer.online ? "Active now" : activePeer.institution}
                </span>
              </div>
            </Link>
          </div>

          <Link
            href={`/profile?u=${encodeURIComponent(activePeer.username)}`}
            className="vk-icon-btn"
            aria-label={`${activePeer.name} details`}
          >
            <InfoIcon />
          </Link>
        </header>

        <div className="vk-thread__messages">
          <div className="vk-thread__intro">
            <Avatar
              name={activePeer.name}
              size={72}
              variant={activePeer.avatarVariant}
              online={activePeer.online}
              src={activePeer.avatarImage}
            />
            <span className="vk-thread__intro-name">{activePeer.name}</span>
            <span className="vk-thread__intro-sub">
              {activePeer.course} · {activePeer.year}
            </span>
            <span className="vk-thread__intro-sub">
              {activePeer.institution}
            </span>
            <Link
              href={`/profile?u=${encodeURIComponent(activePeer.username)}`}
              className="vk-btn vk-btn--secondary vk-btn--sm"
              style={{ marginTop: "6px" }}
            >
              View profile
            </Link>
          </div>

          {messages.map((m, idx) => {
            const mine = m.senderId === currentUser.id;
            const prev = idx > 0 ? messages[idx - 1] : null;
            const next = idx < messages.length - 1 ? messages[idx + 1] : null;
            const firstInGroup = !prev || prev.senderId !== m.senderId;
            const lastInGroup = !next || next.senderId !== m.senderId;

            return (
              <div
                key={m.id}
                style={{ display: "flex", flexDirection: "column" }}
                className={cn(firstInGroup && idx > 0 && "vk-msg-group-gap")}
              >
                <div
                  className={cn(
                    "vk-bubble-row",
                    mine ? "vk-bubble-row--me" : "vk-bubble-row--them"
                  )}
                >
                  {!mine && (
                    <span className="vk-bubble-avatar-slot">
                      {lastInGroup && (
                        <Avatar
                          name={activePeer.name}
                          size={28}
                          variant={activePeer.avatarVariant}
                          src={activePeer.avatarImage}
                        />
                      )}
                    </span>
                  )}
                  <div
                    className={cn(
                      "vk-bubble",
                      mine ? "vk-bubble--me" : "vk-bubble--them",
                      firstInGroup && "is-first-in-group",
                      lastInGroup && "is-last-in-group"
                    )}
                  >
                    {m.body}
                  </div>
                </div>

                {lastInGroup && (
                  <span
                    className={cn(
                      "vk-bubble__time",
                      mine ? "vk-bubble__time--me" : "vk-bubble__time--them"
                    )}
                    suppressHydrationWarning
                  >
                    {formatTime(m.createdAt)}
                  </span>
                )}
              </div>
            );
          })}

          {awaitingReply && (
            <div className="vk-bubble-row vk-bubble-row--them vk-msg-group-gap">
              <span className="vk-bubble-avatar-slot">
                <Avatar
                  name={activePeer.name}
                  size={28}
                  variant={activePeer.avatarVariant}
                  src={activePeer.avatarImage}
                />
              </span>
              <div
                className="vk-bubble vk-bubble--them is-first-in-group is-last-in-group"
                aria-label={`${activePeer.name.split(" ")[0]} is typing`}
              >
                <span className="vk-typing-dots">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        <form className="vk-thread__composer-wrap" onSubmit={handleSend}>
          <div className="vk-thread__pill">
            <input
              type="text"
              className="vk-thread__input"
              placeholder="Message…"
              aria-label="Message text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button
              type="submit"
              className="vk-thread__send"
              disabled={!draft.trim()}
            >
              Send
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <section className="vk-chats-hero" aria-label="Chats header">
        <div className="vk-chats-hero__top">
          <div className="vk-chats-search-pill">
            <span className="vk-chats-search-pill__icon">
              <SearchIcon size={15} />
            </span>
            <input
              ref={searchInputRef}
              type="search"
              className="vk-chats-search-pill__input"
              placeholder={composing ? "Find a student…" : "Search…"}
              aria-label="Search conversations or students"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="vk-chats-search-pill__clear"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <CloseIcon size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="vk-icon-btn"
            aria-label={composing ? "Close new message" : "New message"}
            aria-pressed={composing}
            onClick={() => {
              const next = !composing;
              setComposing(next);
              if (next) {
                window.setTimeout(() => searchInputRef.current?.focus(), 0);
              }
            }}
          >
            {composing ? <CloseIcon size={20} /> : <ComposeIcon size={20} />}
          </button>
        </div>

        <h1 className="vk-chats-hero__title">
          Let’s stay
          <br />
          connected
        </h1>

        <div className="vk-active-strip" aria-label="Active students">
          <button
            type="button"
            className="vk-active-person"
            onClick={() => {
              setComposing(true);
              window.setTimeout(() => searchInputRef.current?.focus(), 0);
            }}
            aria-label="Start a new chat"
          >
            <span className="vk-active-person__add" aria-hidden="true">
              +
            </span>
            <span className="vk-active-person__name">Add</span>
          </button>

          {onlinePeers.map((stu) => (
            <button
              key={stu.id}
              type="button"
              className="vk-active-person"
              onClick={() => openThread(stu.id)}
              aria-label={`Message ${stu.name}`}
            >
              <span className="vk-active-person__halo">
                <Avatar
                  name={stu.name}
                  size={54}
                  variant={stu.avatarVariant}
                  online
                  src={stu.avatarImage}
                />
              </span>
              <span className="vk-active-person__name">
                {stu.name.split(" ")[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {composing ? (
        <div>
          <div className="vk-chats-section-head">
            <span className="vk-chats-section-title">New message</span>
            <button
              type="button"
              className="vk-btn vk-btn--ghost vk-btn--sm"
              onClick={() => setComposing(false)}
            >
              Done
            </button>
          </div>
          {suggestedPeople.length > 0 ? (
            <div className="vk-chats-list">
              {suggestedPeople.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  className="vk-chat-row"
                  onClick={() => openThread(stu.id)}
                >
                  <Avatar
                    name={stu.name}
                    size={50}
                    variant={stu.avatarVariant}
                    online={stu.online}
                    src={stu.avatarImage}
                  />
                  <div className="vk-chat-row__body">
                    <div className="vk-chat-row__top">
                      <span className="vk-chat-row__name">{stu.name}</span>
                    </div>
                    <div className="vk-chat-row__bottom">
                      <span className="vk-chat-row__preview">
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
                Clear the search box to browse all students you can message.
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
      ) : (
        <>
          {filteredThreads.length > 0 ? (
            <div className="vk-chats-list" aria-label="Conversations">
              {filteredThreads.map((thread) => {
                const peer = studentById.get(thread.peerId);
                if (!peer) return null;
                const last = thread.messages[thread.messages.length - 1];
                const seenCount = readPeers[thread.peerId];
                const unread =
                  seenCount === undefined
                    ? !!last && last.senderId !== currentUser.id
                    : thread.messages.length > seenCount &&
                      !!last &&
                      last.senderId !== currentUser.id;

                return (
                  <button
                    key={thread.peerId}
                    type="button"
                    className={cn("vk-chat-row", unread && "is-unread")}
                    onClick={() => openThread(peer.id)}
                  >
                    <Avatar
                      name={peer.name}
                      size={50}
                      variant={peer.avatarVariant}
                      online={peer.online}
                      src={peer.avatarImage}
                    />
                    <div className="vk-chat-row__body">
                      <div className="vk-chat-row__top">
                        <span className="vk-chat-row__name">{peer.name}</span>
                        {last && (
                          <span
                            className="vk-chat-row__time"
                            suppressHydrationWarning
                          >
                            {timeAgo(last.createdAt)}
                          </span>
                        )}
                      </div>
                      <div className="vk-chat-row__bottom">
                        <span className="vk-chat-row__preview">
                          {last
                            ? `${last.senderId === currentUser.id ? "You: " : ""}${last.body}`
                            : `${peer.institution} · ${peer.course}`}
                        </span>
                        {unread && (
                          <span className="vk-unread-dot" aria-label="Unread" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : q ? (
            <div className="vk-empty">
              <h2 className="vk-empty__title">No matching chats</h2>
              <p className="vk-empty__body">
                Tap Add or clear your search to view all conversations.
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
                Tap Add above or find students in Discover to start chatting.
              </p>
              <Link
                href="/discover"
                className="vk-btn vk-btn--primary vk-btn--sm"
              >
                Open Discover
              </Link>
            </div>
          )}

          {q && suggestedPeople.length > 0 && (
            <div>
              <div className="vk-chats-section-head">
                <span className="vk-chats-section-title">Start a new chat</span>
              </div>
              <div className="vk-chats-list">
                {suggestedPeople.map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    className="vk-chat-row"
                    onClick={() => openThread(stu.id)}
                  >
                    <Avatar
                      name={stu.name}
                      size={50}
                      variant={stu.avatarVariant}
                      online={stu.online}
                      src={stu.avatarImage}
                    />
                    <div className="vk-chat-row__body">
                      <div className="vk-chat-row__top">
                        <span className="vk-chat-row__name">{stu.name}</span>
                      </div>
                      <div className="vk-chat-row__bottom">
                        <span className="vk-chat-row__preview">
                          {stu.institution} · {stu.course}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
