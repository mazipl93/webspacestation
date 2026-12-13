import { ATLAS_PATH, atlasGroups } from "@/lib/atlas/catalog";

/** Public paths that belong in sitemap.xml (indexable, real content). */
export const SEO_SITEMAP_PATHS = [
  "/",
  "/aktualnosci",
  "/misje",
  "/astronomia",
  ATLAS_PATH,
  "/atlas",
  ...atlasGroups.map(group=>`${ATLAS_PATH}/${group.slug}`),
  "/nauka",
  "/technologie",
  "/iss",
  "/ziemia-z-kosmosu",
  // Brand/agency hubs
  "/nasa",
  "/spacex",
  "/esa",
  "/jwst",
  // Topic hubs
  "/hubble",
  "/czarne-dziury",
  "/egzoplanety",
  "/mars",
  "/ksiezyc",
  "/blue-origin",
  "/starlink",
  "/artemis",
  "/ciemna-materia",
  "/stacja-kosmiczna",
  "/polityka-prywatnosci",
  "/kontakt",
  "/apk",
  // Observatory remains noindex until its public release gate passes.
  "/starty",
  "/mapa",
  "/galeria",
  "/wideo",
  "/zorza",
] as const;

/** Utility — poza sitemap, noindex. */
export const SEO_NOINDEX_PUBLIC_PATHS = ["/search"] as const;
