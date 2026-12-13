import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Public, anonymous XML only. Not a general HTML or authenticated response cache. */
export async function publicSitemap(
  request: Request,
  ttl: number,
  build: () => Promise<string>,
): Promise<Response> {
  const edge = (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default;
  // Sitemap content is independent of query parameters. Separate host/path keys.
  const key = new URL(request.url);
  key.search = "";
  key.hash = "";
  try {
    const hit = await edge?.match(key.toString()).catch(() => undefined);
    if (hit) return hit;
    const body = await build();
    const response = new Response(body, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": `public, max-age=0, s-maxage=${ttl}`,
      },
    });
    if (edge) {
      // Only a successful, complete origin result is stored. Local edge cache
      // eviction/failure is non-fatal and cannot turn an origin error into HTTP 200.
      try {
        getCloudflareContext().ctx.waitUntil(edge.put(key.toString(), response.clone()).catch(() => {}));
      } catch { /* Node/local preview has no Worker context. */ }
    }
    return response;
  } catch (error) {
    console.error("[public sitemap]", error);
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "120" },
    });
  }
}
