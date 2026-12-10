import type {Metadata} from "next";
import MissionControlShell from "@/components/mission-control/MissionControlShell";
import IssDesk from "@/components/mission-control/IssDesk";
import {ToolPageJsonLd,ToolSeoContent,InteractiveToolsCrossLinks} from "@/components/seo/InteractiveToolSeo";
import {getInteractiveTool,getRelatedTools} from "@/lib/seo/interactive-tools";
import {buildToolPageMetadata} from "@/lib/seo/tool-metadata";
import {computeIssLiveTrack} from "@/lib/ops/iss-orbit";
import {unstable_cache} from "next/cache";
const TOOL=getInteractiveTool("iss-globe-tracker");
export const metadata:Metadata=buildToolPageMetadata(TOOL);
export const revalidate=60;
const initialTrack=unstable_cache(async()=>{const t=await computeIssLiveTrack();if(!t)throw Error("ISS track unavailable");return t},["iss-desk-initial-v1"],{revalidate:30});
export default async function SledzIssPage(){
 const track=await initialTrack().catch(()=>null);
 return <><ToolPageJsonLd tool={TOOL}/><MissionControlShell path="/sledziss" title="Śledź ISS" description="Zobacz, gdzie znajduje się Międzynarodowa Stacja Kosmiczna i zaplanuj jej obserwację z własnego miejsca.">
 <IssDesk initialTrack={track}/>
 <div className="mt-16 space-y-10"><ToolSeoContent tool={TOOL}/><InteractiveToolsCrossLinks tools={getRelatedTools("iss-globe-tracker")} currentPath="/sledziss"/></div>
 </MissionControlShell></>
}
