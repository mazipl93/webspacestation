import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
const root="public/planetarium/";
const source="https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv";
try{
 const response=await fetch(source,{signal:AbortSignal.timeout(90000)});if(!response.ok)throw Error("HTTP "+response.status);
 const buffer=Buffer.from(await response.arrayBuffer());
 const hash=createHash("sha1").update("blob "+buffer.length+"\\0".replace("\\0","\0")).update(buffer).digest("hex");
 if(hash!=="ba2dec4eb0f6768914c7fc1051258100214ddf84")throw Error("Unexpected HYG source "+hash);
 const csv=buffer.toString("utf8").split(/\r?\n/);const fields=line=>(line.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)||[]).filter((x,i,a)=>x!==""||i<a.length-1).map(x=>x.replace(/,$/,"").replace(/^"(.*)"$/,"$1").replace(/""/g,'"'));
 const header=fields(csv.shift()).map(x=>x.replace(/^\uFEFF/,""));const idx=Object.fromEntries(header.map((x,i)=>[x,i]));
 if(!["id","ra","dec","mag"].every(k=>k in idx))throw Error("HYG headers");
 const deep=[],buckets=new Map(),cell=(ra,dec)=>Math.floor(ra*100)+":"+Math.floor(dec*100);
 for(const line of csv){if(!line)continue;const a=fields(line),get=k=>a[idx[k]]||"",ra=Number(get("ra"))*15,dec=Number(get("dec")),mag=Number(get("mag")),hyg=Number(get("id"));if(!hyg||!get("ra")||!get("dec")||!get("mag")||!Number.isFinite(ra)||ra<0||ra>=360||!Number.isFinite(dec)||Math.abs(dec)>90||!Number.isFinite(mag)||mag>12)continue;
 const meta={hyg};for(const k of ["hip","hd","hr"]){const n=Number(get(k));if(n>0)meta[k]=n}
 for(const [k,v] of [["name","proper"],["bayer","bayer"],["flam","flam"],["con","con"],["spectrum","spect"]])if(get(v))meta[k]=get(v);
 const dist=Number(get("dist"));if(dist>0&&dist<100000)meta.distance=dist;
 if(mag>8){const ci=get("ci"),bv=ci.trim()?Number(ci):NaN;deep.push({row:[Number(ra.toFixed(5)),Number(dec.toFixed(5)),mag,Number.isFinite(bv)?bv:null],meta})}
 if(mag<=8.01){const key=cell(ra,dec);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({ra,dec,mag,meta})}
 }
 const shards=Array.from({length:24},()=>({}));const lookup=Array.from({length:16},()=>({}));let matched=0,total=0;
 for(const [file,tolerance] of [["stars-hyg-v41.json",.0012],["stars-hyg-v41-faint.json",.000025]]){
 const rows=JSON.parse(await readFile(root+file,"utf8"));
 for(const r of rows){total++;const x=Math.floor(r[0]*100),y=Math.floor(r[1]*100),candidates=[];
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const p of buckets.get((x+dx)+":"+(y+dy))||[]){const d=Math.hypot(p.ra-r[0],p.dec-r[1]);if(d<=tolerance&&Math.abs(p.mag-r[2])<=.015)candidates.push(p)}
 if(candidates.length!==1)continue;const meta=candidates[0].meta;shards[Math.floor(r[0]/15)][r.slice(0,3).map(n=>n.toFixed(5)).join(":")]=meta;for(const k of ["hyg","hip","hd","hr"]){const id=meta[k];if(!id)continue;const key=k.toUpperCase()+id;const shard=lookup[id%16];if(Object.hasOwn(shard,key))shard[key]=null;else shard[key]=r}matched++;
 }}
 const seenDeep=new Set(),deepRows=[];
 deep.sort((a,b)=>a.row[2]-b.row[2]);for(const {row:r,meta} of deep){const k=r.slice(0,3).map(n=>n.toFixed(5)).join(":");if(seenDeep.has(k))continue;seenDeep.add(k);deepRows.push(r);shards[Math.min(23,Math.floor(r[0]/15))][k]=meta;for(const k of ["hyg","hip","hd","hr"]){const id=meta[k];if(!id)continue;const key=k.toUpperCase()+id;const shard=lookup[id%16];if(Object.hasOwn(shard,key))shard[key]=null;else shard[key]=r}}
 if(deepRows.length<10000||deepRows.length>120000)throw Error("Unexpected deep catalogue count "+deepRows.length);
 await writeFile(root+"stars-hyg-v41-deep.json",JSON.stringify(deepRows));console.log("[planetarium] additional deep HYG stars",deepRows.length);
 for(let i=0;i<24;i++)await writeFile(root+"hyg-meta-"+i+".json",JSON.stringify(shards[i]));
 for(let i=0;i<16;i++)await writeFile(root+"hyg-lookup-"+i+".json",JSON.stringify(lookup[i]));
 console.log("[planetarium] verified HYG metadata matches",matched,"/",total);
}catch(e){console.warn("[planetarium] HYG supplemental metadata unavailable:",e.message);if(process.env.WSS_REQUIRE_HYG==="1")process.exitCode=1}
