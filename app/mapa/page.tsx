import type {Metadata} from "next";
import MissionControlShell from "@/components/mission-control/MissionControlShell";
import IssDesk from "@/components/mission-control/IssDesk";
import {ToolPageJsonLd,ToolSeoContent,InteractiveToolsCrossLinks} from "@/components/seo/InteractiveToolSeo";
import {getInteractiveTool,getRelatedTools} from "@/lib/seo/interactive-tools";
import {buildToolPageMetadata} from "@/lib/seo/tool-metadata";
import {computeIssLiveTrack} from "@/lib/ops/iss-orbit";
import {getMapOpsData} from "@/lib/ops/get-ops-data";
import {unstable_cache} from "next/cache";
const TOOL=getInteractiveTool("iss-tracker");
export const metadata:Metadata=buildToolPageMetadata(TOOL);
export const revalidate=60;
const initialTrack=unstable_cache(async()=>{const t=await computeIssLiveTrack();if(!t)throw Error("ISS track unavailable");return t},["iss-desk-initial-v1"],{revalidate:30});
export default async function SledzIssPage(){
 const [track,ops]=await Promise.all([initialTrack().catch(()=>null),getMapOpsData().catch(()=>null)]);
 return <><ToolPageJsonLd tool={TOOL}/><MissionControlShell path="/mapa" title="Śledź ISS" description="Zobacz, gdzie znajduje się Międzynarodowa Stacja Kosmiczna i zaplanuj jej obserwację z własnego miejsca.">
 <IssDesk initialTrack={track} pins={ops?.mapPins.filter(p=>p.kind!=="iss")??[]}/>
 <div className="mt-16 space-y-10"><ToolSeoContent tool={TOOL}/><InteractiveToolsCrossLinks tools={getRelatedTools("iss-tracker")} currentPath="/mapa"/></div>
 </MissionControlShell></>
}
