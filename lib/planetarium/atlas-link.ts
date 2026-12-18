import type {SkyCatalogue,SkyObject} from "@/lib/astronomy/sky-types";

export const PUBLIC_ATLAS_ORIGIN="https://webspacestation.pl";
const cardPath=/^\/atlas\/[a-z0-9-]+\/[a-z0-9-]+$/;
 // Published revision lookup confirmed these exact slug/category pairs on
 // 2026-12-15. Legacy v23 API omits them from solarLinks. Keep this
 // small offline fallback until the production server returns the mapping.
 const verifiedLegacyLinks:Readonly<Record<string,string>>={
   iss:"/atlas/obiekty-sztuczne/iss",
   slonce:"/atlas/gwiazdy/slonce",
   io:"/atlas/ksiezyce/io",
   europa:"/atlas/ksiezyce/europa",
   ganimedes:"/atlas/ksiezyce/ganimedes",
   kallisto:"/atlas/ksiezyce/kallisto"
 };

/** Use catalogue-supplied published card paths, plus a verified published snapshot for the older API; never guess routes or use the API host. */
export function atlasCardUrl(object:Pick<SkyObject,"id"|"href">,links:SkyCatalogue["solarLinks"]):string|null{
 for(const path of [object.href,links[object.id],Object.hasOwn(verifiedLegacyLinks,object.id)?verifiedLegacyLinks[object.id]:undefined]){
  if(typeof path==="string"&&cardPath.test(path))return PUBLIC_ATLAS_ORIGIN+path;
 }
 return null;
}
