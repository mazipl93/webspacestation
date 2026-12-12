"use client";
import {useEffect,useState} from "react";
import {fluxClass,type SolarActivity} from "@/lib/aurora/solar-activity";
import type {Reading} from "@/lib/aurora/desk-types";
import s from "./SolarActivity.module.css";
const date=(v:string)=>new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(v));
function Missing({empty=false}:{empty?:boolean}){return <p className={s.note}>{empty?"Brak wpisów w zwróconych danych.":"Dane źródłowe chwilowo niedostępne."}</p>}
function FluxPlot({rows}:{rows:Reading[]}){
 if(!rows.length)return <Missing empty/>;
 const start=Date.parse(rows[0].time),end=Math.max(start+60000,Date.parse(rows.at(-1)!.time));
 const lo=Math.min(-9,Math.floor(Math.log10(Math.min(...rows.map(r=>r.value))))),hi=Math.max(-3,Math.ceil(Math.log10(Math.max(...rows.map(r=>r.value)))));
 const x=(t:string)=>45+(Date.parse(t)-start)/(end-start)*605;
 const y=(value:number)=>15+(hi-Math.log10(value))/(hi-lo)*165;
 const path=rows.map((r,i)=>(i===0||Date.parse(r.time)-Date.parse(rows[i-1].time)>180000?"M":"L")+x(r.time).toFixed(2)+" "+y(r.value).toFixed(2)).join(" ");
 return <><svg className={s.plot} viewBox="0 0 680 205" role="img" aria-label="Strumień promieniowania rentgenowskiego GOES 0,1–0,8 nm w skali logarytmicznej">
 {[-8,-7,-6,-5,-4,-3].map((p,i)=><g key={p}><line x1="45" x2="650" y1={y(10**p)} y2={y(10**p)} stroke="currentColor" opacity=".18"/><text x="12" y={y(10**p)+4} fontSize="12" fill="currentColor">{["A","B","C","M","X","X10"][i]}</text></g>)}
 <path d={path} fill="none" stroke="#ad8052" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
 <circle cx={x(rows.at(-1)!.time)} cy={y(rows.at(-1)!.value)} r="3" fill="currentColor"/>
 <text x="45" y="200" fontSize="11" fill="currentColor">{date(rows[0].time)}</text><text x="650" y="200" fontSize="11" textAnchor="end" fill="currentColor">{date(rows.at(-1)!.time)}</text>
 </svg><p className={s.note}>W/m² · skala logarytmiczna · czas polski. Przerwy w danych nie są interpolowane.</p></>
}
export default function SolarActivityPanel(){
 const [open,setOpen]=useState(false),[data,setData]=useState<SolarActivity|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0),[band,setBand]=useState<"HMIIC"|"0171">("HMIIC");
 useEffect(()=>{if(!open)return;let disposed=false;let active:AbortController|null=null;let timer:ReturnType<typeof setTimeout>;
 async function refresh(){if(disposed||document.hidden||active)return;clearTimeout(timer);const ctl=new AbortController();active=ctl;const timeout=setTimeout(()=>ctl.abort(),15000);
 try{const r=await fetch("/api/aurora/solar-activity",{signal:ctl.signal});if(!r.ok)throw Error();const v=await r.json() as SolarActivity;if(!v.updatedAt)throw Error();if(!disposed){setData(v);setError(false)}}catch{if(!disposed&&!document.hidden)setError(true)}finally{clearTimeout(timeout);active=null;if(!disposed&&!document.hidden)timer=setTimeout(refresh,300000)}}
 const vis=()=>{clearTimeout(timer);if(document.hidden)active?.abort();else void refresh()};void refresh();document.addEventListener("visibilitychange",vis);return()=>{disposed=true;clearTimeout(timer);active?.abort();document.removeEventListener("visibilitychange",vis)}},[open,retry]);
 const last=data?.xray?.at(-1);const stale=last&&Date.now()-Date.parse(last.time)>15*60000;
 return <details className={s.panel} onToggle={e=>setOpen(e.currentTarget.open)}><summary><span>Aktywność Słońca i komunikaty NOAA</span><small>Rozbłyski · GOES · regiony aktywne · SDO</small></summary>{open&&<div className={s.content}>
 <div className={s.status}><p>{data?"Pobrano: "+date(data.updatedAt):error?"Dane chwilowo niedostępne":"Pobieranie danych NOAA…"}{error&&data?" · Aktualizacja nieudana, poprzednie dane":""}</p><button type="button" onClick={()=>setRetry(i=>i+1)}>Odśwież</button></div>
 <section><h3>Promieniowanie rentgenowskie</h3><div className={s.metric}><strong>{last?fluxClass(last.value):"Brak danych"}</strong><p>{last?last.value.toExponential(2)+" W/m² · "+date(last.time)+(stale?" · pomiar starszy niż 15 min":""):"Brak pomiaru GOES"}</p></div><p className={s.note}>Klasa odpowiada bieżącemu strumieniowi, nie potwierdza sama w sobie trwającego rozbłysku ani burzy geomagnetycznej.</p>{data?.xray?<FluxPlot rows={data.xray}/>:<Missing/>}</section>
 <div className={s.columns}><section><h3>Ostatnie rozbłyski (7 dni)</h3>{data?.flares?.length?<ul>{data.flares.map((f,i)=><li key={f.time+i}><strong>{f.classType}</strong><span>{date(f.time)}{f.region?" · AR "+f.region:""}</span></li>)}</ul>:<Missing empty={data?.flares!==null&&!!data}/>}</section>
 <section><h3>Tarcza Słońca</h3><div className={s.controls}><button type="button" aria-pressed={band==="HMIIC"} onClick={()=>setBand("HMIIC")}>HMI</button><button type="button" aria-pressed={band==="0171"} onClick={()=>setBand("0171")}>AIA 171 Å</button></div><a href={"https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_"+band+".jpg"} target="_blank" rel="noreferrer"><img src={"https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_"+band+".jpg"} alt={band==="HMIIC"?"Fotosfera Słońca, SDO/HMI":"Korona Słońca, SDO/AIA 171 Å"} loading="lazy" width="512" height="512"/></a><p className={s.note}>NASA/SDO · najnowszy dostępny obraz archiwum, bez zmiany barw. Kliknij, aby otworzyć większy obraz.</p></section></div>
 <section><h3>Regiony aktywne Słońca</h3>{data?.regions?.length?<><p className={s.note}>Data raportu: {data.regions[0].date} · najnowszy dzień w danych NOAA.</p><div className={s.scroll}><table><thead><tr><th>AR</th><th>Położenie</th><th>Klasa magnetyczna</th><th>Liczba plam</th><th>Pow. (MSH)</th></tr></thead><tbody>{data.regions.map(r=><tr key={r.id}><th>{r.id}</th><td>{r.location??"Brak danych"}</td><td>{r.magClass??"Brak danych"}</td><td>{r.spots??"Brak danych"}</td><td>{r.area??"Brak danych"}</td></tr>)}</tbody></table></div></>:<Missing empty={data?.regions!==null&&!!data}/>}</section>
 <section><h3>Komunikaty i ostrzeżenia NOAA</h3><p className={s.note}>Ostatnie opublikowane biuletyny, nie lista aktualnie obowiązujących ostrzeżeń. Oryginalny język angielski.</p>{data?.alerts?.length?data.alerts.map((a,i)=><details className={s.alert} key={a.id+a.time+i}><summary>{a.id} · {date(a.time)}</summary><pre>{a.message}</pre></details>):<Missing empty={data?.alerts!==null&&!!data}/>}</section>
 <p className={s.note}>Źródła: <a href="https://www.swpc.noaa.gov/products/goes-x-ray-flux">NOAA GOES</a> · <a href="https://www.swpc.noaa.gov/products/solar-region-summary">NOAA Solar Region Summary</a> · <a href="https://www.swpc.noaa.gov/products/alerts-watches-and-warnings">NOAA Alerts</a> · <a href="https://sdo.gsfc.nasa.gov/">NASA SDO</a>.</p></div>}</details>
}
