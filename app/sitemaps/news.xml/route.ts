import { buildNewsSitemapEntries, renderNewsUrlsetXml } from "@/lib/seo/sitemap-builders";
import { publicSitemap } from "@/lib/seo/public-sitemap-cache";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return publicSitemap(request, 120, async () => {
    const entries = await buildNewsSitemapEntries(new Date(), true);
    if (entries.length > 1000) throw Error("News sitemap requires sharding above 1,000 entries.");
    return renderNewsUrlsetXml(entries);
  });
}
