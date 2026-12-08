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
const photos: Partial<Record<Body, string>> = {
  [Body.Moon]: "PIA00302", [Body.Venus]: "PIA00104", [Body.Jupiter]: "PIA02873",
  [Body.Mars]: "PIA00407", [Body.Saturn]: "PIA11141", [Body.Mercury]: "PIA15160",
};

function Avatar({body, large = false}: {body: Body; large?: boolean}) {
  const id = photos[body];
  if (!id) return null;
  const src = `https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/${id.slice(0,5).toLowerCase()}/${id.toLowerCase()}/${id}.jpg?fit=clip&h=128&w=128`;
  return <img src={src} alt="" width={large ? 42 : 29} height={large ? 42 : 29} loading="lazy"
    className={`shrink-0 rounded-full bg-black object-contain ${large ? "size-[42px]" : "size-[29px]"}`}/>;
}

const timeZone = "Europe/Warsaw";
const clock = new Intl.DateTimeFormat("pl-PL",{timeZone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const calendar = new Intl.DateTimeFormat("pl-PL",{timeZone:"UTC",weekday:"short",day:"numeric",month:"short",year:"numeric"});
const offsetHours = new Intl.DateTimeFormat("en",{timeZone,timeZoneName:"longOffset"});
const formatDay = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"});
function midnight(day: string) {
  const target = Date.parse(day + "T00:00:00Z");
  const zone = offsetHours.formatToParts(target).find(part => part.type === "timeZoneName")?.value;
  const match = zone?.match(/GMT([+-])(\d{2}):(\d{2})/);
  const offset = match ? (Number(match[2]) * 60 + Number(match[3])) * (match[1] === "-" ? -1 : 1) : 0;
  return target - offset * 60000;
}

function moveDay(day: string, offset: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + offset * 86400000).toISOString().slice(0,10);
}

function altitudeHint(altitude: number) {
  if (altitude < 15) return "tuż nad horyzontem";
  if (altitude < 35) return "nisko nad horyzontem";
  if (altitude < 55) return "mniej więcej w połowie drogi od horyzontu do punktu nad głową";
  return altitude < 75 ? "wysoko nad horyzontem" : "prawie nad głową";
}

const panoramas = {
  day: {image:"https://cdn.eso.org/images/screen/vlt_atudorica032-cc.jpg",source:"https://www.eso.org/public/images/vlt_atudorica032-cc/",credit:"A. Tudorica/ESO"},
  night: {image:"https://cdn.eso.org/images/screen/vlt-mw-potw.jpg",source:"https://www.eso.org/public/images/vlt-mw-potw/",credit:"ESO/H.H. Heyer"},
};

export default function EveningSky() {
  const [now,setNow] = useState<number | null>(null);
  const [pickedDay,setPickedDay] = useState<string | null>(null);
  const [city,setCity] = useState<keyof typeof cities>("Gdańsk");
  const [chosenMinutes,setMinutes] = useState<number | null>(null);
  const [selected,setSelected] = useState<Body | null>(null);
  const [bearing,setBearing] = useState<number | null>(null);
  useEffect(()=>{
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 15000);
    window.addEventListener("focus",tick);
    return () => {clearInterval(timer);window.removeEventListener("focus",tick);};
  },[]);
  const today = now === null ? "" : formatDay.format(now);
  const days = today ? Array.from({length:7},(_,i)=>moveDay(today,i)) : [];
  const day = pickedDay && days.includes(pickedDay) ? pickedDay : today;
  const firstMinute = day ? midnight(day) : 0;
  const last = day ? (midnight(moveDay(day,1))-firstMinute)/60000 - 1 : 1439;
  const minutes = Math.min(last, chosenMinutes ?? (now === null ? 0 : Math.floor((now-midnight(today))/60000)));
  const hour = day ? clock.format(firstMinute + minutes*60000) : "–";
  const observer = useMemo(()=>new Observer(cities[city][0],cities[city][1],0),[city]);
  const sky = useMemo(()=>{
    if (!day) return null;
    const time = new Date(firstMinute + minutes*60000);
    function position(body:Body) {
      const eq = Equator(body,time,observer,true,true);
      return Horizon(time,observer,eq.ra,eq.dec,body === Body.Sun ? undefined : "normal");
    }
    return {sun:position(Body.Sun), points:objects.map(o=>({...o,...position(o.body)}))};
  },[day,firstMinute,minutes,observer]);
  const visible = sky?.points.filter(point => point.altitude >= 0) ?? [];
  const active = sky?.points.find(point => point.body === selected)
    ?? visible.find(point => point.body === Body.Moon)
    ?? visible[0];
  const directions = ["Północ","Północny wschód","Wschód","Południowy wschód","Południe","Południowy zachód","Zachód","Północny zachód"];
  const abbreviations = ["N","NE","E","SE","S","SW","W","NW"];
  const direction = (degrees: number) => Math.round(degrees / 45) % 8;
  const center = bearing ?? (active && active.altitude >= 0 ? direction(active.azimuth) * 45 : 180);
  const x = (azimuth: number) => 50 + (((azimuth - center + 540) % 360) - 180) / 160 * 100;
  const glow = Math.max(0, Math.min(1, ((sky?.sun.altitude ?? -18) + 18) / 22));
  const daylight = !!sky && sky.sun.altitude >= -0.833;
  const panorama = daylight ? panoramas.day : panoramas.night;
  const moon = sky?.points.find(point => point.body === Body.Moon);
  const scenePosition = ({azimuth, altitude}: {azimuth:number; altitude:number}) => ({
    left: (10 + azimuth / 360 * 80) + "%",
    bottom: Math.max(-12, 12 + altitude * 0.8) + "%",
  });
  const selectObject = (body: Body) => { setSelected(body); setBearing(null); };
  return <section className={styles.evening} aria-label="Niebo nad Polską">
    <div>
      <small>Obserwacje z Polski</small>
      <h2>Niebo nad Polską</h2>
      <div className={styles.skyScene} aria-hidden="true">
        <div className={styles.skyBackdrop} style={{backgroundImage:`url(${panoramas.night.image})`}} />
        <div className={styles.skyBackdrop} style={{backgroundImage:`url(${panoramas.day.image})`,opacity:daylight ? 1 : 0}} />
        {sky && <span className={styles.sceneSun} style={{...scenePosition(sky.sun),opacity:daylight ? 1 : 0}} />}
        {moon && <span className={styles.sceneMoon} style={{...scenePosition(moon),opacity:!daylight && moon.altitude >= 0 ? 1 : 0}}><Avatar body={Body.Moon} large/></span>}
      </div>
      {sky && <small className="mb-4 block text-[#d3ddeb]">{daylight ? "Słońce nad horyzontem" : moon && moon.altitude >=0 ? "Księżyc nad horyzontem" : "Noc · Księżyc pod horyzontem"}</small>}
      <label>Miejscowość <select value={city} onChange={e=>{setCity(e.target.value as keyof typeof cities);setBearing(null);}}>{Object.keys(cities).map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="mt-3">Data <select value={day} disabled={!today} onChange={event=>{setPickedDay(event.target.value);setMinutes(minutes);}}>
        {!today && <option value="">Ładowanie…</option>}
        {days.map(date=><option key={date} value={date}>{date===today ? "Dziś · " : ""}{calendar.format(new Date(date+"T12:00:00Z"))}</option>)}
      </select></label>
      <div className={styles.time}>
        <label>Godzina w Polsce <strong>{hour}</strong><input type="range" min={0} max={last} step={1} value={minutes} disabled={!today} aria-valuetext={hour} onChange={e=>setMinutes(Number(e.target.value))}/></label>
        <div className="flex items-center justify-between text-xs text-[#dae2ee]"><span>00:00</span><button type="button" className="min-h-8 rounded px-2 underline underline-offset-2" onClick={()=>{setPickedDay(null);setMinutes(null);setBearing(null);}}>Teraz</button><span>23:59</span></div>
      </div>
      <div className={styles.chips}>{objects.map(o=>{
        const above = visible.some(point => point.body === o.body);
        return <button key={o.body} aria-pressed={active?.body===o.body} aria-label={o.name + (above ? "" : ", pod horyzontem")} onClick={()=>selectObject(o.body)}>
          <span className="inline-flex items-center gap-1.5"><Avatar body={o.body}/>{o.name}</span>{sky && !above && <span aria-hidden="true"> ↓</span>}
        </button>;
      })}</div>
      <p aria-live="polite">{!sky ? "Obliczanie położenia…" : active ? active.altitude >= 0 ? <><strong>{active.name}</strong> · {directions[direction(active.azimuth)]}, <strong>{altitudeHint(active.altitude)}</strong>.{sky.sun.altitude >= 0 && " Słońce jest jeszcze nad horyzontem."}</> : <>{active.name} jest pod horyzontem. Przesuń godzinę lub wybierz inny obiekt.</> : "O tej godzinie żaden z tych obiektów nie jest nad horyzontem."}</p>
      {sky && <small className="mt-3 block text-[#d3ddeb]">Panorama poglądowa z Paranal · <a href={panorama.source} className="underline">{panorama.credit}</a> · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>}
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
            className={`absolute z-20 flex min-h-9 -translate-x-1/2 translate-y-1/2 items-center gap-1 rounded-full bg-[#0d1728]/95 p-0.5 sm:pr-2 text-xs shadow-lg ${active?.body===point.body ? "z-30 ring-1 ring-white" : ""}`}
            onClick={()=>selectObject(point.body)} aria-pressed={active?.body===point.body} title={point.name}>
            <Avatar body={point.body} large/><span className="sr-only sm:not-sr-only">{point.name}</span>
          </button>)}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] border-t border-white/70 bg-[#0b111c]">
          <div className="absolute inset-0 bg-[#273849]" style={{clipPath:"polygon(0 40%,7% 25%,12% 39%,22% 55%,33% 29%,44% 60%,58% 47%,67% 31%,81% 58%,91% 37%,100% 48%,100% 100%,0 100%)"}}/>
        </div>
      </div>
      <small className="mt-2 block text-[#c5d2e7]">Jasna linia to horyzont. Pozycje są obliczone dla wybranego miejsca i godziny. Awatary są powiększone.</small>
      <small className="mt-1 block text-[#c5d2e7]"><a className="underline" href="https://science.nasa.gov/gallery/our-solar-system-images/">Zdjęcia i dane obrazowe NASA/JPL, SSI, APL i Carnegie Institution</a></small>
    </div>
  </section>;
}
