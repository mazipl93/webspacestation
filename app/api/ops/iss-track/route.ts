import {NextResponse} from "next/server";
import {cachedIssTrack,cachedIssTrack2D} from "@/lib/ops/iss-track-cache";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 try{
 const view=new URL(request.url).searchParams.get("view");
 const track=await (view==="2d"?cachedIssTrack2D():cachedIssTrack());
 return NextResponse.json(track,{headers:{"Cache-Control":"public, s-maxage=15, stale-while-revalidate=30"}});
 }catch{return NextResponse.json({error:"unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
