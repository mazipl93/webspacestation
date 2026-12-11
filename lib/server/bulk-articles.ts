import "server-only";

import { ArticleStatus, Prisma } from "@prisma/client";
import { revalidatePublicArticleCaches } from "@/lib/cache/revalidate-public-articles";
import { ARTICLES_TAG, articleTag, categoryTag } from "@/lib/cache/tags";
import { revalidateTag } from "next/cache";
import { prisma, cmsPrisma } from "@/lib/prisma";
import {
  articleStateTransition,
  ArticleWorkflowError,
} from "@/lib/server/articles";
import { isBulkPublishableStatus } from "@/lib/admin/bulk-article-actions";
import type { ArticleStatus as UiArticleStatus } from "@/lib/admin/types";

export type BulkArticleItemResult = {
  id: string;
  ok: boolean;
  reason?: string;
};

export type BulkArticlesResult = {
  requested: number;
  succeeded: number;
  failed: BulkArticleItemResult[];
};

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids.filter((id) => typeof id === "string" && id.length > 0))];
}

export async function bulkPublishArticles(ids: string[]): Promise<BulkArticlesResult> {
  const list = uniqueIds(ids);
  const failed: BulkArticleItemResult[] = [];
  let succeeded = 0;
  const slugsToRevalidate: string[] = [];
  const categorySlugs = new Set<string>();

  for (const id of list) {
    try {
      const row = await cmsPrisma.article.findUnique({
        where: { id },
        select: { status: true, slug: true, category: { select: { slug: true } } },
      });
      if (!row) {
        failed.push({ id, ok: false, reason: "Nie znaleziono artykułu." });
        continue;
      }
      if (!isBulkPublishableStatus(row.status as UiArticleStatus)) {
        failed.push({
          id,
          ok: false,
          reason: "Ten status nie pozwala na publikację (już opublikowany lub w archiwum).",
        });
        continue;
      }
      const article = await articleStateTransition({ id, action: "PUBLISH" });
      if (!article) {
        failed.push({ id, ok: false, reason: "Nie znaleziono artykułu." });
        continue;
      }
      succeeded++;
      slugsToRevalidate.push(article.slug);
      categorySlugs.add(article.category.slug);
    } catch (e) {
      const reason =
        e instanceof ArticleWorkflowError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Publikacja nie powiodła się.";
      failed.push({ id, ok: false, reason });
    }
  }

  if (succeeded > 0) {
    revalidatePublicArticleCaches();
    revalidateTag(ARTICLES_TAG);
    for (const slug of slugsToRevalidate) {
      revalidateTag(articleTag(slug));
    }
    for (const cat of categorySlugs) {
      revalidateTag(categoryTag(cat));
    }
  }

  return { requested: list.length, succeeded, failed };
}

export async function bulkArchiveArticles(ids: string[]): Promise<BulkArticlesResult> {
  const list = uniqueIds(ids);
  if (list.length === 0) return { requested: 0, succeeded: 0, failed: [] };

  const rows = await prisma.$queryRaw<Array<{ id: string; slug: string; categorySlug: string; previousStatus: ArticleStatus }>>`
    WITH candidates AS MATERIALIZED (
      SELECT id, status
      FROM articles
      WHERE id IN (${Prisma.join(list)}) AND status <> 'ARCHIVED'::"ArticleStatus"
      ORDER BY id
      FOR UPDATE
    )
    UPDATE articles AS article
    SET status = 'ARCHIVED'::"ArticleStatus", "publishedAt" = NULL, "updatedAt" = CURRENT_TIMESTAMP
    FROM candidates, categories AS category
    WHERE article.id = candidates.id AND category.id = article."categoryId"
    RETURNING article.id, article.slug, category.slug AS "categorySlug", candidates.status AS "previousStatus"
  `;
  const published = rows.filter((row) => row.previousStatus === ArticleStatus.PUBLISHED);
  if (published.length) {
    revalidateTag(ARTICLES_TAG);
    for (const row of published) revalidateTag(articleTag(row.slug));
    for (const category of new Set(published.map((row) => row.categorySlug))) {
      revalidateTag(categoryTag(category));
    }
  }

  const archived = new Set(rows.map((row) => row.id));
  const failed = list
    .filter((id) => !archived.has(id))
    .map((id) => ({ id, ok: false, reason: "Artykuł jest już w archiwum lub został usunięty." }));
  return { requested: list.length, succeeded: rows.length, failed };
}
