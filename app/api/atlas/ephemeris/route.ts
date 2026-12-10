import {NextResponse} from "next/server";
import {publishedObservation} from "@/lib/atlas/observation-server";
export const runtime="nodejs";
export const maxDuration=20;
export async function GET(request:Request){
 let target:Awaited<ReturnType<typeof publishedObservation>>;
 try{target=await publishedObservation(new URL(request.url).searchParams.get("slug")??"")}catch{return NextResponse.json({error:"Atlas temporarily unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
 if(target?.kind!=="moving")return NextResponse.json({error:"Unknown target"},{status:404,headers:{"Cache-Control":"no-store"}});
 // One sample per 5-minute UTC bucket. Coordinates are astrometric ICRF, Earth centre.
 const epoch=new Date(Math.floor(Date.now()/300000)*300000);
 const stamp=epoch.toISOString().slice(0,16).replace("T"," ");
 const params=new URLSearchParams({format:"json",COMMAND:"'"+target.command+"'",OBJ_DATA:"'NO'",MAKE_EPHEM:"'YES'",EPHEM_TYPE:"'OBSERVER'",CENTER:"'500@399'",TLIST:"'"+stamp+"'",QUANTITIES:"'1'",CSV_FORMAT:"'YES'",ANG_FORMAT:"'DEG'",REF_SYSTEM:"'ICRF'",EXTRA_PREC:"'YES'"});
 try{
  const res=await fetch("https://ssd.jpl.nasa.gov/api/horizons.api?"+params,{next:{revalidate:300},signal:AbortSignal.timeout(14000)});
  if(!res.ok)throw Error("Horizons request failed");
  const data=await res.json() as {result?:string;error?:string};
  if(data.error||!data.result)throw Error("Horizons error");
  const a=data.result.indexOf("$$SOE"),b=data.result.indexOf("$$EOE");
  if(a<0||b<=a)throw Error("Missing ephemeris");
  const row=data.result.slice(a+5,b).trim().split(/\r?\n/)[0].split(",").map(x=>x.trim()).filter(Boolean);
  const dec=Number(row.at(-1)),ra=Number(row.at(-2));
  if(!Number.isFinite(ra)||!Number.isFinite(dec)||ra<0||ra>=360||Math.abs(dec)>90)throw Error("Invalid coordinates");
  return NextResponse.json({ra,dec,epoch:epoch.toISOString(),source:"NASA JPL Horizons",frame:"ICRF",observer:"Earth centre"},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}});
 }catch{return NextResponse.json({error:"Ephemeris temporarily unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
