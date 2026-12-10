"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {ArrowUpRight,Clock3,Cloud,Compass,Moon,RefreshCw,Sunset,Telescope} from "lucide-react";
import {OBSERVATION_CITIES,isObservationCity,type ObservationCity,type ObservationWeather} from "@/lib/ops/observation-weather";
import {EQUIPMENT_LABELS,type Equipment} from "@/lib/astronomy/observing-profile";
import {EMPTY_CATALOGUE,allowed,nightTimes,objectNightPath,projectSky,recommendNight,skyAt} from "@/lib/astronomy/sky-engine";
import {dayInPoland,dayMinutes,localClock,localHourKey,midnight,moveDay} from "@/lib/astronomy/warsaw-time";
import type {SkyCatalogue,SkyObject} from "@/lib/astronomy/sky-types";
import s from "./EveningSky.module.css";

const directions=["N","NE","E","SE","S","SW","W","NW"];
const direction=(az:number)=>directions[Math.round(az/45)%8];
const degrees=(n:number)=>Math.round(n)+"°";
const dayLabel=new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",weekday:"short",day:"numeric",month:"short"});
const dateLabel=(time:number)=>dayLabel.format(time);
const colors:Record<SkyObject["kind"],string>={solar:"#e4be83",star:"#e5e9f2",deep:"#92c8d8"};
const emptyCloud="—";
function cloudLabel(cloud:number|null){return cloud===null?emptyCloud:Math.round(cloud)+"%"}
function lightLabel(sun:number){return sun>=0?"Dzień":sun>-6?"Zmierzch cywilny":sun>-12?"Zmierzch żeglarski":sun>-18?"Zmierzch astronomiczny":"Noc astronomiczna"}

