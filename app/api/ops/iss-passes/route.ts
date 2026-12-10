import {NextResponse} from "next/server";
import {unstable_cache} from "next/cache";
import {getIssTleCachedAt,loadIssSatrec} from "@/lib/ops/iss-orbit";
import {computeIssPolandPasses} from "@/lib/ops/iss-poland-passes";
import {fetchN2yoVisualPasses} from "@/lib/ops/iss-passes-n2yo";
import {filterUpcomingIssPasses} from "@/lib/ops/iss-passes-filter";
export const runtime="nodejs";
export const dynamic="force-dynamic";
async function calculate(limit:number,observer?:{lat:number;lon:number}){
 const n2yo=await fetchN2yoVisualPasses(limit,10,10,observer);
 if(n2yo!==null)return {passes:n2yo,computedAt:new Date().toISOString(),source:"n2yo" as const};
 if(!await loadIssSatrec())throw Error("TLE unavailable");
 const passes=await computeIssPolandPasses(limit,240,true,observer);
 return {passes,computedAt:new Date().toISOString(),tleAt:getIssTleCachedAt(),source:"sgp4" as const};
}
const defaultPasses=unstable_cache(()=>calculate(16),["iss-default-passes-v2"],{revalidate:300});
export async function GET(request:Request){
 const q=new URL(request.url).searchParams;
 const requested=Number(q.get("limit")??8);
 const limit=Number.isFinite(requested)?Math.max(1,Math.min(16,Math.floor(requested))):8;
 const a=q.get("lat"),b=q.get("lon");
 const custom=a!==null||b!==null;
 const lat=Number(a),lon=Number(b);
 if(custom&&(a===null||b===null||!a.trim()||!b.trim()||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180))return NextResponse.json({error:"invalid observer"},{status:400,headers:{"Cache-Control":"no-store"}});
 try{
 const result=custom?await calculate(limit,{lat,lon}):await defaultPasses();
 return NextResponse.json({...result,passes:filterUpcomingIssPasses(result.passes,Date.now(),limit)},{headers:{"Cache-Control":custom?"private, no-store":"public, s-maxage=120, stale-while-revalidate=60"}});
 }catch{return NextResponse.json({error:"unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
