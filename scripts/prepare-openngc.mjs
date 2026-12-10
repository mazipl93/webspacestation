// OpenNGC, Mattia Verga, CC BY-SA 4.0. Pinned upstream revision.
import {mkdir,writeFile,rename} from "node:fs/promises";
const url="https://raw.githubusercontent.com/mattiaverga/OpenNGC/4e2398a263de663d83f7b86be80c368c34335764/database_files/NGC.csv";
function cells(line){const result=[];let s="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){s+='"';i++}else quoted=!quoted}else if(c===";"&&!quoted){result.push(s);s=""}else s+=c}result.push(s);return result}
function angle(s,hours){if(!s)return NaN;const p=s.trim().match(/^([+-]?\d+):(\d+):(\d+(?:\.\d+)?)$/);if(!p)return NaN;const a=Math.abs(Number(p[1]))+Number(p[2])/60+Number(p[3])/3600;return a*(p[1][0]==="-"?-1:1)*(hours?15:1)}
try{
 const r=await fetch(url,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error("HTTP "+r.status);const raw=await r.text();if(raw.length>15000000)throw Error("Unexpected size");const lines=raw.replace(/^\uFEFF/,"").split(/\r?\n/),header=cells(lines.shift());
 const idx=k=>header.indexOf(k),required=["Name","Type","RA","Dec"];if(required.some(k=>idx(k)<0))throw Error("Unexpected schema "+header.join(","));
 const seen=new Set(),rows=[];
 for(const line of lines){if(!line)continue;const c=cells(line),v=k=>c[idx(k)]??"",id=v("Name"),type=v("Type"),ra=angle(v("RA"),true),dec=angle(v("Dec"),false);if(!/^(NGC|IC)\d+[A-Z]?$/.test(id)||seen.has(id)||["Dup","NonEx"].includes(type)||!Number.isFinite(ra)||ra<0||ra>=360||!Number.isFinite(dec)||Math.abs(dec)>90)continue;const size=Number(v("MajAx")),mag=v("V-Mag").trim()?Number(v("V-Mag")):NaN;seen.add(id);rows.push({id:id.replace(/^(NGC|IC)0*/,"$1 "),name:v("Common names").slice(0,150),ra:Number(ra.toFixed(7)),dec:Number(dec.toFixed(7)),size:Number.isFinite(size)&&size>0?size:null,type,mag:Number.isFinite(mag)?mag:null})}
 if(rows.length<10000||rows.length>16000)throw Error("Unexpected catalogue count "+rows.length);
 await mkdir("public/planetarium",{recursive:true});await writeFile("public/planetarium/openngc.json.tmp",JSON.stringify(rows));await rename("public/planetarium/openngc.json.tmp","public/planetarium/openngc.json");
 console.log("[planetarium] OpenNGC records",rows.length);
}catch(e){console.warn("[planetarium] OpenNGC unavailable:",e.message);if(process.env.WSS_REQUIRE_VISUALS==="1")process.exitCode=1}