function SkyMap({objects,selected,onSelect,sunAlt}:{objects:SkyObject[];selected:string|null;onSelect:(id:string)=>void;sunAlt:number}){
 const visible=objects.filter(p=>p.alt>=0);
 const selectedObject=visible.find(p=>p.id===selected);
 const ordered=[...visible].sort((a,b)=>Number(a.id===selected)-Number(b.id===selected));
 return <div className={s.mapWrap}>
 <div className={s.mapStatus}><span><Compass size={15}/> Półkula nad horyzontem</span><span>{lightLabel(sunAlt)}</span></div>
 <svg className={s.map} viewBox="0 0 360 360" role="group" aria-label="Mapa nieba: północ u góry, wschód po lewej">
  <defs><radialGradient id="wss-sky-disc"><stop offset="0" stopColor={sunAlt>=0?"#41617b":"#182c43"}/><stop offset="1" stopColor={sunAlt>=0?"#7896ad":"#08111d"}/></radialGradient></defs>
  <circle cx="180" cy="180" r="144" fill="url(#wss-sky-disc)" stroke="#97b1c7" strokeOpacity=".7"/>
  {[48,96].map((r,i)=><g key={r}><circle cx="180" cy="180" r={r} fill="none" stroke="#bfd3e6" strokeOpacity=".23" strokeDasharray="3 5"/><text x={180+4} y={180+r-5} fill="#b9c9d8" fontSize="9">{i===0?"60°":"30°"}</text></g>)}
  <path d="M36 180H324M180 36V324" stroke="#bfd3e6" opacity=".18"/>
  <circle cx="180" cy="180" r="2" fill="#d0dbe7"/><text x="185" y="174" fontSize="9" fill="#b9c9d8">Zenit</text>
  {[["N",180,20],["E",18,184],["S",180,346],["W",342,184]].map(([label,x,y])=><text key={label} x={x} y={y} textAnchor="middle" fill="#e1e9f1" fontWeight="600" fontSize="13">{label}</text>)}
  {ordered.map(p=>{const {x,y}=projectSky(p.alt,p.az);const active=p.id===selected;const label=active||p.kind==="solar";return <g key={p.id} role="button" tabIndex={0} aria-label={p.name+", wysokość "+degrees(p.alt)} aria-pressed={active} onClick={()=>onSelect(p.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(p.id)}}} className={s.mapPoint}>
   <title>{p.name} · {degrees(p.alt)} · {direction(p.az)}</title><circle cx={x} cy={y} r={13} fill="transparent"/>
   {active&&<circle cx={x} cy={y} r={10} fill="none" stroke="#fff" strokeWidth="1.5"/>}
   {p.kind==="deep"?<rect x={x-3.5} y={y-3.5} width="7" height="7" fill="none" stroke={colors[p.kind]} strokeWidth="1.5" transform={`rotate(45 ${x} ${y})`}/>:<circle cx={x} cy={y} r={p.id==="ksiezyc"?5:p.kind==="solar"?3.8:2.6} fill={colors[p.kind]}/>}
   {label&&<text x={x>265?x-8:x+8} y={y<55?y+14:y-8} textAnchor={x>265?"end":"start"} fill="#f3f5f7" fontSize={active?11:9} paintOrder="stroke" stroke="#091421" strokeWidth="2.5">{p.name}</text>}
  </g>})}
 </svg>
 <div className={s.legend}><span><i style={{background:colors.solar}}/> Układ Słoneczny</span><span><i style={{background:colors.star}}/> Gwiazdy</span><span><i style={{border:"1px solid "+colors.deep,transform:"rotate(45deg)"}}/> Głęboki kosmos</span></div>
 <p className={s.mapNote}>{selectedObject?selectedObject.name+" · wysokość "+degrees(selectedObject.alt)+" · azymut "+degrees(selectedObject.az)+" ("+direction(selectedObject.az)+")":"Wybierz obiekt na mapie lub z listy. Wschód jest po lewej, jak przy patrzeniu w niebo."}</p>
 </div>;
}
function NightPath({name,path,instant,onPick}:{name:string;path:ReturnType<typeof objectNightPath>;instant:number;onPick:(t:number)=>void}){
 const start=path[0].time,end=path.at(-1)!.time;
 const x=(t:number)=>40+(t-start)/(end-start)*560;
 const y=(alt:number)=>18+(90-alt)/180*152;
 const points=path.map((p,i)=>(i?"L":"M")+x(p.time).toFixed(1)+" "+y(p.alt).toFixed(1)).join(" ");
 const above=path.filter(p=>p.alt>=0&&p.sunAlt<=-6);
 const best=above.reduce<(typeof path)[number]|null>((a,p)=>!a||p.alt>a.alt?p:a,null);
 const labels=path.filter((_,i)=>i%24===0);
 return <section className={s.path}><h3>Wysokość nad horyzontem · {name}</h3><svg viewBox="0 0 640 205" role="img" aria-label={"Wykres wysokości obiektu "+name+" od południa do kolejnego południa"}>
 {path.slice(0,-1).map((p,i)=><rect key={p.time} x={x(p.time)} y="18" width={x(path[i+1].time)-x(p.time)+.2} height="152" fill={p.sunAlt<=-18?"#0c182b":p.sunAlt<=-6?"#2c4157":"#637b8f"} opacity=".8"/>)}
 {[90,45,0,-45,-90].map(a=><g key={a}><line x1="40" x2="600" y1={y(a)} y2={y(a)} stroke="#b8c5d2" strokeOpacity={a===0?".8":".2"} strokeDasharray={a===0?undefined:"3 4"}/><text x="34" y={y(a)+4} textAnchor="end" fill="#dce4ec" fontSize="10">{a}°</text></g>)}
 <path d={points} fill="none" stroke="#f1ca94" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
 {instant>=start&&instant<=end&&<line x1={x(instant)} x2={x(instant)} y1="18" y2="170" stroke="#fff" strokeDasharray="4 4"/>}
 {labels.map(p=><text key={p.time} x={x(p.time)} y="189" fill="#dce4ec" textAnchor="middle" fontSize="10">{localClock(p.time)}</text>)}
 {best&&<circle cx={x(best.time)} cy={y(best.alt)} r="4" fill="#fff"/>}
 </svg><p>{best?"Najwyżej przy Słońcu co najmniej 6° pod horyzontem: "+localClock(best.time)+" · "+degrees(best.alt):"Brak próbek nad horyzontem po zmierzchu cywilnym."} {best&&<button type="button" onClick={()=>onPick(best.time)}>Ustaw godzinę</button>}</p><small>Próbki co 15 min · ciemniejsze tło oznacza głębszy zmierzch. Maksimum geometryczne nie gwarantuje widoczności.</small></section>
}

