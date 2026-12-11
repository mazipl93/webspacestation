import type { Prisma } from "@prisma/client";

export const CMS_ARTICLE_WHERE = {
  contentOrigin: { not: "RSS" },
  // Existing automatic launch announcements are not editorial drafts.
  OR: [
    { status: { not: "DRAFT" } },
    { source: null },
    { source: { not: "Launch Library 2 (The Space Devs)" } },
    { slug: { not: { startsWith: "zapowiedza-" } } },
  ],
} satisfies Prisma.ArticleWhereInput;
