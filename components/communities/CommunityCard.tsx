"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { useCommunities } from "@/lib/communities/store";
import {
  CATEGORY_LABELS,
  TYPE_LABELS,
  type Community,
} from "@/lib/communities/types";
import { CheckIcon, LockIcon, UsersIcon } from "./icons";
import { CommunityCover } from "./CommunityCover";

export function CommunityCard({ community }: { community: Community }) {
  const { joinCommunity, leaveCommunity, requestJoin } = useCommunities();
  const { id, joined, requested, visibility } = community;

  const restricted = visibility === "restricted";

  const label = joined
    ? "Joined"
    : requested
      ? "Requested"
      : restricted
        ? "Request"
        : "Join";

  const handleJoin = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (joined) leaveCommunity(id);
    else if (requested) return;
    else if (restricted) requestJoin(id);
    else joinCommunity(id);
  };

  return (
    <article className="vk-comm-card">
      <Link
        href={`/community?id=${encodeURIComponent(community.id)}`}
        className="vk-comm-card__link"
        aria-label={`View ${community.name}`}
      >
        <CommunityCover cover={community.cover} className="vk-comm-card__cover">
          <span className="vk-comm-card__type">{TYPE_LABELS[community.type]}</span>
          {restricted && (
            <span className="vk-comm-card__lock" aria-label="Restricted">
              <LockIcon size={14} />
            </span>
          )}
        </CommunityCover>

        <div className="vk-comm-card__body">
          <h3 className="vk-comm-card__name">{community.name}</h3>
          <p className="vk-comm-card__desc">{community.description}</p>
          <div className="vk-comm-card__meta">
            <span className="vk-comm-card__cat">
              {CATEGORY_LABELS[community.category]}
            </span>
            {(community.institution || community.course) && (
              <span className="vk-comm-card__assoc">
                · {community.institution ?? community.course}
              </span>
            )}
          </div>
          <div className="vk-comm-card__members">
            <UsersIcon size={15} />
            <span>{community.memberCount.toLocaleString()} members</span>
          </div>
        </div>
      </Link>

      <div className="vk-comm-card__footer">
        <button
          type="button"
          className={cn(
            "vk-btn vk-btn--sm vk-comm-card__join",
            joined
              ? "vk-btn--secondary is-joined"
              : requested
                ? "vk-btn--secondary"
                : "vk-btn--primary"
          )}
          disabled={requested}
          aria-pressed={joined}
          onClick={handleJoin}
        >
          {joined && <CheckIcon size={15} />}
          {label}
        </button>
        <Link
          href={`/community?id=${encodeURIComponent(community.id)}`}
          className="vk-btn vk-btn--ghost vk-btn--sm vk-comm-card__view"
        >
          View
        </Link>
      </div>
    </article>
  );
}
