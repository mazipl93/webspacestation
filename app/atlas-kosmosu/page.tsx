import type { Metadata } from "next";
import AtlasView from "@/components/atlas/AtlasView";
import { ATLAS_PATH } from "@/lib/atlas/catalog";

export const revalidate = 300;
const title = "Atlas kosmosu | Web Space Station";
const description = "Polski atlas kosmosu. Poznaj bliski kosmos, Układ Słoneczny, Drogę Mleczną i galaktyki poza nią. Przystępne opisy obiektów, zdjęcia oraz artykuły o odkryciach.";
export const metadata: Metadata = {
  title:{absolute:title}, description, alternates:{canonical:ATLAS_PATH},
  openGraph:{title,description,url:ATLAS_PATH,type:"website",locale:"pl_PL"},
};
export default function AtlasPage() {return <AtlasView/>;}
