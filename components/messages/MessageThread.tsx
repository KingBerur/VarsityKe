"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useMessages } from "@/lib/messages/store";
import { dayLabel, isSameDay } from "@/lib/messages/format";
import type { ChatMessage, MessageAttachment } from "@/lib/messages/types";
import { MessageBubble } from "./MessageBubble";
import { Composer } from "./Composer";
import { ChatSettingsSheet } from "./ChatSettingsSheet";
import {
  BackIcon,
  CloseIcon,
  InfoIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { BlockIcon } from "./icons";

interface MessageThreadProps {
  peerId: string;
  onBack: () => void;
}

export function MessageThread({ peerId, onBack }: MessageThreadProps) {
  const { currentUser, isLiveBackend } = useStore();
  const {
    getStudent,
    getConversation,
    isPeerTyping,
    sendTyping,
    sendMessage,
    markRead,
    reactToMessage,
    deleteMessage,
    setDraft,
    isBlocked,
    unblockUser,
    privacy,
  } = useMessages();

  const peer = getStudent(peerId);
  const conversation = getConversation(peerId);
  const messages = conversation?.messages ?? [];
  const blocked = isBlocked(peerId);

  const [text, setText] = useState(conversation?.draft ?? "");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [awaitingReply, setAwaitingReply] = useState(false);
  const peerTyping = isLiveBackend ? isPeerTyping(peerId) : awaitingReply;
  const endRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setText(conversation?.draft ?? "");
    setReplyTo(null);
    setSearchQuery("");
    setSearchOpen(false);
    setAwaitingReply(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peerId]);

  useEffect(() => {
    markRead(peerId);
  }, [peerId, messages.length, markRead]);

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (last && last.senderId !== currentUser.id) setAwaitingReply(false);
  }, [messages, currentUser.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, awaitingReply, peerId]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const replyAuthorName = useMemo(() => {
    if (!replyTo) return undefined;
    if (replyTo.senderId === currentUser.id) return "You";
    return peer?.name.split(" ")[0];
  }, [replyTo, currentUser.id, peer]);

  const searchCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return 0;
    return messages.filter((m) => m.body.toLowerCase().includes(q)).length;
  }, [messages, searchQuery]);

  if (!peer) {
    return (
      <div className="vk-msgthread">
        <header className="vk-msgthread__header">
          <button
            type="button"
            className="vk-icon-btn"
            aria-label="Back to inbox"
            onClick={onBack}
          >
            <BackIcon />
          </button>
          <span className="vk-msgthread__title">Conversation</span>
        </header>
        <div className="vk-empty">
          <h2 className="vk-empty__title">Student not found</h2>
          <p className="vk-empty__body">
            This account is no longer available on VarsityKe.
          </p>
        </div>
      </div>
    );
  }

  const handleSend = (body: string, attachment?: MessageAttachment) => {
    if (!body.trim() && !attachment) return;
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    sendTyping(peerId, false);
    sendMessage(peerId, body, {
      replyToId: replyTo?.id,
      attachment,
    });
    setText("");
    setDraft(peerId, "");
    setReplyTo(null);
    if (!isLiveBackend) setAwaitingReply(true);
  };

  const handleTextChange = (value: string) => {
    setText(value);
    setDraft(peerId, value);
    if (isLiveBackend) {
      sendTyping(peerId, Boolean(value.trim()));
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        sendTyping(peerId, false);
      }, 2000);
    }
  };

  const rows: React.ReactNode[] = [];
  messages.forEach((m, idx) => {
    const prev = idx > 0 ? messages[idx - 1] : null;
    const next = idx < messages.length - 1 ? messages[idx + 1] : null;
    if (!prev || !isSameDay(prev.createdAt, m.createdAt)) {
      rows.push(
        <div key={`day-${m.id}`} className="vk-daysep">
          <span suppressHydrationWarning>{dayLabel(m.createdAt)}</span>
        </div>
      );
    }
    const mine = m.senderId === currentUser.id;
    const firstInGroup =
      !prev || prev.senderId !== m.senderId || !isSameDay(prev.createdAt, m.createdAt);
    const lastInGroup =
      !next || next.senderId !== m.senderId || !isSameDay(next.createdAt, m.createdAt);
    const replySource = m.replyToId
      ? messages.find((x) => x.id === m.replyToId)
      : undefined;
    const replyName = replySource
      ? replySource.senderId === currentUser.id
        ? "You"
        : peer.name.split(" ")[0]
      : undefined;

    rows.push(
      <MessageBubble
        key={m.id}
        message={m}
        peer={peer}
        mine={mine}
        currentUserId={currentUser.id}
        firstInGroup={firstInGroup}
        lastInGroup={lastInGroup}
        replyTo={replySource}
        replyAuthorName={replyName}
        highlight={searchOpen ? searchQuery : undefined}
        readReceipts={privacy.readReceipts}
        onReply={(msg) => setReplyTo(msg)}
        onReact={(messageId, emoji) => reactToMessage(peerId, messageId, emoji)}
        onDelete={(messageId) => deleteMessage(peerId, messageId)}
      />
    );
  });

  return (
    <div className="vk-msgthread">
      <header className="vk-msgthread__header">
        <div className="vk-msgthread__peer">
          <button
            type="button"
            className="vk-icon-btn"
            aria-label="Back to inbox"
            onClick={onBack}
          >
            <BackIcon />
          </button>
          <Link
            href={`/profile?u=${encodeURIComponent(peer.username)}`}
            className="vk-msgthread__peer-link"
            aria-label={`View ${peer.name}’s profile`}
          >
            <Avatar
              name={peer.name}
              size={38}
              variant={peer.avatarVariant}
              online={peer.online}
              src={peer.avatarImage}
            />
            <span className="vk-msgthread__peer-meta">
              <span className="vk-msgthread__name">{peer.name}</span>
              <span className="vk-msgthread__status">
                {blocked
                  ? "Blocked"
                  : peer.online
                    ? "Active now"
                    : `Active ${peer.online ? "recently" : "1h ago"}`}
              </span>
            </span>
          </Link>
        </div>

        <div className="vk-msgthread__actions">
          <button
            type="button"
            className={cn("vk-icon-btn", searchOpen && "is-active")}
            aria-label="Search messages"
            aria-pressed={searchOpen}
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setSearchQuery("");
            }}
          >
            {searchOpen ? <CloseIcon size={20} /> : <SearchIcon size={20} />}
          </button>
          <button
            type="button"
            className="vk-icon-btn"
            aria-label="Conversation information"
            onClick={() => setSettingsOpen(true)}
          >
            <InfoIcon size={22} />
          </button>
        </div>
      </header>

      {searchOpen && (
        <div className="vk-msgsearch">
          <span className="vk-msgsearch__icon">
            <SearchIcon size={16} />
          </span>
          <input
            ref={searchRef}
            type="search"
            className="vk-msgsearch__input"
            placeholder="Search in conversation…"
            aria-label="Search in conversation"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <span className="vk-msgsearch__count">
              {searchCount} {searchCount === 1 ? "result" : "results"}
            </span>
          )}
        </div>
      )}

      <div className="vk-msgthread__messages">
        <div className="vk-msgthread__intro">
          <Avatar
            name={peer.name}
            size={72}
            variant={peer.avatarVariant}
            online={peer.online}
            src={peer.avatarImage}
          />
          <span className="vk-msgthread__intro-name">{peer.name}</span>
          <span className="vk-msgthread__intro-sub">@{peer.username}</span>
          <span className="vk-msgthread__intro-sub">
            {peer.course} · {peer.year}
          </span>
          <span className="vk-msgthread__intro-sub">{peer.institution}</span>
          <Link
            href={`/profile?u=${encodeURIComponent(peer.username)}`}
            className="vk-btn vk-btn--secondary vk-btn--sm"
            style={{ marginTop: 6 }}
          >
            View profile
          </Link>
        </div>

        {messages.length === 0 && (
          <div className="vk-msgthread__empty">
            <p>No messages yet. Say hi to {peer.name.split(" ")[0]} 👋</p>
          </div>
        )}

        {rows}

        {peerTyping && !blocked && (
          <div className="vk-msg vk-msg--them is-last">
            <span className="vk-msg__avatar-slot">
              <Avatar
                name={peer.name}
                size={28}
                variant={peer.avatarVariant}
                src={peer.avatarImage}
              />
            </span>
            <div className="vk-msg__stack">
              <div className="vk-bubble vk-bubble--them is-first-in-group is-last-in-group">
                <span className="vk-typing-dots vk-typing-dots--msg">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {blocked && (
        <div className="vk-msgthread__blocked">
          <BlockIcon size={18} />
          <span>You’ve blocked {peer.name.split(" ")[0]}.</span>
          <button
            type="button"
            className="vk-btn vk-btn--secondary vk-btn--sm"
            onClick={() => unblockUser(peerId)}
          >
            Unblock
          </button>
        </div>
      )}

      <div className="vk-msgthread__composer">
        <Composer
          value={text}
          onChange={handleTextChange}
          onSend={handleSend}
          replyTo={replyTo}
          replyAuthorName={replyAuthorName}
          onCancelReply={() => setReplyTo(null)}
          disabled={blocked}
        />
      </div>

      <ChatSettingsSheet
        peer={peer}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}