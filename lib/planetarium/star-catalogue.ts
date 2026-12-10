/** Rendering policy, not a physical limiting-magnitude prediction. */
export type StarRow=[number,number,number,number|null];
export const BASE_STAR_COUNT=5070;
export const FAINT_STAR_COUNT=36417;
export const FAINT_LOAD_FOV=100;
export function limitingMagnitude(fov:number):number{
 return 6.8+Math.min(5.4,Math.max(0,.78*Math.log2(65/Math.max(.001,fov))));
}
export function visibleStarCount(magnitudes:ArrayLike<number>,limit:number):number{
 let lo=0,hi=magnitudes.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(magnitudes[mid]<=limit+1e-5)lo=mid+1;else hi=mid}
 return lo;
}
export function parseStarRows(value:unknown,faint=false):StarRow[]{
 const count=faint?FAINT_STAR_COUNT:BASE_STAR_COUNT;
 if(!Array.isArray(value)||value.length!==count)throw new Error("Unexpected star catalogue size");
 const rows:StarRow[]=[];
 for(const row of value){
  if(!Array.isArray(row)||row.length!==4)throw new Error("Invalid star row");
  const [ra,dec,mag,bv]=row;
  if(typeof ra!=="number"||!Number.isFinite(ra)||ra<0||ra>=360||typeof dec!=="number"||!Number.isFinite(dec)||Math.abs(dec)>90||typeof mag!=="number"||!Number.isFinite(mag)||(faint?(mag<=6||mag>8):(mag>6))||(bv!==null&&(typeof bv!=="number"||!Number.isFinite(bv))))throw new Error("Invalid star coordinates or magnitude");
  rows.push([ra,dec,mag,bv]);
 }
 return rows.sort((a,b)=>a[2]-b[2]);
}

/** Supplemental catalogue, generated from the same checksum-pinned HYG v41 source. */
export function parseDeepStarRows(value:unknown):StarRow[]{
 if(!Array.isArray(value)||value.length<1||value.length>120000)throw Error("Unexpected deep catalogue size");
 const result:StarRow[]=[];for(const r of value){if(!Array.isArray(r)||r.length!==4)throw Error("Invalid deep star row");const [a,d,m,c]=r;if(typeof a!=="number"||!Number.isFinite(a)||a<0||a>=360||typeof d!=="number"||!Number.isFinite(d)||Math.abs(d)>90||typeof m!=="number"||!Number.isFinite(m)||m<=8||m>12||(c!==null&&(typeof c!=="number"||!Number.isFinite(c))))throw Error("Invalid deep star coordinates");result.push([a,d,m,c])}return result.sort((a,b)=>a[2]-b[2]);
}
