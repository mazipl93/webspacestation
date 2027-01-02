import { getOgPageById } from "@/lib/seo/page-og-registry";
import { getSiteUrl } from "@/lib/site-url";

// Existing links shared before the switch to static cards.
export async function GET(_request: Request, context: {params: Promise<{pageId: string}>}) {
  const { pageId } = await context.params;
  const entry = getOgPageById(pageId);
  if (!entry || entry.id !== pageId) return new Response("Not found", {status: 404});
  return Response.redirect(new URL("/social/" + entry.id + ".jpg", getSiteUrl()), 307);
}
