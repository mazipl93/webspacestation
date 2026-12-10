import {NextResponse} from "next/server";
import {getSkyCatalogue} from "@/lib/astronomy/catalogue-server";
export const dynamic="force-dynamic";
export async function GET(){
 try{return NextResponse.json(await getSkyCatalogue(),{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}})}
 catch{return NextResponse.json({error:"Atlas unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
