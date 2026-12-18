"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { useMessages } from "@/lib/messages/store";
import { cn, readImageFile } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import {
  BackIcon,
  BookmarkIcon,
  CameraIcon,
  CloseIcon,
  SettingsIcon,
  TrashIcon,
} from "@/components/ui/Icons";

interface ProfileViewProps {
  username?: string;
}

export function ProfileView({ username }: ProfileViewProps) {
  const {
    students,
    currentUser,
    posts,
    connections,
    toggleConnect,
    getConnectionStatus,
    updateProfile,
    deletePost,
    toggleSave,
    pushToast,
    logout,
  } = useStore();
  const { conversations, requests } = useMessages();

  const searchParams = useSearchParams();
  const resolvedUsername = username ?? searchParams.get("u") ?? undefined;
  const requestedTab = searchParams.get("tab") === "saved" ? "saved" : "posts";
  const [postTab, setPostTab] = useState<"posts" | "saved">(requestedTab);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const logoutDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setPostTab(requestedTab);
  }, [requestedTab]);

  useEffect(() => {
    if (!logoutConfirmOpen) return;
    const dialog = logoutDialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [logoutConfirmOpen]);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const student = useMemo(() => {
    if (
      !resolvedUsername ||
      resolvedUsername === "me" ||
      resolvedUsername === currentUser.username
    ) {
      return currentUser;
    }
    return students.find((s) => s.username === resolvedUsername);
  }, [resolvedUsername, students, currentUser]);

  if (!student) {
    return (
      <div>
        <header className="vk-subbar">
          <h1 className="vk-subbar__title">Profile</h1>
        </header>
        <div className="vk-empty">
          <h2 className="vk-empty__title">Student not found</h2>
          <p className="vk-empty__body">
            Check the handle or head back to Discover to find students across
            campuses.
          </p>
          <Link href="/discover" className="vk-btn vk-btn--primary vk-btn--sm">
            Go to Discover
          </Link>
        </div>
      </div>
    );
  }

  const isMe = student.id === currentUser.id;
  const userPosts = posts.filter((p) => p.authorId === student.id);
  const savedPosts = isMe ? posts.filter((p) => p.saved) : [];
  const activeGridPosts = isMe && postTab === "saved" ? savedPosts : userPosts;
  const connectionCount = isMe
    ? Object.values(connections).filter((v) => v !== "none").length
    : null;
  const chatCount = conversations.length;
  const pendingMessageRequests = requests.filter((request) => request.status === "pending");
  const firstRequest = pendingMessageRequests[0];
  const requestSender = firstRequest
    ? students.find((candidate) => candidate.id === firstRequest.senderId)
    : undefined;
  const latestConversation = [...conversations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )[0];
  const latestMessage = latestConversation?.messages.at(-1);
  const latestPeer = latestConversation
    ? students.find((candidate) => candidate.id === latestConversation.peerId)
    : undefined;
  const connectionStatus = getConnectionStatus(student.id);
  const requested = connectionStatus !== "none";

  const handleAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await readImageFile(file, 480);
      updateProfile({ avatarImage: dataUrl });
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : "Could not load that image.",
        "error"
      );
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await readImageFile(file, 960);
      updateProfile({ coverImage: dataUrl });
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : "Could not load that image.",
        "error"
      );
    }
  };

  return (
    <div className="vk-profile">
      <section
        className={cn("vk-profile-hero", student.coverImage && "has-cover")}
        style={
          student.coverImage
            ? { backgroundImage: `url(${student.coverImage})` }
            : undefined
        }
        aria-label="Profile overview"
      >
        {isMe && (
          <>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleAvatarUpload}
            />
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleCoverUpload}
            />
          </>
        )}

        <div className="vk-profile-hero__nav">
          {!isMe ? (
            <Link
              href="/discover"
              className="vk-profile-hero__back"
              aria-label="Back to Discover"
            >
              <BackIcon size={18} />
            </Link>
          ) : (
            <span className="vk-profile-hero__handle">@{student.username}</span>
          )}

          {isMe ? (
            <div className="vk-profile-hero__cover-actions">
              <button
                type="button"
                className="vk-profile-hero__cover-btn"
                onClick={() => coverInputRef.current?.click()}
                aria-label="Choose background image for profile card"
              >
                <CameraIcon size={14} />
                <span>{student.coverImage ? "Change cover" : "Add cover"}</span>
              </button>
              {student.coverImage && (
                <button
                  type="button"
                  className="vk-profile-hero__cover-btn"
                  onClick={() => updateProfile({ coverImage: undefined })}
                  aria-label="Remove background image"
                >
                  <CloseIcon size={13} />
                </button>
              )}
              <Link
                href="/settings"
                className="vk-profile-hero__cover-btn"
                aria-label="Settings"
                title="Settings"
              >
                <SettingsIcon size={14} />
              </Link>
            </div>
          ) : (
            <span className="vk-profile-hero__handle">{student.year}</span>
          )}
        </div>

        <div className="vk-profile-hero__stage">
          <div className="vk-stat">
            <span className="vk-stat__value">{userPosts.length}</span>
            <span className="vk-stat__label">Posts</span>
          </div>

          <div className="vk-profile-hero__avatar-ring">
            <Avatar
              name={student.name}
              size={84}
              variant={isMe ? "gradient" : student.avatarVariant}
              online={student.online}
              src={student.avatarImage}
            />
            {isMe && (
              <button
                type="button"
                className="vk-profile-avatar-btn"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Change profile picture"
                title="Change profile picture"
              >
                <CameraIcon size={14} />
              </button>
            )}
          </div>

          {isMe ? (
            <Link href="/connections" className="vk-stat vk-stat--link">
              <span className="vk-stat__value">{connectionCount}</span>
              <span className="vk-stat__label">Connections</span>
            </Link>
          ) : (
            <div className="vk-stat">
              <span className="vk-stat__value">Private</span>
              <span className="vk-stat__label">Connections</span>
            </div>
          )}
        </div>

        <div className="vk-profile__bio">
          <h1 className="vk-profile__name">{student.name}</h1>
          <span className="vk-profile__meta-line">
            {student.course} · {student.year} · {student.institution}
          </span>
          {isMe ? (
            <Link href="/chats" className="vk-profile__chats-pill">
              {chatCount} {chatCount === 1 ? "Chat" : "Chats"}
            </Link>
          ) : (
            <span className="vk-profile__chats-pill">
              Message privately
            </span>
          )}
        </div>

        <div className="vk-profile-hero__actions">
          {isMe ? (
            <>
              <Link
                href="/profile/edit"
                className="vk-btn vk-btn--secondary vk-btn--sm vk-pill-action"
              >
                Edit profile
              </Link>
              <button
                type="button"
                className="vk-btn vk-btn--danger vk-btn--sm vk-pill-action"
                onClick={() => setLogoutConfirmOpen(true)}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={cn(
                  "vk-btn vk-btn--sm vk-pill-action",
                  requested ? "vk-btn--secondary" : "vk-btn--primary"
                )}
                aria-pressed={requested}
                disabled={connectionStatus === "connected"}
                onClick={() => toggleConnect(student.id)}
              >
                {connectionStatus === "incoming"
                  ? "Accept request"
                  : connectionStatus === "connected"
                    ? "Connected"
                    : connectionStatus === "requested"
                      ? "Requested"
                      : "Connect"}
              </button>
              <Link
                href={`/chats?with=${student.id}`}
                className="vk-btn vk-btn--secondary vk-btn--sm vk-pill-action"
              >
                Message
              </Link>
            </>
          )}
        </div>
      </section>

      {isMe ? (
        <section className="vk-profile-bento" aria-label="Bio and updates">
          <div className="vk-bento-card">
            <div>
              <span className="vk-bento-card__eyebrow">Bio</span>
              <p className="vk-bento-card__sub" style={{ marginTop: "6px", color: "var(--text)" }}>
                {student.bio?.trim()
                  ? student.bio
                  : "Add a short bio so students know what you’re studying or building."}
              </p>
            </div>
            <Link
              href="/profile/edit"
              className="vk-btn vk-btn--secondary vk-btn--sm vk-pill-action"
            >
              {student.bio?.trim() ? "Edit bio" : "Add bio"}
            </Link>
          </div>

          <div className="vk-bento-card vk-bento-card--accent">
            <div>
              <span className="vk-bento-card__eyebrow">Campus update</span>
              <h2 className="vk-bento-card__title" style={{ marginTop: "4px" }}>
                Share a square post
              </h2>
            </div>
            <Link
              href="/new-post"
              className="vk-btn vk-btn--primary vk-btn--sm vk-pill-action"
            >
              New post
            </Link>
          </div>

          <div className="vk-bento-card vk-profile-messages-card">
            <div className="vk-profile-messages-card__body">
              <span className="vk-bento-card__eyebrow">Messages</span>
              <p className="vk-bento-card__sub" style={{ marginTop: "5px", color: "var(--text)" }}>
                {latestMessage && latestPeer
                  ? `${latestPeer.name}: ${latestMessage.body || "Sent an attachment"}`
                  : "Your conversations and new message requests appear here."}
              </p>
              {pendingMessageRequests.length > 0 && (
                <div className="vk-profile-messages-card__request-summary">
                  <p>
                    {pendingMessageRequests.length} pending message {pendingMessageRequests.length === 1 ? "request" : "requests"}
                    {requestSender ? ` · ${requestSender.name}` : ""}
                  </p>
                  {firstRequest && <p>{firstRequest.message.body}</p>}
                  <Link href="/chats/requests" className="vk-profile-messages-card__requests">
                    Review requests
                  </Link>
                </div>
              )}
            </div>
            <Link href="/chats" className="vk-btn vk-btn--secondary vk-btn--sm vk-pill-action">
              Open inbox · {chatCount}
            </Link>
          </div>
        </section>
      ) : (
        student.bio?.trim() && (
          <section className="vk-bento-card" aria-label="Bio">
            <span className="vk-bento-card__eyebrow">Bio</span>
            <p className="vk-bento-card__sub" style={{ color: "var(--text)" }}>
              {student.bio}
            </p>
          </section>
        )
      )}

      <section
        className="vk-profile-posts-card"
        aria-label={`${student.name}’s posts`}
      >
        <div className="vk-profile-posts-card__head">
          <div>
            <h2 className="vk-profile-posts-card__title">
              {isMe && postTab === "saved" ? "Saved posts" : "Posts"}
            </h2>
            {isMe && (
              <span className="vk-profile-posts-card__note">
                {postTab === "saved"
                  ? "Posts you bookmarked from the feed"
                  : "Posts auto-delete after 7 days"}
              </span>
            )}
          </div>
          <span className="vk-profile-posts-card__count">
            {activeGridPosts.length}{" "}
            {activeGridPosts.length === 1 ? "post" : "posts"}
          </span>
        </div>

        {isMe && (
          <div className="vk-segmented" role="tablist" aria-label="Profile posts">
            <button
              type="button"
              role="tab"
              aria-selected={postTab === "posts"}
              aria-pressed={postTab === "posts"}
              className="vk-segmented__btn"
              onClick={() => setPostTab("posts")}
            >
              Posts ({userPosts.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={postTab === "saved"}
              aria-pressed={postTab === "saved"}
              className="vk-segmented__btn"
              onClick={() => setPostTab("saved")}
            >
              Saved ({savedPosts.length})
            </button>
          </div>
        )}

        {activeGridPosts.length > 0 ? (
          <div className="vk-profile-grid">
            {activeGridPosts.map((post) => (
              <div key={post.id} className="vk-grid-tile-wrap">
                <Link
                  href={`/post?id=${encodeURIComponent(post.id)}`}
                  className={cn(
                    "vk-grid-tile",
                    `vk-post-media--${post.tone}`,
                    post.media && "vk-grid-tile--has-media",
                    isMe && "vk-grid-tile--editable"
                  )}
                  aria-label={`Open post: ${post.body || "post"}`}
                >
                  {post.media?.type === "image" && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="vk-grid-tile__media"
                        src={post.media.url}
                        alt={post.media.alt || ""}
                      />
                      <span className="vk-grid-tile__scrim" aria-hidden="true" />
                    </>
                  )}
                  <span className="vk-grid-tile__text">{post.body}</span>
                </Link>
                {isMe && postTab === "posts" && (
                  <button
                    type="button"
                    className="vk-grid-tile__delete"
                    aria-label="Delete post"
                    title="Delete post"
                    onClick={() => deletePost(post.id)}
                  >
                    <TrashIcon size={13} />
                  </button>
                )}
                {isMe && postTab === "saved" && (
                  <button
                    type="button"
                    className="vk-grid-tile__delete"
                    aria-label="Remove from saved"
                    title="Remove from saved"
                    onClick={() => void toggleSave(post.id)}
                  >
                    <BookmarkIcon filled size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="vk-empty" style={{ margin: 0 }}>
            <h3 className="vk-empty__title">
              {isMe && postTab === "saved" ? "No saved posts" : "No posts yet"}
            </h3>
            <p className="vk-empty__body">
              {isMe && postTab === "saved"
                ? "Tap the bookmark icon on any post in your feed to save it here."
                : isMe
                  ? "Share your first post so classmates and campus peers can find you."
                  : `${student.name.split(" ")[0]} hasn’t shared any posts yet.`}
            </p>
            {isMe && postTab === "posts" && (
              <Link
                href="/new-post"
                className="vk-btn vk-btn--primary vk-btn--sm"
              >
                New post
              </Link>
            )}
            {isMe && postTab === "saved" && (
              <Link href="/" className="vk-btn vk-btn--primary vk-btn--sm">
                Browse feed
              </Link>
            )}
          </div>
        )}
      </section>
      {isMe && logoutConfirmOpen && (
        <dialog
          ref={logoutDialogRef}
          className="vk-logout-dialog"
          aria-labelledby="vk-logout-dialog-title"
          aria-describedby="vk-logout-dialog-description"
          onCancel={() => setLogoutConfirmOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setLogoutConfirmOpen(false);
            }
          }}
        >
          <h2 id="vk-logout-dialog-title" className="vk-logout-dialog__title">
            Log out?
          </h2>
          <p
            id="vk-logout-dialog-description"
            className="vk-logout-dialog__description"
          >
            Are you sure you want to log out of your account?
          </p>
          <div className="vk-logout-dialog__actions">
            <button
              type="button"
              className="vk-btn vk-btn--secondary vk-btn--sm"
              autoFocus
              onClick={() => setLogoutConfirmOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="vk-btn vk-btn--danger vk-btn--sm"
              onClick={() => {
                setLogoutConfirmOpen(false);
                void logout();
              }}
            >
              Log out
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
