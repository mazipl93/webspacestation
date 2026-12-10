import {NextResponse} from "next/server";
import {isObservationCity} from "@/lib/ops/observation-weather";
import {getObservationWeather} from "@/lib/ops/observation-weather-server";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const city=new URL(request.url).searchParams.get("city");
 if(!isObservationCity(city))return NextResponse.json({error:"unknown city"},{status:400,headers:{"Cache-Control":"no-store"}});
 try{return NextResponse.json(await getObservationWeather(city),{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=120"}})}
 catch{return NextResponse.json({error:"weather unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
