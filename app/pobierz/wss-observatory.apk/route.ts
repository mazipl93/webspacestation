import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";
const filename = "WSS-Observatory-3.0-alpha.18.apk";
const prefix = "/downloads/observatory/3.0-alpha.18/";
const parts = [
  { path: prefix + "part-01.bin", size: 25165824 },
  { path: prefix + "part-02.bin", size: 23205648 },
];
const size = 48371472;
const headers = {
  "Content-Type": "application/vnd.android.package-archive",
  "Content-Disposition": 'attachment; filename="' + filename + '"',
  "Content-Length": String(size),
  "Cache-Control": "public, max-age=3600",
  "X-Content-Type-Options": "nosniff",
};

async function download(request: Request, head: boolean): Promise<Response> {
  const unavailable = () => new Response("Instalator jest chwilowo niedostępny.", {
    status: 503,
    headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
  let responses: Response[] = [];
  try {
    const { env } = getCloudflareContext();
    const assets = (env as unknown as { ASSETS?: { fetch(request: Request): Promise<Response> } }).ASSETS;
    if (!assets) return unavailable();
    responses = await Promise.all(parts.map(part => assets.fetch(
      new Request(new URL(part.path, request.url), { method: head ? "HEAD" : "GET" })
    )));
    if (responses.some((response, i) => !response.ok ||
      Number(response.headers.get("content-length")) !== parts[i].size ||
      (!head && !response.body))) {
      await Promise.allSettled(responses.map(r => r.body?.cancel()));
      return unavailable();
    }
  } catch {
    return unavailable();
  }
  if (head) return new Response(null, { headers });
  // Stream the original signed bytes in order, without re-encoding or buffering
  // the complete APK in JavaScript. No R2, KV, database, or external host.
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const pump = async () => {
    try {
      for (const response of responses) {
        await response.body!.pipeTo(stream.writable, { preventClose: true });
      }
      await stream.writable.close();
    } catch (error) {
      await Promise.allSettled(responses.map(r => r.body?.cancel()));
      await stream.writable.abort(error).catch(() => undefined);
    }
  };
  void pump();
  return new Response(stream.readable, { headers });
}

export function GET(request: Request) { return download(request, false); }
export function HEAD(request: Request) { return download(request, true); }
