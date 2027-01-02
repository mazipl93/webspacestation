import { getCloudflareContext } from "@opennextjs/cloudflare";
function workerContext(){try{return getCloudflareContext()}catch{return undefined}}
import { readStoredCore } from "@/lib/ops/snapshot-store";
import { fetchLaunchSchedule } from "@/lib/ops/launch-library";

export const dynamic = "force-dynamic";

// One public schedule per region. Never include request headers or query strings.
export async function GET() {
  const ctx = workerContext()?.ctx;
  const cache = ctx ? await caches.open("wss-launches-v2").catch(() => undefined) : undefined;
  const key = "https://webspacestation.pl/__wss_data_cache/launches/v2";
  const hit = await cache?.match(key).catch(() => undefined);
  if (hit) return hit;
  let result: Response;
  try {
    const { upcoming, recent } = await fetchLaunchSchedule(16, 4);
    if (!upcoming.length) throw new Error("Missing schedule");
    result = Response.json({ upcoming, recent, fetchedAt: new Date().toISOString() }, {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=1800" }
    });
  } catch {
    const saved = await readStoredCore().catch(() => null);
    const age = saved ? Date.now() - Date.parse(saved.fetchedAt) : NaN;
    const upcoming = saved?.launches.filter(launch => Date.parse(launch.net) > Date.now()) ?? [];
    if (saved && age >= 0 && age < 12*3600000 && upcoming.length) {
      result = Response.json({ upcoming, recent: saved.recentLaunches, fetchedAt: saved.fetchedAt, saved: true }, {
        headers: { "Cache-Control": "public, max-age=30, s-maxage=300" }
      });
    } else {
    // Short negative cache protects the upstream quota, including on HTTP 429.
    result = Response.json({ unavailable: true }, {
      headers: { "Cache-Control": "public, max-age=30, s-maxage=300" }
    });
    }
  }
  if (cache && ctx) ctx.waitUntil(cache.put(key, result.clone()).catch(() => {}));
  return result;
}
