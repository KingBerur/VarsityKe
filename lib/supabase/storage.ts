import type { SupabaseClient } from "@supabase/supabase-js";

export type MediaBucket =
  | "avatars"
  | "covers"
  | "post-media"
  | "chat-attachments";

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } {
  const [header, base64] = dataUrl.split(",");
  const mimeMatch = header?.match(/data:([^;]+);/i);
  const mime = mimeMatch?.[1] ?? "image/jpeg";
  const ext = mime.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "bin";

  const binary = atob(base64 ?? "");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mime }), ext };
}

/**
 * Uploads either a data URL or File to a user-scoped folder in Supabase Storage
 * (`<userId>/<timestamp>-<slug>`) and returns its public URL.
 */
export async function uploadMediaAsset(
  supabase: SupabaseClient,
  bucket: MediaBucket,
  userId: string,
  source: string | File,
  preferredName?: string
): Promise<string> {
  let payload: Blob;
  let ext = "jpg";

  if (typeof source === "string") {
    if (!source.startsWith("data:")) {
      return source;
    }
    const parsed = dataUrlToBlob(source);
    payload = parsed.blob;
    ext = parsed.ext;
  } else {
    payload = source;
    const fromName = source.name.split(".").pop()?.toLowerCase();
    if (fromName) ext = fromName.replace(/[^a-z0-9]/g, "") || "bin";
  }

  const safeBase = (preferredName ?? "asset")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .slice(0, 32);
  const path = `${userId}/${Date.now()}-${safeBase}.${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, payload, { upsert: true });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

