/** Canonical site origin for RSS links, sitemap, and Open Graph. */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  return "https://webspacestation.pl";
}
