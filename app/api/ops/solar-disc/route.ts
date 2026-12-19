// Fixed NASA hosts only. Preserve the upstream publication time, including on cache hits.
const sources=[
 "https://soho.nascom.nasa.gov/data/realtime/hmi_igr/1024/latest.jpg",
 "https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_HMIIF.jpg"
];
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"Last-Modified","Cross-Origin-Resource-Policy":"cross-origin"};
export const dynamic="force-dynamic";
export async function GET(){
 for(const url of sources){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(7000),redirect:"error",cache:"no-store"});
   const modified=Date.parse(r.headers.get("last-modified")??"");
   const age=Date.now()-modified;
   if(!r.ok||!Number.isFinite(age)||age < -300000||age>21600000||!r.headers.get("content-type")?.startsWith("image/jpeg")||Number(r.headers.get("content-length"))>1500000){await r.body?.cancel();continue}
   const file=await r.arrayBuffer(),bytes=new Uint8Array(file);
   if(bytes.length<10000||bytes.length>1500000||bytes[0]!==255||bytes[1]!==216)continue;
   return new Response(file,{headers:{...cors,"Content-Type":"image/jpeg","Cache-Control":"public, max-age=900, s-maxage=900","Last-Modified":new Date(modified).toUTCString()}});
  }catch{continue}
 }
 return new Response(null,{status:503,headers:{...cors,"Cache-Control":"no-store"}});
}
