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
  const [selected,setSelected] = useState<Body | null>(null);
  const [bearing,setBearing] = useState<number | null>(null);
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
  const visible = sky?.points.filter(point => point.altitude >= 0) ?? [];
  const active = sky?.points.find(point => point.body === selected)
    ?? visible.find(point => point.body === Body.Moon)
    ?? visible[0];
  const directions = ["Północ","Północny wschód","Wschód","Południowy wschód","Południe","Południowy zachód","Zachód","Północny zachód"];
  const abbreviations = ["N","NE","E","SE","S","SW","W","NW"];
  const direction = (degrees: number) => Math.round(degrees / 45) % 8;
  const center = bearing ?? (active && active.altitude >= 0 ? direction(active.azimuth) * 45 : 180);
  const hour = String(Math.floor(minutes/60)).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0");
  const x = (azimuth: number) => 50 + (((azimuth - center + 540) % 360) - 180) / 160 * 100;
  const glow = Math.max(0, Math.min(1, ((sky?.sun ?? -18) + 18) / 22));
  const selectObject = (body: Body) => { setSelected(body); setBearing(null); };
  return <section className={styles.evening} aria-label="Symulacja wieczornego nieba">
    <div>
      <small>Obserwacje z Polski</small>
      <h2>Wieczorne niebo</h2>
      <label>Miejscowość <select value={city} onChange={e=>{setCity(e.target.value as keyof typeof cities);setBearing(null);}}>{Object.keys(cities).map(c=><option key={c}>{c}</option>)}</select></label>
      <label className={styles.time}>Godzina w Polsce <strong>{hour}</strong><input type="range" min={960} max={1425} step={15} value={minutes} aria-valuetext={hour} onChange={e=>setMinutes(Number(e.target.value))}/></label>
      <div className={styles.chips}>{objects.map(o=>{
        const above = visible.some(point => point.body === o.body);
        return <button key={o.body} aria-pressed={active?.body===o.body} aria-label={o.name + (above ? "" : ", pod horyzontem")} onClick={()=>selectObject(o.body)}>
          {o.name}{sky && !above && <span aria-hidden="true"> ↓</span>}
        </button>;
      })}</div>
      <p aria-live="polite">{!sky ? "Obliczanie położenia…" : active ? active.altitude >= 0 ? <><strong>{active.name}</strong> · {directions[direction(active.azimuth)]}, <strong>{Math.round(active.altitude)}° nad horyzontem</strong>.{sky.sun >= 0 && " Słońce jest jeszcze nad horyzontem."}</> : <>{active.name} jest pod horyzontem. Przesuń godzinę lub wybierz inny obiekt.</> : "O tej godzinie żaden z tych obiektów nie jest nad horyzontem."}</p>
    </div>
    <div className="min-w-0 bg-[#121b2c] px-3 py-4 text-[#ecf3ff] sm:px-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm"><strong>Patrzysz na {["północ","północny wschód","wschód","południowy wschód","południe","południowy zachód","zachód","północny zachód"][direction(center)]}</strong>
        <div className={styles.chips}><button type="button" aria-label="Obróć widok w lewo" onClick={()=>setBearing((center+315)%360)}>←</button><button type="button" aria-label="Obróć widok w prawo" onClick={()=>setBearing((center+45)%360)}>→</button></div>
      </div>
      <div className="relative min-h-64 overflow-hidden rounded-xl border border-white/25" style={{background:`linear-gradient(180deg,hsl(222 45% ${15+glow*21}%),hsl(${218-glow*182} 48% ${31+glow*28}%))`}}>
        <div className="absolute inset-x-7 inset-y-0">
          {[30,60,90].map(altitude=><div key={altitude} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/40" style={{bottom:(22+altitude/90*70)+"%"}}><span className="absolute -left-6 -top-2 text-[10px]">{altitude}°</span></div>)}
          {abbreviations.map((label,i)=>({label,x:x(i*45)})).filter(t=>t.x>=0&&t.x<=100).map(t=><span key={t.label} className="absolute bottom-[11%] z-10 -translate-x-1/2 text-xs font-bold" style={{left:t.x+"%"}}>{t.label}</span>)}
          {visible.map(point=>({...point,x:x(point.azimuth)})).filter(point=>point.x>=0&&point.x<=100).map(point=><button key={point.body} type="button"
            style={{left:point.x+"%",bottom:(22+point.altitude/90*70)+"%",color:point.color}}
            className={`absolute z-20 flex min-h-9 -translate-x-1/2 translate-y-1/2 items-center gap-1 rounded-full bg-[#0d1728]/95 px-2 text-xs shadow-lg ${active?.body===point.body ? "z-30 ring-1 ring-white" : ""}`}
            onClick={()=>selectObject(point.body)} aria-pressed={active?.body===point.body}>
            <span aria-hidden="true" className="text-sm">{point.body===Body.Moon ? "☾" : "✦"}</span><span>{point.name}</span>
          </button>)}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] border-t border-white/70 bg-[#0b111c]">
          <div className="absolute inset-0 bg-[#273849]" style={{clipPath:"polygon(0 40%,7% 25%,12% 39%,22% 55%,33% 29%,44% 60%,58% 47%,67% 31%,81% 58%,91% 37%,100% 48%,100% 100%,0 100%)"}}/>
        </div>
      </div>
      <small className="mt-2 block text-[#c5d2e7]">Jasna linia to horyzont (0°). Symulacja dla wybranego miasta i godziny.</small>
    </div>
  </section>;
}
