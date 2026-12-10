import {NextResponse} from "next/server";
import {getSolarActivity} from "@/lib/aurora/solar-activity-server";
export const dynamic="force-dynamic";
export async function GET(){
 try{return NextResponse.json(await getSolarActivity(),{headers:{"Cache-Control":"public, s-maxage=120, stale-while-revalidate=180"}})}
 catch{return NextResponse.json({error:"NOAA unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
