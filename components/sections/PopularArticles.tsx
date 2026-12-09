"use client";

import { useMemo } from "react";
import { rankImportantNow } from "@/lib/home/rank-articles";
import { POPULAR_THEME } from "@/lib/home/homepage-section-themes";
import type { NewsArticle } from "@/types";
import { getCategoryInfo } from "@/lib/categories";
import ArticleCard from "@/components/article/ArticleCard";
import DepartmentSectionFrame from "@/components/sections/DepartmentSectionFrame";
import DepartmentSectionHeader from "@/components/sections/DepartmentSectionHeader";
import { HomeSectionMobileFeed } from "@/components/sections/HomeSectionArticleFeed";
import {
  HOMEPAGE_POPULAR_LIMIT,
  homepageFourCardGrid,
} from "@/lib/site-layout";

interface Props {
  articles: NewsArticle[];
  /** Slugs already shown above the fold — exclude from ranking. */
  excludeSlugs?: string[];
}

export default function PopularArticles({ articles, excludeSlugs = [] }: Props) {
  const exclude = useMemo(() => new Set(excludeSlugs), [excludeSlugs]);

  const popular = useMemo(() => {
    const pool = articles.filter((a) => !exclude.has(a.slug));
    const candidatePool = pool.length > 0 ? pool : articles;
    if (candidatePool.length === 0) return [];

    return rankImportantNow(candidatePool, HOMEPAGE_POPULAR_LIMIT);
  }, [articles, exclude]);

  if (popular.length === 0) return null;

  const fourCardGrid = homepageFourCardGrid();

  return (
    <section className="reveal">
      <DepartmentSectionFrame
        theme={POPULAR_THEME.theme}
        accent={POPULAR_THEME.accent}
        accentAlt={POPULAR_THEME.accentAlt}
      >
        <DepartmentSectionHeader config={{ ...POPULAR_THEME, label: "Wybór redakcji" }} />

        <>
            <HomeSectionMobileFeed
              articles={popular}
              accent={POPULAR_THEME.accent}
              categoryLabel={
                popular[0]
                  ? getCategoryInfo(popular[0].category).label
                  : POPULAR_THEME.label
              }
            />
            <div className={fourCardGrid}>
              {popular.map((article) => (
                <ArticleCard key={article.id} article={article} compact />
              ))}
            </div>
        </>
      </DepartmentSectionFrame>
    </section>
  );
}
