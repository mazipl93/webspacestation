"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowUpRight,Expand,Minimize,X,RefreshCw} from "lucide-react";
import type {AtlasObservationConfig} from "@/lib/atlas/observation-config";
type MovingTarget=Extract<AtlasObservationConfig,{kind:"moving"}>&{slug:string};
import css from "./AtlasExperience.module.css";
import s from "./AtlasObservation.module.css";
type Position={ra:number;dec:number;epoch:string};
export default function AtlasMovingObservation({target,name}:{target:MovingTarget;name:string}){
 const [pos,setPos]=useState<Position|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(false),[expanded,setExpanded]=useState(false),[native,setNative]=useState(false);
 const shell=useRef<HTMLDivElement>(null),abort=useRef<AbortController|null>(null);
 useEffect(()=>()=>abort.current?.abort(),[]);
 useEffect(()=>{const change=()=>setNative(document.fullscreenElement===shell.current);document.addEventListener("fullscreenchange",change);return()=>document.removeEventListener("fullscreenchange",change)},[]);
 useEffect(()=>{if(!expanded)return;const before=document.body.style.overflow;document.body.style.overflow="hidden";const key=(e:KeyboardEvent)=>{if(e.key==="Escape")setExpanded(false)};document.addEventListener("keydown",key);return()=>{document.body.style.overflow=before;document.removeEventListener("keydown",key)}},[expanded]);
 async function load(){abort.current?.abort();const controller=new AbortController();abort.current=controller;setBusy(true);setError(false);try{const res=await fetch("/api/atlas/ephemeris?slug="+encodeURIComponent(target.slug),{signal:controller.signal,cache:"no-store"});if(!res.ok)throw Error();const data=await res.json() as Position;if(!Number.isFinite(data.ra)||!Number.isFinite(data.dec)||!data.epoch)throw Error();setPos(data)}catch{if(!controller.signal.aborted)setError(true)}finally{if(!controller.signal.aborted)setBusy(false)}}
 async function full(){if(expanded){setExpanded(false);return}if(document.fullscreenElement===shell.current){await document.exitFullscreen();return}try{if(!shell.current?.requestFullscreen)throw Error();await shell.current.requestFullscreen()}catch{setExpanded(true)}}
 async function close(){abort.current?.abort();if(document.fullscreenElement===shell.current)await document.exitFullscreen().catch(()=>{});setExpanded(false);setPos(null);setBusy(false)}
 const params=pos?new URLSearchParams({slug:target.slug,ra:String(pos.ra),dec:String(pos.dec),fov:String(target.fov),id:name,moving:"1",epoch:pos.epoch,survey:target.survey}):null;
 return <section id="obserwacja" className={css.section}>
 <p className={css.kicker}>Atlas obserwacyjny / Układ Słoneczny</p><h2>Położenie na niebie</h2>
 <p className={s.intro}>Pozycja {name} zmienia się względem gwiazd. Oblicz aktualne współrzędne z efemeryd NASA JPL Horizons i zobacz je na mapie nieba.</p>
 {target.slug==="slonce"&&<p className={s.intro}>Uwaga: nigdy nie obserwuj Słońca bez odpowiedniego filtra słonecznego umieszczonego przed optyką.</p>}
 <div ref={shell} className={s.map+(expanded?" "+s.expanded:"")+(pos?" "+s.active:"")}>
 {pos&&params?<><div className={s.toolbar}><span>{name} · {new Date(pos.epoch).toLocaleString("pl-PL",{timeZone:"UTC"})} UTC</span><button type="button" disabled={busy} onClick={load}><RefreshCw size={15}/> Odśwież</button><button type="button" onClick={full}>{native||expanded?<Minimize size={16}/>:<Expand size={16}/>} {native||expanded?"Pomniejsz":"Pełny ekran"}</button><button type="button" onClick={close}><X size={17}/> Zamknij</button></div><iframe key={params.toString()} title={"Pozycja na niebie — "+name} src={"/atlas-sky-m31.html?"+params} className={s.frame} allow="fullscreen" allowFullScreen/></>:
 <div className={s.poster}><div><span>NASA JPL HORIZONS / ALADIN LITE</span><button type="button" onClick={load} disabled={busy}>{busy?"Pobieranie efemerydy…":"Pokaż aktualne położenie"} <ArrowUpRight size={17}/></button></div></div>}
 </div>
 {error&&<p role="status" className={s.source}>Nie udało się pobrać aktualnych efemeryd. {pos?"Poprzednia pozycja pozostaje na mapie. ":""}Spróbuj ponownie.</p>}
 {pos&&<dl className={s.coords}><div><dt>Rektascensja ICRF</dt><dd>{pos.ra.toLocaleString("pl-PL",{maximumFractionDigits:4})}°</dd></div><div><dt>Deklinacja ICRF</dt><dd>{pos.dec.toLocaleString("pl-PL",{maximumFractionDigits:4})}°</dd></div><div><dt>Epoka pomiaru (UTC)</dt><dd>{new Date(pos.epoch).toLocaleTimeString("pl-PL",{timeZone:"UTC",hour:"2-digit",minute:"2-digit"})}</dd></div></dl>}
 <p className={s.source}>Źródło: <a href="https://ssd.jpl.nasa.gov/horizons/" target="_blank" rel="noreferrer">NASA JPL Horizons</a> · Aladin Lite / CDS. Znacznik pokazuje położenie względem środka Ziemi, nie zdjęcie obiektu na żywo. Tło stanowi archiwalny przegląd nieba. Położenie z konkretnego miejsca może się różnić, szczególnie dla Księżyca. Widoczność wymaga uwzględnienia jasności, zmierzchu, pogody i sprzętu.</p>
 </section>;
}
