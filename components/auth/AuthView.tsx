"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { isValidEmail } from "@/lib/utils";
import { Wordmark } from "@/components/ui/Wordmark";

export function AuthView() {
  const {
    logIn,
    signUp,
    verifySignUpOtp,
    resendConfirmation,
    requestPasswordReset,
    updatePassword,
    passwordRecovery,
    isLiveBackend,
    savedAccounts,
    switchAccountProfile,
  } = useStore();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: "login" | "signup" | "forgot") => {
    setMode(next);
    setError(null);
    setInfo(null);
    setPendingEmail(null);
    setOtpCode("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (passwordRecovery) {
      if (password.length < 6) {
        setError("Use at least 6 characters for your new password.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setError(null);
      setInfo(null);
      setSubmitting(true);
      try {
        const err = await updatePassword(password);
        if (err) setError(err);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!isValidEmail(email)) {
      setError(
        "Enter a valid student email address, such as name@uon.ac.ke."
      );
      return;
    }

    if (mode === "forgot") {
      setError(null);
      setInfo(null);
      setSubmitting(true);
      try {
        const err = await requestPasswordReset(email);
        if (err) {
          setError(err);
        } else {
          setInfo(
            `If an account exists for ${email.trim().toLowerCase()}, a password reset link has been sent.`
          );
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError("Use at least 6 characters for your password.");
      return;
    }
    setError(null);
    setInfo(null);
    setPendingEmail(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        const err = await logIn(email, password);
        if (err) {
          setError(err);
          if (/confirm/i.test(err)) {
            setPendingEmail(email.trim().toLowerCase());
          }
        }
      } else {
        const res = await signUp(email, password);
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailConfirmation) {
          const clean = email.trim().toLowerCase();
          setPendingEmail(clean);
          setInfo(
            `Account created for ${clean}. Open the verification link in your email (or enter a 6-digit code if shown), then log in.`
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!pendingEmail || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const err = await resendConfirmation(pendingEmail);
      if (err) setError(err);
      else setInfo(`Verification email resent to ${pendingEmail}.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!pendingEmail || !otpCode.trim() || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const err = await verifySignUpOtp(pendingEmail, otpCode);
      if (err) setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifiedLogin = async () => {
    if (!pendingEmail || submitting) return;
    setMode("login");
    setEmail(pendingEmail);
    if (password.length >= 6) {
      setError(null);
      setSubmitting(true);
      try {
        const err = await logIn(pendingEmail, password);
        if (err) setError(err);
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="vk-auth-page">
      <div className="vk-auth-hero">
        <Wordmark large />
        <p className="vk-auth-hero__sub">
          Meet students on your course, across your campus and at universities
          around Kenya.
        </p>
      </div>

      <div className="vk-card">
        {passwordRecovery ? (
          <h2>Set a new password</h2>
        ) : (
          <div className="vk-segmented" role="group" aria-label="Account mode">
            <button
              type="button"
              className="vk-segmented__btn"
              aria-pressed={mode === "login"}
              onClick={() => switchMode("login")}
            >
              Log in
            </button>
            <button
              type="button"
              className="vk-segmented__btn"
              aria-pressed={mode === "signup"}
              onClick={() => switchMode("signup")}
            >
              Sign up
            </button>
          </div>
        )}

        {error && (
          <div className="vk-alert vk-alert--error" role="alert">
            {error}
          </div>
        )}

        {info && (
          <div className="vk-alert vk-alert--info" role="status">
            <p>{info}</p>
            {pendingEmail && (
              <div className="vk-auth-verify">
                <div className="vk-auth-verify__code">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    className="vk-input"
                    placeholder="6-digit code (optional)"
                    aria-label="Email verification code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                  />
                  <button
                    type="button"
                    className="vk-btn vk-btn--primary vk-btn--sm"
                    disabled={submitting || !otpCode.trim()}
                    onClick={handleVerifyOtp}
                  >
                    Verify
                  </button>
                </div>
                <div className="vk-auth-verify__actions">
                  <button
                    type="button"
                    className="vk-btn vk-btn--secondary vk-btn--sm"
                    disabled={submitting}
                    onClick={handleVerifiedLogin}
                  >
                    I&apos;ve verified — Log in
                  </button>
                  <button
                    type="button"
                    className="vk-btn vk-btn--ghost vk-btn--sm"
                    disabled={submitting}
                    onClick={handleResend}
                  >
                    Resend email
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          {!passwordRecovery && (
            <div className="vk-field">
              <label className="vk-label" htmlFor="auth-email">
                Student email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                className="vk-input"
                placeholder="wanjiru@uon.ac.ke"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          {mode !== "forgot" && (
            <div className="vk-field">
              <label className="vk-label" htmlFor="auth-password">
                {passwordRecovery ? "New password" : "Password"}
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={
                  passwordRecovery || mode === "signup"
                    ? "new-password"
                    : "current-password"
                }
                className="vk-input"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          {passwordRecovery && (
            <div className="vk-field">
              <label className="vk-label" htmlFor="auth-password-confirm">
                Confirm new password
              </label>
              <input
                id="auth-password-confirm"
                type="password"
                autoComplete="new-password"
                className="vk-input"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          <button
            type="submit"
            className="vk-btn vk-btn--primary vk-btn--full"
            disabled={submitting}
          >
            {submitting
              ? passwordRecovery
                ? "Updating password…"
                : mode === "forgot"
                  ? "Sending reset link…"
                  : mode === "login"
                    ? "Logging in…"
                    : "Creating account…"
              : passwordRecovery
                ? "Update password"
                : mode === "forgot"
                  ? "Send reset link"
                  : mode === "login"
                    ? "Log in"
                    : "Join VarsityKe"}
          </button>
        </form>

        {!passwordRecovery && savedAccounts.length > 0 && (
          <div className="vk-saved-accounts">
            <p className="vk-saved-accounts__title">Profiles on this device</p>
            {savedAccounts.map((account) => (
              <button
                key={account.key}
                type="button"
                className="vk-saved-accounts__item"
                onClick={() => {
                  setMode("login");
                  setEmail(account.email);
                  setPassword("");
                  switchAccountProfile(account.key);
                }}
              >
                <span>
                  <strong>{account.name || account.username || account.email}</strong>
                  {account.name && <small>{account.email}</small>}
                </span>
                <span>{account.key === "primary" ? "Saved" : "Switch"}</span>
              </button>
            ))}
          </div>
        )}

        {!passwordRecovery && isLiveBackend && (
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="vk-btn vk-btn--ghost vk-btn--sm"
              onClick={() =>
                switchMode(mode === "forgot" ? "login" : "forgot")
              }
            >
              {mode === "forgot" ? "Back to log in" : "Forgot password?"}
            </button>
          </div>
        )}

        <p className="vk-hint">
          Sign in with your VarsityKe student account.
        </p>
      </div>
    </div>
  );
}
