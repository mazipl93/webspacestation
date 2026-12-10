import type { Metadata } from "next";
import MissionControlShell from "@/components/mission-control/MissionControlShell";
import LaunchDesk from "@/components/mission-control/LaunchDesk";
import StartyPageBelowFold from "@/components/discover/StartyPageBelowFold";
import { ToolPageJsonLd } from "@/components/seo/InteractiveToolSeo";
import { getInteractiveTool, getRelatedTools } from "@/lib/seo/interactive-tools";
import { buildToolPageMetadata } from "@/lib/seo/tool-metadata";
import { getCoreOpsData } from "@/lib/ops/get-ops-data";
import { getLaunchWssArticleLinks } from "@/lib/ops/launch-article-bridge";
import { pickPrimaryLaunch } from "@/lib/ops/launch-phase";
import { getPublishedLaunchNewsArticles } from "@/lib/server/articles";

const TOOL = getInteractiveTool("rocket-launches");

export const metadata: Metadata = buildToolPageMetadata(TOOL);

export const revalidate = 300;

export default async function StartyPage() {
  const ops = await getCoreOpsData();
  const [articleLinks, launchNews] = await Promise.all([
    getLaunchWssArticleLinks(ops.launches),
    getPublishedLaunchNewsArticles(6),
  ]);
  const primary = pickPrimaryLaunch(ops.launches);

  return (
    <>
      <ToolPageJsonLd tool={TOOL} />
      <MissionControlShell
        path="/starty"
        title={TOOL.headline}
        description={TOOL.longDescription}
      >
        <LaunchDesk launches={ops.launches} recent={ops.recentLaunches} primary={primary} articleLinks={articleLinks} updatedAt={ops.fetchedAt} live={ops.live}/>

        <StartyPageBelowFold
          tool={TOOL}
          related={getRelatedTools("rocket-launches")}
          launchNews={launchNews}
        />
      </MissionControlShell>
    </>
  );
}
