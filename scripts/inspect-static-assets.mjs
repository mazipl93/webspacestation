// Offline inventory of an existing OpenNext build. Never creates or uploads assets.
import { readdir, stat } from "node:fs/promises";
import { resolve, relative } from "node:path";
export async function inspectAssets(root) {
 const result={files:0,bytes:0,oversized:[],groups:{}};
 async function walk(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
   const path=resolve(dir,entry.name);
   if(entry.isDirectory()) await walk(path);
   else if(entry.isFile()){
    const s=await stat(path); const rel=relative(root,path);
    const group=rel.includes("/")?rel.split("/")[0]:"root";
    result.files++;result.bytes+=s.size;result.groups[group]=(result.groups[group]??0)+1;
    if(s.size>25*1024*1024)result.oversized.push(rel);
   } else throw Error("Unexpected non-regular asset: "+relative(root,path));
  }
 }
 await walk(root);
 return {...result,remainingFreeSlots:20000-result.files,withinFreeLimits:result.files<=20000&&result.oversized.length===0};
}
if(process.argv[1] && resolve(process.argv[1])===new URL(import.meta.url).pathname){
 const result=await inspectAssets(resolve(process.argv[2]??".open-next/assets"));
 console.log(JSON.stringify(result,null,2));
 if(!result.withinFreeLimits)process.exitCode=1;
}
