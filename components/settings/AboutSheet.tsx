"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { CapacitorUpdater } from "@capgo/capacitor-updater";
import {
  CloseIcon,
  FileTextIcon,
  RefreshIcon,
  ShieldIcon,
  UpdateIcon,
} from "@/components/ui/Icons";
import { useStore } from "@/lib/store";

export type AboutTopic = "privacy" | "terms" | "update" | null;

export const APP_VERSION = "0.2.3";

interface AboutSheetProps {
  topic: AboutTopic;
  onClose: () => void;
}

const TOPIC_META: Record<
  Exclude<AboutTopic, null>,
  { title: string; Icon: typeof ShieldIcon }
> = {
  privacy: { title: "Privacy Policy", Icon: ShieldIcon },
  terms: { title: "Terms of Use", Icon: FileTextIcon },
  update: { title: "App Update", Icon: UpdateIcon },
};

export function AboutSheet({ topic, onClose }: AboutSheetProps) {
  const { pushToast } = useStore();
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Tap Check for updates to check the latest release."
  );

  useEffect(() => {
    if (!topic) return;
    setChecking(false);
    setCheckedAt(null);
    setStatusMessage("Tap Check for updates to check the latest release.");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [topic, onClose]);

  if (!topic) return null;

  const { title, Icon } = TOPIC_META[topic];

  const handleCheckUpdate = async () => {
    if (checking) return;
    setChecking(true);
    try {
      if (
        Capacitor.isNativePlatform() &&
        Capacitor.isPluginAvailable("CapacitorUpdater")
      ) {
        const latest = await CapacitorUpdater.getLatest();
        if (
          latest.kind === "up_to_date" ||
          latest.error === "no_new_version_available"
        ) {
          setStatusMessage(`VarsityKe v${APP_VERSION} is up to date.`);
          setCheckedAt(
            new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
          pushToast(`VarsityKe v${APP_VERSION} is up to date.`);
          return;
        }
        if (latest.kind === "blocked") {
          setStatusMessage(
            "This update requires a newer app installation. Install the latest app version first."
          );
          return;
        }
        if (latest.kind === "failed") {
          throw new Error(latest.message || "The update check failed.");
        }
        if (!latest.url) {
          throw new Error(latest.message || "No update bundle was provided.");
        }

        setStatusMessage(`Downloading update ${latest.version}…`);
        const bundle = await CapacitorUpdater.download({
          url: latest.url,
          version: latest.version,
          ...(latest.sessionKey ? { sessionKey: latest.sessionKey } : {}),
          ...(latest.checksum ? { checksum: latest.checksum } : {}),
          ...(latest.manifest ? { manifest: latest.manifest } : {}),
        });
        setStatusMessage("Update downloaded. Restarting VarsityKe…");
        await CapacitorUpdater.set({ id: bundle.id });
        return;
      }

      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting) {
            setStatusMessage(
              "A newer version is ready. Reload the app to apply the update."
            );
            pushToast("Update ready — reload to apply.");
            return;
          }
        }
      }
      setStatusMessage(
        `VarsityKe v${APP_VERSION} is up to date.`
      );
      setCheckedAt(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
      pushToast(`VarsityKe v${APP_VERSION} is up to date.`);
    } catch (error) {
      const details = error instanceof Error ? ` ${error.message}` : "";
      setStatusMessage(
        `VarsityKe v${APP_VERSION} is installed. Could not check or install updates.${details}`
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className="vk-feedback-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="vk-feedback-sheet__backdrop"
        aria-label={`Close ${title}`}
        onClick={onClose}
      />
      <div className="vk-feedback-sheet__panel">
        <div className="vk-feedback-sheet__grabber" aria-hidden="true" />
        <div className="vk-feedback-sheet__head">
          <h2 className="vk-feedback-sheet__title">
            <Icon size={20} />
            {title}
          </h2>
          <button
            type="button"
            className="vk-icon-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="vk-feedback-sheet__body vk-about-sheet__body">
          {topic === "privacy" && (
            <div className="vk-about-doc">
              <p className="vk-about-doc__meta">
                Effective December 2026 · Pomade™
              </p>

              <section className="vk-about-doc__section">
                <h3>1. What we collect</h3>
                <p>
                  VarsityKe collects the account details you provide during
                  sign-up and onboarding (email address, full name, age, campus,
                  course, year of study, and optional bio, avatar, and cover
                  images), as well as posts, comments, community memberships,
                  and direct messages you choose to share.
                </p>
              </section>

              <section className="vk-about-doc__section">
                <h3>2. Automatic 7-day post deletion</h3>
                <p>
                  Campus feed posts automatically expire and are permanently
                  deleted 7 days after creation. You can also delete any of your
                  posts immediately from your feed or profile grid.
                </p>
              </section>

              <section className="vk-about-doc__section">
                <h3>3. Storage, security &amp; privacy</h3>
                <p>
                  Your data is protected by Row Level Security (RLS), private
                  Realtime messaging channels, and scoped media storage. We do
                  not sell student data to third parties.
                </p>
              </section>

              <section className="vk-about-doc__section">
                <h3>4. Contact &amp; data requests</h3>
                <p>
                  To request account or data removal, contact Pomade™ at{" "}
                  <a href="mailto:ryanberur77@gmail.com">
                    ryanberur77@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {topic === "terms" && (
            <div className="vk-about-doc">
              <p className="vk-about-doc__meta">
                Last updated December 2026 · Pomade™
              </p>

              <section className="vk-about-doc__section">
                <h3>1. Eligibility &amp; accounts</h3>
                <p>
                  VarsityKe is built for university and college students across
                  Kenya (aged 16 and above). You are responsible for keeping
                  your login credentials secure and providing accurate campus
                  information.
                </p>
              </section>

              <section className="vk-about-doc__section">
                <h3>2. Community conduct</h3>
                <p>
                  Treat classmates and peers respectfully. Harassment, hate
                  speech, impersonation, spam, or sharing private information
                  without consent is prohibited and may result in removal from
                  communities or account suspension.
                </p>
              </section>

              <section className="vk-about-doc__section">
                <h3>3. Your content</h3>
                <p>
                  You retain ownership of the posts, photos, and messages you
                  share on VarsityKe. Feed posts remain active for 7 days before
                  automatic removal.
                </p>
              </section>

              <section className="vk-about-doc__section">
                <h3>4. Service updates</h3>
                <p>
                  Pomade™ may update features, safety policies, and these Terms
                  of Use as VarsityKe evolves. Continued use of the app after
                  updates constitutes acceptance of the revised terms.
                </p>
              </section>
            </div>
          )}

          {topic === "update" && (
            <div className="vk-about-update">
              <div className="vk-about-update__card">
                <div className="vk-about-update__row">
                  <span className="vk-about-update__label">Current version</span>
                  <strong className="vk-about-update__version">
                    v{APP_VERSION}
                  </strong>
                </div>
                <div className="vk-about-update__row">
                  <span className="vk-about-update__label">Publisher</span>
                  <span>Pomade™</span>
                </div>
                <div className="vk-about-update__row">
                  <span className="vk-about-update__label">Status</span>
                  <span className="vk-about-update__status">{statusMessage}</span>
                </div>
                {checkedAt && (
                  <div className="vk-about-update__row">
                    <span className="vk-about-update__label">Last checked</span>
                    <span>Today at {checkedAt}</span>
                  </div>
                )}
              </div>

              <div className="vk-about-doc__section">
                <h3>What’s in v{APP_VERSION}</h3>
                <ul className="vk-about-update__notes">
                  <li>Working Like, Share sheet (device share, copy link, send to chat), and Saved posts tab</li>
                  <li>Full Supabase Auth (email verification, OTP code support, password reset &amp; in-app change password)</li>
                  <li>6-tab navigation bar, automatic 7-day post expiration, and Pomade™ branding</li>
                </ul>
              </div>

              <button
                type="button"
                className="vk-btn vk-btn--primary vk-btn--full"
                disabled={checking}
                onClick={handleCheckUpdate}
              >
                <RefreshIcon size={17} />
                {checking ? "Checking for updates…" : "Check for updates"}
              </button>
            </div>
          )}

          <div className="vk-feedback-sheet__foot">
            <button
              type="button"
              className="vk-btn vk-btn--secondary vk-btn--sm"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

