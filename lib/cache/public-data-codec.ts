// Prisma public article selections contain these Date fields. The explicit
// decoder preserves their types; arbitrary ISO-looking article text stays text.
const dateFields = new Set(["createdAt", "updatedAt", "publishedAt", "publishAt", "facebookPostedAt", "instagramPostedAt"]);
export function decodeArticleData<T>(json: string): T {
  return JSON.parse(json, (key, value: unknown) =>
    dateFields.has(key) && typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) ? new Date(value) : value
  ) as T;
}
export function nonEmptyPublicData(value: unknown): boolean {
  if (value == null) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object" && "items" in value && Array.isArray(value.items)) {
    return value.items.length > 0;
  }
  if (typeof value === "object" && "cards" in value && Array.isArray(value.cards)) {
    return value.cards.length > 0;
  }
  return typeof value === "object";
}
export function publicCacheKey(parts: string[]): string | null {
  if (parts.length === 0 || parts.length > 10 || parts.some(p => p.length > 200)) return null;
  const key = encodeURIComponent(JSON.stringify(parts));
  return key.length <= 1800 ? "https://webspacestation.pl/__wss_data_cache/v1/" + key : null;
}
