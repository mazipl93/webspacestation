import type {Metadata} from "next";
import MissionControlShell from "@/components/mission-control/MissionControlShell";
import IssDesk from "@/components/mission-control/IssDesk";
import {ToolPageJsonLd,ToolSeoContent,InteractiveToolsCrossLinks} from "@/components/seo/InteractiveToolSeo";
import {getInteractiveTool,getRelatedTools} from "@/lib/seo/interactive-tools";
import {buildToolPageMetadata} from "@/lib/seo/tool-metadata";
const TOOL=getInteractiveTool("iss-tracker");
export const metadata:Metadata=buildToolPageMetadata(TOOL);
export default function SledzIssPage(){
 return <><ToolPageJsonLd tool={TOOL}/><MissionControlShell path="/mapa" title="Śledź ISS" description="Zobacz, gdzie znajduje się Międzynarodowa Stacja Kosmiczna i zaplanuj jej obserwację z własnego miejsca.">
 <IssDesk/>
 <div className="mt-16 space-y-10"><ToolSeoContent tool={TOOL}/><InteractiveToolsCrossLinks tools={getRelatedTools("iss-tracker")} currentPath="/mapa"/></div>
 </MissionControlShell></>
}
