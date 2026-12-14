"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Crosshair,MapPin,Search,Star,X} from "lucide-react";
import {cityLocation,coordinateLocation,fetchCityResults,observerDeviceZone,parseObserverLocation,type CityRow,type ObserverLocation} from "@/lib/planetarium/observer-location";
import {validObserverZone} from "@/lib/astronomy/observer-time";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import s from "./Planetarium3D.module.css";

export async function readDevicePosition(ask:boolean):Promise<{lat:number;lon:number}>{
 const native=nativeBridge();
 if(native)return native.getLocation(ask);
 if(!navigator.geolocation)throw Error("Brak geolokalizacji");
 if(!ask){
  if(!navigator.permissions)throw Error("Nie można zweryfikować uprawnień GPS");
  const p=await navigator.permissions.query({name:"geolocation"});
  if(p.state!=="granted")throw Error("Brak zgody na GPS");
 }
 return new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(
  p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude}),reject,
  {enableHighAccuracy:false,timeout:15000,maximumAge:60000}
 ));
}
type Props={
 selected:ObserverLocation|null;favorites:ObserverLocation[];assetUrl:(key:string)=>string;
 choose:(p:ObserverLocation)=>void;favorite:(p:ObserverLocation)=>void;close?:()=>void;
 storageFailed:boolean;gpsIssue?:string
};
function countryName(code:string){
 try{return new Intl.DisplayNames(["pl"],{type:"region"}).of(code)||code}catch{return code}
}
export function locationLabel(p:ObserverLocation){
 return p.name+(p.country?", "+countryName(p.country):"");
}
export default function LocationPicker(p:Props){
 const [tab,setTab]=useState<"city"|"gps"|"coordinates">("city"),[query,setQuery]=useState(""),[results,setResults]=useState<CityRow[]>([]),[count,setCount]=useState(0),[searchStatus,setSearchStatus]=useState<"idle"|"loading"|"ready"|"error">("idle");
 const [lat,setLat]=useState(""),[lon,setLon]=useState(""),[zone,setZone]=useState(""),[label,setLabel]=useState("");
 const [fix,setFix]=useState<{lat:number;lon:number}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [auto,setAuto]=useState(false),[useDeviceZone,setUseDeviceZone]=useState(false);
 const mounted=useRef(false),request=useRef(0);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;request.current++}},[]);
 const title=useRef<HTMLHeadingElement>(null),panel=useRef<HTMLElement>(null);
 useEffect(()=>{const previous=document.activeElement;title.current?.focus();return()=>{if(previous instanceof HTMLElement&&previous.isConnected)requestAnimationFrame(()=>previous.focus())}},[]);
 const zones=useMemo(()=>{
  try{return [...new Set(["UTC",observerDeviceZone(),...Intl.supportedValuesOf("timeZone")].filter((z):z is string=>!!z))]}
  catch{return ["UTC",observerDeviceZone()].filter((z):z is string=>!!z)}
 },[]);
 useEffect(()=>{
  if(tab!=="city"||!query.trim()){setResults([]);setSearchStatus("idle");return}
  const ctl=new AbortController();setResults([]);setSearchStatus("loading");
  const timer=setTimeout(()=>{void fetchCityResults(query,p.assetUrl,ctl.signal).then(result=>{
   if(!ctl.signal.aborted){setResults(result.rows);setCount(result.count);setSearchStatus("ready")}
  }).catch(()=>{if(!ctl.signal.aborted)setSearchStatus("error")})},150);
  return()=>{clearTimeout(timer);ctl.abort()};
 },[tab,query,p.assetUrl]);
 function switchTab(t:typeof tab){setTab(t);setError("");setZone("");setUseDeviceZone(false);setFix(null);setBusy(false);request.current++}
 async function gps(){
  const seq=++request.current;setBusy(true);setError("");setFix(null);
  try{
   const position=await readDevicePosition(true);
   if(!mounted.current||seq!==request.current)return;
   if(!Number.isFinite(position.lat)||!Number.isFinite(position.lon)||Math.abs(position.lat)>90||Math.abs(position.lon)>180)throw Error("Invalid GPS");
   setFix(position);
   // The device zone is a suggestion, not proof of the geographic time zone.
   setZone(observerDeviceZone()??"");setUseDeviceZone(false);
  }catch{if(mounted.current&&seq===request.current)setError("Nie udało się ustalić położenia. Sprawdź uprawnienia lub wybierz miejscowość.")}
  finally{if(mounted.current&&seq===request.current)setBusy(false)}
 }
 function saveCoordinates(){
  const place=coordinateLocation(lat,lon,zone,label);
  if(!place){setError("Podaj poprawną szerokość i długość geograficzną oraz strefę czasową.");return}
  p.choose(place);
 }
 function saveGps(){
  if(!fix||!validObserverZone(zone)){setError("Potwierdź prawidłową strefę czasową miejsca obserwacji.");return}
  const place=parseObserverLocation({id:"device:gps",name:"Lokalizacja GPS",...fix,zone,mode:"gps",auto,deviceZone:useDeviceZone,fixTime:Date.now()});
  if(place)p.choose(place);
 }
 const zoneField=<label className={s.locationField}>Strefa czasowa (IANA)
  <input list="wss-observer-zones" value={zone} placeholder="np. Europe/Warsaw" onChange={e=>{setZone(e.target.value);setUseDeviceZone(false)}} autoComplete="off"/>
  <datalist id="wss-observer-zones">{zones.map(z=><option key={z} value={z}/>)}</datalist>
 </label>;
 return <div className={s.locationOverlay}><section ref={panel} className={s.locationPanel} role="dialog" aria-modal="true" aria-labelledby="wss-location-title" onKeyDown={e=>{
  if(e.key==="Escape"&&p.close){e.stopPropagation();p.close();return}
  if(e.key!=="Tab"||!panel.current)return;
  const items=Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),a[href],select:not([disabled])")).filter(x=>x.offsetParent!==null);
  const first=items[0],last=items.at(-1);
  if(!first||!last){e.preventDefault();return}
  if(e.shiftKey&&(document.activeElement===first||document.activeElement===title.current)){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }}>
  <header><MapPin size={24}/><div><small>WSS / OBSERVATORY</small><h2 id="wss-location-title" ref={title} tabIndex={-1}>Miejsce obserwacji</h2></div>{p.close&&<button type="button" aria-label="Zamknij wybór lokalizacji" onClick={p.close}><X size={24}/></button>}</header>
  <div className={s.locationBody}>
   {!p.selected?<p>Wybierz miejsce, z którego chcesz obserwować niebo. Nie ustawiamy żadnego miasta bez Twojej decyzji.</p>:<div className={s.locationCurrent}><div><strong>{locationLabel(p.selected)}</strong><small>{p.selected.lat.toFixed(4)}°, {p.selected.lon.toFixed(4)}° · {p.selected.zone}{p.selected.mode==="gps"&&p.selected.auto?" · automatyczna":""}</small></div>{p.selected.mode!=="gps"&&<button type="button" onClick={()=>p.favorite(p.selected!)} aria-pressed={p.favorites.some(f=>f.id===p.selected!.id)} aria-label="Zapisz lub usuń lokalizację z ulubionych"><Star size={21}/></button>}</div>}
   {p.gpsIssue&&<p role="status">{p.gpsIssue}</p>}{p.storageFailed&&<p role="status">Nie można zapisać ustawienia na urządzeniu. Wybór obowiązuje do zamknięcia.</p>}
   <nav aria-label="Sposób wyboru miejsca">
    <button type="button" aria-pressed={tab==="city"} onClick={()=>switchTab("city")}>Miejscowość</button>
    <button type="button" aria-pressed={tab==="gps"} onClick={()=>switchTab("gps")}>GPS</button>
    <button type="button" aria-pressed={tab==="coordinates"} onClick={()=>switchTab("coordinates")}>Współrzędne</button>
   </nav>
   {tab==="city"&&<>
    <label className={s.locationField}>Szukaj miejscowości<div className={s.locationSearch}><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Wpisz nazwę miejscowości" autoComplete="off"/></div></label>
    {searchStatus==="loading"&&<p role="status">Wyszukiwanie…</p>}
    {searchStatus==="error"&&<p role="alert">Baza miejscowości jest niedostępna. Możesz użyć GPS lub podać współrzędne.</p>}
    {searchStatus==="ready"&&<><small>{count.toLocaleString("pl-PL")} miejscowości w bazie · do 30 wyników</small>{!results.length&&<p>Brak wyników. Spróbuj nazwy lokalnej lub pisowni bez znaków diakrytycznych.</p>}</>}
    <div className={s.locationResults}>{results.map(row=>{
      const place=cityLocation(row);
      return <button key={row[0]} type="button" disabled={!place} onClick={()=>place&&p.choose(place)}><strong>{row[1]}, {countryName(row[3])}</strong><small>{row[4]&&row[4]+" · "}{row[5].toFixed(3)}°, {row[6].toFixed(3)}° · {row[7]}{!place?" · strefa niedostępna na urządzeniu":""}</small></button>
    })}</div>
    {!query.trim()&&p.favorites.length>0&&<><h3>Ulubione miejsca</h3><div className={s.locationResults}>{p.favorites.map(f=><div className={s.locationFavorite} key={f.id}><button type="button" onClick={()=>p.choose(f)}><strong>{locationLabel(f)}</strong><small>{f.region&&f.region+" · "}{f.zone}</small></button><button type="button" onClick={()=>p.favorite(f)} aria-label={"Usuń "+f.name+" z ulubionych"}><X size={18}/></button></div>)}</div></>}
    <p className={s.locationCredit}>Źródło miejscowości: <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Dane przetworzone na lokalny indeks wyszukiwania.</p>
   </>}
   {tab==="gps"&&<>
    <p>Lokalizacja pozostaje na tym urządzeniu. GPS uruchamiamy dopiero po Twojej zgodzie.</p>
    <button type="button" className={s.locationPrimary} disabled={busy} onClick={()=>void gps()}><Crosshair size={19}/>{busy?"Ustalanie położenia…":"Ustal położenie urządzenia"}</button>
    {fix&&<><p>{fix.lat.toFixed(5)}°, {fix.lon.toFixed(5)}°</p><p>Proponujemy strefę czasową urządzenia. Potwierdź ją lub wybierz strefę tego miejsca, jeżeli ustawienia telefonu są inne.</p>{zoneField}
     <label className={s.locationCheck}><input type="checkbox" checked={useDeviceZone} disabled={!observerDeviceZone()} onChange={e=>{setUseDeviceZone(e.target.checked);if(e.target.checked)setZone(observerDeviceZone()!)}}/> Używaj bieżącej strefy czasowej urządzenia</label>
     <label className={s.locationCheck}><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Odświeżaj położenie, gdy aplikacja jest aktywna</label>
     <button type="button" className={s.locationPrimary} disabled={!validObserverZone(zone)} onClick={saveGps}>Użyj tej lokalizacji i strefy</button></>}
   </>}
   {tab==="coordinates"&&<>
    <label className={s.locationField}>Nazwa miejsca (opcjonalna)<input value={label} maxLength={100} onChange={e=>setLabel(e.target.value)} placeholder="Moje miejsce obserwacji"/></label>
    <label className={s.locationField}>Szerokość geograficzna (−90 do 90)<input value={lat} inputMode="decimal" onChange={e=>setLat(e.target.value)} placeholder="np. 51,25"/></label>
    <label className={s.locationField}>Długość geograficzna (−180 do 180)<input value={lon} inputMode="decimal" onChange={e=>setLon(e.target.value)} placeholder="np. −0,12"/></label>
    {zoneField}<button type="button" className={s.locationPrimary} onClick={saveCoordinates}>Ustaw miejsce obserwacji</button>
   </>}
   {error&&<p role="alert">{error}</p>}
  </div>
 </section></div>
}
