import {outerMoons,outerIds} from "./outer-moons";
import {Body,Equator,Horizon,Observer} from "astronomy-engine";
import {skyAt,objectNightPath,type SkyPathSample} from "@/lib/astronomy/sky-engine";
import {midnight,moveDay} from "@/lib/astronomy/warsaw-time";
import {observationNightBounds} from "@/lib/astronomy/observer-time";
import type {SkyCatalogue,SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import {galileanMoons,GALILEAN_IDS} from "./jupiter-moons";
import {bodyDiscs} from "./bodies";
import {withMessierCatalogue} from "./messier";
import {NAMED_STARS,STAR_BY_ID} from "./named-stars";
import {catalogueDirection,horizonBasis,horizontalAngles} from "./star-transform";
export function planetariumAt(time:Date,loc:SkyPosition,catalogue:SkyCatalogue,refraction=true){
 const combined=withMessierCatalogue(catalogue),sky=skyAt(time,loc,combined,refraction),basis=horizonBasis(time,loc);
 // The photographic plates and catalogued stars are in geometric J2000 directions.
 // Use that same projection for fixed objects in the 3D view, not the planner\u0027s refracted positions.
 const fixedById=new Map(combined.fixed.map(p=>[p.slug,p]));
 sky.objects=sky.objects.map(p=>{const f=fixedById.get(p.id);return f?{...p,...horizontalAngles(catalogueDirection(f.ra,f.dec,basis))}:p});
 const links=new Map(sky.objects.map(o=>[o.id,o]));
 const named:SkyObject[]=NAMED_STARS.map(s=>({...horizontalAngles(catalogueDirection(s.ra,s.dec,basis)),id:s.id,name:s.name,kind:"star",equipment:s.mag>9?"telescope":s.mag>6?"binoculars":"eye",constellation:s.con,mag:s.mag,href:links.get(s.id)?.href,note:links.get(s.id)?.note,noteEn:links.get(s.id)?.noteEn,source:links.get(s.id)?.source}));
 const ids=new Set(named.map(p=>p.id));
 const obs=new Observer(loc.lat,loc.lon,0),eq=Equator(Body.Sun,time,obs,true,true),sun=Horizon(time,obs,eq.ra,eq.dec);
 const objects:SkyObject[]=[{id:"slonce",name:"Słońce",kind:"solar",equipment:"eye",alt:sun.altitude,az:sun.azimuth},...sky.objects.filter(p=>!ids.has(p.id)),...named];
 const pluto=Equator(Body.Pluto,time,obs,true,true);
 const h=Horizon(time,obs,pluto.ra,pluto.dec,refraction?"normal":undefined);
 if(!objects.some(o=>o.id==="pluton"))objects.push({id:"pluton",name:"Pluton",aliases:"Pluto",kind:"solar",alt:h.altitude,az:h.azimuth,equipment:"telescope"});
 const satellites=galileanMoons(time,loc,refraction);
 const moons=[...satellites,...outerMoons(time,loc,undefined,refraction)];
 return {...sky,objects:[...objects,...moons],sunAz:sun.azimuth,basis,discs:bodyDiscs(time,loc,basis,objects,moons),satellites};
}
export function planetariumPath(id:string,day:string,loc:SkyPosition,catalogue:SkyCatalogue,zone?:string):SkyPathSample[]{
 // Photographs and their nightly paths must share the same geometric horizon.
 const combined=withMessierCatalogue(catalogue);
 const s=STAR_BY_ID.get(id)??combined.fixed.find(row=>row.slug===id);
 if(!s&&id!=="pluton"&&id!=="slonce"&&!GALILEAN_IDS.has(id)&&!outerIds.has(id))return objectNightPath(id,day,loc,combined,zone);
 const bounds=zone?observationNightBounds(day,zone):null;
 if(zone&&!bounds)return [];
 const start=bounds?.start??(midnight(day)+12*3600000),end=bounds?.end??(midnight(moveDay(day,1))+12*3600000);
 const out:SkyPathSample[]=[];const obs=new Observer(loc.lat,loc.lon,0);
 for(let t=start;t<=end;t+=15*60000){const date=new Date(t),eq=Equator(Body.Sun,date,obs,true,true);const sun=Horizon(date,obs,eq.ra,eq.dec);const moon=id==="pluton"?plutoPoint(date,obs):outerIds.has(id)?outerMoons(date,loc,id)[0]:GALILEAN_IDS.has(id)?galileanMoons(date,loc).find(m=>m.id===id):null;if(!moon&&outerIds.has(id))continue;out.push({time:t,...(s?horizontalAngles(catalogueDirection(s.ra,s.dec,horizonBasis(date,loc))):moon?{alt:moon.alt,az:moon.az}:{alt:sun.altitude,az:sun.azimuth}),sunAlt:sun.altitude})}return out;
}

function plutoPoint(date:Date,obs:Observer){const eq=Equator(Body.Pluto,date,obs,true,true),h=Horizon(date,obs,eq.ra,eq.dec,"normal");return {alt:h.altitude,az:h.azimuth}}
