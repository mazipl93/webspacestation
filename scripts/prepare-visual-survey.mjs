// NASA SVS 4851 (Gaia DR2), bright Hipparcos/Tycho foreground excluded.
// Stara Lesna Meadows: Lubomir Hambalek, CC BY-SA 4.0 (conservative license; archive declares CC BY 4.0).
import {EXRLoader} from "three/addons/loaders/EXRLoader.js";
import {FloatType} from "three";
import sharp from "sharp";
import {createHash} from "node:crypto";
import {inflateRawSync} from "node:zlib";
import {mkdir,readFile,writeFile,rename} from "node:fs/promises";
import path from "node:path";
const out=path.resolve("public/planetarium/sky");await mkdir(out,{recursive:true});
async function source(url,hash,local){
 const b=local?await readFile(local):Buffer.from(await (async()=>{const r=await fetch(url,{signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error("HTTP "+r.status+" "+url);return r.arrayBuffer()})());
 if(createHash("sha256").update(b).digest("hex")!==hash)throw Error("Source hash mismatch "+url);return b;
}
async function save(name,b){const p=path.join(out,name);await writeFile(p+".tmp",b);await rename(p+".tmp",p);console.log("[planetarium] "+name+" "+b.length+" bytes")}
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
async function sky(){
 const b=await source("https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/milkyway_2020_8k_gal.exr","d319113f35e45f7f66f2844f088639cc07cda74a5049299a6098d41e2ade3d28",process.env.WSS_NASA_SOURCE);
 const {width:w,height:h,data}=new EXRLoader().setDataType(FloatType).parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 if(w!==8192||h!==4096||data.length!==w*h*4)throw Error("Unexpected EXR layout");
 const rgb=Buffer.alloc(w*h*3);
 // EXRLoader stores rows bottom-up. Output top-down (Galactic north at top).
 // Preserve source detail; continuous asinh luminance compression, no morphological filtering.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=((h-1-y)*w+x)*4,j=(y*w+x)*3;
  const r=Math.max(0,data[i]),g=Math.max(0,data[i+1]),b=Math.max(0,data[i+2]),l=.2126*r+.7152*g+.0722*b;
  const q=Math.max(0,l-.00028);const level=Math.asinh(q*95)/Math.asinh(.09*95);const scale=l>0?255*clamp(level)/(l):0;
  rgb[j]=Math.round(clamp(r*scale,0,255));rgb[j+1]=Math.round(clamp(g*scale,0,255));rgb[j+2]=Math.round(clamp(b*scale,0,255));
 }
 const img=()=>sharp(rgb,{raw:{width:w,height:h,channels:3}});
 await save("nasa-milkyway-4k.webp",await img().resize(4096,2048).webp({quality:93,smartSubsample:true,effort:4}).toBuffer());
 await save("nasa-milkyway-8k.webp",await img().webp({quality:94,smartSubsample:true,effort:4}).toBuffer());
}
function zipEntry(buf,name){
 // Only extract the known PNG from a checksum-pinned archive; no filesystem paths from ZIP.
 const end=buf.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));if(end<0)throw Error("ZIP EOCD");
 let p=buf.readUInt32LE(end+16);const n=buf.readUInt16LE(end+10);
 for(let i=0;i<n;i++){if(buf.readUInt32LE(p)!==0x02014b50)throw Error("ZIP central directory");
  const method=buf.readUInt16LE(p+10),size=buf.readUInt32LE(p+20),rawSize=buf.readUInt32LE(p+24),nl=buf.readUInt16LE(p+28),el=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32),offset=buf.readUInt32LE(p+42),filename=buf.toString("utf8",p+46,p+46+nl);
  if(filename===name){if(rawSize>20000000||buf.readUInt32LE(offset)!==0x04034b50)throw Error("ZIP entry");const start=offset+30+buf.readUInt16LE(offset+26)+buf.readUInt16LE(offset+28),data=buf.subarray(start,start+size);const out=method===0?data:method===8?inflateRawSync(data,{maxOutputLength:20000000}):null;if(!out||out.length!==rawSize)throw Error("ZIP compression");return out}
  p+=46+nl+el+cl;
 }throw Error("ZIP asset not found");
}
async function land(){
 const b=await source("https://github.com/Stellarium/stellarium-data/releases/download/landscapes/stara_lesna.zip","a91d6eb884be3433258c8821d57d63aaad3c03e9922b51ba2627f18fbbba006d",process.env.WSS_TATRAS_SOURCE);
 const png=zipEntry(b,"stara_lesna/slnew.png"),m=await sharp(png).metadata();
 if(m.width!==4096||m.height!==2048||!m.hasAlpha)throw Error("Landscape must be RGBA 4096x2048");
 await save("stara-lesna-mask.webp",await sharp(png).webp({quality:94,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer());
}
const results=await Promise.allSettled([sky(),land()]);
for(const r of results)if(r.status==="rejected"){console.warn("[planetarium] new visual asset unavailable:",r.reason.message);if(process.env.WSS_REQUIRE_VISUALS==="1")process.exitCode=1}

// Additional planetary maps from the official Solar System Scope CC BY 4.0 download page.
// Venus uses the cloud-top map, not the invisible radar surface. These are illustrative
// static maps, not current observations. Validate format/dimensions before storing.
const bodyDir=path.resolve("public/planetarium/textures");
await mkdir(bodyDir,{recursive:true});
const bodyMaps={mercury:"2k_mercury.jpg",venus:"2k_venus_atmosphere.jpg",uranus:"2k_uranus.jpg",neptune:"2k_neptune.jpg",sun:"2k_sun.jpg"};
await Promise.allSettled(Object.entries(bodyMaps).map(async ([name,file])=>{
 try{
  const response=await fetch("https://www.solarsystemscope.com/textures/download/"+file,{signal:AbortSignal.timeout(45000)});
  if(!response.ok)throw Error("HTTP "+response.status);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(bytes.length>8000000)throw Error("Unexpected image size");
  const info=await sharp(bytes).metadata();
  if(info.format!=="jpeg"||info.width!==2048||info.height!==1024)throw Error("Unexpected image dimensions");
  const destination=path.join(bodyDir,name+".jpg");
  await writeFile(destination+".tmp",bytes);await rename(destination+".tmp",destination);
  console.log("[planetarium] planet map "+name+" "+bytes.length+" bytes");
 }catch(error){console.warn("[planetarium] planet map unavailable: "+name+": "+error.message);if(process.env.WSS_REQUIRE_VISUALS==="1")process.exitCode=1}
}));

// Some upstream responses return an HTML page with HTTP 200. Only use the
// existing, checksum-pinned WSS copies of those same maps as a fallback.
for(const [name,sha] of Object.entries({
 sun:"ff0f076ba65e03b5ab518451bc96699325be38e3ccbdd5869ee1c00f3a0c8816",
 mercury:"5a5c80607f643496bac9a631e71957def35ed788895f18b678ac849c2b38e48a",
 neptune:"cb42ea82709741d28b0af44d8b283cbc6dbd0c521a7f0e1e1e010ade00977df6"
})){
 const dest=path.join(bodyDir,name+".jpg");
 if(await readFile(dest).catch(()=>null))continue;
 const data=await source("https://webspacestation.pl/planetarium/textures/"+name+".jpg",sha);
 await writeFile(dest,data);
}
