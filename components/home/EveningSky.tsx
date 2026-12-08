"use client";

import { useEffect, useMemo, useState } from "react";
import { Body, Equator, Horizon, Observer } from "astronomy-engine";
import styles from "./OrbitHome.module.css";

const cities = { Gdańsk:[54.35,18.65], Warszawa:[52.23,21.01], Kraków:[50.06,19.94], Wrocław:[51.11,17.04], Poznań:[52.41,16.93], Białystok:[53.13,23.17] };
const objects = [
  { body:Body.Moon, name:"Księżyc", color:"#fff4b8" }, { body:Body.Venus, name:"Wenus", color:"#fff3d4" },
  { body:Body.Jupiter, name:"Jowisz", color:"#fdc99c" }, { body:Body.Mars, name:"Mars", color:"#ff9477" },
  { body:Body.Saturn, name:"Saturn", color:"#deb994" }, { body:Body.Mercury, name:"Merkury", color:"#b9c9d8" },
];
const formatDay = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"});
function localInstant(day:string, minutes:number) {
  const noon = new Date(day + "T12:00:00Z");
  const hour = Number(new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",hourCycle:"h23"}).format(noon));
  return new Date(Date.parse(day + "T00:00:00Z") + (minutes - (hour-12)*60)*60000);
}
export default function EveningSky() {
  const [day,setDay] = useState("");
  const [city,setCity] = useState<keyof typeof cities>("Gdańsk");
  const [minutes,setMinutes] = useState(21*60);
  const [selected,setSelected] = useState(Body.Moon);
  useEffect(()=>{const tick=()=>setDay(formatDay.format(new Date())); tick(); const timer=setInterval(tick,60000);return ()=>clearInterval(timer);},[]);
  const sky = useMemo(()=>{
    if (!day) return null;
    const time = localInstant(day,minutes);
    const observer = new Observer(cities[city][0],cities[city][1],0);
    function position(body:Body) {
      const eq = Equator(body,time,observer,true,true);
      return Horizon(time,observer,eq.ra,eq.dec,"normal");
    }
    return {sun:position(Body.Sun).altitude, points:objects.map(o=>({...o,...position(o.body)}))};
  },[day,minutes,city]);
  const active = sky?.points.find(p=>p.body===selected);
  const hour = String(Math.floor(minutes/60)).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0");
  const directions=["N","NE","E","SE","S","SW","W","NW"];
  return <section className={styles.evening} aria-label="Symulacja wieczornego nieba">
    <div><small>Obserwacje z Polski</small><h2>Wieczorne niebo</h2>
      <label>Miejscowość <select value={city} onChange={e=>setCity(e.target.value as keyof typeof cities)}>{Object.keys(cities).map(c=><option key={c}>{c}</option>)}</select></label>
      <label className={styles.time}>Godzina w Polsce <strong>{hour}</strong><input type="range" min={960} max={1425} step={15} value={minutes} aria-valuetext={hour} onChange={e=>setMinutes(Number(e.target.value))}/></label>
      <div className={styles.chips}>{objects.map(o=><button key={o.body} aria-pressed={selected===o.body} onClick={()=>setSelected(o.body)}>{o.name}</button>)}</div>
      <p aria-live="polite">{active ? active.altitude >= 0 ? active.name+" · "+Math.round(active.altitude)+"° nad horyzontem · "+directions[Math.round(active.azimuth/45)%8] : active.name+" jest pod horyzontem." : "Obliczanie położenia…"}</p>
    </div>
    <div className={styles.skyFrame} style={{backgroundColor:sky && sky.sun > -18 ? "hsl("+ (225-Math.max(0,sky.sun+18)*0.7)+" 35% "+Math.min(46,12+(sky.sun+18)*1.3)+"%)" : "#101525"}}>
      <div className={styles.dome}><i>N</i><i>W</i><i>S</i><i>E</i>
      {sky?.points.filter(o=>o.altitude>=0).map(o=>{const radius=(90-o.altitude)/90*44,az=o.azimuth*Math.PI/180;
        return <button key={o.body} aria-label={o.name} title={o.name} className={styles.skyDot} onClick={()=>setSelected(o.body)} style={{left:(50-radius*Math.sin(az))+"%",top:(50-radius*Math.cos(az))+"%",color:o.color}} aria-pressed={o.body===selected}><b/>{o.body===selected&&<span>{o.name}</span>}</button>;
      })}</div>
      <small>Zenit pośrodku · horyzont na brzegu</small>
    </div>
  </section>;
}
