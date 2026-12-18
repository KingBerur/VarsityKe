"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import {
  BackIcon,
  BellIcon,
  BookmarkIcon,
  ChatIcon,
  ChevronRightIcon,
  CloseIcon,
  ContrastIcon,
  FeedbackIcon,
  FileTextIcon,
  LogOutIcon,
  RefreshIcon,
  SearchIcon,
  ShieldIcon,
  UpdateIcon,
  UserIcon,
} from "@/components/ui/Icons";
import { FeedbackSheet } from "@/components/settings/FeedbackSheet";
import { ChangePasswordSheet } from "@/components/settings/ChangePasswordSheet";
import {
  AboutSheet,
  APP_VERSION,
  type AboutTopic,
} from "@/components/settings/AboutSheet";

export function SettingsView() {
  const {
    currentUser,
    isLiveBackend,
    savedAccounts,
    activeAccountKey,
    posts,
    connections,
    theme,
    toggleTheme,
    updateProfile,
    resetDemoData,
    logout,
    addAccountProfile,
    switchAccountProfile,
    pushToast,
  } = useStore();

  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [aboutTopic, setAboutTopic] = useState<AboutTopic>(null);

  const savedCount = useMemo(
    () => posts.filter((p) => p.saved).length,
    [posts]
  );

  const requestedCount = useMemo(
    () => Object.values(connections).filter((v) => v === "requested").length,
    [connections]
  );

  const q = query.trim().toLowerCase();
  const matches = (text: string) => !q || text.toLowerCase().includes(q);

  const showAccount =
    matches("edit profile") ||
    matches("campus") ||
    matches("course") ||
    matches("connections") ||
    matches("change password") ||
    matches("password") ||
    matches("profiles on this device") ||
    matches("switch profile") ||
    matches("add profile");
  const showPreferences =
    matches("appearance") ||
    matches("theme") ||
    matches("dark") ||
    matches("light") ||
    matches("online") ||
    matches("notifications");
  const showData =
    matches("saved posts") ||
    matches("reset demo data") ||
    matches("log out");
  const showHelp =
    matches("feedback") ||
    matches("help") ||
    matches("contact") ||
    matches("support");
  const showAbout =
    matches("about") ||
    matches("privacy policy") ||
    matches("terms of use") ||
    matches("app update") ||
    matches("version") ||
    matches("pomade");

  return (
    <div>
      <header className="vk-subbar">
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <Link
            href="/profile"
            className="vk-icon-btn"
            aria-label="Back to profile"
          >
            <BackIcon />
          </Link>
          <h1 className="vk-subbar__title">Settings</h1>
        </div>
        <button
          type="button"
          className="vk-icon-btn"
          aria-label={searching ? "Close settings search" : "Search settings"}
          aria-pressed={searching}
          onClick={() => {
            setSearching((s) => !s);
            setQuery("");
          }}
        >
          {searching ? <CloseIcon size={18} /> : <SearchIcon size={20} />}
        </button>
      </header>

      <div className="vk-settings">
        {searching && (
          <div className="vk-search-wrap">
            <span className="vk-search-wrap__icon">
              <SearchIcon size={17} />
            </span>
            <input
              type="search"
              className="vk-input vk-search-input"
              placeholder="Search settings"
              aria-label="Search settings"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </div>
        )}

        {showAccount && (
          <section className="vk-settings-group" aria-label="Account">
            <h2 className="vk-settings-group__title">Account</h2>
            <div className="vk-settings-card">
              {matches("edit profile") && (
                <Link href="/profile/edit" className="vk-settings-row">
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <UserIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">Edit profile</span>
                  </span>
                  <span className="vk-settings-row__right">
                    <span className="vk-settings-row__value">
                      {currentUser.name}
                    </span>
                    <ChevronRightIcon size={16} />
                  </span>
                </Link>
              )}

              {(matches("campus") || matches("course")) && (
                <Link href="/profile/edit" className="vk-settings-row">
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <ChatIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">
                      Campus &amp; course
                    </span>
                  </span>
                  <span className="vk-settings-row__right">
                    <span className="vk-settings-row__value">
                      {currentUser.institution}
                    </span>
                    <ChevronRightIcon size={16} />
                  </span>
                </Link>
              )}

              {matches("connections") && (
                <Link href="/connections" className="vk-settings-row">
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <SearchIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">Connections</span>
                  </span>
                  <span className="vk-settings-row__right">
                    <span className="vk-settings-row__value">
                      {requestedCount}
                    </span>
                    <ChevronRightIcon size={16} />
                  </span>
                </Link>
              )}

              {isLiveBackend &&
                (matches("change password") || matches("password")) && (
                  <button
                    type="button"
                    className="vk-settings-row"
                    onClick={() => setPasswordOpen(true)}
                  >
                    <span className="vk-settings-row__left">
                      <span className="vk-settings-row__icon">
                        <ShieldIcon size={20} />
                      </span>
                      <span className="vk-settings-row__label">
                        Change password
                      </span>
                    </span>
                    <span className="vk-settings-row__right">
                      <span className="vk-settings-row__value">
                        {currentUser.email}
                      </span>
                      <ChevronRightIcon size={16} />
                    </span>
                  </button>
                )}
            </div>

            {(matches("profiles on this device") ||
              matches("switch profile") ||
              matches("add profile")) && (
              <div className="vk-settings-card vk-settings-accounts" aria-label="Profiles on this device">
                <p className="vk-settings-accounts__hint">Switch between accounts saved on this device.</p>
                {savedAccounts.map((account) => (
                  <div className="vk-settings-account" key={account.key}>
                    <span className="vk-settings-account__identity">
                      <span className="vk-settings-row__icon"><UserIcon size={19} /></span>
                      <span className="vk-settings-account__text">
                        <strong>{account.name || account.username || account.email}</strong>
                        {account.name && <span>{account.email}</span>}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="vk-btn vk-btn--secondary vk-btn--sm"
                      disabled={account.key === activeAccountKey}
                      onClick={() => switchAccountProfile(account.key)}
                    >
                      {account.key === activeAccountKey ? "Active" : "Switch"}
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="vk-settings-row vk-settings-accounts__add"
                  onClick={addAccountProfile}
                >
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon"><UserIcon size={19} /></span>
                    <span className="vk-settings-row__label">Add profile</span>
                  </span>
                  <ChevronRightIcon size={16} />
                </button>
                <p className="vk-settings-accounts__hint">Your password isn’t saved. Each account keeps its own sign-in on this device.</p>
              </div>
            )}
          </section>
        )}

        {showPreferences && (
          <section className="vk-settings-group" aria-label="Preferences">
            <h2 className="vk-settings-group__title">Preferences</h2>
            <div className="vk-settings-card">
              {(matches("appearance") ||
                matches("theme") ||
                matches("dark") ||
                matches("light")) && (
                <div className="vk-settings-row">
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <ContrastIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">
                      Appearance ({theme === "dark" ? "Dark mode" : "Light mode"})
                    </span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    className="vk-switch"
                    aria-checked={theme === "light"}
                    aria-label="Toggle dark or light mode"
                    aria-pressed={theme === "light"}
                    onClick={toggleTheme}
                  >
                    <span className="vk-switch__thumb" />
                  </button>
                </div>
              )}

              {matches("online") && (
                <button
                  type="button"
                  className="vk-settings-row"
                  aria-pressed={currentUser.online}
                  onClick={() =>
                    updateProfile({ online: !currentUser.online })
                  }
                >
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <UserIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">Online dot</span>
                  </span>
                  <span className="vk-settings-row__right">
                    <span className="vk-settings-row__value">
                      {currentUser.online ? "Visible" : "Hidden"}
                    </span>
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              )}

              {matches("notifications") && (
                <Link href="/notifications" className="vk-settings-row">
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <BellIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">
                      Notifications
                    </span>
                  </span>
                  <span className="vk-settings-row__right">
                    <ChevronRightIcon size={16} />
                  </span>
                </Link>
              )}
            </div>
          </section>
        )}

        {showHelp && (
          <section className="vk-settings-group" aria-label="Help and feedback">
            <h2 className="vk-settings-group__title">Help &amp; feedback</h2>
            <div className="vk-settings-card">
              <button
                type="button"
                className="vk-settings-row"
                onClick={() => setFeedbackOpen(true)}
              >
                <span className="vk-settings-row__left">
                  <span className="vk-settings-row__icon">
                    <FeedbackIcon size={20} />
                  </span>
                  <span className="vk-settings-row__label">Send feedback</span>
                </span>
                <span className="vk-settings-row__right">
                  <span className="vk-settings-row__value">
                    ryanberur77@gmail.com
                  </span>
                  <ChevronRightIcon size={16} />
                </span>
              </button>
            </div>
          </section>
        )}

        {showData && (
          <section className="vk-settings-group" aria-label="Data and session">
            <h2 className="vk-settings-group__title">Data &amp; session</h2>
            <div className="vk-settings-card">
              {matches("saved posts") && (
                <Link href="/profile?tab=saved" className="vk-settings-row">
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <BookmarkIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">Saved posts</span>
                  </span>
                  <span className="vk-settings-row__right">
                    <span className="vk-settings-row__value">{savedCount}</span>
                    <ChevronRightIcon size={16} />
                  </span>
                </Link>
              )}

              {matches("reset demo data") && (
                <button
                  type="button"
                  className="vk-settings-row"
                  onClick={resetDemoData}
                >
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <RefreshIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">
                      {isLiveBackend ? "Sync with Supabase" : "Reset sample data"}
                    </span>
                  </span>
                  <span className="vk-settings-row__right">
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              )}

              {matches("log out") && (
                <button
                  type="button"
                  className="vk-settings-row vk-settings-row--danger"
                  onClick={logout}
                >
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <LogOutIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">Log out</span>
                  </span>
                  <span className="vk-settings-row__right">
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              )}
            </div>
          </section>
        )}

        {showAbout && (
          <section className="vk-settings-group" aria-label="About">
            <h2 className="vk-settings-group__title">About</h2>
            <div className="vk-settings-card">
              {(matches("about") || matches("privacy policy")) && (
                <button
                  type="button"
                  className="vk-settings-row"
                  onClick={() => setAboutTopic("privacy")}
                >
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <ShieldIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">
                      Privacy Policy
                    </span>
                  </span>
                  <span className="vk-settings-row__right">
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              )}

              {(matches("about") || matches("terms of use")) && (
                <button
                  type="button"
                  className="vk-settings-row"
                  onClick={() => setAboutTopic("terms")}
                >
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <FileTextIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">Terms of Use</span>
                  </span>
                  <span className="vk-settings-row__right">
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              )}

              {(matches("about") ||
                matches("app update") ||
                matches("version") ||
                matches("pomade")) && (
                <button
                  type="button"
                  className="vk-settings-row"
                  onClick={() => setAboutTopic("update")}
                >
                  <span className="vk-settings-row__left">
                    <span className="vk-settings-row__icon">
                      <UpdateIcon size={20} />
                    </span>
                    <span className="vk-settings-row__label">App Update</span>
                  </span>
                  <span className="vk-settings-row__right">
                    <span className="vk-settings-row__value">
                      v{APP_VERSION}
                    </span>
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              )}
            </div>
            <p className="vk-settings-about__footer">
              VarsityKe v{APP_VERSION} · from Pomade<sup>TM</sup>
            </p>
          </section>
        )}

        {!showAccount &&
          !showPreferences &&
          !showHelp &&
          !showAbout &&
          !showData && (
          <div className="vk-empty" style={{ margin: 0 }}>
            <h2 className="vk-empty__title">No matching settings</h2>
            <p className="vk-empty__body">
              Clear the search box to see all account and preference options.
            </p>
            <button
              type="button"
              className="vk-btn vk-btn--primary vk-btn--sm"
              onClick={() => setQuery("")}
            >
              Clear search
            </button>
          </div>
        )}
      </div>
      <FeedbackSheet open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <ChangePasswordSheet
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
      />
      <AboutSheet topic={aboutTopic} onClose={() => setAboutTopic(null)} />
    </div>
  );
}

