import {eqVector} from "../geometry";
import type {Vec3} from "../star-transform";
import type {StarRow} from "../star-catalogue";
import {SpatialIndex} from "./spatial-index";
export const STAR_PAGE_SIZE=2048;
export type StarPage={band:number;sector:number;part:number;count:number;minMag:number;maxMag:number;sha256:string;encoding?:"i32le-v1"|"json"};
export type StarManifest={schema:1|2;revision:string;catalogue:"HYG-v41"|"HYG-v41+Tycho-2";count:number;pages:StarPage[];tychoCount?:number;hygCount?:number};
const hex=(s:unknown):s is string=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
export function pageId(p:StarPage){return p.band+"-"+p.sector+"-"+p.part}
export function pageKey(m:StarManifest,p:StarPage){return "stars/"+m.revision+"/"+pageId(p)+(p.encoding==="i32le-v1"?".bin":".json")}
export function starCell(ra:number,dec:number){return {band:Math.min(17,Math.floor((dec+90)/10)),sector:Math.min(35,Math.floor(ra/10))}}
export function parseStarManifest(value:unknown):StarManifest|null{
 if(!value||typeof value!=="object")return null;const m=value as Partial<StarManifest>;
 if((m.schema!==1&&m.schema!==2)||(m.catalogue!=="HYG-v41"&&m.catalogue!=="HYG-v41+Tycho-2")||!hex(m.revision)||!Array.isArray(m.pages)||!m.pages.length||m.pages.length>100000||!Number.isSafeInteger(m.count)||m.count!<1)return null;
 if(m.catalogue==="HYG-v41+Tycho-2"&&(m.schema!==2||!Number.isSafeInteger(m.tychoCount)||!Number.isSafeInteger(m.hygCount)||m.tychoCount!<1||m.hygCount!<1||m.tychoCount!+m.hygCount! !== m.count||m.count!==500000-41487))return null;
 const ids=new Set<string>();let count=0;
 for(const p of m.pages){if(!p||!Number.isInteger(p.band)||p.band<0||p.band>17||!Number.isInteger(p.sector)||p.sector<0||p.sector>35||!Number.isInteger(p.part)||p.part<0||p.part>100000||!Number.isInteger(p.count)||p.count<1||p.count>STAR_PAGE_SIZE||!Number.isFinite(p.minMag)||!Number.isFinite(p.maxMag)||p.minMag<=8||p.maxMag>12||p.minMag>p.maxMag||!hex(p.sha256)||(m.schema===2&&p.encoding!=="i32le-v1"&&p.encoding!=="json")||(m.schema===1&&p.encoding!==undefined&&p.encoding!=="json")||ids.has(pageId(p)))return null;ids.add(pageId(p));count+=p.count}
 return count===m.count?m as StarManifest:null;
}
export function parseStarPage(value:unknown,p:StarPage):StarRow[]{
 if(!Array.isArray(value)||value.length!==p.count)throw Error("Star page count");
 let last=-Infinity;const rows:StarRow[]=[];
 for(const r of value){if(!Array.isArray(r)||r.length!==4)throw Error("Star row");const [a,d,m,c]=r;if(![a,d,m].every(n=>typeof n==="number"&&Number.isFinite(n))||a<0||a>=360||d< -90||d>90||m<p.minMag||m>p.maxMag||m<last||(c!==null&&(typeof c!=="number"||!Number.isFinite(c))))throw Error("Star page row");const cell=starCell(a,d);if(cell.band!==p.band||cell.sector!==p.sector)throw Error("Wrong star cell");last=m;rows.push([a,d,m,c])}
 return rows;
}
export function starPageIndex(m:StarManifest){return new SpatialIndex(m.pages.map(p=>({value:p,center:eqVector(p.sector*10+5,p.band*10-85),radius:10*Math.PI/180+1e-8})))}
export function selectStarPages(index:ReturnType<typeof starPageIndex>,forward:Vec3,cone:number,limit:number,maxRows:number,maxPages:number){
 if(limit<=8)return [];
 const selected:StarPage[]=[];let count=0;
 for(const {value:p} of index.query(forward,Math.min(Math.PI,cone+.035)).matches.filter(x=>x.value.minMag<=limit).sort((a,b)=>a.value.minMag-b.value.minMag||a.distance-b.distance)){
 if(selected.length>=maxPages)break;if(count+p.count>maxRows)continue;selected.push(p);count+=p.count}
 return selected;
}

/** Four little-endian signed integers, scaled by 100000; B-V null is INT32_MIN. */
export function decodeStarPage(buffer:ArrayBuffer,p:StarPage):StarRow[]{
 if(p.encoding!=="i32le-v1")return parseStarPage(JSON.parse(new TextDecoder().decode(buffer)),p);
 if(buffer.byteLength!==p.count*16)throw Error("Binary star page size");
 const view=new DataView(buffer),rows:StarRow[]=[];
 for(let i=0;i<p.count;i++){const o=i*16,c=view.getInt32(o+12,true);rows.push([view.getInt32(o,true)/1e5,view.getInt32(o+4,true)/1e5,view.getInt32(o+8,true)/1e5,c===-2147483648?null:c/1e5])}
 return parseStarPage(rows,p);
}
