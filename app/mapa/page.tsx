import type {Metadata} from "next";
import {connection} from "next/server";
import MissionControlShell from "@/components/mission-control/MissionControlShell";
import IssDesk from "@/components/mission-control/IssDesk";
import {ToolPageJsonLd,ToolSeoContent,InteractiveToolsCrossLinks} from "@/components/seo/InteractiveToolSeo";
import {getInteractiveTool,getRelatedTools} from "@/lib/seo/interactive-tools";
import {buildToolPageMetadata} from "@/lib/seo/tool-metadata";
import {cachedIssTrack2D} from "@/lib/ops/iss-track-cache";
import {getMapOpsData} from "@/lib/ops/get-ops-data";
const TOOL=getInteractiveTool("iss-tracker");
export const metadata:Metadata=buildToolPageMetadata(TOOL);
export const revalidate=60;
export default async function SledzIssPage(){
 if(process.env.WSS_CF_STAGING==="1") await connection();
 const [track,ops]=await Promise.all([cachedIssTrack2D().catch(()=>null),getMapOpsData().catch(()=>null)]);
 return <><ToolPageJsonLd tool={TOOL}/><MissionControlShell path="/mapa" title="Śledź ISS" description="Zobacz, gdzie znajduje się Międzynarodowa Stacja Kosmiczna i zaplanuj jej obserwację z własnego miejsca.">
 <IssDesk initialTrack={track} pins={ops?.mapPins.filter(p=>p.kind!=="iss")??[]}/>
 <div className="mt-16 space-y-10"><ToolSeoContent tool={TOOL}/><InteractiveToolsCrossLinks tools={getRelatedTools("iss-tracker")} currentPath="/mapa"/></div>
 </MissionControlShell></>
}
