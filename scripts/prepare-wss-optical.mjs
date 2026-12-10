// WSS local optical plates. Original image rights remain with credited authors.
import {readFile,mkdir,writeFile,rename,stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import sharp from "sharp";
const rows=JSON.parse(await readFile("data/planetarium/optical-fields.json","utf8"));
const root="public/planetarium/optical";
await mkdir(root,{recursive:true});
const originalRoot=".next/wss-optical-originals";await mkdir(originalRoot,{recursive:true});
let ok=0;const receipts=[];
for(const r of rows){
 try{
 const dest=root+"/"+r.id,levels=[512,2048,4096];await mkdir(dest,{recursive:true});
 let existing;try{existing=JSON.parse(await readFile(dest+"/source.json","utf8"));if(existing.asset!==r.asset||existing.download!==r.download)existing=null;else await Promise.all(levels.map(async n=>{const s=await stat(dest+"/"+n+".webp");if(!s.size)throw Error("Empty image")}))}catch{existing=null}
 if(existing){receipts.push(existing);ok++;continue}
 const response=await fetch(r.download,{signal:AbortSignal.timeout(90000)});if(!response.ok)throw Error("HTTP "+response.status);const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length>25000000)throw Error("Unexpected image size");
 const meta=await sharp(bytes).metadata();if(meta.format!=="jpeg"||!meta.width||!meta.height||Math.max(meta.width,meta.height)<1000||Math.abs((meta.width/meta.height)/(r.width/r.height)-1)>.035)throw Error("Invalid source dimensions or aspect ratio");
 for(const n of levels){const data=await sharp(bytes).resize({width:n,height:n,fit:"inside",withoutEnlargement:true}).toColourspace("srgb").webp({quality:n===512?90:96,effort:4,smartSubsample:true}).toBuffer();await writeFile(dest+"/"+n+".webp.tmp",data);await rename(dest+"/"+n+".webp.tmp",dest+"/"+n+".webp")}
 await writeFile(originalRoot+"/"+r.asset+".jpg",bytes);
 const receipt={...r,sha256:createHash("sha256").update(bytes).digest("hex"),sourceWidth:meta.width,sourceHeight:meta.height,levels,adaptation:"Resized and encoded WebP; renderer uses edge feather and display exposure."};await writeFile(dest+"/source.json",JSON.stringify(receipt,null,2));receipts.push(receipt);ok++;console.log("[WSS optical]",r.id,meta.width+"x"+meta.height,"ready");
 }catch(e){console.warn("[WSS optical]",r.id,e.message)}
}
await writeFile(root+"/index.json.tmp",JSON.stringify(receipts,null,2));await rename(root+"/index.json.tmp",root+"/index.json");
console.log("[WSS optical]",ok+"/"+rows.length,"fields prepared");
if(ok!==rows.length&&process.env.WSS_REQUIRE_OPTICAL==="1")process.exitCode=1;
