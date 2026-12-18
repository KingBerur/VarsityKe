"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { COURSE_SUGGESTIONS, INSTITUTIONS } from "@/lib/data";
import { cn, computeMatch } from "@/lib/utils";
import type { Student } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import {
  CloseIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from "@/components/ui/Icons";

type DiscoverFilter = "everyone" | "same-course" | "my-campus" | "other-campuses";

const FILTERS: Array<{ id: DiscoverFilter; label: string }> = [
  { id: "everyone", label: "Everyone" },
  { id: "same-course", label: "Same course" },
  { id: "my-campus", label: "My campus" },
  { id: "other-campuses", label: "Other campuses" },
];

type Match = ReturnType<typeof computeMatch>;

export function DiscoverView() {
  const { students, currentUser, getConnectionStatus, toggleConnect } =
    useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DiscoverFilter>("everyone");
  const [institution, setInstitution] = useState("");
  const [course, setCourse] = useState("");

  const isFiltering =
    query.trim().length > 0 ||
    filter !== "everyone" ||
    institution.length > 0 ||
    course.length > 0;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => s.id !== currentUser.id)
      .map((student) => ({
        student,
        match: computeMatch(student, currentUser),
      }))
      .filter(({ student, match }) => {
        if (filter === "same-course" && !match.sameCourse) return false;
        if (filter === "my-campus" && !match.sameCampus) return false;
        if (filter === "other-campuses" && match.sameCampus) return false;
        if (institution && student.institution !== institution) return false;
        if (course && student.course !== course) return false;

        if (q) {
          const hay =
            `${student.name} ${student.course} ${student.institution}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (b.match.score !== a.match.score) {
          return b.match.score - a.match.score;
        }
        if (a.student.online !== b.student.online) {
          return a.student.online ? -1 : 1;
        }
        return a.student.name.localeCompare(b.student.name);
      });
  }, [students, currentUser, filter, query, institution, course]);

  // Recommendations: top matches, only when not actively filtering.
  const recommended = useMemo(() => {
    if (isFiltering) return [] as Array<{ student: Student; match: Match }>;
    return students
      .filter((s) => s.id !== currentUser.id)
      .map((student) => ({
        student,
        match: computeMatch(student, currentUser),
      }))
      .sort((a, b) => {
        if (b.match.score !== a.match.score) {
          return b.match.score - a.match.score;
        }
        if (a.student.online !== b.student.online) {
          return a.student.online ? -1 : 1;
        }
        return a.student.name.localeCompare(b.student.name);
      })
      .slice(0, 4);
  }, [students, currentUser, isFiltering]);

  const resetAll = () => {
    setQuery("");
    setFilter("everyone");
    setInstitution("");
    setCourse("");
  };

  const renderRow = (student: Student, match: Match) => {
    const connectionStatus = getConnectionStatus(student.id);
    const requested = connectionStatus !== "none";
    return (
      <article key={student.id} className="vk-student-row">
        <div className="vk-student-row__top">
          <Link
            href={`/profile?u=${encodeURIComponent(student.username)}`}
            aria-label={`Open ${student.name}’s profile`}
          >
            <Avatar
              name={student.name}
              size={48}
              variant={student.avatarVariant}
              online={student.online}
              src={student.avatarImage}
            />
          </Link>

          <div className="vk-student-row__info">
            <Link
              href={`/profile?u=${encodeURIComponent(student.username)}`}
              className="vk-student-row__name"
            >
              {student.name}
            </Link>
            <span className="vk-student-row__course">
              {student.course} · {student.year}
            </span>
            <span className="vk-student-row__inst">{student.institution}</span>

            <div className="vk-match-tags">
              {match.sameCourse && (
                <span className="vk-match-tag">Same course</span>
              )}
              {match.sameCampus ? (
                <span className="vk-match-tag">Same campus</span>
              ) : (
                <span className="vk-match-tag">Other campus</span>
              )}
            </div>
          </div>
        </div>

        <div className="vk-student-row__actions">
          <button
            type="button"
            className={cn(
              "vk-btn vk-btn--sm",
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
            className="vk-btn vk-btn--secondary vk-btn--sm"
          >
            Message
          </Link>
        </div>
      </article>
    );
  };

  return (
    <div>
      <section className="vk-discover-hero">
        <div className="vk-discover-hero__top">
          <div>
            <p className="vk-discover-hero__eyebrow">Discover</p>
            <h1 className="vk-discover-hero__title">Find your people</h1>
          </div>
          <div className="vk-discover-hero__actions">
            <Link
              href="/connections"
              className="vk-icon-btn vk-discover-hero__action"
              aria-label="Connection requests"
              title="Connections"
            >
              <UsersIcon size={20} />
            </Link>
            <button
              type="button"
              className="vk-icon-btn vk-discover-hero__action"
              aria-label="Reset filters"
              title="Reset filters"
              onClick={resetAll}
            >
              <RefreshIcon size={20} />
            </button>
          </div>
        </div>

        <div className="vk-discover-search">
          <span className="vk-discover-search__icon">
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            className="vk-discover-search__input"
            placeholder="Search by name, course or campus"
            aria-label="Search students by name, course or campus"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="vk-discover-search__clear"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>
      </section>

      <div className="vk-discover">
        <div
          className="vk-chips-row"
          role="group"
          aria-label="Filter students"
        >
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="vk-chip"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="vk-discover-selects">
          <select
            className="vk-input"
            aria-label="Filter by institution"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
          >
            <option value="">All institutions</option>
            {INSTITUTIONS.map((inst) => (
              <option key={inst} value={inst}>
                {inst}
              </option>
            ))}
          </select>

          <select
            className="vk-input"
            aria-label="Filter by course"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          >
            <option value="">All courses</option>
            {COURSE_SUGGESTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {isFiltering && (
            <button
              type="button"
              className="vk-discover-selects__clear"
              onClick={resetAll}
            >
              Clear
            </button>
          )}
        </div>

        {recommended.length > 0 && (
          <section className="vk-discover-rec" aria-label="Recommended students">
            <div className="vk-discover-rec__head">
              <h2 className="vk-discover-rec__title">Recommended for you</h2>
              <span className="vk-discover-rec__sub">
                Based on your course and campus
              </span>
            </div>
            <div className="vk-student-list">
              {recommended.map(({ student, match }) =>
                renderRow(student, match)
              )}
            </div>
          </section>
        )}

        {results.length > 0 ? (
          <div className="vk-student-list">
            {results.map(({ student, match }) => renderRow(student, match))}
          </div>
        ) : (
          <div className="vk-empty">
            <h2 className="vk-empty__title">No students match</h2>
            <p className="vk-empty__body">
              Clear your search or switch the filter to Everyone to discover
              students across campuses.
            </p>
            <button
              type="button"
              className="vk-btn vk-btn--primary vk-btn--sm"
              onClick={resetAll}
            >
              Reset filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
