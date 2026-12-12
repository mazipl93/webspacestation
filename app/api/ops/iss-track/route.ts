import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { cachedIssTrack, cachedIssTrack2D } from "@/lib/ops/iss-track-cache";
import { loadIssElements } from "@/lib/ops/iss-orbit";
import { ISS_ELEMENTS_PATH } from "@/lib/ops/iss-elements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function edgeCacheContext() {
  try {
    const { ctx } = getCloudflareContext();
    const cache = (globalThis.caches as CacheStorage & { default?: Cache } | undefined)?.default;
    return cache ? { cache, ctx } : null;
  } catch {
    return null;
  }
}

async function serveElements(request: Request) {
  const edge = edgeCacheContext();
  const key = new Request(new URL(ISS_ELEMENTS_PATH, request.url));
  const cached = await edge?.cache.match(key).catch(() => undefined);
  if (cached) return cached;

  const elements = await loadIssElements();
  if (!elements) throw new Error("Missing ISS elements");
  const response = NextResponse.json(elements, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=1800" },
  });
  if (edge) edge.ctx.waitUntil(edge.cache.put(key, response.clone()).catch(() => {}));
  return response;
}

export async function GET(request: Request) {
  try {
    const view = new URL(request.url).searchParams.get("view");
    if (view === "tle") return await serveElements(request);
    const track = await (view === "2d" ? cachedIssTrack2D() : cachedIssTrack());
    return NextResponse.json(track, {
      headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" },
    });
  } catch {
    return NextResponse.json({ error: "unavailable" }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
