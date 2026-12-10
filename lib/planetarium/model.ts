import {Body,Equator,Horizon,Observer} from "astronomy-engine";
import {skyAt,objectNightPath,type SkyPathSample} from "@/lib/astronomy/sky-engine";
import {midnight,moveDay} from "@/lib/astronomy/warsaw-time";
import type {SkyCatalogue,SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import {bodyDiscs} from "./bodies";
import {NAMED_STARS,STAR_BY_ID} from "./named-stars";
import {catalogueDirection,horizonBasis,horizontalAngles} from "./star-transform";
export function planetariumAt(time:Date,loc:SkyPosition,catalogue:SkyCatalogue){
 const sky=skyAt(time,loc,catalogue),basis=horizonBasis(time,loc);
 const named:SkyObject[]=NAMED_STARS.map(s=>({...horizontalAngles(catalogueDirection(s.ra,s.dec,basis)),id:s.id,name:s.name,kind:"star",equipment:"eye",constellation:s.con,mag:s.mag,href:sky.objects.find(p=>p.id===s.id)?.href}));
 const ids=new Set(named.map(p=>p.id));
 const obs=new Observer(loc.lat,loc.lon,0),eq=Equator(Body.Sun,time,obs,true,true),sun=Horizon(time,obs,eq.ra,eq.dec);
 const objects:SkyObject[]=[{id:"slonce",name:"Słońce",kind:"solar",equipment:"eye",alt:sun.altitude,az:sun.azimuth},...sky.objects.filter(p=>!ids.has(p.id)),...named];
 return {...sky,objects,sunAz:sun.azimuth,basis,discs:bodyDiscs(time,loc,basis,objects)};
}
export function planetariumPath(id:string,day:string,loc:SkyPosition,catalogue:SkyCatalogue):SkyPathSample[]{
 const s=STAR_BY_ID.get(id);if(!s&&id!=="slonce")return objectNightPath(id,day,loc,catalogue);
 const start=midnight(day)+12*3600000,end=midnight(moveDay(day,1))+12*3600000;
 const out:SkyPathSample[]=[];const obs=new Observer(loc.lat,loc.lon,0);
 for(let t=start;t<=end;t+=15*60000){const date=new Date(t),eq=Equator(Body.Sun,date,obs,true,true);const sun=Horizon(date,obs,eq.ra,eq.dec);out.push({time:t,...(s?horizontalAngles(catalogueDirection(s.ra,s.dec,horizonBasis(date,loc))):{alt:sun.altitude,az:sun.azimuth}),sunAlt:sun.altitude})}return out;
}
