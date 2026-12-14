"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useCommunities } from "@/lib/communities/store";
import {
  CATEGORY_FILTERS,
  type Community,
  type CommunityFilter,
} from "@/lib/communities/types";
import { CommunityCard } from "./CommunityCard";
import { CloseIcon, SearchIcon } from "@/components/ui/Icons";
import { PlusIcon } from "./icons";

function matchesFilter(
  community: Community,
  filter: CommunityFilter,
  me: { institution: string; course: string }
): boolean {
  if (filter === "all") return true;
  if (filter === "my-institution") {
    return (
      community.type === "institution" &&
      !!community.institution &&
      community.institution.trim().toLowerCase() ===
        me.institution.trim().toLowerCase()
    );
  }
  if (filter === "my-course") {
    return (
      community.type === "course" &&
      !!community.course &&
      community.course.trim().toLowerCase() === me.course.trim().toLowerCase()
    );
  }
  return community.category === filter;
}

export function CommunityDiscovery() {
  const { currentUser } = useStore();
  const { communities } = useCommunities();
  const [filter, setFilter] = useState<CommunityFilter>("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const visible = useMemo(() => {
    return communities
      .filter((c) => matchesFilter(c, filter, currentUser))
      .filter((c) => {
        if (!q) return true;
        return `${c.name} ${c.description} ${c.institution ?? ""} ${c.course ?? ""}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        if (a.joined !== b.joined) return a.joined ? -1 : 1;
        return b.memberCount - a.memberCount;
      });
  }, [communities, filter, q, currentUser]);

  return (
    <div className="vk-communities">
      <section className="vk-comm-hero">
        <div className="vk-comm-hero__top">
          <div>
            <p className="vk-comm-hero__eyebrow">Communities</p>
            <h1 className="vk-comm-hero__title">Find your people</h1>
            <p className="vk-comm-hero__sub">
              Join communities from your campus, your course, or your thing.
            </p>
          </div>
          <Link
            href="/communities/create"
            className="vk-btn vk-btn--primary vk-btn--sm vk-comm-hero__create"
          >
            <PlusIcon size={16} />
            Create
          </Link>
        </div>

        <div className="vk-comm-search">
          <span className="vk-comm-search__icon">
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            className="vk-comm-search__input"
            placeholder="Search communities"
            aria-label="Search communities"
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

        <div className="vk-comm-cats" role="tablist" aria-label="Community categories">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={filter === cat.id}
              className={cn("vk-comm-cat", filter === cat.id && "is-active")}
              onClick={() => setFilter(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      <div className="vk-comm-results-head">
        <span className="vk-comm-results-title">
          {filter === "all"
            ? "All communities"
            : CATEGORY_FILTERS.find((c) => c.id === filter)?.label}
        </span>
        <span className="vk-comm-results-count">
          {visible.length} {visible.length === 1 ? "community" : "communities"}
        </span>
      </div>

      {visible.length > 0 ? (
        <div className="vk-comm-grid">
          {visible.map((community) => (
            <CommunityCard key={community.id} community={community} />
          ))}
        </div>
      ) : (
        <div className="vk-empty">
          <h2 className="vk-empty__title">No communities found</h2>
          <p className="vk-empty__body">
            Try a different category or search term — or start your own.
          </p>
          <Link
            href="/communities/create"
            className="vk-btn vk-btn--primary vk-btn--sm"
          >
            Create a community
          </Link>
        </div>
      )}
    </div>
  );
}