import type {Vec3} from "./star-transform";
import fields from "../../data/planetarium/optical-fields.json";
export type OpticalField=Omit<(typeof fields)[number],"target">&{target?:{ra:number;dec:number;mag:number|null;size:number|null}};
export const OPTICAL_FIELDS:OpticalField[]=fields;
const rad=Math.PI/180;
/** Tangent-plane placement, approximate from the publisher's centre/FOV/PA metadata.
 * x=right, y=up, North-right angle positive; east is left when angle is zero. */
export function plateDirection(f:OpticalField,x:number,y:number):Vec3{
 const a=f.ra*rad,d=f.dec*rad,p=f.northRight*rad;
 const center=[Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)],east=[-Math.sin(a),Math.cos(a),0],north=[-Math.sin(d)*Math.cos(a),-Math.sin(d)*Math.sin(a),Math.cos(d)];
 const right= Math.tan(f.width*rad/2)*x,up=Math.tan(f.height*rad/2)*y;
 const e=-right*Math.cos(p)+up*Math.sin(p),n=right*Math.sin(p)+up*Math.cos(p);
 const v=center.map((c,i)=>c+e*east[i]+n*north[i]);const len=Math.hypot(...v);return v.map(c=>c/len) as Vec3;
}
export function plateLevel(pixels:number){return pixels>1350?4096:pixels>350?2048:512}

export type PlateCalibration={asset:string;method:"avm"|"plate-solved";steps:number;directions:Vec3[];sha256:string};
export function parsePlateCalibration(value:unknown,asset:string,sha256:string):PlateCalibration|null{
 if(!value||typeof value!=="object")return null;const p=value as Partial<PlateCalibration>;if(p.asset!==asset||p.sha256!==sha256||!["avm","plate-solved"].includes(p.method??"")||p.steps!==12||!Array.isArray(p.directions)||p.directions.length!==169)return null;
 if(!p.directions.every(v=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==="number"&&Number.isFinite(n))&&Math.abs(Math.hypot(...v)-1)<1e-6))return null;
 return p as PlateCalibration;
}
