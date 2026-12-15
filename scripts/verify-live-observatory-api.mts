// Bounded read-only probe of the two existing public hosts; never deploy or retry.
import {createHash} from "node:crypto";
import {validCatalogue,portal} from "../lib/planetarium/sky-network";
import {parseLibrary} from "../lib/planetarium/engine/library";
import {atlasCardUrl,PUBLIC_ATLAS_ORIGIN} from "../lib/planetarium/atlas-link";
const origins=[...new Set([portal,PUBLIC_ATLAS_ORIGIN])];
async function request(url:string,limit:number){
 const r=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:"error",credentials:"omit",headers:{Accept:"application/json"}});
 if(!r.ok)throw Error("HTTP "+r.status);
 if(r.headers.get("access-control-allow-origin")!=="*")throw Error("Missing public CORS header");
 const type=r.headers.get("content-type")??"";
 if(!type.includes("application/json"))throw Error("Unexpected content type");
 const reader=r.body?.getReader();
 if(!reader)throw Error("Empty body");
 const parts:Uint8Array[]=[];let n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>limit)throw Error("Response exceeds client size limit");parts.push(value)}}finally{await reader.cancel().catch(()=>{})}
 return Buffer.concat(parts);
}
let failures=0;
for(const origin of origins){
 try{
  const path=origin+"/api/atlas/sky-catalogue?v=23";
  const meta=JSON.parse((await request(path+"&version=1",16000)).toString("utf8"));
  if(typeof meta.version!=="string"||!/^[a-f0-9]{64}$/.test(meta.version))throw Error("Invalid version response");
  const raw=await request(path,1500000);
  const digest=createHash("sha256").update(raw).digest("hex");
  if(meta.version!==digest)throw Error("Version/body digest mismatch; no retry");
  if(meta.bytes!==raw.length)throw Error("Byte count mismatch");
  const data=JSON.parse(raw.toString("utf8"));
  if(!validCatalogue(data))throw Error("Catalogue rejected by current client");
  const lib=parseLibrary(data.plates);
  if(!lib)throw Error("Photo library rejected by current client");
  console.log(JSON.stringify({origin,status:"PASS",fixed:data.fixed.length,limited:data.limited,fields:lib.fields.length,issLink:atlasCardUrl({id:"iss"},data.solarLinks),version:digest},null,2));
  if(!data.solarLinks.iss)console.log("ISS mapping not supplied by this host; no guessed link.");
  if(data.limited)console.log("First page only; additional pages deliberately not requested.");
 }catch(e){failures++;console.error(JSON.stringify({origin,status:"UNVERIFIED",reason:e instanceof Error?e.message:String(e)}))}
}
if(failures)process.exitCode=1;
