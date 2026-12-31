"use client";
import {useEffect,useState} from "react";
import {fetchCityResults,coordinateLocation,cityLocation,type CityRow,type ObserverLocation} from "@/lib/planetarium/observer-location";
import s from "./Planetarium3D.module.css";

const countries=new Intl.DisplayNames(["pl"],{type:"region"});
const asset=(key:string)=>"/planetarium/"+key;
export default function PlaceSearch({choose,busy}:{choose:(place:ObserverLocation)=>void;busy:boolean}){
 const [query,setQuery]=useState(""),[limit,setLimit]=useState(30);
 const [rows,setRows]=useState<CityRow[]>([]),[more,setMore]=useState(false);
 const [status,setStatus]=useState(""),[invalid,setInvalid]=useState(false);
 useEffect(()=>{
  if(!query.trim()){setRows([]);setMore(false);setStatus("");return}
  const ctl=new AbortController();
  setStatus("Szukam…");setMore(false);
  const timer=setTimeout(()=>void fetchCityResults(query,asset,ctl.signal,limit).then(result=>{
   if(ctl.signal.aborted)return;
   setRows(result.rows);setMore(result.more);
   setStatus(result.rows.length?"":"Brak wyników. Spróbuj lokalnej nazwy lub podaj współrzędne.");
  }).catch(()=>{if(!ctl.signal.aborted)setStatus("Nie udało się pobrać listy. Zmień zapytanie lub podaj współrzędne.")}),180);
  return ()=>{clearTimeout(timer);ctl.abort()};
 },[query,limit]);
 return <div className={s.placeSearch}>
  <label>Szukaj miejscowości
   <input type="search" autoComplete="off" maxLength={180} placeholder="np. Gdańsk, Paryż, Sydney" value={query} onChange={e=>{setQuery(e.target.value);setRows([]);setLimit(30)}}/>
  </label>
  <div role="status">{status}</div>
  {rows.map(row=>{
   const place=cityLocation(row);
   return <button key={row[0]} type="button" className={s.settingsRow} disabled={busy||!place} onClick={()=>place&&choose(place)}>
    <span><strong>{row[1]}, {countries.of(row[3])}</strong><small>{row[4]&&row[4]+" · "}{row[5].toFixed(3)}°, {row[6].toFixed(3)}°</small></span>
   </button>
  })}
  {more&&limit<999&&<button type="button" className={s.settingsRow} onClick={()=>setLimit(n=>Math.min(999,n+30))}>Pokaż więcej miejscowości</button>}
  <details><summary>Wpisz własne współrzędne</summary>
   <form onSubmit={e=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    const place=coordinateLocation(String(data.get("lat")),String(data.get("lon")),"Europe/Warsaw",String(data.get("label")));
    setInvalid(!place);if(place&&!busy)choose(place);
   }}>
    <label>Nazwa miejsca<input name="label" maxLength={80} placeholder="Moje miejsce"/></label>
    <label>Szerokość geograficzna<input required name="lat" placeholder="54,352"/></label>
    <label>Długość geograficzna<input required name="lon" placeholder="18,646"/></label>
    {invalid&&<p role="alert">Podaj szerokość od −90 do 90 i długość od −180 do 180.</p>}
    <button className={s.settingsRow} disabled={busy}>Ustaw miejsce</button>
   </form>
  </details>
  <small>Przetworzony katalog <a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
 </div>
}
