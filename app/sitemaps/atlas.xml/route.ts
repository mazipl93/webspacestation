import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";
import { renderUrlsetXml } from "@/lib/seo/sitemap-builders";
import { publicSitemap } from "@/lib/seo/public-sitemap-cache";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return publicSitemap(request, 300, async () => {
    // Metadata only; no full revision content, no drafts.
    const entries = await prisma.atlasEntry.findMany({
      where: { publishedRevisionId: { not: null } },
      orderBy: { slug: "asc" },
      take: 50001,
      select: { slug: true, category: true, publishedRevision: { select: { createdAt: true } } },
    });
    if (entries.length > 50000) throw Error("Atlas sitemap requires sharding above 50,000 entries.");
    const base = getSiteUrl().replace(/\/$/, "");
    return renderUrlsetXml(entries.flatMap(e => e.publishedRevision ? [{
      url: base + "/atlas/" + encodeURIComponent(e.category) + "/" + encodeURIComponent(e.slug),
      lastModified: e.publishedRevision.createdAt,
    }] : []));
  });
}
