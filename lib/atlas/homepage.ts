import "server-only";
import { unstable_cache } from "next/cache";
import { publicData, workerContext } from "@/lib/cache/public-data";
import { prisma } from "@/lib/prisma";
import { parseAtlasDraft, type AtlasCategory } from "./editorial";
import type { HomeAtlasObject } from "@/components/home/StationHome";

async function loadPublishedAtlasObjects(): Promise<HomeAtlasObject[]> {
  const rows = await prisma.$queryRaw<{ content: unknown }[]>`
    SELECT content FROM (
      SELECT revision.content, revision."createdAt", entry.slug,
        row_number() OVER (
          PARTITION BY entry.category
          ORDER BY revision."createdAt" DESC, entry.slug
        ) AS category_rank
      FROM "atlas_entries" entry
      JOIN "atlas_revisions" revision ON revision.id = entry."publishedRevisionId"
      WHERE revision.content->'image'->>'url' LIKE 'https://%'
    ) candidates
    WHERE category_rank <= 2
    ORDER BY "createdAt" DESC, slug
  `;

  const categories = new Map<AtlasCategory, HomeAtlasObject>();
  for (const { content } of rows) {
    try {
      const { name, slug, category, summary, image } = parseAtlasDraft(content);
      if (image && !categories.has(category)) {
        categories.set(category, { name, slug, category, summary, image });
      }
    } catch {
      // An invalid revision should not hide the rest of the carousel.
    }
  }
  return [...categories.values()];
}

const cachedAtlasObjects = unstable_cache(loadPublishedAtlasObjects, ["atlas-home-v4"], { tags: ["atlas-home"], revalidate: 300 });

export async function getHomepageAtlasObjects(): Promise<HomeAtlasObject[]> {
  try {
    const objects = await (workerContext()?.ctx
      ? publicData(["atlas-home-v5"], 120, loadPublishedAtlasObjects)
      : process.env.VERCEL_ENV === "preview" ? loadPublishedAtlasObjects() : cachedAtlasObjects());
    if (objects.length < 2) return objects;
    const start = Math.floor(Date.now() / 86_400_000) % objects.length;
    return [...objects.slice(start), ...objects.slice(0, start)];
  } catch (error) {
    console.error("[atlas-home] Published objects unavailable", error);
    return [];
  }
}
