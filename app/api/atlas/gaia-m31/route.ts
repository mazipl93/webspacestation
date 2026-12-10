import { NextResponse } from "next/server";
import {publishedObservation} from "@/lib/atlas/observation-server";
export const runtime="nodejs";
export const revalidate=86400;
export const maxDuration=20;
export async function GET(request:Request){
 let target:Awaited<ReturnType<typeof publishedObservation>>;
 try{target=await publishedObservation(new URL(request.url).searchParams.get("slug")??"m31")}catch{return NextResponse.json({error:"Atlas temporarily unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
 if(target?.kind!=="fixed")return NextResponse.json({error:"Unknown sky target"},{status:404,headers:{"Cache-Control":"no-store"}});
 const radius=Math.min(2.5,Math.max(.15,target.fov/2));
 const query=`SELECT TOP 700 ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE 1=CONTAINS(POINT(\'ICRS\',ra,dec),CIRCLE(\'ICRS\',${target.ra},${target.dec},${radius})) AND phot_g_mean_mag < 14 ORDER BY phot_g_mean_mag`;
 try{
  const params=new URLSearchParams({REQUEST:"doQuery",LANG:"ADQL",FORMAT:"csv",QUERY:query});
  const res=await fetch("https://gea.esac.esa.int/tap-server/tap/sync?"+params.toString(),{next:{revalidate:86400},signal:AbortSignal.timeout(14000)});
  if(!res.ok)throw new Error("Gaia archive");
  const csv=(await res.text()).trim().split(/\r?\n/);
  const fields=csv[0]?.toLowerCase().replace(/"/g,"").split(",").map(x=>x.trim());
  const a=fields?.indexOf("ra")??-1,b=fields?.indexOf("dec")??-1,c=fields?.indexOf("phot_g_mean_mag")??-1;
  if(a<0||b<0||c<0)throw new Error("Unexpected Gaia response");
  const sources=csv.slice(1,701).flatMap(line=>{const row=line.split(",").map(x=>x.trim().replace(/"/g,""));if(!row[a]||!row[b]||!row[c])return [];const ra=Number(row[a]),dec=Number(row[b]),mag=Number(row[c]);return Number.isFinite(ra)&&Number.isFinite(dec)&&Number.isFinite(mag)&&ra>=0&&ra<360&&Math.abs(dec)<=90?[{ra,dec,mag}]:[]});
  if(!sources.length)throw new Error("No sources");
  return NextResponse.json({release:"Gaia DR4",sources},{headers:{"Cache-Control":"public, s-maxage=86400, stale-while-revalidate=604800"}});
 }catch{return NextResponse.json({error:"Gaia DR4 unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}
