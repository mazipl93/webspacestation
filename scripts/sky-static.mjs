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
   const r=await fetch(field.download,{signal:AbortSignal.timeout(35000)});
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
