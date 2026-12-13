import {useMemo} from "react";
import {planetariumAt} from "@/lib/planetarium/model";
import type {SkyCatalogue,SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import {nightTimes,observable} from "@/lib/astronomy/sky-engine";
import {dayInPoland,localClock,midnight,moveDay} from "@/lib/astronomy/warsaw-time";

export function Tonight({time,loc,catalogue,choose}:{time:number;loc:SkyPosition;catalogue:SkyCatalogue;choose:(obj:SkyObject)=>void}){
 const day=dayInPoland(time-12*3600000);
 const night=useMemo(()=>{
  const times=nightTimes(day,loc);
  const best=new Map<string,{o:SkyObject;t:number}>();
  const start=midnight(day)+12*3600000,end=midnight(moveDay(day,1))+12*3600000;
  let phase=0;
  for(let t=start;t<end;t+=3600000){
   const sky=planetariumAt(new Date(t),loc,catalogue);
   if(t===start+12*3600000)phase=sky.moonFraction;
   for(const o of sky.objects){
    if(!observable(o,sky.sunAlt,sky.moonFraction)||o.id==="slonce"||o.equipment==="telescope"&&o.kind==="solar")continue;
    if((best.get(o.id)?.o.alt??-90)<o.alt)best.set(o.id,{o,t});
   }
  }
  return {...times,phase,items:["solar","star","deep"].flatMap(kind=>[...best.values()].filter(x=>x.o.kind===kind).sort((a,b)=>(b.o.alt-4*(b.o.mag??8))-(a.o.alt-4*(a.o.mag??8))).slice(0,5))};
 },[day,loc,catalogue]);
 const fmt=(t:number|null)=>t===null?"brak":localClock(t);
 return <><h3>Noc od {day}</h3>
 <p>Zmierzch astronomiczny {fmt(night.astronomicalDusk)} · świt {fmt(night.astronomicalDawn)} · oświetlenie Księżyca {Math.round(night.phase*100)}%</p>
 <p>Najwyższe położenie w godzinnych próbkach przy ciemnym niebie. Czas polski. Wybierz obiekt, aby znaleźć go na mapie o ustawionej godzinie.</p>
 {!night.items.length&&<p>Brak dogodnych warunków w tym przedziale.</p>}
 {night.items.map(({o,t})=><button key={o.id} onClick={()=>choose(o)}>{o.name} · {fmt(t)} · {Math.round(o.alt)}° · {{eye:"gołym okiem",binoculars:"lornetka",telescope:"teleskop"}[o.equipment]}</button>)}</>;
}
