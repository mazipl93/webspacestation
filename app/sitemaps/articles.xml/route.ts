import { buildArticlesSitemapEntries, renderUrlsetXml } from "@/lib/seo/sitemap-builders";
import { publicSitemap } from "@/lib/seo/public-sitemap-cache";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return publicSitemap(request, 120, async () => {
    const entries = await buildArticlesSitemapEntries(new Date(), true);
    if (entries.length > 50000) throw Error("Article sitemap requires sharding above 50,000 entries.");
    return renderUrlsetXml(entries);
  });
}
