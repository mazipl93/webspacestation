import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AtlasView from "@/components/atlas/AtlasView";
import { atlasGroups, ATLAS_PATH } from "@/lib/atlas/catalog";

import {atlasPageNumber} from "@/lib/atlas/public-list";
type Props = {params:Promise<{group:string}>;searchParams:Promise<{page?:string}>};
export const dynamic = "force-dynamic";
export const dynamicParams = false;
export function generateStaticParams() {return atlasGroups.map(group=>({group:group.slug}));}
async function resolve(params:Props["params"]) {
  const {group} = await params;
  const entry = atlasGroups.find(item=>item.slug===group);
  if (!entry) notFound();
  return entry;
}
export async function generateMetadata({params,searchParams}:Props):Promise<Metadata> {
  const group = await resolve(params);
  const title = `${group.title} | Atlas kosmosu WSS`;
  const page=atlasPageNumber((await searchParams).page);
  const url = `${ATLAS_PATH}/${group.slug}`+(page>1?"?page="+page:"");
  return {title:{absolute:title},description:group.description,alternates:{canonical:url},openGraph:{title,description:group.description,url,type:"website",locale:"pl_PL",images:["/social/home.jpg"]}};
}
export default async function AtlasGroupPage({params,searchParams}:Props) {return <AtlasView group={await resolve(params)} page={atlasPageNumber((await searchParams).page)}/>;}
