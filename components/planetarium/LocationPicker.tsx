"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Crosshair,MapPin,Search,Star,X} from "lucide-react";
import {cityLocation,coordinateLocation,fetchCityResults,observerDeviceZone,parseObserverLocation,type CityRow,type ObserverLocation} from "@/lib/planetarium/observer-location";
import {validObserverZone} from "@/lib/astronomy/observer-time";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import {PositionError,positionIssue,type PositionIssue} from "@/lib/planetarium/device-position";
import s from "./Planetarium3D.module.css";
import {useObservatoryLocale,ObservatoryLanguageSwitch,type ObservatoryLanguage} from "./ObservatoryLocale";

export async function readDevicePosition(ask:boolean):Promise<{lat:number;lon:number;accuracy?:number}>{
 const native=nativeBridge();
 if(native)return native.getLocation(ask);
 if(!navigator.geolocation)throw new PositionError("unavailable");
 if(!ask){
  if(!navigator.permissions)throw new PositionError("permission");
  const p=await navigator.permissions.query({name:"geolocation"});
  if(p.state!=="granted")throw new PositionError("permission");
 }
 return new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(
  p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude,accuracy:p.coords.accuracy}),reject,
  {enableHighAccuracy:false,timeout:15000,maximumAge:60000}
 ));
}
type Props={
 selected:ObserverLocation|null;favorites:ObserverLocation[];assetUrl:(key:string)=>string;
 choose:(p:ObserverLocation)=>void;favorite:(p:ObserverLocation)=>void;close?:()=>void;
 storageFailed:boolean;gpsIssue?:string;closing?:boolean
};
function countryName(code:string,language:ObservatoryLanguage="pl"){
 try{return new Intl.DisplayNames([language],{type:"region"}).of(code)||code}catch{return code}
}
export function locationLabel(p:ObserverLocation,language:ObservatoryLanguage="pl"){
 const name=p.mode==="gps"&&p.name==="Lokalizacja GPS"&&language==="en"?"GPS location":p.name;
 return name+(p.country?", "+countryName(p.country,language):"");
}
export default function LocationPicker(p:Props){
 const {language,t}=useObservatoryLocale();
 const [limit,setLimit]=useState(30),[more,setMore]=useState(false);
 const [tab,setTab]=useState<"city"|"gps"|"coordinates">("city"),[query,setQuery]=useState(""),[results,setResults]=useState<CityRow[]>([]),[count,setCount]=useState(0),[searchStatus,setSearchStatus]=useState<"idle"|"loading"|"ready"|"error">("idle");
 const [lat,setLat]=useState(""),[lon,setLon]=useState(""),[zone,setZone]=useState(""),[label,setLabel]=useState("");
 const [fix,setFix]=useState<{lat:number;lon:number;accuracy?:number}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [gpsError,setGpsError]=useState<PositionIssue|null>(null);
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
  const timer=setTimeout(()=>{void fetchCityResults(query,p.assetUrl,ctl.signal,limit).then(result=>{
   if(!ctl.signal.aborted){setMore(result.more);setResults(result.rows);setCount(result.count);setSearchStatus("ready")}
  }).catch(()=>{if(!ctl.signal.aborted)setSearchStatus("error")})},150);
  return()=>{clearTimeout(timer);ctl.abort()};
 },[tab,query,p.assetUrl,limit]);
 function switchTab(t:typeof tab){setTab(t);setError("");setGpsError(null);setZone("");setUseDeviceZone(false);setFix(null);setBusy(false);request.current++}
 async function gps(){
  const seq=++request.current;setBusy(true);setError("");setGpsError(null);setFix(null);
  try{
   const position=await readDevicePosition(true);
   if(!mounted.current||seq!==request.current)return;
   if(!Number.isFinite(position.lat)||!Number.isFinite(position.lon)||Math.abs(position.lat)>90||Math.abs(position.lon)>180)throw Error("Invalid GPS");
   setFix(position);
   // The device zone is a suggestion, not proof of the geographic time zone.
   setZone(observerDeviceZone()??"");setUseDeviceZone(false);
  }catch(e){if(mounted.current&&seq===request.current)setGpsError(positionIssue(e))}
  finally{if(mounted.current&&seq===request.current)setBusy(false)}
 }
 function saveCoordinates(){
  const place=coordinateLocation(lat,lon,zone,label);
  if(!place){setError(t("Podaj poprawną szerokość i długość geograficzną oraz strefę czasową.","Enter valid latitude, longitude and time zone."));return}
  p.choose(place);
 }
 function saveGps(){
  if(!fix||!validObserverZone(zone)){setError(t("Potwierdź prawidłową strefę czasową miejsca obserwacji.","Confirm a valid time zone for your observation site."));return}
  const place=parseObserverLocation({id:"device:gps",name:"Lokalizacja GPS",lat:fix.lat,lon:fix.lon,zone,mode:"gps",auto,deviceZone:useDeviceZone,fixTime:Date.now()});
  if(place)p.choose(place);
 }
 const zoneField=<label className={s.locationField}>{t("Strefa czasowa (IANA)","Time zone (IANA)")}
  <input list="wss-observer-zones" value={zone} placeholder={t("np. Europe/Warsaw","e.g. Europe/London")} onChange={e=>{setZone(e.target.value);setUseDeviceZone(false)}} autoComplete="off"/>
  <datalist id="wss-observer-zones">{zones.map(z=><option key={z} value={z}/>)}</datalist>
 </label>;
 return <div className={s.locationOverlay} data-drawer={!!p.close} data-closing={!!p.closing}><section ref={panel} className={s.locationPanel} role="dialog" aria-modal="true" aria-labelledby="wss-location-title" onKeyDown={e=>{
  if(e.key==="Escape"&&p.close){e.stopPropagation();p.close();return}
  if(e.key!=="Tab"||!panel.current)return;
  const items=Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),a[href],select:not([disabled])")).filter(x=>x.offsetParent!==null);
  const first=items[0],last=items.at(-1);
  if(!first||!last){e.preventDefault();return}
  if(e.shiftKey&&(document.activeElement===first||document.activeElement===title.current)){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }}>
  <header><MapPin size={24}/><div><small>WSS / OBSERVATORY</small><h2 id="wss-location-title" ref={title} tabIndex={-1}>{t("Miejsce obserwacji","Observation site")}</h2></div>{p.close&&<button type="button" aria-label={t("Zamknij wybór lokalizacji","Close location selection")} onClick={p.close}><X size={24}/></button>}</header>
  <div className={s.locationBody}><ObservatoryLanguageSwitch/>
   {!p.selected?<p>{t("Wybierz miejsce, z którego chcesz obserwować niebo. Nie ustawiamy żadnego miasta bez Twojej decyzji.","Choose where you want to observe the sky. No city is selected without your decision.")}</p>:<div className={s.locationCurrent}><div><strong>{locationLabel(p.selected,language)}</strong><small>{p.selected.lat.toFixed(4)}°, {p.selected.lon.toFixed(4)}° · {p.selected.zone}{p.selected.mode==="gps"&&p.selected.auto?t(" · automatyczna"," · automatic"):""}</small></div>{p.selected.mode!=="gps"&&<button type="button" onClick={()=>p.favorite(p.selected!)} aria-pressed={p.favorites.some(f=>f.id===p.selected!.id)} aria-label={t("Zapisz lub usuń lokalizację z ulubionych","Add or remove favourite location")}><Star size={21}/></button>}</div>}
   {p.gpsIssue&&<p role="status">{p.gpsIssue}</p>}{p.storageFailed&&<p role="status">{t("Nie można zapisać ustawienia na urządzeniu. Wybór obowiązuje do zamknięcia.","Unable to save on this device. Your choice applies until you close the app.")}</p>}
   <nav aria-label={t("Sposób wyboru miejsca","Location selection method")}>
    <button type="button" aria-pressed={tab==="city"} onClick={()=>switchTab("city")}>{t("Miejscowość","City")}</button>
    <button type="button" aria-pressed={tab==="gps"} onClick={()=>switchTab("gps")}>GPS</button>
    <button type="button" aria-pressed={tab==="coordinates"} onClick={()=>switchTab("coordinates")}>{t("Współrzędne","Coordinates")}</button>
   </nav>
   {tab==="city"&&<>
    <label className={s.locationField}>{t("Szukaj miejscowości","Search for a city")}<div className={s.locationSearch}><Search size={18}/><input value={query} onChange={e=>{setQuery(e.target.value);setLimit(30)}} placeholder={t("Wpisz nazwę miejscowości","Enter city name")} autoComplete="off"/></div></label>
    {searchStatus==="loading"&&<p role="status">{t("Wyszukiwanie…","Searching…")}</p>}
    {searchStatus==="error"&&<p role="alert">{t("Baza miejscowości jest niedostępna. Możesz użyć GPS lub podać współrzędne.","City database unavailable. Use GPS or enter coordinates.")}</p>}
    {searchStatus==="ready"&&<><small>{count.toLocaleString(language==="pl"?"pl-PL":"en-US")} {t("miejscowości w bazie","places in database")}</small>{!results.length&&<p>{t("Brak wyników. Spróbuj nazwy lokalnej lub pisowni bez znaków diakrytycznych.","No results. Try the local name or spelling without accents.")}</p>}</>}
    <div className={s.locationResults}>{results.map(row=>{
      const place=cityLocation(row);
      return <button key={row[0]} type="button" disabled={!place} onClick={()=>place&&p.choose(place)}><strong>{row[1]}, {countryName(row[3],language)}</strong><small>{row[4]&&row[4]+" · "}{row[5].toFixed(3)}°, {row[6].toFixed(3)}° · {row[7]}{!place?t(" · strefa niedostępna na urządzeniu"," · time zone unavailable on device"):""}</small></button>
    })}</div>
    {searchStatus==="ready"&&more&&limit<999&&<button className={s.locationPrimary} type="button" onClick={()=>setLimit(n=>Math.min(n+30,999))}>{t("Pokaż więcej miejscowości","Show more places")}</button>}
    {!query.trim()&&p.favorites.length>0&&<><h3>{t("Ulubione miejsca","Favourite places")}</h3><div className={s.locationResults}>{p.favorites.map(f=><div className={s.locationFavorite} key={f.id}><button type="button" onClick={()=>p.choose(f)}><strong>{locationLabel(f,language)}</strong><small>{f.region&&f.region+" · "}{f.zone}</small></button><button type="button" onClick={()=>p.favorite(f)} aria-label={t("Usuń "+f.name+" z ulubionych","Remove "+f.name+" from favourites")}><X size={18}/></button></div>)}</div></>}
    <p className={s.locationCredit}>{t("Źródło miejscowości:","City data source:")} <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. {t("Dane przetworzone na lokalny indeks wyszukiwania.","Data adapted into a local search index.")}</p>
   </>}
   {tab==="gps"&&<>
    <p>{t("Lokalizacja pozostaje na tym urządzeniu. GPS uruchamiamy dopiero po Twojej zgodzie.","Your location stays on this device. GPS is used only with your permission.")}</p>
    <button type="button" className={s.locationPrimary} disabled={busy} onClick={()=>void gps()}><Crosshair size={19}/>{busy?t("Ustalanie położenia…","Getting location…"):t("Ustal położenie urządzenia","Get device location")}</button>
    {fix&&<><p>{fix.lat.toFixed(5)}°, {fix.lon.toFixed(5)}°{fix.accuracy!==undefined&&<> · {t("dokładność ok.","accuracy approx.")} {Math.round(fix.accuracy)} m</>}</p><p>{t("Proponujemy strefę czasową urządzenia. Potwierdź ją lub wybierz strefę tego miejsca, jeżeli ustawienia telefonu są inne.","We suggest your device time zone. Confirm it or select the time zone for this location if your phone settings differ.")}</p>{zoneField}
     <label className={s.locationCheck}><input type="checkbox" checked={useDeviceZone} disabled={!observerDeviceZone()} onChange={e=>{setUseDeviceZone(e.target.checked);if(e.target.checked)setZone(observerDeviceZone()!)}}/> {t("Używaj bieżącej strefy czasowej urządzenia","Use the device’s current time zone")}</label>
     <label className={s.locationCheck}><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> {t("Odświeżaj położenie, gdy aplikacja jest aktywna","Refresh location while the app is active")}</label>
     <button type="button" className={s.locationPrimary} disabled={!validObserverZone(zone)} onClick={saveGps}>{t("Użyj tej lokalizacji i strefy","Use this location and time zone")}</button></>}
   </>}
   {tab==="coordinates"&&<>
    <label className={s.locationField}>{t("Nazwa miejsca (opcjonalna)","Location name (optional)")}<input value={label} maxLength={100} onChange={e=>setLabel(e.target.value)} placeholder={t("Moje miejsce obserwacji","My observation site")}/></label>
    <label className={s.locationField}>{t("Szerokość geograficzna (−90 do 90)","Latitude (−90 to 90)")}<input value={lat} inputMode="decimal" onChange={e=>setLat(e.target.value)} placeholder={t("np. 51,25","e.g. 51.25")}/></label>
    <label className={s.locationField}>{t("Długość geograficzna (−180 do 180)","Longitude (−180 to 180)")}<input value={lon} inputMode="decimal" onChange={e=>setLon(e.target.value)} placeholder={t("np. −0,12","e.g. −0.12")}/></label>
    {zoneField}<button type="button" className={s.locationPrimary} onClick={saveCoordinates}>{t("Ustaw miejsce obserwacji","Set observation site")}</button>
   </>}
   {gpsError&&<p role="alert">{gpsError==="permission"?t("Brak uprawnień. W ustawieniach telefonu otwórz Aplikacje → WSS Observatory → Uprawnienia → Lokalizacja i zezwól podczas używania aplikacji.","Location permission denied. Open phone Settings → Apps → WSS Observatory → Permissions → Location and allow while using the app."):gpsError==="disabled"?t("Włącz lokalizację w ustawieniach telefonu i spróbuj ponownie.","Enable device location in Settings and try again."):gpsError==="timeout"?t("Nie uzyskano położenia w wyznaczonym czasie. Spróbuj w miejscu z lepszym sygnałem lub wybierz miejscowość.","Location timed out. Try where the signal is better or choose a city."):gpsError==="services"?t("Usługi lokalizacji Google Play są niedostępne. Sprawdź ustawienia telefonu lub wybierz miejscowość.","Google Play location services are unavailable. Check phone settings or choose a city."):t("Nie udało się odczytać położenia. Spróbuj ponownie lub wybierz miejscowość.","Unable to obtain location. Try again or choose a city.")}</p>}
   {error&&<p role="alert">{error}</p>}
  </div>
 </section></div>
}
