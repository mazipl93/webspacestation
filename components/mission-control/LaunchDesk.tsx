"use client";
import {useEffect,useState} from "react";
import {pickPrimaryLaunch} from "@/lib/ops/launch-phase";
import Link from "next/link";
import {ArrowUpRight,MapPin} from "lucide-react";
import LaunchCountdown from "@/components/discover/LaunchCountdown";
import {resolveLaunchBrief} from "@/lib/ops/launch-brief-fallback";
import {launchPhaseLabel} from "@/lib/ops/launch-phase";
import type {OpsLaunch} from "@/lib/ops/types";
import type {LaunchWssArticleLink} from "@/lib/ops/launch-article-bridge.shared";
import css from "./MissionControl.module.css";
const date=(v:string)=>{const d=new Date(v);return Number.isNaN(d.getTime())?"Termin nieustalony":new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit",timeZoneName:"short"}).format(d)};
function MissionLinks({launch,article}:{launch:OpsLaunch;article?:LaunchWssArticleLink}){
 return <div className={css.links}>{launch.detailUrl&&<a href={launch.detailUrl} target="_blank" rel="noreferrer">Szczegóły misji <ArrowUpRight size={15}/></a>}{article&&<Link href={article.href}>Czytaj w WSS <ArrowUpRight size={15}/></Link>}</div>
}
export default function LaunchDesk({launches,recent,primary,articleLinks,updatedAt,live}:{launches:OpsLaunch[];recent:OpsLaunch[];primary:OpsLaunch|null;articleLinks:Map<string,LaunchWssArticleLink>;updatedAt:string;live:boolean}){
 const [data,setData] = useState<{upcoming:OpsLaunch[];recent:OpsLaunch[];fetchedAt:string;saved?:boolean}|null>(null);
 useEffect(()=>{
   let active=true;
   const refresh=async()=>{
     if(document.hidden)return;
     try {
       const response=await fetch("/api/ops/launch-schedule",{signal:AbortSignal.timeout(26000)});
       if(!response.ok)return;
       const next=await response.json();
       if(active && Array.isArray(next.upcoming) && next.upcoming.length && Array.isArray(next.recent) && Number.isFinite(Date.parse(next.fetchedAt)))setData(next);
     } catch { /* Keep the last confirmed schedule. */ }
   };
   void refresh();
   const timer=setInterval(refresh,1800000);
   document.addEventListener("visibilitychange",refresh);
   return ()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
 },[]);
 if(data){
   launches=data.upcoming;
   recent=data.recent;
   primary=pickPrimaryLaunch(launches);
   updatedAt=data.fetchedAt;
   live=!data.saved;
 }
 const others=launches.filter(l=>l.id!==primary?.id);
 return <>
 <div className={css.dataLine}><span>Harmonogram / Launch Library 2</span><span>{live?"Dane z ostatniego pobrania":"Zapisane dane / brak potwierdzenia świeżości"} · {date(updatedAt)}</span></div>
 {primary?<section className={css.feature} aria-labelledby="next-launch"><div className={css.photo}><img src={primary.image} alt={primary.rocketName??primary.mission} fetchPriority="high" decoding="async"/><span>Najbliższa misja według harmonogramu</span></div><div className={css.mission}><p className={css.kicker}>{primary.provider} / {primary.statusLabel||launchPhaseLabel(primary.phase)}</p><h2 id="next-launch">{primary.mission}</h2><p>{primary.rocketName}</p><div className={css.launchTime}><small>Planowany termin (czas polski)</small><strong>{date(primary.net)}</strong>{primary.netPrecisionLabel&&<small>{primary.netPrecisionLabel}</small>}{primary.phase==="countdown"&&<div className={css.countdown}><span>Do planowanego startu</span><LaunchCountdown net={primary.net} featured phase={primary.phase}/></div>}</div><p className={css.site}><MapPin size={16}/>{primary.site}</p>{primary.windowLabel&&<p>{primary.windowLabel}</p>}<p className={css.brief}>{resolveLaunchBrief(primary)?.text}</p><MissionLinks launch={primary} article={articleLinks.get(primary.id)}/></div></section>:<p className={css.empty}>Harmonogram jest chwilowo niedostępny. Nie podajemy niepotwierdzonych terminów.</p>}
 <section id="harmonogram" className={css.schedule}><div className={css.sectionHeading}><div><p className={css.kicker}>Plan misji</p><h2>Kolejne starty</h2></div><span>Czas polski · terminy mogą się zmienić</span></div>
 {others.length===0?<p className={css.empty}>Brak kolejnych potwierdzonych wpisów w zapisanym harmonogramie.</p>:<div className={css.timeline}>{others.map(l=><article key={l.id} className={css.event}><div className={css.eventDate}><time dateTime={l.net}>{date(l.net)}</time><span>{l.statusLabel||launchPhaseLabel(l.phase)}</span></div><img src={l.image} alt="" loading="lazy" decoding="async"/><div><p className={css.kicker}>{l.provider}</p><h3>{l.mission}</h3><p>{[l.rocketName,l.site].filter(Boolean).join(" · ")}</p><details><summary>Informacje o misji</summary><p>{resolveLaunchBrief(l)?.text}</p><p>{l.windowLabel}</p><MissionLinks launch={l} article={articleLinks.get(l.id)}/></details></div></article>)}</div>}
 </section>
 {recent.length>0&&<section className={css.schedule}><div className={css.sectionHeading}><div><p className={css.kicker}>Archiwum operacyjne</p><h2>Ostatnie starty</h2></div></div><div className={css.recent}>{recent.slice(0,8).map(l=><article key={l.id}><p className={css.kicker}>{l.statusLabel||launchPhaseLabel(l.phase)}</p><h3>{l.mission}</h3><p>{date(l.net)} · {l.provider}</p><MissionLinks launch={l}/></article>)}</div></section>}
 <p className={css.disclaimer}>Źródło: <a href="https://thespacedevs.com/llapi" target="_blank" rel="noreferrer">Launch Library 2 / The Space Devs</a>. Daty NET oznaczają najwcześniejszy planowany termin, nie gwarancję startu. Status harmonogramu nie oznacza transmisji wideo na żywo.</p>
 </>
}
