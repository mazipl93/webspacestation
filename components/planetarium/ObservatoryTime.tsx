"use client";
import {useEffect,useMemo,useState} from "react";
import {Clock3,ChevronLeft,ChevronRight,Pause,Play,RotateCcw,X,CalendarDays} from "lucide-react";
import {observerDay,observerClock,observerDayBounds} from "@/lib/astronomy/observer-time";
import s from "./Planetarium3D.module.css";
type Props={zone:string;time:number|null;speed:number;onSpeed:(n:number)=>void;onNow:()=>void;onLocal:(day:string,clock:string)=>void;onInstant:(time:number)=>void;onShift:(seconds:number)=>void;onClose:()=>void;error:string};
const steps=[{label:"1 s",value:1},{label:"1 min",value:60},{label:"1 h",value:3600},{label:"1 dzień",value:86400}];
const speeds=[{label:"Wstecz",value:-600},{label:"1×",value:1},{label:"60×",value:60},{label:"600×",value:600}];
export default function ObservatoryTime(p:Props){
 const [step,setStep]=useState(60),[editing,setEditing]=useState(false),[draft,setDraft]=useState("");
 const day=p.time===null?"":observerDay(p.time,p.zone),clock=p.time===null?"00:00:00":observerClock(p.time,p.zone);
 const bounds=useMemo(()=>day?observerDayBounds(day,p.zone):null,[day,p.zone]),seconds=bounds?(bounds.end-bounds.start)/1000:86400,elapsed=p.time===null||!bounds?0:Math.min(seconds-1,Math.max(0,Math.floor((p.time-bounds.start)/1000)));
 useEffect(()=>{if(!editing)setDraft(clock)},[clock,editing]);
 const dateLabel=p.time===null?"":new Intl.DateTimeFormat("pl-PL",{timeZone:p.zone,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(p.time);
 return <section className={s.nativeTime} aria-label="Czas obserwacji"><header className={s.timeHeader}><span><Clock3 size={19}/> Czas obserwacji</span><button type="button" aria-label="Zamknij czas" onClick={p.onClose}><X size={21}/></button></header>
 <div className={s.timeReadout}><span className={s.timeMode} data-running={p.speed!==0}><i/>{p.speed===0?"Pauza":p.speed===1?"Tempo rzeczywiste":"Symulacja "+p.speed+"×"}</span><strong aria-label="Godzina obserwacji">{clock}</strong><span>{dateLabel} · {p.zone}</span></div>
 <div className={s.timeTimeline}><input type="range" min={0} max={Math.max(1,seconds-1)} step={1} value={elapsed} disabled={p.time===null||!bounds} aria-label="Oś czasu, sekundy od początku doby" aria-valuetext={clock} onChange={e=>{if(bounds)p.onInstant(bounds.start+Number(e.target.value)*1000)}}/><div className={s.timeTicks}>{[0,.25,.5,.75,1].map(f=><span key={f}>{f===1?"24:00":bounds?observerClock(bounds.start+Math.floor(seconds*f)*1000,p.zone).slice(0,5):"00:00"}</span>)}</div>{seconds!==86400&&<small>Zmiana czasu: doba ma {seconds/3600} godz.</small>}</div>
 <div className={s.timeTransport}><button type="button" aria-label={"Cofnij o "+step+" sekund"} onClick={()=>p.onShift(-step)}><ChevronLeft size={23}/></button><button type="button" className={s.timePlay} aria-label={p.speed?"Zatrzymaj czas":"Wznów czas"} onClick={()=>p.onSpeed(p.speed?0:1)}>{p.speed?<Pause size={23}/>:<Play size={23}/>}</button><button type="button" aria-label={"Przesuń o "+step+" sekund"} onClick={()=>p.onShift(step)}><ChevronRight size={23}/></button><button type="button" className={s.timeNow} onClick={p.onNow}><RotateCcw size={17}/> Teraz</button></div>
 <div className={s.timeOptions}><small>Krok czasu</small><div>{steps.map(x=><button type="button" key={x.value} aria-pressed={step===x.value} onClick={()=>setStep(x.value)}>{x.label}</button>)}</div><small>Tempo symulacji</small><div>{speeds.map(x=><button type="button" key={x.value} aria-pressed={p.speed===x.value} onClick={()=>p.onSpeed(x.value)}>{x.label}</button>)}</div></div>
 <div className={s.timeInputs}><label><CalendarDays size={14}/> Data<input type="date" min="1900-01-01" max="2100-12-31" value={day} onChange={e=>p.onLocal(e.target.value,clock)}/></label><label><Clock3 size={14}/> Godzina lokalna<input type="time" step="1" value={editing?draft:clock} onFocus={()=>{setEditing(true);setDraft(clock)}} onChange={e=>{setDraft(e.target.value);p.onLocal(day,e.target.value)}} onBlur={()=>setEditing(false)}/></label></div>{p.error&&<p role="alert" className={s.timeError}>{p.error}</p>}</section>
}
