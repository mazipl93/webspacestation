import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getR2MediaStorage } from "./r2";

export type MediaStorage = {
  publicUrl(key: string): string;
  upload(key: string, buffer: Uint8Array<ArrayBuffer>, contentType: string): Promise<void>;
  remove(key: string): Promise<void>;
};

/** Explicit selection: never silently switch a failed upload to another provider. */
export function getMediaStorage(): MediaStorage | null {
  const provider = process.env.WSS_MEDIA_PROVIDER ?? "r2";
  if (provider === "r2") return getR2MediaStorage();
  if (provider !== "supabase") return null;
  const client = createAdminClient();
  if (!client) return null;
  const bucket = client.storage.from("article-covers");
  return {
    publicUrl: key => bucket.getPublicUrl(key).data.publicUrl,
    async upload(key, buffer, contentType) {
      const { error } = await bucket.upload(key, buffer, {
        contentType, cacheControl: "31536000", upsert: false,
      });
      if (error) throw error;
    },
    async remove(key) {
      const { error } = await bucket.remove([key]);
      if (error) throw error;
    },
  };
}
