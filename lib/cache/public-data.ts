import { readPublicOnceMore } from "./public-read";
import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { nonEmptyPublicData, publicCacheKey } from "./public-data-codec";

export function workerContext() {
  try { return getCloudflareContext(); } catch { return undefined; }
}

type Options<T> = {
  decode?: (json: string) => T;
  shouldStore?: (value: T) => boolean;
};

/**
 * Bounded regional cache of PUBLIC database read results only.
 * Never pass a session, CMS query, draft, user data or a mutation here.
 * Separate named cache and explicit release namespace; no public cache route.
 * Cache failures are non-fatal. The database remains the source of truth.
 */
export async function publicData<T>(
  parts: string[],
  ttl: number,
  read: () => Promise<T>,
  options: Options<T> = {},
): Promise<T> {
  const context = workerContext();
  const namespace = (context?.env as { WSS_CF_CACHE_NAMESPACE?: string } | undefined)?.WSS_CF_CACHE_NAMESPACE;
  const key = publicCacheKey(parts);
  if (!context?.ctx || !namespace || !/^[a-z0-9-]{1,48}$/.test(namespace) || !key) return read();
  let cache: Cache | undefined;
  try {
    cache = await caches.open("wss-public-data-" + namespace);
    const hit = await cache.match(key);
    if (hit) {
      const json = await hit.text();
      return options.decode ? options.decode(json) : JSON.parse(json) as T;
    }
  } catch { /* Treat unavailable or malformed cache entries as misses. */ }

  const result = await readPublicOnceMore(read);
  try {
    if (cache && (options.shouldStore ?? nonEmptyPublicData)(result)) {
      const json = JSON.stringify(result);
      if (json && json.length <= 512 * 1024) {
        const response = new Response(json, {
          headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${Math.max(1, Math.min(300, ttl))}` },
        });
        context.ctx.waitUntil(cache.put(key, response).catch(() => {}));
      }
    }
  } catch { /* Cache storage must not break a successful DB read. */ }
  return result;
}
