import {Body,Equator,Observer,JupiterMoons,C_AUDAY,Vector,RotateVector,Rotation_EQJ_EQD,EquatorFromVector,Horizon} from "astronomy-engine";
import {angularDiameter} from "./bodies";
import type {SkyPosition,SkyObject} from "@/lib/astronomy/sky-types";
const moons=[{key:"io",id:"io",name:"Io",radius:1821.6},{key:"europa",id:"europa",name:"Europa",radius:1560.8},{key:"ganymede",id:"ganimedes",name:"Ganimedes",radius:2634.1},{key:"callisto",id:"kallisto",name:"Kallisto",radius:2410.3}] as const;
export const GALILEAN_IDS=new Set<string>(moons.map(m=>m.id));
export type GalileanMoon=SkyObject&{geometricAlt:number;occulted:boolean;diameter:number;distanceAu:number};
export function galileanMoons(time:Date,loc:SkyPosition,refraction=true):GalileanMoon[]{
 const obs=new Observer(loc.lat,loc.lon,0),j=Equator(Body.Jupiter,time,obs,false,true);
 // Retard the jovicentric solution by Jupiter light time; differential light-time and aberration are approximated.
 const retarded=new Date(time.getTime()-j.dist/C_AUDAY*86400000),states=JupiterMoons(retarded),rotation=Rotation_EQJ_EQD(time);
 const u=[j.vec.x/j.dist,j.vec.y/j.dist,j.vec.z/j.dist];
 return moons.map(m=>{const s=states[m.key],v=new Vector(j.vec.x+s.x,j.vec.y+s.y,j.vec.z+s.z,j.vec.t);
  const eq=EquatorFromVector(RotateVector(rotation,v)),h=Horizon(time,obs,eq.ra,eq.dec,refraction?"normal":undefined);
  const along=s.x*u[0]+s.y*u[1]+s.z*u[2],offset=Math.sqrt(Math.max(0,s.x*s.x+s.y*s.y+s.z*s.z-along*along));
  return {id:m.id,name:m.name,kind:"solar",equipment:"telescope",alt:h.altitude,az:h.azimuth,diameter:angularDiameter(m.radius,eq.dist),distanceAu:eq.dist,geometricAlt:Horizon(time,obs,eq.ra,eq.dec).altitude,occulted:along>0&&offset<71492/149597870.7};
 });
}
