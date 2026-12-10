"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowUpRight,Expand,Minimize,MapPin,X} from "lucide-react";
import type {AtlasObservationConfig} from "@/lib/atlas/observation-config";
type SkyTarget=Extract<AtlasObservationConfig,{kind:"fixed"}>&{slug:string};
import css from "./AtlasExperience.module.css";
import s from "./AtlasObservation.module.css";
const cities=[{name:"Gdańsk",lat:54.352,lon:18.6466},{name:"Warszawa",lat:52.2297,lon:21.0122},{name:"Kraków",lat:50.0647,lon:19.945},{name:"Wrocław",lat:51.1079,lon:17.0385},{name:"Poznań",lat:52.4064,lon:16.9252},{name:"Szczecin",lat:53.4285,lon:14.5528}];
const rad=Math.PI/180;
function horizontal(date:Date,lat:number,lon:number,target:SkyTarget){
 const jd=date.getTime()/86400000+2440587.5,d=jd-2451545,t=d/36525;
 const h=((280.46061837+360.98564736629*d+0.000387933*t*t-t*t*t/38710000+lon-target.ra)%360)*rad;
 const dec=target.dec*rad,p=lat*rad;
 return {altitude:Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(h))/rad,azimuth:(Math.atan2(-Math.sin(h)*Math.cos(dec),Math.sin(dec)*Math.cos(p)-Math.cos(dec)*Math.sin(p)*Math.cos(h))/rad+360)%360};
}
const format=(v:number)=>v.toLocaleString("pl-PL",{maximumFractionDigits:3})+"°";
export default function AtlasObservation({target,name}:{target:SkyTarget;name:string}){
 const [open,setOpen]=useState(false),[expanded,setExpanded]=useState(false),[native,setNative]=useState(false),[observe,setObserve]=useState(false);
 const [city,setCity]=useState(cities[0]),[now,setNow]=useState<Date|null>(null),[geoError,setGeoError]=useState("");
 const shell=useRef<HTMLDivElement>(null),launch=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!observe)return;const tick=()=>setNow(new Date());tick();const id=setInterval(tick,60000);return()=>clearInterval(id)},[observe]);
 useEffect(()=>{const change=()=>setNative(document.fullscreenElement===shell.current);document.addEventListener("fullscreenchange",change);return()=>document.removeEventListener("fullscreenchange",change)},[]);
 useEffect(()=>{if(!expanded)return;const before=document.body.style.overflow;document.body.style.overflow="hidden";const key=(e:KeyboardEvent)=>{if(e.key==="Escape")setExpanded(false)};document.addEventListener("keydown",key);return()=>{document.body.style.overflow=before;document.removeEventListener("keydown",key)}},[expanded]);
 async function full(){if(expanded){setExpanded(false);return}if(document.fullscreenElement===shell.current){await document.exitFullscreen();return}try{if(!shell.current?.requestFullscreen)throw Error();await shell.current.requestFullscreen()}catch{setExpanded(true)}}
 async function close(){if(document.fullscreenElement===shell.current)await document.exitFullscreen().catch(()=>{});setExpanded(false);setOpen(false);requestAnimationFrame(()=>launch.current?.focus())}
 const locate=()=>{setGeoError("");if(!navigator.geolocation){setGeoError("Brak obsługi geolokalizacji.");return}navigator.geolocation.getCurrentPosition(p=>setCity({name:"Moja lokalizacja",lat:p.coords.latitude,lon:p.coords.longitude}),()=>setGeoError("Nie udało się odczytać lokalizacji. Wybierz miasto."),{timeout:10000,maximumAge:600000})};
 const pos=observe&&now?horizontal(now,city.lat,city.lon,target):null;
 const params=new URLSearchParams({slug:target.slug,ra:String(target.ra),dec:String(target.dec),fov:String(target.fov),id:target.id,survey:target.survey});
 const poster=new URLSearchParams({hips:target.survey==="infrared"?"CDS/P/2MASS/color":"CDS/P/DSS2/color",width:"900",height:"480",fov:String(target.fov),projection:"TAN",coordsys:"icrs",ra:String(target.ra),dec:String(target.dec),format:"jpg"});
 const external="https://aladin.cds.unistra.fr/AladinLite/?"+new URLSearchParams({target:target.ra+" "+target.dec,fov:String(target.fov),survey:target.survey==="infrared"?"P/2MASS/color":"P/DSS2/color"});
 return <section id="obserwacja" className={css.section}>
 <p className={css.kicker}>Atlas obserwacyjny / {target.id}</p><h2>Położenie na niebie</h2>
 <p className={s.intro}>Rzeczywiste obrazy nieba wokół obiektu {name}. Otwórz mapę, aby zmienić skalę, pasmo obserwacji lub włączyć katalog gwiazd.</p>
 <div ref={shell} className={s.map+(expanded?" "+s.expanded:"")+(open?" "+s.active:"")}>
 {open?<><div className={s.toolbar}><span>{target.id} · Aladin Lite</span><button type="button" onClick={full}>{native||expanded?<Minimize size={16}/>:<Expand size={16}/>} {native||expanded?"Pomniejsz":"Pełny ekran"}</button><button type="button" onClick={close}><X size={17}/> Zamknij</button></div><iframe title={"Mapa nieba — "+name} src={"/atlas-sky-m31.html?"+params} className={s.frame} allow="fullscreen" allowFullScreen/></>:
 <div className={s.poster}><img src={"https://alasky.cds.unistra.fr/hips-image-services/hips2fits?"+poster} alt={"Przegląd nieba — okolica "+name} loading="lazy"/><div><span>{target.id} / {target.survey==="infrared"?"2MASS":"DSS2"}</span><button ref={launch} type="button" onClick={()=>setOpen(true)}>Otwórz mapę nieba <ArrowUpRight size={17}/></button></div></div>}
 </div>
 <div className={s.mapFoot}><span>Aladin Lite / CDS · {target.survey==="infrared"?"2MASS":"DSS2"} · pole startowe {target.fov}°</span><a href={external} target="_blank" rel="noreferrer">Otwórz w Aladin <ArrowUpRight size={13}/></a></div>
 <dl className={s.coords}><div><dt>Gwiazdozbiór</dt><dd>{target.constellation||"Nie ustalono"}</dd></div><div><dt>Rektascensja (ICRS)</dt><dd>{format(target.ra)}</dd></div><div><dt>Deklinacja (ICRS)</dt><dd>{format(target.dec)}</dd></div></dl>
 <div className={s.observe}><button type="button" aria-expanded={observe} onClick={()=>setObserve(!observe)}><MapPin size={17}/> {observe?"Ukryj obliczenia":"Sprawdź położenie z mojego miejsca"}</button>
 {observe&&<div className={s.observation}><label htmlFor="atlas-city">Miejsce obserwacji</label><div className={s.city}><select id="atlas-city" value={city.name} onChange={e=>{const c=cities.find(c=>c.name===e.target.value);if(c)setCity(c)}}>{cities.map(c=><option key={c.name}>{c.name}</option>)}{city.name==="Moja lokalizacja"&&<option>Moja lokalizacja</option>}</select><button type="button" onClick={locate}><MapPin size={15}/> Użyj GPS</button></div>{geoError&&<p role="status">{geoError}</p>}
 <div className={s.live}><div><small>Wysokość nad horyzontem</small><strong>{pos?format(pos.altitude):"—"}</strong></div><div><small>Azymut (od północy)</small><strong>{pos?format(pos.azimuth):"—"}</strong></div></div>
 <p>{pos?pos.altitude>=0?"Nad horyzontem geometrycznym":"Pod horyzontem geometrycznym":"Obliczanie…"}. To przybliżona pozycja bez korekty precesji i refrakcji; nie gwarantuje widoczności. Zależy ona od jasności obiektu, zmierzchu, pogody i sprzętu. Lokalizacja jest przetwarzana w przeglądarce.</p></div>}</div>
 <p className={s.source}>Współrzędne orientacyjne: <a href={target.source} target="_blank" rel="noreferrer">SIMBAD / CDS</a> · <a href="https://www.astropixels.com/messier/messiercat.html" target="_blank" rel="noreferrer">katalog Messiera</a>. <a href="https://gea.esac.esa.int/archive/documentation/GDR4/index.html" target="_blank" rel="noreferrer">Gaia DR4 / ESA, DPAC</a> — źródła na linii widzenia, nie potwierdzone składniki obiektu. Nie każdy obiekt jest widoczny optycznie.</p>
 </section>;
}
