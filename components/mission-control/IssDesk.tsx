"use client";
import {useEffect,useRef,useState} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {ArrowUpRight,LocateFixed,RefreshCw} from "lucide-react";
import type {IssTrack2D} from "@/lib/ops/iss-orbit-geo";
import type {IssPolandPass} from "@/lib/ops/iss-poland-passes.types";
import {formatPassWindow,formatPassDuration,formatPassSummary,formatPassPeak} from "@/lib/ops/format-iss-pass";
import css from "./IssDesk.module.css";
const OrbitMap=dynamic(()=>import("./IssMap2D"),{ssr:false,loading:()=> <div className={css.globeLoading}>Ładowanie mapy…</div>});
const cities=[{name:"Środek Polski",lat:52.1201,lon:19.4615},{name:"Gdańsk",lat:54.35,lon:18.65},{name:"Warszawa",lat:52.23,lon:21.01},{name:"Kraków",lat:50.06,lon:19.94},{name:"Wrocław",lat:51.11,lon:17.04},{name:"Poznań",lat:52.41,lon:16.93},{name:"Szczecin",lat:53.43,lon:14.55},{name:"Białystok",lat:53.13,lon:23.17}];
type Location={name:string;lat:number;lon:number};
type PassPayload={passes:IssPolandPass[];computedAt:string;source?:string;tleAt?:string};
const number=(n:number|undefined,d=0)=>n!==undefined&&Number.isFinite(n)?n.toLocaleString("pl-PL",{maximumFractionDigits:d}):"Brak danych";
const time=(s:number)=>new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit",second:"2-digit",day:"numeric",month:"short"}).format(new Date(s*1000));
function useTrack(){
 const [track,setTrack]=useState<IssTrack2D|null>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{let disposed=false;let active:AbortController|null=null;let timer:ReturnType<typeof setTimeout>;
 async function refresh(){if(disposed||document.hidden||active)return;clearTimeout(timer);const ctl=new AbortController();active=ctl;const timeout=setTimeout(()=>ctl.abort(),12000);try{const res=await fetch("/api/ops/iss-track?view=2d",{signal:ctl.signal});if(!res.ok)throw Error();const v=await res.json() as IssTrack2D;if(!v.iss||!Number.isFinite(v.iss.timestamp)||!Array.isArray(v.orbitPast)||!Array.isArray(v.orbitFuture))throw Error();if(!disposed){setTrack(v);setFailed(false)}}catch{if(!disposed&&!document.hidden)setFailed(true)}finally{clearTimeout(timeout);active=null;if(!disposed&&!document.hidden)timer=setTimeout(refresh,20000)}}
 const visibility=()=>{clearTimeout(timer);if(!document.hidden)void refresh();else active?.abort()};
 void refresh();document.addEventListener("visibilitychange",visibility);return()=>{disposed=true;clearTimeout(timer);active?.abort();document.removeEventListener("visibilitychange",visibility)}
 },[]);return {track,failed};
}
export default function IssDesk(){
 const observations = useRef<HTMLElement>(null);
 const [loadPasses,setLoadPasses]=useState(false);
 const [location,setLocation]=useState<Location>(cities[0]),[payload,setPayload]=useState<PassPayload|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(""),[gpsError,setGpsError]=useState(""),[refresh,setRefresh]=useState(0),[lat,setLat]=useState(""),[lon,setLon]=useState("");
 const {track,failed}=useTrack();
 useEffect(()=>{
  if(!observations.current)return;
  const observer = new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){setLoadPasses(true);observer.disconnect()}
  },{rootMargin:"200px"});
  observer.observe(observations.current);
  return ()=>observer.disconnect();
 },[]);
 useEffect(()=>{if(!loadPasses)return;const ctl=new AbortController();setPayload(null);setBusy(true);setError("");const timeout=setTimeout(()=>ctl.abort(),20000);const q=new URLSearchParams({limit:"10"});if(location.name!==cities[0].name){q.set("lat",location.lat.toFixed(2));q.set("lon",location.lon.toFixed(2))}
 fetch("/api/ops/iss-passes?"+q,{signal:ctl.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const v=await r.json() as PassPayload;if(!Array.isArray(v.passes))throw Error();if(!ctl.signal.aborted)setPayload(v)}).catch(()=>{if(!ctl.signal.aborted)setError("Nie udało się pobrać prognozy przelotów.")}).finally(()=>{if(!ctl.signal.aborted)setBusy(false);clearTimeout(timeout)});
 // Timeout is distinct from unmount and must not leave the interface in a loading state.
 const onAbort=()=>{setBusy(false);setError("Pobieranie przerwane. Spróbuj ponownie.")};ctl.signal.addEventListener("abort",onAbort);return()=>{ctl.signal.removeEventListener("abort",onAbort);clearTimeout(timeout);ctl.abort()}
 },[location,refresh,loadPasses]);
 function gps(){setGpsError("");if(!navigator.geolocation){setGpsError("Geolokalizacja niedostępna.");return}navigator.geolocation.getCurrentPosition(p=>setLocation({name:"Moja lokalizacja",lat:Math.round(p.coords.latitude*100)/100,lon:Math.round(p.coords.longitude*100)/100}),()=>setGpsError("Nie udało się uzyskać lokalizacji. Wybierz miasto lub podaj współrzędne."),{timeout:10000,maximumAge:300000})}
 const iss=track?.iss;const next=payload?.passes[0];
 return <>
 <div className={css.head}><div><h2>Orbita okołoziemska</h2></div></div>
 <div className={css.orbital}><OrbitMap track={track} observer={location}/></div>
 <div className={css.legend}><span><i/> Tor przebyty</span><span><i className={css.future}/> Tor przewidywany</span><span><i className={css.observer}/> Miejsce obserwacji</span></div>
 {iss&&<dl className={css.telemetry}><div><dt>Wysokość</dt><dd>{number(iss.altitudeKm,1)} <small>km</small></dd></div><div><dt>Prędkość orbitalna</dt><dd>{number(iss.velocityKmh)} <small>km/h</small></dd></div><div><dt>Szerokość</dt><dd>{number(iss.latitude,2)}°</dd></div><div><dt>Długość</dt><dd>{number(iss.longitude,2)}°</dd></div></dl>}
 <p className={css.note} role={iss&&!failed?undefined:"status"}>{iss?`Pozycja obliczona o ${time(iss.timestamp)} (czas polski).${failed?" Aktualizacja nie powiodła się. Mapa pokazuje ostatnią dostępną pozycję.":""}`:failed?"Pozycja ISS jest chwilowo niedostępna. Ponawiam pobieranie.":"Pobieranie aktualnej pozycji ISS…"}</p>
 <section ref={observations} className={css.observations}><div className={css.head}><div><span className={css.kicker}>Obserwacje / 10 dni</span><h2>Kiedy zobaczę ISS?</h2></div><button type="button" disabled={busy&&loadPasses} className={css.action} onClick={()=>{setLoadPasses(true);setRefresh(i=>i+1)}}><RefreshCw size={15}/> Odśwież</button></div>
 <div className={css.place}><label>Wybierz miejsce<select value={cities.some(c=>c.name===location.name)?location.name:"custom"} onChange={e=>{const c=cities.find(c=>c.name===e.target.value);if(c)setLocation(c)}}>{cities.map(c=><option key={c.name}>{c.name}</option>)}{!cities.some(c=>c.name===location.name)&&<option value="custom">{location.name}</option>}</select></label><button type="button" className={css.action} onClick={gps}><LocateFixed size={17}/> Użyj GPS</button><details className={css.coordinates}><summary>Współrzędne ręczne</summary><form onSubmit={e=>{e.preventDefault();const a=Number(lat),b=Number(lon);if(lat.trim()&&lon.trim()&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180)setLocation({name:"Wybrane współrzędne",lat:a,lon:b})}}><input aria-label="Szerokość geograficzna" type="number" step="any" min="-90" max="90" value={lat} onChange={e=>setLat(e.target.value)} required placeholder="Szerokość"/><input aria-label="Długość geograficzna" type="number" step="any" min="-180" max="180" value={lon} onChange={e=>setLon(e.target.value)} required placeholder="Długość"/><button className={css.action}>Zastosuj</button></form></details></div>{gpsError&&<p role="status">{gpsError}</p>}
 {!loadPasses?null:busy?<p role="status" className={css.note}>Obliczanie widocznych przelotów…</p>:error?<p role="status" className={css.note}>{error}</p>:next?<><div className={css.next}><div><span className={css.kicker}>Najbliższy przewidywany przelot</span><h3>{formatPassPeak(next)}</h3><p>{formatPassWindow(next)} · czas polski</p></div><div><span>Maks. wysokość nad horyzontem</span><strong>{number(next.maxElevationDeg)}°</strong><p>{formatPassSummary(next)}</p></div></div><ol className={css.passes}>{payload?.passes.map(pass=><li key={pass.id}><time dateTime={pass.maxAt}>{formatPassWindow(pass)}</time><span>{formatPassSummary(pass)}</span><span>{formatPassDuration(pass.durationSec)}</span></li>)}</ol></>:<p className={css.note}>Brak przewidywanych widocznych przelotów w zwróconych danych dla tej lokalizacji.</p>}
 <p className={css.note}>{payload?"Źródło: "+(payload.source==="n2yo"?"N2YO":"Obliczenia orbitalne")+" · obliczono "+time(Date.parse(payload.computedAt)/1000)+". ":""}Prognoza nie uwzględnia chmur, przeszkód terenowych ani zmian orbity. GPS jest opcjonalny; współrzędne zaokrąglone do 0,01° są wysyłane do serwera w celu obliczeń.</p>
 </section><div className={css.related}><Link href="/starty">Harmonogram startów rakiet <ArrowUpRight size={17}/></Link><Link href="/atlas-kosmosu/bliski-kosmos">ISS i bliski kosmos w Atlasie <ArrowUpRight size={17}/></Link></div>
 </>
}
