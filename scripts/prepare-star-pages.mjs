// Spatial pages derived from the existing verified HYG v41 supplemental catalogue.
import {readFile,mkdir,writeFile,rename} from "node:fs/promises";
import {createHash} from "node:crypto";
const root="public/planetarium",hash=b=>createHash("sha256").update(b).digest("hex");
const bytes=await readFile(root+"/stars-hyg-v41-deep.json"),rows=JSON.parse(bytes);
if(!Array.isArray(rows)||!rows.length)throw Error("Missing HYG deep rows");
const groups=new Map();
for(const r of rows){
 if(!Array.isArray(r)||r.length!==4)throw Error("Invalid star row");const [a,d,m,c]=r;
 if(![a,d,m].every(n=>typeof n==="number"&&Number.isFinite(n))||a<0||a>=360||Math.abs(d)>90||m<=8||m>12||(c!==null&&(typeof c!=="number"||!Number.isFinite(c))))throw Error("Invalid star row");
 const band=Math.min(17,Math.floor((d+90)/10)),sector=Math.min(35,Math.floor(a/10)),key=band+"-"+sector;
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);
}
const revision=hash("wss-stars-schema2-i32le-2048:"+hash(bytes)),dir=root+"/stars/"+revision,pages=[];
await mkdir(dir,{recursive:true});
for(const [key,stars] of [...groups].sort(([a],[b])=>a.localeCompare(b,"en"))){
 const [band,sector]=key.split("-").map(Number);stars.sort((a,b)=>a[2]-b[2]);
 for(let offset=0;offset<stars.length;offset+=2048){const part=offset/2048,chunk=stars.slice(offset,offset+2048);const canEncode=chunk.every(r=>r.every((n,i)=>n===null?i===3:Number.isFinite(n)&&Math.round(n*1e5)>-2147483648&&Math.round(n*1e5)<=2147483647&&Math.round(n*1e5)/1e5===n));const encoding=canEncode?"i32le-v1":"json";let data;if(canEncode){data=Buffer.alloc(chunk.length*16);for(let i=0;i<chunk.length;i++)for(let j=0;j<4;j++)data.writeInt32LE(chunk[i][j]===null?-2147483648:Math.round(chunk[i][j]*1e5),i*16+j*4)}else data=Buffer.from(JSON.stringify(chunk));const name=dir+"/"+key+"-"+part+(canEncode?".bin":".json");
 await writeFile(name+".tmp",data);await rename(name+".tmp",name);pages.push({band,sector,part,count:chunk.length,minMag:chunk[0][2],maxMag:chunk.at(-1)[2],sha256:hash(data),encoding})}
}
const manifest={schema:2,revision,catalogue:"HYG-v41",count:rows.length,pages};
await writeFile(root+"/stars/index.json.tmp",JSON.stringify(manifest));await rename(root+"/stars/index.json.tmp",root+"/stars/index.json");
console.log("[WSS stars]",rows.length,"stars;",pages.length,"pages;",pages.filter(p=>p.encoding==="i32le-v1").length,"binary;",revision.slice(0,12));
