import {useMemo} from "react";
import {planetariumAt} from "@/lib/planetarium/model";
import type {SkyCatalogue,SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import {nightTimes,observable} from "@/lib/astronomy/sky-engine";
import {observerDay,observerClock,shiftCivilDay,observationNightBounds} from "@/lib/astronomy/observer-time";

export function Tonight({zone,time,loc,catalogue,choose}:{zone:string;time:number;loc:SkyPosition;catalogue:SkyCatalogue;choose:(obj:SkyObject)=>void}){
 const date=observerDay(time,zone);
 const day=observerClock(time,zone)<"12:00:00"?shiftCivilDay(date,-1):date;
 const night=useMemo(()=>{
  const bounds=observationNightBounds(day,zone);if(!bounds)return null;
  const times=nightTimes(day,loc,zone);
  const best=new Map<string,{o:SkyObject;t:number}>();
  const {start,end}=bounds;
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
 },[day,loc,catalogue,zone]);
 if(!night)return <p>Ten dzień nie występuje w wybranej strefie czasowej.</p>;
 const fmt=(t:number|null)=>t===null?"brak":observerClock(t,zone).slice(0,5);
 return <><h3>Noc od {day}</h3>
 <p>Zmierzch astronomiczny {fmt(night.astronomicalDusk)} · świt {fmt(night.astronomicalDawn)} · oświetlenie Księżyca {Math.round(night.phase*100)}%</p>
 <p>Najwyższe położenie w godzinnych próbkach przy ciemnym niebie. Czas lokalny ({zone}). Wybierz obiekt, aby znaleźć go na mapie o ustawionej godzinie.</p>
 {!night.items.length&&<p>Brak dogodnych warunków w tym przedziale.</p>}
 {night.items.map(({o,t})=><button key={o.id} onClick={()=>choose(o)}>{o.name} · {fmt(t)} · {Math.round(o.alt)}° · {{eye:"gołym okiem",binoculars:"lornetka",telescope:"teleskop"}[o.equipment]}</button>)}</>;
}
