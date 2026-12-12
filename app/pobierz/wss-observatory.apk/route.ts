export const dynamic = "force-dynamic";

const tag = "observatory-3.0-alpha.18";
const filename = "WSS-Observatory-3.0-alpha.18.apk";
const url = "https://github.com/mazipl93/webspacestation/releases/download/" + tag + "/" + filename;
const api = "https://api.github.com/repos/mazipl93/webspacestation/releases/tags/" + tag;
const size = 48371472;
const digest = "sha256:414c2f9026a325a23c603ed087107cd31768bc124929d2e012095d3e7a04a23d";

export async function HEAD() {
  try {
    const response = await fetch(api, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "WSS-Observatory" },
      cf: { cacheEverything: true, cacheTtl: 60 },
    } as RequestInit);
    if (response.ok) {
      const release = await response.json() as { draft?: boolean; assets?: Array<{ name: string; size: number; state: string; digest?: string; browser_download_url: string }> };
      if (!release.draft && release.assets?.some(a => a.name === filename && a.size === size && a.state === "uploaded" && a.browser_download_url === url && a.digest === digest)) {
        return new Response(null, { headers: {
          "Content-Type": "application/vnd.android.package-archive",
          "Content-Length": String(size),
          "Cache-Control": "no-store",
        } });
      }
    }
  } catch { /* unpublished or temporarily unavailable */ }
  return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
}

export function GET() {
  // Temporary public alpha distribution: the WSS address redirects directly
  // to the original APK on GitHub Releases. No R2, split files or paid service.
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store" } });
}
