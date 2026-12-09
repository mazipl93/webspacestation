import type { Metadata } from "next";
import { connection } from "next/server";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import StationHome from "@/components/home/StationHome";
import { getHomepageAtlasObjects } from "@/lib/atlas/homepage";
import HomepageOpsStrip from "@/components/sections/HomepageOpsStrip";
import type { NewsArticle } from "@/types";
import { loadHomepageContent } from "@/lib/home/homepage-content";
import { getSiteUrl } from "@/lib/site-url";
import { getPageKeywords } from "@/lib/seo/page-og-registry";
import { getPageOgImageForPath } from "@/lib/seo/site-og";
import { SITE_HOME_TITLE } from "@/lib/seo/site-title";

const HOME_DESCRIPTION =
  "Portal informacyjny o kosmosie: wiadomości, analizy i wiedza o misjach, astronomii i nauce. ISS, zorza polarna i starty rakiet na żywo.";
const homeOg = getPageOgImageForPath("/");

export const metadata: Metadata = {
  title: { absolute: SITE_HOME_TITLE },
  description: HOME_DESCRIPTION,
  keywords: getPageKeywords("/"),
  alternates: { canonical: getSiteUrl() },
  robots: { index: true, follow: true },
  openGraph: {
    url: getSiteUrl(),
    title: SITE_HOME_TITLE,
    description: HOME_DESCRIPTION,
    type: "website",
    locale: "pl_PL",
    images: [
      {
        url: homeOg.url,
        width: homeOg.width,
        height: homeOg.height,
        alt: homeOg.alt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [homeOg.url],
  },
};

// DB-backed but cacheable: ISR revalidates every 5 min and on-demand via
// revalidateTag(ARTICLES_TAG) after a publish. Reads are wrapped in
// unstable_cache and are build-safe (return [] if the DB is unreachable).
// On-demand revalidatePath("/") on publish; ISR aligned with department pages (300 s).
export const revalidate = 300;

function card({ title, slug, image, category, publishedAt }: NewsArticle) {
  return { title, slug, image, category, publishedAt };
}

export default async function HomePage() {
  // Preview is an editorial test environment: read published Atlas entries at request time.
  if (process.env.VERCEL_ENV === "preview") await connection();
  const [{ allPublished }, atlasObjects] = await Promise.all([loadHomepageContent(), getHomepageAtlasObjects()]);
  const offlinePreview = process.env.VERCEL_ENV === "preview" && !process.env.DATABASE_URL;
  return (
    <>
      <Navbar home />
      <main className="relative z-[1]">
        <StationHome articles={allPublished.map(card)} atlasObjects={atlasObjects}
          toolsBase={offlinePreview ? "https://webspacestation.pl" : ""}
          telemetry={offlinePreview ? null : <details className="mt-4"><summary className="cursor-pointer text-sm text-text-secondary">Dane i pomiary</summary><HomepageOpsStrip /></details>}
        />
      </main>
      <Footer />
    </>
  );
}
