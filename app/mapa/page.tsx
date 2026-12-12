import type {Metadata} from "next";
import { ISS_ELEMENTS_PATH } from "@/lib/ops/iss-elements";
import MissionControlShell from "@/components/mission-control/MissionControlShell";
import IssDesk from "@/components/mission-control/IssDesk";
import {ToolPageJsonLd,ToolSeoContent,InteractiveToolsCrossLinks} from "@/components/seo/InteractiveToolSeo";
import {getInteractiveTool,getRelatedTools} from "@/lib/seo/interactive-tools";
import {buildToolPageMetadata} from "@/lib/seo/tool-metadata";
const TOOL=getInteractiveTool("iss-tracker");
export const metadata:Metadata=buildToolPageMetadata(TOOL);
export default function SledzIssPage(){
 return <><link rel="preload" as="fetch" href={ISS_ELEMENTS_PATH} crossOrigin="anonymous"/><ToolPageJsonLd tool={TOOL}/><MissionControlShell path="/mapa" title="Śledź ISS na żywo" description="Zobacz, gdzie leci Międzynarodowa Stacja Kosmiczna, i sprawdź najbliższe widoczne przeloty nad Twoją okolicą.">
 <IssDesk/>
 <div className="mt-16 space-y-10"><ToolSeoContent tool={TOOL}/><InteractiveToolsCrossLinks tools={getRelatedTools("iss-tracker")} currentPath="/mapa"/></div>
 </MissionControlShell></>
}
