import "server-only";
import { AwsClient } from "aws4fetch";

export function getR2MediaStorage() {
  const {
    R2_ACCOUNT_ID: accountId, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_MEDIA_BUCKET: bucket, R2_PUBLIC_BASE_URL: baseUrl,
  } = process.env;
  if (!accountId || !/^[a-f0-9]{32}$/i.test(accountId) || !accessKeyId || !secretAccessKey ||
      !bucket || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket) || !baseUrl) return null;
  let publicBase: URL;
  try { publicBase = new URL(baseUrl); } catch { return null; }
  if (publicBase.protocol !== "https:" || publicBase.username || publicBase.password || publicBase.search || publicBase.hash) return null;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto", retries: 1 });
  const objectUrl = (key: string) => `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`;
  return {
    publicUrl: (key: string) => `${publicBase.href.replace(/\/$/, "")}/${key}`,
    async upload(key: string, buffer: Uint8Array<ArrayBuffer>, contentType: string) {
      const result = await client.fetch(objectUrl(key), {
        method: "PUT", body: buffer,
        headers: { "content-type": contentType, "cache-control": "public, max-age=31536000, immutable" },
        signal: AbortSignal.timeout(15000),
      });
      if (!result.ok) throw new Error(`R2 responded with ${result.status}`);
    },
    async remove(key: string) {
      const result = await client.fetch(objectUrl(key), { method: "DELETE", signal: AbortSignal.timeout(5000) });
      if (!result.ok) throw new Error(`R2 returned ${result.status} during rollback`);
    },
  };
}

export function parseMediaMetadata(input: {
  caption?: unknown; credit?: unknown; license?: unknown; sourceUrl?: unknown;
}) {
  const parseText = (value: unknown, limit: number) => {
    if (value == null) return null;
    if (typeof value !== "string" || value.trim().length > limit) throw new Error(`Pole może mieć maksymalnie ${limit} znaków.`);
    return value.trim() || null;
  };
  const rawUrl = parseText(input.sourceUrl, 2000);
  let sourceUrl: string | null = null;
  if (rawUrl) {
    let source: URL;
    try { source = new URL(rawUrl); } catch { throw new Error("Podaj poprawny adres źródła HTTPS."); }
    if (source.protocol !== "https:" || source.username || source.password) throw new Error("Podaj poprawny adres źródła HTTPS.");
    sourceUrl = source.href;
  }
  return { caption: parseText(input.caption, 1000), credit: parseText(input.credit, 240), license: parseText(input.license, 150), sourceUrl };
}
