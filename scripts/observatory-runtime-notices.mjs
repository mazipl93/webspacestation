// Inventory only the dependency code that esbuild actually included in the bundle.
// Android's Java/Gradle dependencies and remotely loaded content need a separate audit.
import path from "node:path";
import {readFile,readdir,writeFile,mkdir,stat} from "node:fs/promises";
const limit=2*1024*1024;
async function readJson(file){return JSON.parse(await readFile(file,"utf8"))}
async function packageRoot(input,repo){
 const p=path.resolve(repo,input);
 if(!p.split(path.sep).includes("node_modules"))return null;
 let dir=path.dirname(p);
 while(dir!==path.dirname(dir)&&dir!==repo){
  try{const pkg=await readJson(path.join(dir,"package.json"));if(pkg.name&&pkg.version)return {dir,pkg}}
  catch{}
  dir=path.dirname(dir);
 }
 throw Error("No package metadata: "+input);
}
export async function writeRuntimeNotices(meta,repo,output){
 const included=new Set();
 for(const entry of Object.values(meta.outputs)){
  for(const [input,stats] of Object.entries(entry.inputs??{}))if(stats.bytesInOutput>0)included.add(input);
 }
 const packages=new Map();
 for(const input of included){
  const found=await packageRoot(input,repo);if(found)packages.set(found.dir,found.pkg);
 }
 const records=[];
 const outputDir=path.join(output,"licenses");await mkdir(outputDir,{recursive:true});
 for(const [dir,pkg] of [...packages.entries()].sort((a,b)=>(a[1].name+a[1].version).localeCompare(b[1].name+b[1].version))){
  const name=pkg.name,version=pkg.version,license=typeof pkg.license==="string"?pkg.license:pkg.license?.type??"UNKNOWN";
  const safe=(name+"-"+version).replace(/[^a-zA-Z0-9._-]/g,"_");
  const files=[],parts=[];
  for(const entry of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
   if(!entry.isFile()||! /^(license|licence|copying|notice|ofl|copyright)(?:[._-].*)?$/i.test(entry.name))continue;
   const file=path.join(dir,entry.name),info=await stat(file);
   if(info.size>limit)throw Error("Oversized notice for "+name);
   const data=await readFile(file,"utf8");
   if(!data.trim())continue;
   files.push(entry.name);parts.push("=== "+entry.name+" ===\n"+data);
  }
  // The npm tarball of this exact release omits the standalone notice.
  // Source: https://github.com/cosinekitty/astronomy/blob/v2.1.19/LICENSE
  if(!parts.length&&name==="astronomy-engine"&&version==="2.1.19"&&license==="MIT"){
   const fallback=await readFile(path.join(repo,"data/planetarium/software-licenses/astronomy-engine-2.1.19.txt"),"utf8");
   if(!fallback.includes("Copyright (c) 2019-2023 Don Cross")||!fallback.includes("THE SOFTWARE IS PROVIDED"))throw Error("Invalid upstream astronomy-engine notice");
   files.push("upstream v2.1.19/LICENSE");
   parts.push("=== Upstream v2.1.19/LICENSE ===\n"+fallback);
  }
  const status=license==="UNKNOWN"||!parts.length?"REVIEW_REQUIRED":"NOTICE_COLLECTED";
  const file=safe+".txt";
  await writeFile(path.join(outputDir,file),name+" "+version+"\nDeclared license: "+license+"\n\n"+parts.join("\n\n")+"\n","utf8");
  records.push({name,version,license,notice:"licenses/"+file,sourceFiles:files,status});
 }
 if(!records.length)throw Error("No runtime dependency inventory");
 const report={schema:1,scope:"esbuild inputs with nonzero emitted bytes; excludes native Gradle, remote services, data and image licences",packages:records,reviewRequired:records.filter(r=>r.status==="REVIEW_REQUIRED").length};
 await writeFile(path.join(output,"runtime-licenses.json"),JSON.stringify(report,null,2)+"\n","utf8");
 await writeFile(path.join(output,"THIRD-PARTY-NOTICES.txt"),"WSS Observatory — bundled JavaScript dependencies\n\n"+records.map(r=>r.name+" "+r.version+" — "+r.license+" — "+r.notice+(r.status==="REVIEW_REQUIRED"?" [review required]":"")).join("\n")+"\n\nAstronomical data and photographs: planetarium/CREDITS.txt.\nNative Android dependency notices are audited separately.\n","utf8");
 console.log("[WSS licences]",records.length,"runtime packages;",report.reviewRequired,"require manual review");
 return report;
}
