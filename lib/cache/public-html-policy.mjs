// Experimental, not imported by production. No credentials or external I/O.
// Exact anonymous HTML routes only; require explicit origin opt-in.
const origin = "https://webspacestation.pl";
const slug = "[a-z0-9]+(?:-[a-z0-9]+)*";
const detail = new RegExp("^/(?:aktualnosci/"+slug+"|atlas/"+slug+"/"+slug+")$");
export const CACHE_TTL_SECONDS = 60;
export function publicHtmlKey(request, version) {
  if (!/^[a-z0-9-]{1,48}$/.test(version ?? "")) return null;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== origin || url.search ||
      url.pathname.length > 300 || !detail.test(url.pathname)) return null;
  const h = request.headers;
  if (!/\btext\/html\b/i.test(h.get("accept") ?? "")) return null;
  for (const name of ["cookie","authorization","range","rsc","next-router-state-tree",
    "next-router-prefetch","next-router-segment-prefetch","next-url","x-middleware-prefetch",
    "x-nextjs-data","if-none-match","if-modified-since","pragma","cache-control",
    "x-http-method-override","x-forwarded-host","x-original-url","x-rewrite-url"]) {
    if (h.has(name)) return null;
  }
  // Distinct bounded key from the existing public-data cache.
  return origin+"/__wss_html_cache/"+version+url.pathname;
}
export function isOptedInPublicHtml(response) {
  const h = response.headers;
  if (response.status !== 200 || h.get("x-wss-public-html") !== "1" ||
      !/^text\/html(?:;|$)/i.test(h.get("content-type") ?? "")) return false;
  if (h.has("set-cookie") || h.has("location") ||
      /\b(?:noindex|nofollow)\b/i.test(h.get("x-robots-tag") ?? "") ||
      /(?:private|no-store|no-cache)/i.test(h.get("cache-control") ?? "")) return false;
  // Until route output parity is verified, any varying response bypasses cache.
  if (h.has("vary")) return false;
  if (h.has("content-security-policy") && /nonce-/i.test(h.get("content-security-policy"))) return false;
  return true;
}
