"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { computeMatch } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { Wordmark } from "@/components/ui/Wordmark";
import { BellIcon, ChatIcon, UsersIcon } from "@/components/ui/Icons";
import { PostCard } from "./PostCard";

type FeedTab = "for-you" | "my-campus" | "my-course";

const FEED_TABS: Array<{ id: FeedTab; label: string }> = [
  { id: "for-you", label: "For you" },
  { id: "my-campus", label: "My campus" },
  { id: "my-course", label: "My course" },
];

export function HomeView() {
  const { students, currentUser, posts, chats, pushToast } = useStore();
  const [tab, setTab] = useState<FeedTab>("for-you");

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const onlineStudents = useMemo(
    () => students.filter((s) => s.online && s.id !== currentUser.id),
    [students, currentUser.id]
  );

  const unreadCount = useMemo(
    () =>
      chats.filter((t) => {
        const last = t.messages[t.messages.length - 1];
        return !!last && last.senderId !== currentUser.id;
      }).length,
    [chats, currentUser.id]
  );

  const feedItems = useMemo(() => {
    const withAuthors = posts
      .map((post) => {
        const author = studentById.get(post.authorId);
        if (!author) return null;
        const match = computeMatch(author, currentUser);
        return { post, author, match };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const filtered = withAuthors.filter((item) => {
      if (tab === "my-campus") {
        return item.match.sameCampus || item.author.id === currentUser.id;
      }
      if (tab === "my-course") {
        return item.match.sameCourse || item.author.id === currentUser.id;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (b.match.score !== a.match.score) {
        return b.match.score - a.match.score;
      }
      return (
        new Date(b.post.createdAt).getTime() -
        new Date(a.post.createdAt).getTime()
      );
    });
  }, [posts, studentById, currentUser, tab]);

  const storyToast = () => pushToast("Stories are coming soon.");

  return (
    <div>
      <header className="vk-topbar">
        <Wordmark />
        <div className="vk-topbar__actions">
          <Link
            href="/connections"
            className="vk-icon-btn"
            aria-label="Connections"
            title="Connections"
          >
            <UsersIcon size={21} />
          </Link>
          <Link
            href="/notifications"
            className="vk-icon-btn vk-topbar__msg-btn"
            aria-label="Notifications"
            title="Notifications"
          >
            <BellIcon size={22} />
          </Link>
          <Link
            href="/chats"
            className="vk-icon-btn vk-topbar__msg-btn"
            aria-label="Messages"
            title="Messages"
          >
            <ChatIcon size={22} />
            {unreadCount > 0 && (
              <span className="vk-topbar__badge" aria-hidden="true">
                {unreadCount}
              </span>
            )}
          </Link>
        </div>
      </header>

      <section className="vk-campus-presence" aria-label="Campus stories">
        <div className="vk-campus-presence__heading">
          <div>
            <span className="vk-campus-presence__eyebrow">YOUR CAMPUS</span>
            <h1 className="vk-campus-presence__title">Campus conversations</h1>
          </div>
          <span className="vk-campus-presence__count">
            <span aria-hidden="true" />
            {onlineStudents.length} online
          </span>
        </div>
        <div className="vk-stories" aria-label="Stories">
          <button
            type="button"
            className="vk-story"
            onClick={storyToast}
            aria-label="Your story (coming soon)"
          >
            <span className="vk-story__ring vk-story__ring--self">
              <Avatar
                name={currentUser.name || "You"}
                size={52}
                variant="gradient"
                src={currentUser.avatarImage}
              />
              <span className="vk-story__add-badge" aria-hidden="true">
                +
              </span>
            </span>
            <span className="vk-story__name">Your story</span>
          </button>

          {onlineStudents.map((stu) => (
            <button
              key={stu.id}
              type="button"
              className="vk-story"
              onClick={storyToast}
              aria-label={`${stu.name}’s story (coming soon)`}
            >
              <span className="vk-story__ring">
                <span className="vk-story__gap">
                  <Avatar
                    name={stu.name}
                    size={50}
                    variant={stu.avatarVariant}
                    online
                    src={stu.avatarImage}
                  />
                </span>
              </span>
              <span className="vk-story__name">{stu.name.split(" ")[0]}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="vk-tabs" role="tablist" aria-label="Feed filter">
        {FEED_TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className="vk-tab"
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {feedItems.length > 0 ? (
        <section className="vk-feed" aria-label="Posts">
          {feedItems.map(({ post, author }) => (
            <PostCard key={post.id} post={post} author={author} />
          ))}
        </section>
      ) : (
        <div className="vk-empty">
          <h2 className="vk-empty__title">No posts here yet</h2>
          <p className="vk-empty__body">
            {tab === "my-campus"
              ? `No posts from ${currentUser.institution} yet. Share the first post or browse students in Discover.`
              : `No posts from ${currentUser.course} yet. Share a post to kick off the conversation.`}
          </p>
          <Link href="/new-post" className="vk-btn vk-btn--primary vk-btn--sm">
            Share a post
          </Link>
        </div>
      )}
    </div>
  );
}
