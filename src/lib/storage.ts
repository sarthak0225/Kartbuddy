import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { PhotoCaptureMethod } from "@/db/schema";

const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "shelf-photos";

const extensionByType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Vercel caps serverless request bodies at ~4.5 MB, so keep some headroom.
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export type ShelfPhotoMeta = {
  storeId: string;
  staffId: string;
  captureSession: string;
  capturedAt: Date;
  method: PhotoCaptureMethod;
};

let client: ReturnType<typeof createClient> | null = null;

function supabase() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

function hasImageSignature(bytes: Uint8Array, type: string) {
  if (type === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (type === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (type === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

export async function uploadShelfPhoto(
  file: File,
  meta: ShelfPhotoMeta,
): Promise<string | null> {
  const extension = extensionByType[file.type];
  if (!extension || file.size <= 0 || file.size > MAX_PHOTO_BYTES) return null;

  const bytes = Buffer.from(await file.arrayBuffer());
  const signature = bytes.subarray(0, 12);
  if (!hasImageSignature(signature, file.type)) return null;

  const supabaseClient = supabase();
  if (!supabaseClient) {
    console.warn(
      "Shelf photo skipped: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured.",
    );
    return null;
  }

  // Pending objects are namespaced by store, staff and capture session so the
  // review trail is visible in storage as well as in the database.
  const filename = `pending/${meta.storeId}/${meta.staffId}/${meta.captureSession}/${meta.capturedAt.getTime()}-${crypto.randomUUID()}.${extension}`;
  const { error } = await supabaseClient.storage
    .from(bucket)
    .upload(filename, bytes, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    console.error("Shelf photo upload failed:", error.message);
    return null;
  }

  const { data } = supabaseClient.storage.from(bucket).getPublicUrl(filename);
  return data.publicUrl;
}

export function storagePublicUrl(filename: string): string | null {
  const supabaseClient = supabase();
  if (!supabaseClient) return null;
  return supabaseClient.storage.from(bucket).getPublicUrl(filename).data
    .publicUrl;
}
