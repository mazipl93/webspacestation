import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseAtlasDraft } from "./editorial";
import type { HomeAtlasObject } from "@/components/home/StationHome";

async function loadPublishedAtlasObjects(): Promise<HomeAtlasObject[]> {
  const entries = await prisma.atlasEntry.findMany({
    where: { publishedRevisionId: { not: null } },
    orderBy: [{ publishedRevision: { createdAt: "desc" } }, { slug: "asc" }],
    select: { publishedRevision: { select: { content: true } } },
    take: 20,
  });
  return entries.flatMap(entry => {
    if (!entry.publishedRevision) return [];
    try {
      const { name, slug, category, summary, image } = parseAtlasDraft(entry.publishedRevision.content);
      return [{ name, slug, category, summary, image }];
    } catch { return []; }
  });
}

const cachedAtlasObjects = unstable_cache(loadPublishedAtlasObjects, ["atlas-home-v3"], { tags: ["atlas-home"], revalidate: 300 });

export async function getHomepageAtlasObjects(): Promise<HomeAtlasObject[]> {
  try {
    return await (process.env.VERCEL_ENV === "preview" ? loadPublishedAtlasObjects() : cachedAtlasObjects());
  } catch (error) {
    console.error("[atlas-home] Published objects unavailable", error);
    return [];
  }
}

