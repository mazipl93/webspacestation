import Link from "next/link";
import CoverImage from "@/components/article/CoverImage";
import HomepageOpsStrip from "@/components/sections/HomepageOpsStrip";
import WeekTopicSection from "@/components/sections/WeekTopicSection";
import { getCategoryInfo } from "@/lib/categories";
import { BELOW_FIXED_NAV_OFFSET_CLASS } from "@/lib/site-layout";
import type { WeekTopicConfig, WeekTopicPick } from "@/lib/home/week-topic";
import type { NewsArticle } from "@/types";

type Props = {
  heroSlides: NewsArticle[];
  latest: NewsArticle[];
  weekTopicPick: WeekTopicPick;
  weekTopicConfig: WeekTopicConfig;
};

function LeadStory({ article }: { article: NewsArticle }) {
  return (
    <Link href={`/aktualnosci/${article.slug}`} className="group relative isolate flex min-h-72 items-end overflow-hidden rounded-xl bg-slate-950 sm:min-h-96">
      <CoverImage src={article.image} alt="" fill priority fallbackSeed={article.slug}
        fallbackCategory={article.category} sizes="(min-width: 1024px) 60vw, 100vw" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-transparent" />
      <div className="w-full px-5 pb-6 pt-24 sm:p-8 sm:pt-36">
        <p className="mb-2 text-xs font-semibold tracking-wide text-cyan-200">{getCategoryInfo(article.category).label}</p>
        <h2 className="max-w-[30ch] text-balance text-2xl font-bold leading-tight text-white sm:text-4xl">{article.title}</h2>
      </div>
    </Link>
  );
}

export default function HomepageTopZone({ heroSlides, latest, weekTopicPick, weekTopicConfig }: Props) {
  const lead = heroSlides[0] ?? latest[0];
  const stories = latest.filter((article) => article.slug !== lead?.slug).slice(0, 3);

  return (
    <div className={BELOW_FIXED_NAV_OFFSET_CLASS}>
      {lead && (
        <div className={stories.length ? "grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]" : "grid"}>
          <LeadStory article={lead} />
          {stories.length > 0 && (
            <section aria-labelledby="latest-stories" className="min-w-0 self-center">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2 id="latest-stories" className="text-xl font-bold text-text-primary">Najnowsze artykuły</h2>
                <Link href="/aktualnosci" className="text-sm text-text-secondary hover:underline">Wszystkie</Link>
              </div>
              <ul className="divide-y divide-white/10">
                {stories.map((article) => (
                  <li key={article.slug}>
                    <Link href={`/aktualnosci/${article.slug}`} className="group flex items-center gap-4 py-3">
                      <div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-md sm:w-24">
                        <CoverImage src={article.image} alt="" fill fallbackSeed={article.slug}
                          fallbackCategory={article.category} sizes="96px" className="object-cover" />
                      </div>
                      <div>
                        <p className="mb-1 text-xs text-text-secondary">{getCategoryInfo(article.category).label}</p>
                        <h3 className="text-sm font-semibold leading-snug text-text-primary group-hover:underline sm:text-base">{article.title}</h3>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      <div className="mt-6"><HomepageOpsStrip /></div>
      {weekTopicPick.articles.length > 0 && (
        <div className="mt-7">
          <WeekTopicSection articles={weekTopicPick.articles} config={weekTopicConfig} variant="slider" />
        </div>
      )}
    </div>
  );
}
