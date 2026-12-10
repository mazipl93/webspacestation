import type {Vec3} from "../star-transform";
import {plateDirection,type OpticalField,type PlateCalibration} from "../optical-geometry";
export const TILE_SIZE=512,TILE_PADDING=2;
export type PyramidLevel={size:2048|4096;width:number;height:number};
export type Pyramid={schema:1;asset:string;sha256:string;tileSize:512;padding:2;levels:PyramidLevel[]};
export type TileRect={x:number;y:number;left:number;top:number;width:number;height:number;u0:number;v0:number;u1:number;v1:number;texWidth:number;texHeight:number};
export function parsePyramid(value:unknown,asset:string,sha256:string):Pyramid|null{
 if(!value||typeof value!=="object")return null;
 const p=value as Partial<Pyramid>;
 if(p.schema!==1||p.asset!==asset||p.sha256!==sha256||! /^[0-9a-f]{64}$/.test(sha256)||p.tileSize!==512||p.padding!==2||!Array.isArray(p.levels)||!p.levels.length||p.levels.length>2)return null;
 if(!p.levels.every(l=>l&&[2048,4096].includes(l.size)&&Number.isInteger(l.width)&&Number.isInteger(l.height)&&l.width>0&&l.height>0&&Math.max(l.width,l.height)<=l.size))return null;
 if(new Set(p.levels.map(l=>l.size)).size!==p.levels.length)return null;
 return p as Pyramid;
}
export function tileRects(level:PyramidLevel):TileRect[]{
 const out:TileRect[]=[];
 for(let y=0;y<Math.ceil(level.height/TILE_SIZE);y++)for(let x=0;x<Math.ceil(level.width/TILE_SIZE);x++){
  const left=x*TILE_SIZE,top=y*TILE_SIZE,width=Math.min(TILE_SIZE,level.width-left),height=Math.min(TILE_SIZE,level.height-top);
  out.push({x,y,left,top,width,height,u0:left/level.width,u1:(left+width)/level.width,v0:1-(top+height)/level.height,v1:1-top/level.height,texWidth:width+2*TILE_PADDING,texHeight:height+2*TILE_PADDING});
 }
 return out;
}
/** Matches the two triangles of each existing 12x12 photo mesh, including WCS. */
export function meshDirection(field:OpticalField,cal:PlateCalibration|null,u:number,v:number):Vec3{
 const s=12,x=Math.max(0,Math.min(s,u*s)),y=Math.max(0,Math.min(s,v*s)),i=Math.min(s-1,Math.floor(x)),j=Math.min(s-1,Math.floor(y)),a=x-i,b=y-j;
 const d=(i:number,j:number)=>cal?.directions[j*(s+1)+i]??plateDirection(field,2*i/s-1,2*j/s-1);
 const p=a+b<=1?[[d(i,j),1-a-b],[d(i+1,j),a],[d(i,j+1),b]] as const:[[d(i+1,j+1),a+b-1],[d(i+1,j),1-b],[d(i,j+1),1-a]] as const;
 const raw=[0,1,2].map(k=>p.reduce((sum,[vec,w])=>sum+vec[k]*w,0));const n=Math.hypot(...raw);return raw.map(x=>x/n) as Vec3;
}
const angle=(a:Vec3,b:Vec3)=>Math.acos(Math.max(-1,Math.min(1,a.reduce((s,n,i)=>s+n*b[i],0))));
export function tileBounds(field:OpticalField,cal:PlateCalibration|null,level:PyramidLevel){
 return tileRects(level).map(rect=>{
  const center=meshDirection(field,cal,(rect.u0+rect.u1)/2,(rect.v0+rect.v1)/2);
  // Sample boundary and interior grid conservatively; the photo mesh is piecewise planar.
  let radius=0;for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)radius=Math.max(radius,angle(center,meshDirection(field,cal,rect.u0+(rect.u1-rect.u0)*i/4,rect.v0+(rect.v1-rect.v0)*j/4)));
  return {rect,center,radius:radius*1.08+1e-6};
 });
}
export function queryTileBounds(bounds:ReturnType<typeof tileBounds>,forward:Vec3,cone:number){return bounds.map(t=>({rect:t.rect,radius:t.radius,distance:angle(t.center,forward)})).filter(t=>t.distance<=cone+t.radius).sort((a,b)=>a.distance-b.distance)}
export function visibleTiles(field:OpticalField,cal:PlateCalibration|null,level:PyramidLevel,forward:Vec3,cone:number){return queryTileBounds(tileBounds(field,cal,level),forward,cone)}
export function tileAssetKey(id:string,p:Pyramid,level:PyramidLevel,rect:TileRect){return "optical/"+id+"/tiles/"+p.sha256.slice(0,16)+"/"+level.size+"/"+rect.x+"-"+rect.y+".webp"}
