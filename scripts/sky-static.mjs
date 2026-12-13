import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import sharp from "sharp";
const fields=JSON.parse(await readFile("data/planetarium/optical-fields.json"));
const pins=JSON.parse(await readFile("data/planetarium/plate-hashes.json"));
const out=process.env.WSS_SKY_OUT||"public/planetarium";
const plates=out+"/optical";
await mkdir(out+"/photos",{recursive:true});
const tasks=fields.slice();
async function prepare(field){
 const hash=pins[field.id],root=plates+"/"+field.id;
 const wcs=await readFile("scripts/plates18/"+field.id+".json");
 if(JSON.parse(wcs).sha256!==hash)throw Error("Calibration mismatch "+field.id);
 const cache=".next/wss-optical-originals/"+field.asset+".jpg";
 const bytes=await readFile(cache).catch(async()=>{
   let r;
   for(let attempt=0;attempt<3;attempt++){
    if(attempt)await new Promise(resolve=>setTimeout(resolve,1500*attempt));
    try{r=await fetch(field.download,{signal:AbortSignal.timeout(35000)})}
    catch(e){if(attempt===2)throw e;continue}
    if(r.ok||r.status<500&&r.status!==429)break;
   }
   if(!r.ok)throw Error(field.asset+" HTTP "+r.status);
   return Buffer.from(await r.arrayBuffer());
 });
 if(createHash("sha256").update(bytes).digest("hex")!==hash)throw Error("Unexpected image "+field.id);
 await mkdir(root,{recursive:true});
 await writeFile(out+"/photos/"+hash+".jpg",bytes);
 await writeFile(root+"/wcs.json",wcs);
 await writeFile(root+"/source.json",JSON.stringify({...field,sha256:hash}));
 await sharp(bytes).resize(512,512,{fit:"inside"}).webp({quality:90}).toFile(root+"/512.webp");
}
let count=0;
await Promise.all(Array.from({length:4},async()=>{
 while(tasks.length){
  const field=tasks.shift();
  try{await prepare(field);count++}catch(e){console.warn("[WSS photo]",field.id,e.message)}
 }
}));
console.log("[WSS] Verified photos",count,"/",fields.length);
const entries=fields.map(f=>({...f,sha256:pins[f.id],calibration:"avm",tiled:false}));
await mkdir(plates,{recursive:true});
await writeFile(plates+"/library.json",JSON.stringify({schema:1,revision:createHash("sha256").update(JSON.stringify(entries)).digest("hex"),fields:entries}));

// Use the same signed-release Gaia panorama if the NASA EXR host times out.
// Only extract the two pinned WebP textures. Never run downloaded code.
async function ensurePanorama(){
 const target=out+"/sky/";
 const pins={
  "nasa-milkyway-4k.webp":"c33492e8af0c7213cc41933a9680a1539e998afb2180bc41f269b457b82d58e6",
  "nasa-milkyway-8k.webp":"55e4c7fbfc2ccfdee100b421ea4015c32baa22de9be73b483def8e0ea7deabee"
 };
 const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
 const missing=[];
 for(const file of Object.keys(pins)){
  const bytes=await readFile(target+file).catch(()=>null);
  if(!bytes||hash(bytes)!==pins[file])missing.push(file);
 }
 if(!missing.length)return;
 const {unzipSync}=await import("fflate");
 const url="https://github.com/mazipl93/webspacestation/releases/download/observatory-3.0-alpha.18/WSS-Observatory-3.0-alpha.18.apk";
 const archive=await readFile(".next/wss-optical-originals/alpha18.apk").catch(async()=>{
   const r=await fetch(url,{signal:AbortSignal.timeout(60000)});
   if(!r.ok)throw Error("Panorama HTTP "+r.status);
   return Buffer.from(await r.arrayBuffer());
 });
 if(hash(archive)!=="414c2f9026a325a23c603ed087107cd31768bc124929d2e012095d3e7a04a23d")throw Error("Release digest mismatch");
 const root="assets/public/planetarium/sky/";
 const files=unzipSync(archive,{filter:entry=>missing.some(file=>entry.name===root+file)});
 await mkdir(target,{recursive:true});
 for(const file of missing){
  const bytes=files[root+file];
  if(hash(bytes)!==pins[file])throw Error("Panorama digest mismatch");
  await writeFile(target+file,bytes);
 }
 console.log("[WSS] Verified Gaia sky",missing);
}
import {buildSkyBand} from "./sky-band.mjs";
await ensurePanorama().then(()=>buildSkyBand(out)).catch(e=>console.warn("[WSS] Procedural sky fallback",e.message));
