"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COURSE_SUGGESTIONS, INSTITUTIONS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { STUDY_YEARS, type StudyYear } from "@/lib/types";
import { cn, readImageFile } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { BackIcon, CameraIcon } from "@/components/ui/Icons";

export function EditProfileView() {
  const router = useRouter();
  const { currentUser, updateProfile } = useStore();

  const [name, setName] = useState(currentUser.name);
  const [age, setAge] = useState(String(currentUser.age));
  const [bio, setBio] = useState(currentUser.bio ?? "");
  const [institution, setInstitution] = useState(currentUser.institution);
  const [course, setCourse] = useState(currentUser.course);
  const [year, setYear] = useState<StudyYear>(currentUser.year);
  const [avatarImage, setAvatarImage] = useState<string | undefined>(
    currentUser.avatarImage
  );
  const [coverImage, setCoverImage] = useState<string | undefined>(
    currentUser.coverImage
  );
  const [error, setError] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const filteredCourses = useMemo(() => {
    const q = course.trim().toLowerCase();
    if (!q) return COURSE_SUGGESTIONS;
    const matches = COURSE_SUGGESTIONS.filter((c) =>
      c.toLowerCase().includes(q)
    );
    return matches.length > 0 ? matches : COURSE_SUGGESTIONS;
  }, [course]);

  const handlePickAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const url = await readImageFile(file, 480);
      setAvatarImage(url);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read image.");
    }
  };

  const handlePickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const url = await readImageFile(file, 960);
      setCoverImage(url);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read image.");
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length < 2) {
      setError("Enter your full name using at least two words.");
      return;
    }
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 16 || parsedAge > 60) {
      setError("Enter a whole-number age between 16 and 60.");
      return;
    }
    if (!institution) {
      setError("Choose your institution.");
      return;
    }
    if (course.trim().length < 2) {
      setError("Enter your course name or pick a suggestion.");
      return;
    }
    setError(null);
    updateProfile({
      name: name.trim(),
      age: parsedAge,
      bio: bio.trim().slice(0, 160),
      institution,
      course: course.trim(),
      year,
      avatarImage,
      coverImage,
    });
    router.push("/profile");
  };

  return (
    <div>
      <header className="vk-subbar" style={{ justifyContent: "flex-start" }}>
        <Link
          href="/profile"
          className="vk-icon-btn"
          aria-label="Back to profile"
        >
          <BackIcon />
        </Link>
        <h1 className="vk-subbar__title">Edit profile</h1>
      </header>

      <form className="vk-composer" onSubmit={handleSave} noValidate>
        {error && (
          <div className="vk-alert vk-alert--error" role="alert">
            {error}
          </div>
        )}

        <div className="vk-field">
          <span className="vk-label">Profile picture</span>
          <div className="vk-photo-edit-row">
            <Avatar
              name={name || currentUser.name}
              size={64}
              variant="gradient"
              src={avatarImage}
            />
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handlePickAvatar}
            />
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="vk-btn vk-btn--secondary vk-btn--sm"
                onClick={() => avatarInputRef.current?.click()}
              >
                <CameraIcon size={15} />
                {avatarImage ? "Change photo" : "Upload photo"}
              </button>
              {avatarImage && (
                <button
                  type="button"
                  className="vk-btn vk-btn--ghost vk-btn--sm"
                  onClick={() => setAvatarImage(undefined)}
                >
                  Use initials
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="vk-field">
          <span className="vk-label">Name section background</span>
          <div
            className={cn("vk-cover-preview", coverImage && "has-cover")}
            style={
              coverImage
                ? { backgroundImage: `url(${coverImage})` }
                : undefined
            }
          >
            <span className="vk-cover-preview__label">
              {coverImage ? "Custom background active" : "Default card surface"}
            </span>
          </div>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePickCover}
          />
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="vk-btn vk-btn--secondary vk-btn--sm"
              onClick={() => coverInputRef.current?.click()}
            >
              <CameraIcon size={15} />
              {coverImage ? "Change background" : "Upload background"}
            </button>
            {coverImage && (
              <button
                type="button"
                className="vk-btn vk-btn--ghost vk-btn--sm"
                onClick={() => setCoverImage(undefined)}
              >
                Remove background
              </button>
            )}
          </div>
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="edit-name">
            Full name
          </label>
          <input
            id="edit-name"
            type="text"
            className="vk-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="edit-age">
            Age
          </label>
          <input
            id="edit-age"
            type="number"
            min={16}
            max={60}
            className="vk-input"
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="edit-bio">
            Bio
          </label>
          <textarea
            id="edit-bio"
            className="vk-textarea"
            maxLength={160}
            placeholder="Tell students what you’re studying or building…"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <span className="vk-char-count">{bio.length} / 160</span>
        </div>

        <div className="vk-field">
          <span className="vk-label">Institution</span>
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
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="edit-course">
            Course
          </label>
          <input
            id="edit-course"
            type="text"
            className="vk-input"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          />
          <div
            className="vk-chip-wrap"
            role="group"
            aria-label="Course suggestions"
            style={{ marginTop: "6px" }}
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
        </div>

        <div className="vk-field">
          <span className="vk-label">Year of study</span>
          <div className="vk-chip-wrap" role="group" aria-label="Year of study">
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
        </div>

        <button type="submit" className="vk-btn vk-btn--primary vk-btn--full">
          Save changes
        </button>
      </form>
    </div>
  );
}