export default function EveningSky({expanded=false}:{expanded?:boolean}){
 const [now,setNow]=useState<number|null>(null),[city,setCity]=useState<ObservationCity>("Gdańsk"),[pickedDay,setDay]=useState<string|null>(null),[pickedMinutes,setMinutes]=useState<number|null>(null),[equipment,setEquipment]=useState<Equipment>("binoculars"),[selected,setSelected]=useState<string|null>(null);
 const [query,setQuery]=useState("");
 const [catalogue,setCatalogue]=useState<SkyCatalogue>(EMPTY_CATALOGUE),[catalogueStatus,setCatalogueStatus]=useState<"loading"|"ready"|"error">("loading"),[catalogueRetry,retryCatalogue]=useState(0);
 const [weather,setWeather]=useState<ObservationWeather|null>(null),[weatherStatus,setWeatherStatus]=useState<"loading"|"ready"|"error">("loading"),[weatherRetry,retryWeather]=useState(0);
 useEffect(()=>{let timer:ReturnType<typeof setInterval>|undefined;const tick=()=>setNow(Date.now());function sync(){if(timer)clearInterval(timer);if(!document.hidden){tick();timer=setInterval(tick,60000)}}sync();document.addEventListener("visibilitychange",sync);return()=>{if(timer)clearInterval(timer);document.removeEventListener("visibilitychange",sync)}},[]);
 useEffect(()=>{const ctl=new AbortController();let disposed=false;setCatalogueStatus("loading");const timeout=setTimeout(()=>ctl.abort(),12000);
 fetch("/api/atlas/sky-catalogue",{signal:ctl.signal}).then(async r=>{if(!r.ok)throw Error();const v=await r.json() as SkyCatalogue;if(!Array.isArray(v.fixed)||!v.solarLinks)throw Error();if(!disposed){setCatalogue(v);setCatalogueStatus("ready")}}).catch(()=>{if(!disposed)setCatalogueStatus("error")}).finally(()=>clearTimeout(timeout));return()=>{disposed=true;clearTimeout(timeout);ctl.abort()}},[catalogueRetry]);
 useEffect(()=>{let stopped=false;let active:AbortController|null=null;let timer:ReturnType<typeof setTimeout>;setWeather(null);setWeatherStatus("loading");
 async function refresh(){if(stopped||document.hidden||active)return;clearTimeout(timer);const ctl=new AbortController();active=ctl;const timeout=setTimeout(()=>ctl.abort(),12000);
 try{const r=await fetch("/api/ops/observation-weather?"+new URLSearchParams({city}),{signal:ctl.signal});if(!r.ok)throw Error();const v=await r.json() as ObservationWeather;if(!v.day)throw Error();if(!stopped){setWeather(v);setWeatherStatus("ready")}}
 catch{if(!stopped&&!document.hidden)setWeatherStatus("error")}
 finally{clearTimeout(timeout);active=null;if(!stopped&&!document.hidden)timer=setTimeout(refresh,600000)}}
 const vis=()=>{clearTimeout(timer);if(document.hidden)active?.abort();else void refresh()};void refresh();document.addEventListener("visibilitychange",vis);return()=>{stopped=true;clearTimeout(timer);active?.abort();document.removeEventListener("visibilitychange",vis)}},[city,weatherRetry]);
 const loc=useMemo(()=>({lat:OBSERVATION_CITIES[city][0],lon:OBSERVATION_CITIES[city][1]}),[city]);
 const today=now===null?null:dayInPoland(now);
 const days=useMemo(()=>today?Array.from({length:7},(_,i)=>moveDay(today,i)):[],[today]);
 const day=today?(pickedDay&&pickedDay>=today&&pickedDay<=moveDay(today,7)?pickedDay:today):null;
 const options=day&&!days.includes(day)?[...days,day]:days;
 const start=day?midnight(day):0,last=day?dayMinutes(day)-1:1439;
 const minutes=Math.max(0,Math.min(last,pickedMinutes??(now===null?0:Math.floor((now-midnight(today!))/60000))));
 const instant=start+minutes*60000;
 const sky=useMemo(()=>day?skyAt(new Date(instant),loc,catalogue):null,[day,instant,loc,catalogue]);
 const weatherHours=useMemo(()=>new Map((weather?.hours??[]).map(h=>[h.time,h.cloud])),[weather]);
 const getCloud=useMemo(()=>(t:number)=>weatherHours.get(localHourKey(t))??null,[weatherHours]);
 const cloud=day?getCloud(instant):null;
 const night=useMemo(()=>day?nightTimes(day,loc):null,[day,loc]);
 const recommendations=useMemo(()=>day?recommendNight(day,loc,catalogue,equipment,getCloud):[],[day,loc,catalogue,equipment,getCloud]);
 const mapObjects=sky?.objects.filter(p=>allowed(p,equipment))??[];
 const selectedObject=sky?.objects.find(p=>p.id===selected);
 const searchResults=useMemo(()=>{const q=query.trim().toLocaleLowerCase("pl");return q?(sky?.objects??[]).filter(p=>(p.name+" "+p.id+" "+(p.constellation??"")).toLocaleLowerCase("pl").includes(q)).slice(0,12):[]},[query,sky]);
 const path=useMemo(()=>expanded&&selected&&day?objectNightPath(selected,day,loc,catalogue):[],[expanded,selected,day,loc,catalogue]);
 function selectSearch(p:SkyObject){setSelected(p.id);if(!allowed(p,equipment))setEquipment(p.equipment);setQuery("")}
 function showRecommendation(id:string,t:number){setDay(dayInPoland(t));setMinutes(Math.floor((t-midnight(dayInPoland(t)))/60000));setSelected(id)}
 const weatherTime=weather?.updatedAt?localClock(new Date(weather.updatedAt)):null;
 return <div className={s.inner}>
 <div className={s.toolbar}><label>Miasto<select value={city} onChange={e=>{if(isObservationCity(e.target.value))setCity(e.target.value)}}>{Object.keys(OBSERVATION_CITIES).map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Data<select value={day??""} disabled={!today} onChange={e=>{setDay(e.target.value);setMinutes(minutes)}}>{!today&&<option value="">Ładowanie</option>}{options.map(d=><option key={d} value={d}>{d===today?"Dziś · ":""}{dateLabel(midnight(d)+12*3600000)}</option>)}</select></label>
 <div className={s.timeControl}><label htmlFor="wss-sky-time">Godzina w Polsce <strong>{day?localClock(instant):"—:—"}</strong></label><div><input id="wss-sky-time" type="range" min={0} max={last} step={1} value={minutes} disabled={!day} onChange={e=>setMinutes(Number(e.target.value))}/><button type="button" onClick={()=>{setDay(null);setMinutes(null);setNow(Date.now())}}>Teraz</button></div></div></div>
 <div className={s.metrics}>
 <div><Cloud size={18}/><span>Zachmurzenie o wybranej godzinie</span><strong>{cloudLabel(cloud)}</strong><small>{weatherStatus==="error"?"Prognoza niedostępna":weatherStatus==="loading"?"Pobieranie prognozy":cloud===null?"Brak prognozy dla tej godziny":"Prognoza Open-Meteo"}</small></div>
 <div><Moon size={18}/><span>Oświetlenie Księżyca</span><strong>{sky?Math.round(sky.moonFraction*100)+"%":"—"}</strong><small>{sky?.objects.find(p=>p.id==="ksiezyc")?.alt!==undefined&&sky.objects.find(p=>p.id==="ksiezyc")!.alt>=0?"Nad horyzontem":"Pod horyzontem / oczekiwanie"}</small></div>
 <div><Sunset size={18}/><span>Zachód Słońca</span><strong>{night?.sunset!=null?localClock(night.sunset):"—:—"}</strong><small>{day??"Czas polski"}</small></div>
 <div><Clock3 size={18}/><span>Koniec zmierzchu astronomicznego</span><strong>{night?.astronomicalDusk!=null?localClock(night.astronomicalDusk):"—:—"}</strong><small>{night&&night.astronomicalDusk===null?"Brak pełnej nocy astronomicznej":night?.astronomicalDawn!=null?"Świt "+localClock(night.astronomicalDawn):"Słońce 18° pod horyzontem"}</small></div>
 </div>
 <div className={s.equipment}><span><Telescope size={17}/> Dostępny sprzęt</span><div role="group" aria-label="Sprzęt obserwacyjny">{(Object.keys(EQUIPMENT_LABELS) as Equipment[]).map(k=><button type="button" key={k} aria-pressed={equipment===k} onClick={()=>setEquipment(k)}>{EQUIPMENT_LABELS[k]}</button>)}</div></div>
 <div className={s.columns}>
 <div>{expanded&&<div className={s.searchBox}><label htmlFor="wss-sky-search">Znajdź obiekt</label><input id="wss-sky-search" type="search" placeholder="Jowisz, M31, Orion…" value={query} onChange={e=>setQuery(e.target.value)}/>{query.trim()&&<div className={s.searchResults}>{searchResults.length?searchResults.map(p=><button type="button" key={p.id} onClick={()=>selectSearch(p)}><strong>{p.name}</strong><small>{degrees(p.alt)} · {p.alt>=0?"nad horyzontem":"pod horyzontem"}</small></button>):<p>Brak obiektu w obecnym katalogu.</p>}</div>}</div>}<SkyMap objects={mapObjects} selected={selected} onSelect={setSelected} sunAlt={sky?.sunAlt??-18}/>
 {selectedObject&&<div className={s.selected}><div><strong>{selectedObject.name}</strong><p>{selectedObject.alt>=0?"Nad horyzontem":"Pod horyzontem"} · {degrees(selectedObject.alt)} · {direction(selectedObject.az)} {selectedObject.constellation?" · "+selectedObject.constellation:""}</p>{selectedObject.note&&<p>{selectedObject.note}</p>}</div>{selectedObject.href&&<Link href={selectedObject.href}>Karta Atlasu <ArrowUpRight size={14}/></Link>}</div>}
 {expanded&&selectedObject&&path.length>0&&<NightPath name={selectedObject.name} path={path} instant={instant} onPick={t=>showRecommendation(selectedObject.id,t)}/>}
 <details className={s.above}><summary>Obiekty na mapie ({mapObjects.filter(p=>p.alt>=0).length})</summary><div>{mapObjects.filter(p=>p.alt>=0).sort((a,b)=>b.alt-a.alt).map(p=><button type="button" key={p.id} aria-pressed={selected===p.id} onClick={()=>setSelected(p.id)}>{p.name} · {degrees(p.alt)}</button>)}</div></details>
 </div>
 <div className={s.recommendations}><p className={s.eyebrow}>PLANER OBSERWACJI / WSS</p><h3>Co obserwować tej nocy?</h3><p className={s.sub}>{day?dateLabel(midnight(day)+12*3600000)+" – "+dateLabel(midnight(moveDay(day,1))+8*3600000):"Wieczór i następny poranek"} · {EQUIPMENT_LABELS[equipment]}</p>
 {catalogueStatus==="error"&&<p className={s.notice}>Atlas chwilowo niedostępny. Pokazujemy Układ Słoneczny. <button type="button" onClick={()=>retryCatalogue(n=>n+1)}>Ponów</button></p>}
 {catalogueStatus==="loading"&&<p className={s.sub}>Pobieranie katalogu Atlasu…</p>}
 {catalogue.limited&&<p className={s.sub}>Planer obejmuje ograniczony katalog 240 obiektów.</p>}
 {recommendations.length?<ol className={s.list}>{recommendations.map(r=><li key={r.object.id}><div className={s.objectHead}><div><span className={s.type}>{r.object.kind==="solar"?"Układ Słoneczny":r.object.kind==="star"?"Gwiazda":"Głęboki kosmos"}{r.object.constellation?" · "+r.object.constellation:""}</span><strong>{r.object.name}</strong></div><div className={s.bestTime}><strong>{localClock(r.time)}</strong><small>{dateLabel(r.time)}</small></div></div>
 <p>{degrees(r.object.alt)} nad horyzontem · {direction(r.object.az)} · chmury {cloudLabel(r.cloud)}</p>{r.object.note&&<p className={s.detail}>{r.object.note}</p>}
 <div className={s.actions}><button type="button" onClick={()=>showRecommendation(r.object.id,r.time)}>Pokaż na mapie</button>{r.object.href&&<Link href={r.object.href}>Atlas <ArrowUpRight size={13}/></Link>}{r.object.source&&<a href={r.object.source} target="_blank" rel="noreferrer">Źródło</a>}</div></li>)}</ol>:<p className={s.notice}>{day?"Nie znaleziono obiektów spełniających przyjęte kryteria tej nocy. Zmień sprzęt lub datę.":"Obliczanie położenia obiektów…"}</p>}
 </div></div>
 <div className={s.footer}><p>Pozycje: Astronomy Engine · współrzędne katalogowe ICRS z Atlasu WSS. Ranking orientacyjny w przedziałach 30 min, z uwzględnieniem wysokości, zmierzchu, prognozy chmur i wpływu Księżyca. Nie jest gwarancją widoczności. Zanieczyszczenie światłem, lokalny horyzont i parametry optyki nie są jeszcze modelowane. Nie obserwuj Słońca bez odpowiedniego filtra słonecznego.</p><div><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Pogoda: Open-Meteo {weatherTime?"· pobrano "+weatherTime:""} <ArrowUpRight size={13}/></a><button type="button" onClick={()=>retryWeather(n=>n+1)}><RefreshCw size={14}/> Odśwież pogodę</button></div></div>
 </div>
}
