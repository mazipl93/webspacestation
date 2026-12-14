import {useObservatoryLocale} from "./ObservatoryLocale";
import {useMemo} from "react";
import {displayObjectName} from "@/lib/planetarium/english-objects";
import {planetariumAt} from "@/lib/planetarium/model";
import type {SkyCatalogue,SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import {nightTimes,observable} from "@/lib/astronomy/sky-engine";
import {observerDay,observerClock,shiftCivilDay,observationNightBounds} from "@/lib/astronomy/observer-time";

export function Tonight({zone,time,loc,catalogue,choose}:{zone:string;time:number;loc:SkyPosition;catalogue:SkyCatalogue;choose:(obj:SkyObject)=>void}){
 const {language,t}=useObservatoryLocale();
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
 if(!night)return <p>{t("Ten dzień nie występuje w wybranej strefie czasowej.","This date does not exist in the selected time zone.")}</p>;
 const fmt=(instant:number|null)=>instant===null?t("brak","none"):observerClock(instant,zone).slice(0,5);
 return <><h3>{t("Noc od","Night starting")} {day}</h3>
 <p>{t("Zmierzch astronomiczny","Astronomical dusk")} {fmt(night.astronomicalDusk)} {t("· świt","· dawn")} {fmt(night.astronomicalDawn)} {t("· oświetlenie Księżyca","· Moon illumination")} {Math.round(night.phase*100)}%</p>
 <p>{t("Najwyższe położenie w godzinnych próbkach przy ciemnym niebie. Czas lokalny (","Highest altitude among hourly samples under dark skies. Local time (")}{zone}{t("). Wybierz obiekt, aby znaleźć go na mapie o ustawionej godzinie.","). Select an object to find it on the map at the selected time.")}</p>
 {!night.items.length&&<p>{t("Brak dogodnych warunków w tym przedziale.","No suitable observing conditions during this interval.")}</p>}
 {night.items.map(({o,t:instant})=><button key={o.id} onClick={()=>choose(o)}>{displayObjectName(o,language)} · {fmt(instant)} · {Math.round(o.alt)}° · {{eye:t("gołym okiem","naked eye"),binoculars:t("lornetka","binoculars"),telescope:t("teleskop","telescope")}[o.equipment]}</button>)}</>;
}
