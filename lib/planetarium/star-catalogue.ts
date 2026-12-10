/** Rendering policy, not a physical limiting-magnitude prediction. */
export type StarRow=[number,number,number,number|null];
export const BASE_STAR_COUNT=5070;
export const FAINT_STAR_COUNT=36417;
export const FAINT_LOAD_FOV=40;
export function limitingMagnitude(fov:number):number{
 return 6+Math.min(2.35,Math.max(0,.7*Math.log2(FAINT_LOAD_FOV/Math.max(.025,fov))));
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
