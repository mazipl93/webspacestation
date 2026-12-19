// Prepare a deterministic catalogue from actually prepared files; optional strict staging.
import {createHash} from "node:crypto";
import {createReadStream} from "node:fs";
import {readFile,writeFile,rename,stat,mkdir,copyFile,readdir} from "node:fs/promises";
import path from "node:path";
const root=path.resolve("public/planetarium"),strict=process.argv.includes("--strict"),stage=process.argv.includes("--stage");
import {buildSkyBand} from "./sky-band.mjs";
const compact=process.argv.includes("--compact");
if(compact)await buildSkyBand(root);
const source=JSON.parse(await readFile("data/planetarium/optical-fields.json","utf8"));
const sha=v=>createHash("sha256").update(v).digest("hex");
const fields=[],problems=[],keys=new Set(["CREDITS.txt","CONSTELLATIONS-LICENSE.txt","openngc.json","stars-hyg-v41.json","stars-hyg-v41-faint.json","stars-hyg-v41-deep.json"]);
const json=async key=>JSON.parse(await readFile(path.join(root,key),"utf8"));
const file=async key=>{const s=await stat(path.join(root,key));if(!s.isFile()||!s.size)throw Error("Missing or empty "+key);return s};
const atomic=async (key,data)=>{const f=path.join(root,key);await mkdir(path.dirname(f),{recursive:true});await writeFile(f+".tmp",JSON.stringify(data,null,2)+"\n");await rename(f+".tmp",f)};
for(const f of source){
 const prefix="optical/"+f.id+"/",local=[];
 try{
  if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(f.id)||f.license!=="CC BY 4.0"||!f.credit)throw Error("Invalid field or rights metadata");
  const receipt=await json(prefix+"source.json");
  if(receipt.asset!==f.asset||receipt.download!==f.download||! /^[a-f0-9]{64}$/.test(receipt.sha256))throw Error("Receipt does not match source");
  for(const name of compact?["source.json","512.webp"]:["source.json","512.webp","2048.webp","4096.webp"]){await file(prefix+name);local.push(prefix+name)}
  let calibration="approximate",tiled=false;
  try{const w=await json(prefix+"wcs.json");if(w.asset!==f.asset||w.sha256!==receipt.sha256||!["avm","plate-solved"].includes(w.method)||w.steps!==12||!Array.isArray(w.directions)||w.directions.length!==169||!w.directions.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.abs(Math.hypot(...v)-1)<1e-6))throw Error("WCS invalid");calibration=w.method;local.push(prefix+"wcs.json")}catch{}
  try{
   const p=await json(prefix+"tiles/index.json");
   if(p.schema!==1||p.asset!==f.asset||p.sha256!==receipt.sha256||p.tileSize!==512||p.padding!==2||!Array.isArray(p.levels)||p.levels.length!==2||new Set(p.levels.map(l=>l.size)).size!==2)throw Error("Pyramid invalid");
   const tiles=[];
   for(const l of p.levels){if(![2048,4096].includes(l.size)||!Number.isInteger(l.width)||!Number.isInteger(l.height)||Math.min(l.width,l.height)<1||Math.max(l.width,l.height)>l.size)throw Error("Invalid level");for(let y=0;y<Math.ceil(l.height/512);y++)for(let x=0;x<Math.ceil(l.width/512);x++){const key=prefix+"tiles/"+p.sha256.slice(0,16)+"/"+l.size+"/"+x+"-"+y+".webp";await file(key);tiles.push(key)}}
   local.push(prefix+"tiles/index.json",...tiles);tiled=true;
  }catch{}
  if(strict&&(calibration==="approximate"||(!compact&&!tiled)))throw Error("Strict release needs WCS and, for full releases, all tiles");
  fields.push({...f,sha256:receipt.sha256,calibration,tiled});for(const key of local)keys.add(key);
 }catch(e){problems.push(f.id+": "+e.message)}
}
for(const dir of ["sky","textures","textures/moons"]){try{for(const entry of await readdir(path.join(root,dir),{withFileTypes:true}))if(!(compact&&entry.name==="nasa-milkyway-8k.webp")&&entry.name!=="milkyway-natural-v2.webp"&&entry.isFile()&&/\.(webp|jpg|jpeg|png)$/i.test(entry.name))keys.add(dir+"/"+entry.name)}catch(e){problems.push(dir+": "+e.message)}}
try{const m=await json("stars/index.json");if(![1,2].includes(m.schema)||! /^[a-f0-9]{64}$/.test(m.revision)||!Array.isArray(m.pages)||!m.pages.length)throw Error("Invalid star manifest");const pages=[];let count=0;for(const p of m.pages){if(!Number.isInteger(p.band)||p.band<0||p.band>17||!Number.isInteger(p.sector)||p.sector<0||p.sector>35||!Number.isInteger(p.part)||p.part<0||!Number.isInteger(p.count)||p.count<1||p.count>2048||! /^[a-f0-9]{64}$/.test(p.sha256))throw Error("Invalid star page");if(m.schema===2&&!["i32le-v1","json"].includes(p.encoding))throw Error("Invalid page encoding");const binary=m.schema===2&&p.encoding==="i32le-v1",key="stars/"+m.revision+"/"+p.band+"-"+p.sector+"-"+p.part+(binary?".bin":".json");const data=await readFile(path.join(root,key));if((binary&&data.length!==p.count*16)||sha(data)!==p.sha256)throw Error("Star page digest "+key);pages.push(key);count+=p.count}if(count!==m.count||new Set(pages).size!==pages.length)throw Error("Invalid star totals");keys.add("stars/index.json");for(const key of pages)keys.add(key)}catch(e){if(strict)problems.push("Star streaming: "+e.message)}
// The immutable offline location catalogue is included in both full and compact releases.
try{
 const manifest=await json("locations/manifest.json");
 if(manifest.schema!==1||!Number.isInteger(manifest.count)||manifest.count<100000||!Array.isArray(manifest.shards)||manifest.shards.length<100)throw Error("Invalid location manifest");
 const seen=new Set();
 for(const entry of manifest.shards){
  if(!/^[a-f0-9]{2}\.json$/.test(entry.key)||seen.has(entry.key)||! /^[a-f0-9]{64}$/.test(entry.sha256)||!Number.isInteger(entry.bytes)||entry.bytes<1||entry.bytes>2000000)throw Error("Invalid location shard");
  const key="locations/"+entry.key,bytes=await readFile(path.join(root,key));
  if(bytes.length!==entry.bytes||sha(bytes)!==entry.sha256)throw Error("Location shard integrity "+key);
  keys.add(key);seen.add(entry.key);
 }
 keys.add("locations/manifest.json");keys.add("locations/CREDITS.txt");
 const aliasManifest=await json("locations/aliases/manifest.json");
 if(aliasManifest.schema!==1||aliasManifest.sourceSha256!==manifest.sourceSha256||!Number.isInteger(aliasManifest.count)||aliasManifest.count<10000||!Array.isArray(aliasManifest.shards)||aliasManifest.shards.length<100)throw Error("Invalid location alias manifest");
 const aliasSeen=new Set();
 for(const entry of aliasManifest.shards){
  if(!/^[a-f0-9]{2}\.json$/.test(entry.key)||aliasSeen.has(entry.key)||! /^[a-f0-9]{64}$/.test(entry.sha256)||!Number.isInteger(entry.bytes)||entry.bytes<1||entry.bytes>2000000)throw Error("Invalid alias shard");
  const key="locations/aliases/"+entry.key,bytes=await readFile(path.join(root,key));
  if(bytes.length!==entry.bytes||sha(bytes)!==entry.sha256)throw Error("Location alias integrity "+key);
  keys.add(key);aliasSeen.add(entry.key);
 }
 keys.add("locations/aliases/manifest.json");
}catch(e){problems.push("Offline locations: "+e.message)}
try{
 const manifest=await json("tycho2/manifest.json");
 if(manifest.schema!==1||manifest.catalogue!=="Tycho-2"||manifest.license!=="BSD-2-Clause"||manifest.total!==500000||manifest.baselineHygCount+manifest.count!==manifest.total||!Array.isArray(manifest.files)||manifest.files.length!==90)throw Error("Invalid Tycho-2 manifest");
 const wanted=new Set(["rows.bin","COPYRIGHT.txt",...Array.from({length:24},(_,i)=>"meta-"+i+".json"),...Array.from({length:64},(_,i)=>"lookup-"+i+".json")]);
 for(const entry of manifest.files){
  if(!wanted.delete(entry.key)||! /^[a-f0-9]{64}$/.test(entry.sha256)||!Number.isSafeInteger(entry.bytes)||entry.bytes<1||entry.bytes>25000000)throw Error("Invalid Tycho-2 file entry");
  const key="tycho2/"+entry.key,bytes=await readFile(path.join(root,key));
  if(bytes.length!==entry.bytes||sha(bytes)!==entry.sha256)throw Error("Tycho-2 file integrity "+key);
  if(entry.key!=="rows.bin")keys.add(key);
 }
 if(wanted.size)throw Error("Incomplete Tycho-2 metadata");
 const pages=await json("stars/index.json");
 if(pages.catalogue!=="HYG-v41+Tycho-2"||pages.tychoCount!==manifest.count||pages.count!==500000-41487)throw Error("Tycho-2 spatial pages missing");
 keys.add("tycho2/manifest.json");
}catch(e){problems.push("Tycho-2: "+e.message)}
for(let i=0;i<24;i++)keys.add("hyg-meta-"+i+".json");
for(let i=0;i<16;i++)keys.add("hyg-lookup-"+i+".json");
if(strict&&problems.length){console.error(problems.join("\n"));process.exit(1)}
if(!fields.length){console.error("No prepared optical fields");process.exit(1)}
if(process.argv.includes("--compact"))for(const f of fields)f.tiled=false;
fields.sort((a,b)=>a.id.localeCompare(b.id,"en"));const library={schema:1,revision:sha(JSON.stringify(fields)),fields};
await atomic("optical/library.json",library);keys.add("optical/library.json");
if(process.argv.includes("--compact")){for(const key of keys)if(key.startsWith("optical/")&&(key.includes("/tiles/")||key.endsWith("/4096.webp")||key.endsWith("/2048.webp")))keys.delete(key)}
// Survey photographs remain separate from the WCS-calibrated rendering library.
try{
 const manifest=await json("survey/manifest.json");
 if(manifest.schema!==1||manifest.layer!=="ls-dr10"||manifest.credit!=="Legacy Surveys / D. Lang (Perimeter Institute)"||manifest.license!=="CC BY 4.0"||!Array.isArray(manifest.images)||manifest.images.length!==manifest.count||manifest.count>300||manifest.count<1)throw Error("Invalid survey manifest");
 const seen=new Set(),digests=new Set();
 for(const entry of manifest.images){
  if(!/^ngc[1-9]\d{0,3}$/.test(entry.id)||seen.has(entry.id)||digests.has(entry.sha256)||! /^[a-f0-9]{64}$/.test(entry.sha256)||!Number.isSafeInteger(entry.bytes)||entry.bytes<=2000||entry.bytes>500000)throw Error("Invalid survey image");
  const key="survey/"+entry.id+".jpg",bytes=await readFile(path.join(root,key));
  if(bytes.length!==entry.bytes||sha(bytes)!==entry.sha256||bytes[0]!==255||bytes[1]!==216)throw Error("Survey integrity "+key);
  keys.add(key);seen.add(entry.id);digests.add(entry.sha256);
 }
 keys.add("survey/manifest.json");
}catch(e){if(strict)problems.push("Survey photos: "+e.message)}
const files=[];
for(const key of [...keys].sort()){try{const s=await file(key);const h=createHash("sha256");for await(const chunk of createReadStream(path.join(root,key)))h.update(chunk);files.push({key,bytes:s.size,sha256:h.digest("hex")})}catch(e){problems.push(key+": "+e.message)}}
if(strict&&problems.length){console.error(problems.join("\n"));process.exit(1)}
const payload={schema:1,libraryRevision:library.revision,files,totalBytes:files.reduce((n,f)=>n+f.bytes,0)};
const release="v1-"+sha(JSON.stringify(payload)).slice(0,24),manifest={...payload,release};
await atomic("release.json",manifest);
console.log("[WSS library]",fields.length+"/"+source.length,"fields;",fields.filter(f=>f.tiled).length,"tiled;",fields.filter(f=>f.calibration!=="approximate").length,"WCS;",files.length,"files;",release);
if(problems.length)console.warn(problems.join("\n"));
if(stage){
 const target=path.resolve(".next/wss-releases",release);await mkdir(target,{recursive:true});
 for(const f of files){const dest=path.join(target,f.key);await mkdir(path.dirname(dest),{recursive:true});await copyFile(path.join(root,f.key),dest)}
 await copyFile(path.join(root,"release.json"),path.join(target,"release.json"));
 console.log("[WSS library] staged",target,"(not uploaded)");
}
