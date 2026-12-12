import "server-only";

import { createClient } from "@supabase/supabase-js";

const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "shelf-photos";

const extensionByType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Vercel caps serverless request bodies at ~4.5 MB, so keep some headroom.
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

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

export async function uploadShelfPhoto(file: File): Promise<string | null> {
  const extension = extensionByType[file.type];
  if (!extension || file.size > MAX_PHOTO_BYTES) return null;

  const supabaseClient = supabase();
  if (!supabaseClient) {
    console.warn(
      "Shelf photo skipped: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured.",
    );
    return null;
  }

  const filename = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const { error } = await supabaseClient.storage
    .from(bucket)
    .upload(filename, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      cacheControl: "31536000",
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
