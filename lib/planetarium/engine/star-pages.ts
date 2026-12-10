import {eqVector} from "../geometry";
import type {Vec3} from "../star-transform";
import type {StarRow} from "../star-catalogue";
import {SpatialIndex} from "./spatial-index";
export const STAR_PAGE_SIZE=2048;
export type StarPage={band:number;sector:number;part:number;count:number;minMag:number;maxMag:number;sha256:string};
export type StarManifest={schema:1;revision:string;catalogue:"HYG-v41";count:number;pages:StarPage[]};
const hex=(s:unknown):s is string=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
export function pageId(p:StarPage){return p.band+"-"+p.sector+"-"+p.part}
export function pageKey(m:StarManifest,p:StarPage){return "stars/"+m.revision+"/"+pageId(p)+".json"}
export function starCell(ra:number,dec:number){return {band:Math.min(17,Math.floor((dec+90)/10)),sector:Math.min(35,Math.floor(ra/10))}}
export function parseStarManifest(value:unknown):StarManifest|null{
 if(!value||typeof value!=="object")return null;const m=value as Partial<StarManifest>;
 if(m.schema!==1||m.catalogue!=="HYG-v41"||!hex(m.revision)||!Array.isArray(m.pages)||!m.pages.length||m.pages.length>100000||!Number.isSafeInteger(m.count)||m.count!<1)return null;
 const ids=new Set<string>();let count=0;
 for(const p of m.pages){if(!p||!Number.isInteger(p.band)||p.band<0||p.band>17||!Number.isInteger(p.sector)||p.sector<0||p.sector>35||!Number.isInteger(p.part)||p.part<0||p.part>100000||!Number.isInteger(p.count)||p.count<1||p.count>STAR_PAGE_SIZE||!Number.isFinite(p.minMag)||!Number.isFinite(p.maxMag)||p.minMag<=8||p.maxMag>12||p.minMag>p.maxMag||!hex(p.sha256)||ids.has(pageId(p)))return null;ids.add(pageId(p));count+=p.count}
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
