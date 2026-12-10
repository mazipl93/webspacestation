import MissionControlShell from "@/components/mission-control/MissionControlShell";
import AuroraDesk from "@/components/mission-control/AuroraDesk";
import {ToolSeoContent,InteractiveToolsCrossLinks} from "@/components/seo/InteractiveToolSeo";
import {getInteractiveTool,getRelatedTools} from "@/lib/seo/interactive-tools";
import {getAuroraDesk} from "@/lib/aurora/desk-server";
export const revalidate=120;
const TOOL=getInteractiveTool("aurora-terminal");
export default async function ZorzaPage(){
 const initial=await getAuroraDesk().catch(()=>null);
 return <MissionControlShell path="/zorza" title="Obserwatorium zorzy" description="Aktualna pogoda kosmiczna, prognoza NOAA i warunki obserwacyjne. Sprawdź, co dzieje się w otoczeniu Ziemi."><AuroraDesk initial={initial}/><div className="mt-16 space-y-10"><ToolSeoContent tool={TOOL}/><InteractiveToolsCrossLinks tools={getRelatedTools("aurora-terminal")} currentPath="/zorza"/></div></MissionControlShell>
}
