"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { cn, timeAgo } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useCommunities } from "@/lib/communities/store";
import {
  CATEGORY_LABELS,
  TYPE_LABELS,
  type Community,
  type CommunityPost,
} from "@/lib/communities/types";
import {
  BackIcon,
  BookmarkIcon,
  CommentIcon,
  HeartIcon,
  MoreVerticalIcon,
} from "@/components/ui/Icons";
import {
  CheckIcon,
  FlagIcon,
  LockIcon,
  MegaphoneIcon,
  ShieldIcon,
  StarIcon,
  UsersIcon,
} from "./icons";
import { ReportDialog } from "./ReportDialog";
import { CommunityCover } from "./CommunityCover";

interface ProfileProps {
  communityId: string;
}

export function CommunityProfile({ communityId }: ProfileProps) {
  const { currentUser } = useStore();
  const {
    getCommunity,
    getStudent,
    myRole,
    joinCommunity,
    leaveCommunity,
    requestJoin,
    addPost,
    toggleLikePost,
    togglePinPost,
    reportCommunity,
  } = useCommunities();

  const community = getCommunity(communityId);
  const [draft, setDraft] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const role = myRole(communityId);
  const canModerate = role === "admin" || role === "moderator";

  const previewMembers = useMemo(() => {
    if (!community) return [];
    return community.members
      .slice(0, 5)
      .map((m) => ({ member: m, student: getStudent(m.studentId) }))
      .filter((x): x is { member: typeof x.member; student: NonNullable<typeof x.student> } =>
        Boolean(x.student)
      );
  }, [community, getStudent]);

  if (!community) {
    return (
      <div className="vk-comm-profile">
        <div className="vk-comm-back">
          <Link href="/communities" className="vk-icon-btn" aria-label="Back">
            <BackIcon />
          </Link>
        </div>
        <div className="vk-empty">
          <h2 className="vk-empty__title">Community not found</h2>
          <p className="vk-empty__body">
            It may have been removed, or the link is incorrect.
          </p>
          <Link href="/communities" className="vk-btn vk-btn--primary vk-btn--sm">
            Browse communities
          </Link>
        </div>
      </div>
    );
  }

  const restricted = community.visibility === "restricted";
  const joinLabel = community.joined
    ? "Joined"
    : community.requested
      ? "Requested"
      : restricted
        ? "Request to join"
        : "Join community";

  const handleJoin = () => {
    if (community.joined) leaveCommunity(community.id);
    else if (community.requested) return;
    else if (restricted) requestJoin(community.id);
    else joinCommunity(community.id);
  };

  const submitPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addPost(community.id, draft);
    setDraft("");
  };

  const renderPost = (p: CommunityPost, pinned: boolean) => {
    const author = getStudent(p.authorId);
    if (!author) return null;
    return (
      <li key={p.id} className={cn("vk-comm-post", pinned && "is-pinned")}>
        <div className="vk-comm-post__head">
          <Link
            href={`/profile?u=${encodeURIComponent(author.username)}`}
            className="vk-comm-post__author"
          >
            <Avatar
              name={author.name}
              size={36}
              variant={author.avatarVariant}
              src={author.avatarImage}
            />
            <span className="vk-comm-post__author-meta">
              <span className="vk-comm-post__author-name">{author.name}</span>
              <span className="vk-comm-post__time" suppressHydrationWarning>
                {pinned ? "Pinned · " : ""}
                {timeAgo(p.createdAt)}
              </span>
            </span>
          </Link>
          {canModerate && (
            <button
              type="button"
              className="vk-icon-btn vk-comm-post__pin"
              aria-label={pinned ? "Unpin announcement" : "Pin as announcement"}
              onClick={() => togglePinPost(community.id, p.id)}
            >
              <BookmarkIcon size={18} filled={pinned} />
            </button>
          )}
        </div>
        <p className="vk-comm-post__body">{p.body}</p>
        <div className="vk-comm-post__actions">
          <button
            type="button"
            className={cn("vk-comm-post__action", p.liked && "is-liked")}
            aria-pressed={p.liked}
            onClick={() => toggleLikePost(community.id, p.id)}
          >
            <HeartIcon size={18} filled={p.liked} />
            <span>{p.likes}</span>
          </button>
          <span className="vk-comm-post__action">
            <CommentIcon size={18} />
            <span>{p.comments}</span>
          </span>
        </div>
      </li>
    );
  };

  return (
    <div className="vk-comm-profile">
      <CommunityCover cover={community.cover} className="vk-comm-profile__cover">
        <div className="vk-comm-profile__cover-top">
          <Link href="/communities" className="vk-icon-btn vk-comm-profile__back" aria-label="Back to communities">
            <BackIcon />
          </Link>
          <span className="vk-comm-profile__type">{TYPE_LABELS[community.type]}</span>
        </div>
      </CommunityCover>

      <div className="vk-comm-profile__body">
        <div className="vk-comm-profile__head">
          <div className="vk-comm-profile__title-wrap">
            <h1 className="vk-comm-profile__name">{community.name}</h1>
            <div className="vk-comm-profile__meta">
              <span className="vk-comm-profile__cat">
                {CATEGORY_LABELS[community.category]}
              </span>
              {(community.institution || community.course) && (
                <span className="vk-comm-profile__assoc">
                  · {community.institution ?? community.course}
                </span>
              )}
              <span className="vk-comm-profile__members">
                <UsersIcon size={15} />
                {community.memberCount.toLocaleString()}
              </span>
              <span className="vk-comm-profile__visibility">
                {restricted ? <LockIcon size={13} /> : null}
                {restricted ? "Restricted" : "Public"}
              </span>
            </div>
          </div>

          <div className="vk-comm-profile__controls">
            <button
              type="button"
              className={cn(
                "vk-btn vk-btn--sm",
                community.joined
                  ? "vk-btn--secondary is-joined"
                  : community.requested
                    ? "vk-btn--secondary"
                    : "vk-btn--primary"
              )}
              disabled={community.requested}
              aria-pressed={community.joined}
              onClick={handleJoin}
            >
              {community.joined && <CheckIcon size={15} />}
              {joinLabel}
            </button>
            <div className="vk-comm-profile__more-wrap">
              <button
                type="button"
                className="vk-icon-btn"
                aria-label="More community actions"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
              >
                <MoreVerticalIcon size={18} />
              </button>
              {menuOpen && (
                <div className="vk-comm-menu">
                  <button
                    type="button"
                    className="vk-comm-menu__item"
                    onClick={() => {
                      setMenuOpen(false);
                      setReportOpen(true);
                    }}
                  >
                    <FlagIcon size={16} />
                    Report community
                  </button>
                  {canModerate && (
                    <Link
                      href={`/community/members?id=${encodeURIComponent(community.id)}`}
                      className="vk-comm-menu__item"
                    >
                      <ShieldIcon size={16} />
                      Manage members
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="vk-comm-profile__desc">{community.description}</p>

        {community.rules.length > 0 && (
          <section className="vk-comm-block">
            <h2 className="vk-comm-block__title">Community rules</h2>
            <ol className="vk-comm-rules">
              {community.rules.map((rule, i) => (
                <li key={i} className="vk-comm-rules__item">
                  <span className="vk-comm-rules__num">{i + 1}</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {community.announcements.length > 0 && (
          <section className="vk-comm-block">
            <h2 className="vk-comm-block__title">
              <MegaphoneIcon size={18} /> Pinned announcements
            </h2>
            <ul className="vk-comm-posts">
              {community.announcements.map((p) => renderPost(p, true))}
            </ul>
          </section>
        )}

        <section className="vk-comm-block">
          <h2 className="vk-comm-block__title">Community feed</h2>

          {community.joined ? (
            <form className="vk-comm-composer" onSubmit={submitPost}>
              <Avatar
                name={currentUser.name}
                size={36}
                variant={currentUser.avatarVariant}
                src={currentUser.avatarImage}
              />
              <input
                type="text"
                className="vk-comm-composer__input"
                placeholder="Share something with the community…"
                aria-label="Write a community post"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button
                type="submit"
                className="vk-btn vk-btn--primary vk-btn--sm"
                disabled={!draft.trim()}
              >
                Post
              </button>
            </form>
          ) : (
            <p className="vk-comm-block__hint">
              Join this community to post and interact.
            </p>
          )}

          {community.posts.length > 0 ? (
            <ul className="vk-comm-posts">
              {community.posts.map((p) => renderPost(p, false))}
            </ul>
          ) : (
            <p className="vk-comm-block__hint">No posts yet — be the first.</p>
          )}
        </section>

        <section className="vk-comm-block">
          <div className="vk-comm-block__head">
            <h2 className="vk-comm-block__title">
              <UsersIcon size={18} /> Members
            </h2>
            <Link
              href={`/community/members?id=${encodeURIComponent(community.id)}`}
              className="vk-comm-block__link"
            >
              View all
            </Link>
          </div>
          <div className="vk-comm-members-preview">
            {previewMembers.map(({ member, student }) => (
              <Link
                key={member.studentId}
                href={`/profile?u=${encodeURIComponent(student.username)}`}
                className="vk-comm-members-preview__person"
              >
                <Avatar
                  name={student.name}
                  size={44}
                  variant={student.avatarVariant}
                  src={student.avatarImage}
                />
                <span className="vk-comm-members-preview__name">
                  {student.name.split(" ")[0]}
                </span>
                {member.role !== "member" && (
                  <span
                    className={cn(
                      "vk-comm-members-preview__badge",
                      member.role === "admin" ? "is-admin" : "is-mod"
                    )}
                  >
                    {member.role === "admin" ? (
                      <ShieldIcon size={11} />
                    ) : (
                      <StarIcon size={11} filled />
                    )}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>

        <section className="vk-comm-block">
          <h2 className="vk-comm-block__title">Community information</h2>
          <dl className="vk-comm-info">
            <div className="vk-comm-info__row">
              <dt>Type</dt>
              <dd>{TYPE_LABELS[community.type]} community</dd>
            </div>
            <div className="vk-comm-info__row">
              <dt>Category</dt>
              <dd>{CATEGORY_LABELS[community.category]}</dd>
            </div>
            {(community.institution || community.course) && (
              <div className="vk-comm-info__row">
                <dt>{community.institution ? "Institution" : "Course"}</dt>
                <dd>{community.institution ?? community.course}</dd>
              </div>
            )}
            <div className="vk-comm-info__row">
              <dt>Visibility</dt>
              <dd>{restricted ? "Restricted — admin approval" : "Public — anyone can join"}</dd>
            </div>
            <div className="vk-comm-info__row">
              <dt>Members</dt>
              <dd>{community.memberCount.toLocaleString()}</dd>
            </div>
            <div className="vk-comm-info__row">
              <dt>Your status</dt>
              <dd>
                {community.joined
                  ? `Joined${role !== "member" ? ` · ${role}` : ""}`
                  : community.requested
                    ? "Request pending"
                    : "Not a member"}
              </dd>
            </div>
          </dl>
          {canModerate && community.blockedMembers.length > 0 && (
            <p className="vk-comm-block__hint vk-comm-block__hint--warn">
              <LockIcon size={13} /> {community.blockedMembers.length} blocked member
              {community.blockedMembers.length > 1 ? "s" : ""} in this community.
            </p>
          )}
        </section>
      </div>

      <ReportDialog
        open={reportOpen}
        title="Report community"
        description={`Tell us why you’re reporting ${community.name}.`}
        onClose={() => setReportOpen(false)}
        onSubmit={(reason) => {
          reportCommunity(community.id, reason);
          setReportOpen(false);
        }}
      />
    </div>
  );
}
