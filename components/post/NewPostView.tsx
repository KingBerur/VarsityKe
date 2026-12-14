"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { PostMedia, PostTone } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CloseIcon, PlusSquareIcon } from "@/components/ui/Icons";

const MAX_LENGTH = 140;
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

const TONES: Array<{ id: PostTone; label: string }> = [
  { id: "aurora", label: "Aurora" },
  { id: "slate", label: "Slate" },
  { id: "contrast", label: "Contrast" },
];

export function NewPostView() {
  const router = useRouter();
  const { createPost } = useStore();
  const [body, setBody] = useState("");
  const [tone, setTone] = useState<PostTone>("aurora");
  const [media, setMedia] = useState<PostMedia | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onPickFile = (file: File | undefined) => {
    if (!file) return;
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      setError("Choose an image or video file.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("That file is too large. Keep it under 20 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setMedia({
        url: String(reader.result),
        type: isVideo ? "video" : "image",
        alt: file.name,
      });
      setError(null);
    };
    reader.onerror = () => setError("Could not read that file. Try another.");
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() && !media) {
      setError("Add a photo, video, or write something to share.");
      return;
    }
    if (body.length > MAX_LENGTH) {
      setError(`Shorten your post to ${MAX_LENGTH} characters or fewer.`);
      return;
    }
    setError(null);
    createPost(body, tone, media ?? undefined);
    router.push("/");
  };

  return (
    <div>
      <header className="vk-subbar">
        <h1 className="vk-subbar__title">New post</h1>
      </header>

      <form className="vk-composer" onSubmit={handleSubmit} noValidate>
        <div
          className={cn(
            "vk-post-media",
            `vk-post-media--${tone}`,
            media && "vk-post-media--has-media"
          )}
          style={{ margin: 0 }}
          aria-label="Live post preview"
        >
          {media ? (
            <>
              {media.type === "video" ? (
                <video
                  className="vk-post-media__media"
                  src={media.url}
                  muted
                  loop
                  autoPlay
                  playsInline
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className="vk-post-media__media"
                  src={media.url}
                  alt={media.alt || "Selected media preview"}
                />
              )}
              <span className="vk-post-media__scrim" aria-hidden="true" />
            </>
          ) : null}

          <div className="vk-post-media__center">
            <p className="vk-post-media__text">
              {body.trim() || (media ? "" : "Your campus update appears here.")}
            </p>
          </div>
        </div>

        <div className="vk-field">
          <label className="vk-label" htmlFor="post-body">
            Message
          </label>
          <textarea
            id="post-body"
            className="vk-textarea"
            maxLength={MAX_LENGTH}
            placeholder="Share a thought, study group, or campus update…"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              if (error) setError(null);
            }}
          />
          <span
            className={cn(
              "vk-char-count",
              body.length >= MAX_LENGTH && "vk-char-count--limit"
            )}
          >
            {body.length} / {MAX_LENGTH}
          </span>
        </div>

        <div className="vk-field">
          <span className="vk-label">Media</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            hidden
            onChange={(e) => {
              onPickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {media ? (
            <div className="vk-composer__media">
              {media.type === "video" ? (
                <video
                  className="vk-composer__media-thumb"
                  src={media.url}
                  muted
                  playsInline
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className="vk-composer__media-thumb"
                  src={media.url}
                  alt={media.alt || "Selected media"}
                />
              )}
              <div className="vk-composer__media-info">
                <span className="vk-composer__media-name">
                  {media.alt || (media.type === "video" ? "Video" : "Photo")}
                </span>
                <button
                  type="button"
                  className="vk-composer__media-remove"
                  onClick={() => setMedia(null)}
                >
                  <CloseIcon size={14} /> Remove
                </button>
              </div>
              <button
                type="button"
                className="vk-composer__media-replace"
                onClick={() => fileInputRef.current?.click()}
              >
                Replace
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="vk-btn vk-btn--secondary vk-btn--full"
              onClick={() => fileInputRef.current?.click()}
            >
              <PlusSquareIcon size={18} />
              Add photo or video
            </button>
          )}
          <span className="vk-hint">
            Photos and videos up to 20 MB, straight from your device.
          </span>
        </div>

        <div className="vk-field">
          <span className="vk-label">Background</span>
          <div
            className="vk-tone-picker"
            role="group"
            aria-label="Post background"
          >
            {TONES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="vk-chip"
                aria-pressed={tone === id}
                onClick={() => setTone(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="vk-alert vk-alert--error" role="alert">
            {error}
          </div>
        )}

        <button type="submit" className="vk-btn vk-btn--primary vk-btn--full">
          Share
        </button>
      </form>
    </div>
  );
}