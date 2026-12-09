import type { AtlasDraft, AtlasRegion } from "./editorial";

// Legacy entries have no region. Only assign unambiguous objects automatically.
export function atlasRegion(draft: Pick<AtlasDraft,"slug"|"category"|"catalogueKey"|"region">): AtlasRegion | null {
  if (draft.region) return draft.region;
  if (["ziemia","ksiezyc","iss","earth","moon"].includes(draft.slug) || ["naif 399","naif 301"].includes(draft.catalogueKey ?? "") || draft.category==="obiekty-sztuczne") return "bliski-kosmos";
  if (["planety","ksiezyce","male-ciala"].includes(draft.category) || draft.slug==="slonce" || draft.catalogueKey==="naif 10") return "uklad-sloneczny";
  if (["sagittarius-a","sgr-a","sagittarius-a-star"].includes(draft.slug)) return "droga-mleczna";
  if (["gwiazdy","egzoplanety","mglawice"].includes(draft.category)) return "droga-mleczna";
  if (draft.category==="galaktyki") return draft.slug==="droga-mleczna" ? "droga-mleczna" : "gleboki-kosmos";
  // A black hole or a cluster can belong to either region; editor must specify.
  return null;
}
