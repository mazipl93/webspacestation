import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { ATLAS_HOME_TAG, ATLAS_LIST_TAG, atlasEntryTag } from "@/lib/cache/tags";

export function revalidatePublishedAtlas(slugs: string[]) {
  revalidateTag(ATLAS_HOME_TAG);
  revalidateTag(ATLAS_LIST_TAG);
  slugs.forEach(slug => revalidateTag(atlasEntryTag(slug)));
  revalidatePath("/atlas/[category]/[slug]", "page");
  revalidatePath("/atlas-kosmosu/[group]", "page");
  revalidatePath("/");
  revalidatePath("/atlas");
  revalidatePath("/sitemaps/atlas.xml");
}
