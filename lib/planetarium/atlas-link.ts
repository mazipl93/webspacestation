import type {SkyCatalogue,SkyObject} from "@/lib/astronomy/sky-types";

export const PUBLIC_ATLAS_ORIGIN="https://webspacestation.pl";
const cardPath=/^\/atlas\/[a-z0-9-]+\/[a-z0-9-]+$/;

/** Use catalogue-supplied published card paths, not guessed routes or the API host. */
export function atlasCardUrl(object:Pick<SkyObject,"id"|"href">,links:SkyCatalogue["solarLinks"]):string|null{
 for(const path of [object.href,links[object.id]]){
  if(typeof path==="string"&&cardPath.test(path))return PUBLIC_ATLAS_ORIGIN+path;
 }
 return null;
}
