"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSocial } from "@/lib/social/store";
import { CATEGORY_META, type NotificationCategory } from "@/lib/social/types";
import { Avatar } from "@/components/ui/Avatar";
import {
  BackIcon,
  BellIcon,
  ChatIcon,
  CommentIcon,
  HeartIcon,
  UserIcon,
} from "@/components/ui/Icons";
import { cn, timeAgo } from "@/lib/utils";

type Tab = "all" | NotificationCategory;

const CATEGORY_ICON: Record<NotificationCategory, typeof UserIcon> = {
  followers: UserIcon,
  connections: UserIcon,
  likes: HeartIcon,
  comments: CommentIcon,
  mentions: CommentIcon,
  messages: ChatIcon,
  groups: ChatIcon,
};

export function NotificationsView() {
  const {
    notifications,
    unreadCount,
    unreadByCategory,
    getStudent,
    markRead,
    markAllRead,
    markCategoryRead,
  } = useSocial();
  const [tab, setTab] = useState<Tab>("all");

  const visible = useMemo(() => {
    const list =
      tab === "all"
        ? notifications
        : notifications.filter((n) => n.category === tab);
    return [...list].sort(
      (a, b) =>
        Number(a.read) - Number(b.read) ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [notifications, tab]);

  const hrefFor = (category: NotificationCategory, actorId: string, postId?: string) => {
    if (category === "followers") {
      const s = getStudent(actorId);
      return s ? `/profile?u=${encodeURIComponent(s.username)}` : "/discover";
    }
    if (category === "connections") return "/connections";
    if (category === "messages" || category === "groups") return "/chats";
    if (postId) return `/post?id=${encodeURIComponent(postId)}`;
    return "/discover";
  };

  return (
    <div>
      <header className="vk-subbar">
        <div className="vk-subbar__left">
          <Link href="/" className="vk-subbar__back" aria-label="Back to home">
            <BackIcon size={18} />
          </Link>
          <h1 className="vk-subbar__title">Notifications</h1>
        </div>
        <div className="vk-ntf__head-actions">
          {unreadCount > 0 && (
            <span className="vk-ntf__badge" aria-label={`${unreadCount} unread`}>
              {unreadCount}
            </span>
          )}
          <button
            type="button"
            className="vk-ntf__mark-all"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Mark all as read
          </button>
        </div>
      </header>

      <div
        className="vk-ntf__tabs"
        role="tablist"
        aria-label="Notification categories"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "all"}
          className={cn("vk-ntf__tab", tab === "all" && "is-active")}
          onClick={() => setTab("all")}
        >
          All
          {unreadCount > 0 && <span className="vk-ntf__tab-dot">{unreadCount}</span>}
        </button>
        {CATEGORY_META.map(({ id, short }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={cn("vk-ntf__tab", tab === id && "is-active")}
            onClick={() => {
              setTab(id);
              markCategoryRead(id);
            }}
          >
            {short}
            {unreadByCategory[id] > 0 && (
              <span className="vk-ntf__tab-dot">{unreadByCategory[id]}</span>
            )}
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <ul className="vk-ntf__list">
          {visible.map((n) => {
            const actor = getStudent(n.actorId);
            const Icon = CATEGORY_ICON[n.category];
            const href = hrefFor(n.category, n.actorId, n.postId);
            return (
              <li key={n.id}>
                <Link
                  href={href}
                  className={cn("vk-ntf__row", !n.read && "is-unread")}
                  onClick={() => markRead(n.id)}
                >
                  <span className="vk-ntf__avatar">
                    {actor ? (
                      <Avatar
                        name={actor.name}
                        size={44}
                        variant={actor.avatarVariant}
                        src={actor.avatarImage}
                      />
                    ) : (
                      <span className="vk-ntf__avatar-fallback">
                        <Icon size={18} />
                      </span>
                    )}
                    <span className="vk-ntf__type">
                      <Icon size={11} />
                    </span>
                  </span>

                  <span className="vk-ntf__body">
                    <span className="vk-ntf__text">
                      {actor && (
                        <strong className="vk-ntf__actor">{actor.name}</strong>
                      )}{" "}
                      {n.text}
                    </span>
                    <span className="vk-ntf__time">
                      {timeAgo(n.createdAt)}
                    </span>
                  </span>

                  {!n.read && <span className="vk-ntf__unread-dot" aria-hidden="true" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="vk-empty">
          <span className="vk-empty__icon">
            <BellIcon size={28} />
          </span>
          <h2 className="vk-empty__title">You’re all caught up</h2>
          <p className="vk-empty__body">
            No {tab === "all" ? "" : CATEGORY_META.find((c) => c.id === tab)?.short.toLowerCase()}{" "}
            notifications right now. New activity will show up here.
          </p>
        </div>
      )}
    </div>
  );
}
