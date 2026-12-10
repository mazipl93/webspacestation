import {NextResponse} from "next/server";
import {getAuroraDesk} from "@/lib/aurora/desk-server";
export const dynamic="force-dynamic";
export async function GET(){try{return NextResponse.json(await getAuroraDesk(),{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}})}catch{return NextResponse.json({error:"unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}}
