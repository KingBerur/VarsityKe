"use client";

import { useMemo, useState } from "react";
import { COURSE_SUGGESTIONS, INSTITUTIONS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { STUDY_YEARS, type StudyYear } from "@/lib/types";
import { Wordmark } from "@/components/ui/Wordmark";

const TOTAL_STEPS = 4;

export function OnboardingView() {
  const { completeOnboarding, logout } = useStore();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [institution, setInstitution] = useState("");
  const [course, setCourse] = useState("");
  const [year, setYear] = useState<StudyYear | "">("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredCourses = useMemo(() => {
    const q = course.trim().toLowerCase();
    if (!q) return COURSE_SUGGESTIONS;
    const matches = COURSE_SUGGESTIONS.filter((c) =>
      c.toLowerCase().includes(q)
    );
    return matches.length > 0 ? matches : COURSE_SUGGESTIONS;
  }, [course]);

  const validateStep = (): string | null => {
    if (step === 1) {
      const words = name.trim().split(/\s+/).filter(Boolean);
      if (words.length < 2) {
        return "Enter your full name using at least two words, such as Wanjiru Kamau.";
      }
      const parsedAge = Number(age);
      if (!Number.isInteger(parsedAge) || parsedAge < 16 || parsedAge > 60) {
        return "Enter a whole-number age between 16 and 60.";
      }
    }
    if (step === 2 && !institution) {
      return "Choose your university or college from the chips above.";
    }
    if (step === 3 && course.trim().length < 2) {
      return "Enter your course name or tap a suggestion below.";
    }
    if (step === 4 && !year) {
      return "Select your year of study to continue.";
    }
    return null;
  };

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (step < TOTAL_STEPS) {
      setStep((s) => s + 1);
      return;
    }
    setSubmitting(true);
    try {
      const saveErr = await completeOnboarding({
        name: name.trim(),
        age: Number(age),
        institution,
        course: course.trim(),
        year: year as StudyYear,
      });
      if (saveErr) {
        setError(saveErr);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const pct = (step / TOTAL_STEPS) * 100;

  return (
    <div className="vk-auth-page">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Wordmark />
        <button
          type="button"
          className="vk-btn vk-btn--ghost vk-btn--sm"
          onClick={logout}
        >
          Log out
        </button>
      </div>

      <div className="vk-progress">
        <div className="vk-progress__meta">
          <span>
            Step {step} of {TOTAL_STEPS}
          </span>
          <span>{Math.round(pct)}%</span>
        </div>
        <div
          className="vk-progress__track"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
        >
          <div className="vk-progress__fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <form className="vk-card" onSubmit={handleContinue} noValidate>
        {step === 1 && (
          <>
            <h2>Tell us who you are</h2>
            <div className="vk-field">
              <label className="vk-label" htmlFor="ob-name">
                Full name
              </label>
              <input
                id="ob-name"
                type="text"
                className="vk-input"
                placeholder="Wanjiru Kamau"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="vk-field">
              <label className="vk-label" htmlFor="ob-age">
                Age
              </label>
              <input
                id="ob-age"
                type="number"
                min={16}
                max={60}
                className="vk-input"
                placeholder="20"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Where do you study?</h2>
            <p className="vk-hint">
              We use your campus to match you with classmates and nearby
              students.
            </p>
            <div
              className="vk-chip-wrap"
              role="group"
              aria-label="Choose institution"
            >
              {INSTITUTIONS.map((inst) => (
                <button
                  key={inst}
                  type="button"
                  className="vk-chip"
                  aria-pressed={institution === inst}
                  onClick={() => setInstitution(inst)}
                >
                  {inst}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2>What’s your course?</h2>
            <div className="vk-field">
              <label className="vk-label" htmlFor="ob-course">
                Course
              </label>
              <input
                id="ob-course"
                type="text"
                className="vk-input"
                placeholder="e.g. Computer Science"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              />
            </div>
            <div
              className="vk-chip-wrap"
              role="group"
              aria-label="Course suggestions"
            >
              {filteredCourses.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="vk-chip"
                  aria-pressed={
                    course.trim().toLowerCase() === suggestion.toLowerCase()
                  }
                  onClick={() => setCourse(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2>Which year are you in?</h2>
            <div
              className="vk-chip-wrap"
              role="group"
              aria-label="Year of study"
            >
              {STUDY_YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  className="vk-chip"
                  aria-pressed={year === y}
                  onClick={() => setYear(y)}
                >
                  {y}
                </button>
              ))}
            </div>
          </>
        )}

        {error && (
          <div className="vk-alert vk-alert--error" role="alert">
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
          {step > 1 && (
            <button
              type="button"
              className="vk-btn vk-btn--secondary"
              onClick={() => {
                setError(null);
                setStep((s) => s - 1);
              }}
            >
              Back
            </button>
          )}
          <button
            type="submit"
            className="vk-btn vk-btn--primary"
            style={{ flex: 1 }}
            disabled={submitting}
          >
            {step < TOTAL_STEPS
              ? "Continue"
              : submitting
                ? "Finishing setup…"
                : "Join VarsityKe"}
          </button>
        </div>
      </form>
    </div>
  );
}

