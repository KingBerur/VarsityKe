"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, readImageFile } from "@/lib/utils";
import { COURSE_SUGGESTIONS, INSTITUTIONS } from "@/lib/data";
import { useCommunities } from "@/lib/communities/store";
import {
  CATEGORY_LABELS,
  COVER_PRESETS,
  type CommunityCategory,
  type CommunityType,
  type CommunityVisibility,
} from "@/lib/communities/types";
import { BackIcon, CloseIcon } from "@/components/ui/Icons";
import { PlusIcon } from "./icons";
import { CommunityCover } from "./CommunityCover";

const CATEGORY_OPTIONS: CommunityCategory[] = [
  "institution",
  "course",
  "technology",
  "entrepreneurship",
  "business",
  "science",
  "sports",
  "creative-arts",
  "entertainment",
  "student-life",
];

function typeForCategory(category: CommunityCategory): CommunityType {
  if (category === "institution") return "institution";
  if (category === "course") return "course";
  return "interest";
}

export function CommunityCreate() {
  const router = useRouter();
  const { createCommunity } = useCommunities();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CommunityCategory>("technology");
  const [institution, setInstitution] = useState("");
  const [course, setCourse] = useState("");
  const [cover, setCover] = useState<string>(COVER_PRESETS[0].id);
  const [visibility, setVisibility] =
    useState<CommunityVisibility>("public");
  const [rules, setRules] = useState<string[]>([
    "Be respectful to all members.",
    "Keep posts relevant to the community.",
  ]);
  const [error, setError] = useState<string | null>(null);

  const type = typeForCategory(category);
  const showInstitution = category === "institution" || category === "course";
  const showCourse = category === "course";

  const updateRule = (index: number, value: string) => {
    setRules((prev) => prev.map((r, i) => (i === index ? value : r)));
  };

  const addRule = () => setRules((prev) => [...prev, ""]);
  const removeRule = (index: number) =>
    setRules((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setError("Cover image is too large (max 20 MB).");
      return;
    }
    try {
      const url = await readImageFile(file, 1280);
      setCover(url);
      setError(null);
    } catch {
      setError("Could not read that image.");
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Give your community a name.");
      return;
    }
    if (!description.trim()) {
      setError("Add a short description.");
      return;
    }
    if (showInstitution && !institution.trim()) {
      setError("Choose an institution for this community.");
      return;
    }
    if (showCourse && !course.trim()) {
      setError("Add the course this community is for.");
      return;
    }
    const id = createCommunity({
      name,
      description,
      category,
      type,
      ...(showInstitution ? { institution: institution.trim() } : {}),
      ...(showCourse ? { course: course.trim() } : {}),
      cover,
      visibility,
      rules,
    });
    router.push(`/community?id=${encodeURIComponent(id)}`);
  };

  return (
    <div className="vk-comm-create">
      <header className="vk-comm-create__header">
        <Link href="/communities" className="vk-icon-btn" aria-label="Back">
          <BackIcon />
        </Link>
        <div className="vk-comm-create__header-text">
          <h1 className="vk-comm-create__title">Create a community</h1>
          <p className="vk-comm-create__sub">
            Bring students together around what matters.
          </p>
        </div>
      </header>

      <form className="vk-comm-create__form" onSubmit={submit}>
        <div className="vk-comm-create__cover">
          <CommunityCover cover={cover} className="vk-comm-create__cover-preview">
            <span className="vk-comm-create__cover-label">Cover preview</span>
          </CommunityCover>
          <div className="vk-comm-create__cover-swatches">
            {COVER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-label={`${preset.label} cover`}
                aria-pressed={cover === preset.id}
                className={cn(
                  "vk-cover-swatch",
                  `vk-cover--${preset.id}`,
                  cover === preset.id && "is-active"
                )}
                onClick={() => setCover(preset.id)}
              />
            ))}
            <label className="vk-btn vk-btn--secondary vk-btn--sm vk-comm-create__upload">
              Upload
              <input
                type="file"
                accept="image/*"
                className="vk-visually-hidden"
                onChange={(e) => {
                  void handleCoverUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="comm-name">
            Community name
          </label>
          <input
            id="comm-name"
            type="text"
            className="vk-input"
            placeholder="e.g. Computer Science Students Kenya"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="comm-desc">
            Description
          </label>
          <textarea
            id="comm-desc"
            className="vk-textarea"
            placeholder="What is this community about?"
            value={description}
            maxLength={240}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="comm-category">
            Category
          </label>
          <select
            id="comm-category"
            className="vk-input"
            value={category}
            onChange={(e) => setCategory(e.target.value as CommunityCategory)}
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        {showInstitution && (
          <div className="vk-field">
            <label className="vk-label" htmlFor="comm-institution">
              Institution association
            </label>
            <input
              id="comm-institution"
              type="text"
              list="comm-institutions"
              className="vk-input"
              placeholder="e.g. University of Nairobi"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            />
            <datalist id="comm-institutions">
              {INSTITUTIONS.map((inst) => (
                <option key={inst} value={inst} />
              ))}
            </datalist>
          </div>
        )}

        {showCourse && (
          <div className="vk-field">
            <label className="vk-label" htmlFor="comm-course">
              Course
            </label>
            <input
              id="comm-course"
              type="text"
              list="comm-courses"
              className="vk-input"
              placeholder="e.g. Computer Science"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
            />
            <datalist id="comm-courses">
              {COURSE_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        )}

        <div className="vk-field">
          <span className="vk-label">Visibility</span>
          <div className="vk-comm-visibility">
            <button
              type="button"
              className={cn(
                "vk-comm-visibility__option",
                visibility === "public" && "is-active"
              )}
              aria-pressed={visibility === "public"}
              onClick={() => setVisibility("public")}
            >
              <span className="vk-comm-visibility__title">Public</span>
              <span className="vk-comm-visibility__sub">Anyone can join instantly</span>
            </button>
            <button
              type="button"
              className={cn(
                "vk-comm-visibility__option",
                visibility === "restricted" && "is-active"
              )}
              aria-pressed={visibility === "restricted"}
              onClick={() => setVisibility("restricted")}
            >
              <span className="vk-comm-visibility__title">Restricted</span>
              <span className="vk-comm-visibility__sub">Admins approve join requests</span>
            </button>
          </div>
        </div>

        <div className="vk-field">
          <span className="vk-label">Community rules</span>
          <div className="vk-comm-rules-edit">
            {rules.map((rule, index) => (
              <div key={index} className="vk-comm-rules-edit__row">
                <input
                  type="text"
                  className="vk-input"
                  placeholder={`Rule ${index + 1}`}
                  value={rule}
                  onChange={(e) => updateRule(index, e.target.value)}
                />
                <button
                  type="button"
                  className="vk-icon-btn"
                  aria-label="Remove rule"
                  onClick={() => removeRule(index)}
                  disabled={rules.length <= 1}
                >
                  <CloseIcon size={18} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="vk-btn vk-btn--ghost vk-btn--sm"
              onClick={addRule}
            >
              <PlusIcon size={16} /> Add rule
            </button>
          </div>
        </div>

        {error && <p className="vk-alert vk-alert--error">{error}</p>}

        <button
          type="submit"
          className="vk-btn vk-btn--primary vk-btn--full vk-comm-create__submit"
        >
          Create community
        </button>
      </form>
    </div>
  );
}
