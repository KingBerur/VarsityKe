"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useCommunities } from "@/lib/communities/store";
import { type Community } from "@/lib/communities/types";
import {
  BackIcon,
  CloseIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import {
  BlockIcon,
  CheckIcon,
  FlagIcon,
  LockIcon,
  ShieldIcon,
  StarIcon,
  TrashIcon,
  UsersIcon,
} from "./icons";
import { ReportDialog } from "./ReportDialog";

export function CommunityMembers({ communityId }: { communityId: string }) {
  const { currentUser } = useStore();
  const {
    getCommunity,
    getStudent,
    myRole,
    requestJoin,
    blockMember,
    unblockMember,
    removeMember,
    reportMember,
  } = useCommunities();

  const [query, setQuery] = useState("");
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  const community = getCommunity(communityId);

  const q = query.trim().toLowerCase();

  const filteredMembers = useMemo(() => {
    if (!community) return [];
    return community.members
      .map((m) => ({ member: m, student: getStudent(m.studentId) }))
      .filter((x): x is { member: Community["members"][number]; student: NonNullable<typeof x.student> } =>
        Boolean(x.student)
      )
      .filter(({ student }) => {
        if (!q) return true;
        return `${student.name} ${student.username}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const rank = { admin: 0, moderator: 1, member: 2 } as const;
        return rank[a.member.role] - rank[b.member.role];
      });
  }, [community, getStudent, q]);

  if (!community) {
    return (
      <div className="vk-comm-members">
        <div className="vk-comm-back">
          <Link href="/communities" className="vk-icon-btn" aria-label="Back">
            <BackIcon />
          </Link>
        </div>
        <div className="vk-empty">
          <h2 className="vk-empty__title">Community not found</h2>
          <Link href="/communities" className="vk-btn vk-btn--primary vk-btn--sm">
            Browse communities
          </Link>
        </div>
      </div>
    );
  }

  const role = myRole(community.id);
  const canModerate = role === "admin" || role === "moderator";
  const restricted = community.visibility === "restricted";

  const blockedStudents = community.blockedMembers
    .map((id) => getStudent(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <div className="vk-comm-members">
      <header className="vk-comm-members__header">
        <Link
          href={`/community?id=${encodeURIComponent(community.id)}`}
          className="vk-icon-btn"
          aria-label="Back to community"
        >
          <BackIcon />
        </Link>
        <div className="vk-comm-members__header-text">
          <h1 className="vk-comm-members__title">Members</h1>
          <p className="vk-comm-members__sub">
            {community.name} · {community.memberCount.toLocaleString()}
          </p>
        </div>
      </header>

      {restricted && !community.joined && (
        <div className="vk-comm-joinreq">
          <span className="vk-comm-joinreq__icon">
            <LockIcon size={18} />
          </span>
          <div className="vk-comm-joinreq__body">
            <span className="vk-comm-joinreq__title">Restricted community</span>
            <span className="vk-comm-joinreq__sub">
              {community.requested
                ? "Your join request is pending admin approval."
                : "You need an admin’s approval to join this community."}
            </span>
          </div>
          {community.requested ? (
            <span className="vk-comm-joinreq__pill">
              <CheckIcon size={14} /> Requested
            </span>
          ) : (
            <button
              type="button"
              className="vk-btn vk-btn--primary vk-btn--sm"
              onClick={() => requestJoin(community.id)}
            >
              Request
            </button>
          )}
        </div>
      )}

      <div className="vk-comm-members__search">
        <span className="vk-comm-search__icon">
          <SearchIcon size={16} />
        </span>
        <input
          type="search"
          className="vk-comm-search__input"
          placeholder="Search members"
          aria-label="Search members"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="vk-comm-search__clear"
            aria-label="Clear search"
            onClick={() => setQuery("")}
          >
            <CloseIcon size={14} />
          </button>
        )}
      </div>

      <div className="vk-comm-members__list">
        <div className="vk-comm-members__count">
          <UsersIcon size={15} />
          {filteredMembers.length} shown
        </div>

        {filteredMembers.length > 0 ? (
          <ul className="vk-comm-members__rows">
            {filteredMembers.map(({ member, student }) => {
              const isSelf = student.id === currentUser.id;
              const blocked = community.blockedMembers.includes(student.id);
              return (
                <li key={member.studentId} className="vk-comm-member">
                  <Link
                    href={`/profile?u=${encodeURIComponent(student.username)}`}
                    className="vk-comm-member__person"
                  >
                    <Avatar
                      name={student.name}
                      size={44}
                      variant={student.avatarVariant}
                      online={student.online}
                      src={student.avatarImage}
                    />
                    <span className="vk-comm-member__info">
                      <span className="vk-comm-member__name">
                        {student.name}
                        {isSelf && <span className="vk-comm-member__you"> (you)</span>}
                      </span>
                      <span className="vk-comm-member__username">
                        @{student.username}
                      </span>
                    </span>
                  </Link>

                  <div className="vk-comm-member__right">
                    {member.role !== "member" && (
                      <span
                        className={cn(
                          "vk-comm-badge",
                          member.role === "admin" ? "is-admin" : "is-mod"
                        )}
                      >
                        {member.role === "admin" ? (
                          <ShieldIcon size={12} />
                        ) : (
                          <StarIcon size={12} filled />
                        )}
                        {member.role === "admin" ? "Admin" : "Moderator"}
                      </span>
                    )}
                    {blocked && (
                      <span className="vk-comm-badge is-blocked">
                        <LockIcon size={12} /> Blocked
                      </span>
                    )}

                    {canModerate && !isSelf && (
                      <div className="vk-comm-member__actions">
                        <button
                          type="button"
                          className="vk-icon-btn"
                          aria-label={blocked ? "Unblock member" : "Block member"}
                          onClick={() =>
                            blocked
                              ? unblockMember(community.id, student.id)
                              : blockMember(community.id, student.id)
                          }
                        >
                          <BlockIcon size={17} />
                        </button>
                        <button
                          type="button"
                          className="vk-icon-btn"
                          aria-label="Report member"
                          onClick={() => setReportTarget(student.id)}
                        >
                          <FlagIcon size={17} />
                        </button>
                        <button
                          type="button"
                          className="vk-icon-btn vk-comm-member__remove"
                          aria-label="Remove member"
                          onClick={() => removeMember(community.id, student.id)}
                        >
                          <TrashIcon size={17} />
                        </button>
                      </div>
                    )}
                    {!canModerate && !isSelf && (
                      <button
                        type="button"
                        className="vk-icon-btn"
                        aria-label="Report member"
                        onClick={() => setReportTarget(student.id)}
                      >
                        <FlagIcon size={17} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="vk-empty vk-empty--sm">
            <h2 className="vk-empty__title">No members found</h2>
            <p className="vk-empty__body">Try a different name.</p>
          </div>
        )}
      </div>

      {canModerate && blockedStudents.length > 0 && (
        <div className="vk-comm-blocked">
          <h2 className="vk-comm-blocked__title">
            <LockIcon size={15} /> Blocked members
          </h2>
          <ul className="vk-comm-blocked__list">
            {blockedStudents.map((student) => (
              <li key={student.id} className="vk-comm-blocked__row">
                <Avatar
                  name={student.name}
                  size={36}
                  variant={student.avatarVariant}
                  src={student.avatarImage}
                />
                <span className="vk-comm-blocked__name">{student.name}</span>
                <button
                  type="button"
                  className="vk-btn vk-btn--secondary vk-btn--sm"
                  onClick={() => unblockMember(community.id, student.id)}
                >
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ReportDialog
        open={reportTarget !== null}
        title="Report member"
        description="Tell us why you’re reporting this member."
        onClose={() => setReportTarget(null)}
        onSubmit={(reason) => {
          if (reportTarget) reportMember(community.id, reportTarget, reason);
          setReportTarget(null);
        }}
      />
    </div>
  );
}
