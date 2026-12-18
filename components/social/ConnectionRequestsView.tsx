"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSocial } from "@/lib/social/store";
import { useStore } from "@/lib/store";
import { computeMatch } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { BackIcon, UserIcon } from "@/components/ui/Icons";
import { cn, timeAgo } from "@/lib/utils";

export function ConnectionRequestsView() {
  const { requests, getStudent, acceptRequest, declineRequest } = useSocial();
  const { students, currentUser, toggleConnect, getConnectionStatus } =
    useStore();

  const incoming = useMemo(
    () =>
      requests
        .filter((r) => r.direction === "incoming" && r.status === "pending")
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [requests]
  );

  const outgoing = useMemo(
    () => requests.filter((r) => r.direction === "outgoing" && r.status === "pending"),
    [requests]
  );

  const suggested = useMemo(() => {
    return students
      .filter((s) => s.id !== currentUser.id && getConnectionStatus(s.id) === "none")
      .map((student) => ({ student, match: computeMatch(student, currentUser) }))
      .sort((a, b) =>
        b.match.score - a.match.score ||
        Number(b.student.online) - Number(a.student.online) ||
        a.student.name.localeCompare(b.student.name)
      )
      .slice(0, 4)
      .map(({ student }) => student);
  }, [students, currentUser, getConnectionStatus]);

  return (
    <div>
      <header className="vk-subbar">
        <div className="vk-subbar__left">
          <Link href="/" className="vk-subbar__back" aria-label="Back to home">
            <BackIcon size={18} />
          </Link>
          <h1 className="vk-subbar__title">Connections</h1>
        </div>
      </header>

      <section className="vk-cn__section" aria-label="Incoming requests">
        <div className="vk-cn__head">
          <h2 className="vk-cn__title">Incoming requests</h2>
          {incoming.length > 0 && (
            <span className="vk-cn__count">{incoming.length}</span>
          )}
        </div>

        {incoming.length > 0 ? (
          <ul className="vk-cn__list">
            {incoming.map((r) => {
              const s = getStudent(r.studentId);
              if (!s) return null;
              return (
                <li key={r.id} className="vk-cn__row">
                  <Link
                    href={`/profile?u=${encodeURIComponent(s.username)}`}
                    className="vk-cn__person"
                  >
                    <Avatar
                      name={s.name}
                      size={46}
                      variant={s.avatarVariant}
                      online={s.online}
                      src={s.avatarImage}
                    />
                    <span className="vk-cn__info">
                      <span className="vk-cn__name">{s.name}</span>
                      <span className="vk-cn__meta">
                        {s.course} · {s.institution}
                      </span>
                      <span className="vk-cn__time">
                        {timeAgo(r.createdAt)}
                      </span>
                    </span>
                  </Link>
                  <div className="vk-cn__actions">
                    <button
                      type="button"
                      className="vk-btn vk-btn--primary vk-btn--sm"
                      onClick={() => acceptRequest(r.id)}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="vk-btn vk-btn--secondary vk-btn--sm"
                      onClick={() => declineRequest(r.id)}
                    >
                      Decline
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="vk-empty vk-empty--sm">
            <span className="vk-empty__icon">
              <UserIcon size={24} />
            </span>
            <h3 className="vk-empty__title">No incoming requests</h3>
            <p className="vk-empty__body">
              When students ask to connect, they’ll appear here.
            </p>
          </div>
        )}
      </section>

      <section className="vk-cn__section" aria-label="Pending requests">
        <div className="vk-cn__head">
          <h2 className="vk-cn__title">Pending</h2>
          {outgoing.length > 0 && (
            <span className="vk-cn__count">{outgoing.length}</span>
          )}
        </div>

        {outgoing.length > 0 ? (
          <ul className="vk-cn__list">
            {outgoing.map((r) => {
              const s = getStudent(r.studentId);
              if (!s) return null;
              return (
                <li key={r.id} className="vk-cn__row">
                  <Link
                    href={`/profile?u=${encodeURIComponent(s.username)}`}
                    className="vk-cn__person"
                  >
                    <Avatar
                      name={s.name}
                      size={46}
                      variant={s.avatarVariant}
                      src={s.avatarImage}
                    />
                    <span className="vk-cn__info">
                      <span className="vk-cn__name">{s.name}</span>
                      <span className="vk-cn__meta">
                        {s.course} · {s.institution}
                      </span>
                    </span>
                  </Link>
                  <span className="vk-cn__pill">Requested</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="vk-cn__empty-inline">No pending requests.</p>
        )}
      </section>

      <section className="vk-cn__section" aria-label="Suggested connections">
        <div className="vk-cn__head">
          <h2 className="vk-cn__title">Suggested for you</h2>
        </div>

        {suggested.length > 0 ? (
          <ul className="vk-cn__list">
            {suggested.map((s) => {
              const connectionStatus = getConnectionStatus(s.id);
              const requested = connectionStatus !== "none";
              return (
                <li key={s.id} className="vk-cn__row">
                  <Link
                    href={`/profile?u=${encodeURIComponent(s.username)}`}
                    className="vk-cn__person"
                  >
                    <Avatar
                      name={s.name}
                      size={46}
                      variant={s.avatarVariant}
                      online={s.online}
                      src={s.avatarImage}
                    />
                    <span className="vk-cn__info">
                      <span className="vk-cn__name">{s.name}</span>
                      <span className="vk-cn__meta">
                        {s.course} · {s.institution}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    className={cn(
                      "vk-btn vk-btn--sm",
                      requested ? "vk-btn--secondary" : "vk-btn--primary"
                    )}
                    aria-pressed={requested}
                    disabled={connectionStatus === "connected"}
                    onClick={() => toggleConnect(s.id)}
                  >
                    {connectionStatus === "incoming"
                      ? "Accept request"
                      : connectionStatus === "connected"
                        ? "Connected"
                        : connectionStatus === "requested"
                          ? "Requested"
                          : "Connect"}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="vk-cn__empty-inline">
            New student profiles will appear here when they join.
          </p>
        )}
      </section>
    </div>
  );
}
