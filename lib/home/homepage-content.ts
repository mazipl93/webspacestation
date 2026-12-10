import {
  CATEGORY_SLUG_ORDER,
  HOMEPAGE_DEPARTMENT_SLUGS,
} from "@/lib/categories";
import {
  getHeroSlideArticles,
  getHomepageArticles,
  getWeekTopicSlideArticles,
} from "@/lib/articles";
import { buildHomepageHeroSlides } from "@/lib/home/hero-slides";
import {
  markSlugsUsed,
  pickHomepageLatest,
  rankLatest,
} from "@/lib/home/rank-articles";
import {
  buildHomepageWeekTopicSlides,
  getWeekTopicConfig,
  type WeekTopicConfig,
  type WeekTopicPick,
} from "@/lib/home/week-topic";
import { HOMEPAGE_LAYOUT_V2 } from "@/lib/site-layout";
import type { NewsArticle } from "@/types";

export const HOMEPAGE_POOL_LIMIT = 80;
const LATEST_FEED_LIMIT = 12;

export type HomepageDerived = {
  heroSlides: NewsArticle[];
  latest: NewsArticle[];
  weekTopicPick: WeekTopicPick;
  weekTopicConfig: WeekTopicConfig;
  usedSlugs: Set<string>;
  naukaFeatured: NewsArticle[];
  categoryArticles: { slug: string; articles: NewsArticle[] }[];
  excludeForPopular: string[];
};

export type HomepageContent = {
  allPublished: NewsArticle[];
  derived: HomepageDerived;
};

export function buildHomepageDerived(
  allPublished: NewsArticle[],
  cmsHeroSlides: NewsArticle[],
  cmsWeekTopicSlides: NewsArticle[] = []
): HomepageDerived {
  const heroSlides = buildHomepageHeroSlides(cmsHeroSlides, allPublished);
  const usedSlugs = new Set<string>();
  markSlugsUsed(heroSlides, usedSlugs);

  const weekTopicConfig = getWeekTopicConfig();
  const weekTopicPick = buildHomepageWeekTopicSlides(
    cmsWeekTopicSlides,
    allPublished,
    weekTopicConfig.limit
  );
  markSlugsUsed(weekTopicPick.articles, usedSlugs);

  const latest = pickHomepageLatest(allPublished, LATEST_FEED_LIMIT);
  markSlugsUsed(latest, usedSlugs);

  const homepageCategorySlugs = HOMEPAGE_LAYOUT_V2
    ? HOMEPAGE_DEPARTMENT_SLUGS
    : CATEGORY_SLUG_ORDER;

  const naukaFeatured = rankLatest(
    allPublished.filter((a) => a.category === "nauka"),
    4
  );

  const categoryArticles = homepageCategorySlugs.map((slug) => {
    const fromPublished = allPublished.filter((a) => a.category === slug);
    const ranked = rankLatest(fromPublished, 4);
    return { slug, articles: ranked };
  });

  return {
    heroSlides,
    latest,
    weekTopicPick,
    weekTopicConfig,
    usedSlugs,
    naukaFeatured,
    categoryArticles,
    excludeForPopular: [...usedSlugs],
  };
}

/** Single homepage data fetch — shared by page shell (LCP preload) and ContentGrid. */
export async function loadHomepageContent(): Promise<HomepageContent> {
  const weekTopicConfig = getWeekTopicConfig();
  const [published, cmsHeroSlides, cmsWeekTopicSlides] = await Promise.all([
    getHomepageArticles(HOMEPAGE_POOL_LIMIT),
    getHeroSlideArticles(),
    getWeekTopicSlideArticles(),
  ]);
  const offlinePreview = process.env.VERCEL_ENV === "preview" && !process.env.DATABASE_URL;
  const allPublished = offlinePreview && published.length === 0
    ? (await import("./preview-articles")).default
    : published;
  return {
    allPublished,
    derived: buildHomepageDerived(
      allPublished,
      cmsHeroSlides,
      cmsWeekTopicSlides
    ),
  };
}

/** The new StationHome needs only the chronological editorial pool. Legacy derived sections remain available to their own consumers. */
export async function loadStationHomepageArticles():Promise<NewsArticle[]> {
 const published=await getHomepageArticles(HOMEPAGE_POOL_LIMIT);
 if(process.env.VERCEL_ENV==="preview"&&!process.env.DATABASE_URL&&published.length===0)return (await import("./preview-articles")).default;
 return published;
}
