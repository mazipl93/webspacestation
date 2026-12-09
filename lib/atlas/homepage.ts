import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseAtlasDraft } from "./editorial";
import type { HomeAtlasObject } from "@/components/home/StationHome";

export const getHomepageAtlasObjects = unstable_cache(async (): Promise<HomeAtlasObject[]> => {
  const entries = await prisma.atlasEntry.findMany({
    where: { publishedRevisionId: { not: null } },
    orderBy: [{ updatedAt: "desc" }, { slug: "asc" }],
    select: { publishedRevision: { select: { content: true } } },
    take: 20,
  }).catch(() => []);
  return entries.flatMap(entry => {
    if (!entry.publishedRevision) return [];
    try {
      const { name, slug, category, summary, image } = parseAtlasDraft(entry.publishedRevision.content);
      return [{ name, slug, category, summary, image }];
    } catch { return []; }
  });
}, ["atlas-home-v1"], { tags: ["atlas-home"], revalidate: 300 });
