"use client";
import {useObservatoryLocale} from "./ObservatoryLocale";
import {useEffect,useMemo,useRef,useState} from "react";
import {Clock3,Pause,Play,RotateCcw,CalendarDays} from "lucide-react";
import {observerDay,observerClock,observerDayBounds} from "@/lib/astronomy/observer-time";
import s from "./Planetarium3D.module.css";
type Props={zone:string;time:number|null;speed:number;onSpeed:(n:number)=>void;onNow:()=>void;onLocal:(day:string,clock:string)=>void;onInstant:(time:number)=>void;error:string};
const speeds=[{label:"Wstecz",value:-600},{label:"1×",value:1},{label:"60×",value:60},{label:"600×",value:600}];
export default function ObservatoryTime(p:Props){
 const {t}=useObservatoryLocale();
 const resumeSpeed=useRef(1);
 useEffect(()=>{if(p.speed!==0)resumeSpeed.current=p.speed},[p.speed]);
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState("");
 const day=p.time===null?"":observerDay(p.time,p.zone),clock=p.time===null?"00:00:00":observerClock(p.time,p.zone);
 const bounds=useMemo(()=>day?observerDayBounds(day,p.zone):null,[day,p.zone]),seconds=bounds?(bounds.end-bounds.start)/1000:86400,elapsed=p.time===null||!bounds?0:Math.min(seconds-1,Math.max(0,Math.floor((p.time-bounds.start)/1000)));
 useEffect(()=>{if(!editing)setDraft(clock)},[clock,editing]);
 return <section className={s.nativeTime} aria-label={t("Czas obserwacji","Observation time")}><header className={s.timeHeader}><span><Clock3 size={16}/> {t("Czas obserwacji","Observation time")}</span><small>{p.zone}</small></header>

 <div className={s.timeTimeline}><input type="range" min={0} max={Math.max(1,seconds-1)} step={1} value={elapsed} disabled={p.time===null||!bounds} aria-label={t("Oś czasu, sekundy od początku doby","Timeline, seconds since start of day")} aria-valuetext={clock} onChange={e=>{if(bounds)p.onInstant(bounds.start+Number(e.target.value)*1000)}}/><div className={s.timeTicks}>{[0,.25,.5,.75,1].map(f=><span key={f}>{f===1?"24:00":bounds?observerClock(bounds.start+Math.floor(seconds*f)*1000,p.zone).slice(0,5):"00:00"}</span>)}</div>{seconds!==86400&&<small>{t("Zmiana czasu: doba ma","Clock change: day length is")} {seconds/3600} {t("godz.","hours")}</small>}</div>
 <div className={s.timeTransport}><button type="button" className={s.timePlay} aria-label={p.speed?t("Zatrzymaj czas","Pause time"):t("Wznów czas","Resume time")} onClick={()=>p.onSpeed(p.speed?0:resumeSpeed.current)}>{p.speed?<Pause size={20}/>:<Play size={20}/>}</button><label className={s.topSpeed}><span>{t("Tempo","Speed")}</span><select aria-label={t("Tempo symulacji","Simulation speed")} value={p.speed===0?resumeSpeed.current:p.speed} onChange={e=>p.onSpeed(Number(e.target.value))}>{speeds.map(x=><option key={x.value} value={x.value}>{x.value===-600?t("Wstecz","Reverse"):x.label}</option>)}</select></label><button type="button" className={s.timeNow} onClick={p.onNow}><RotateCcw size={17}/> {t("Teraz","Now")}</button></div>

 <div className={s.timeInputs}><label><CalendarDays size={14}/> {t("Data","Date")}<input type="date" min="1900-01-01" max="2100-12-31" value={day} onChange={e=>p.onLocal(e.target.value,clock)}/></label><label><Clock3 size={14}/> {t("Godzina lokalna","Local time")}<input type="time" step="1" value={editing?draft:clock} onFocus={()=>{setEditing(true);setDraft(clock)}} onChange={e=>{setDraft(e.target.value);p.onLocal(day,e.target.value)}} onBlur={()=>setEditing(false)}/></label></div>{p.error&&<p role="alert" className={s.timeError}>{p.error}</p>}</section>
}
