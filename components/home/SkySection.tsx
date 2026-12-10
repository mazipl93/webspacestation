"use client";
import {useEffect,useRef,useState} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import s from "./EveningSky.module.css";
const Sky=dynamic(()=>import("./EveningSky"),{ssr:false,loading:()=> <div className={s.loading}>Ładowanie silnika obserwacyjnego…</div>});
export default function SkySection({expanded=false}:{expanded?:boolean}){
 const host=useRef<HTMLElement>(null),[loaded,setLoaded]=useState(expanded);
 useEffect(()=>{if(!host.current)return;if(typeof IntersectionObserver==="undefined"){setLoaded(true);return}const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setLoaded(true);observer.disconnect()}},{rootMargin:"180px"});observer.observe(host.current);return()=>observer.disconnect()},[]);
 return <section ref={host} id="niebo" className={s.section} aria-labelledby="wss-sky-title"><div className={s.heading}><div><p className={s.eyebrow}>WSS / OBSERWACJE ASTRONOMICZNE</p><h2 id="wss-sky-title">{expanded?"Mapa i planer obserwacji":"Niebo nad Polską"}</h2><p>Sprawdź położenie planet i obiektów Atlasu oraz zaplanuj obserwacje na najbliższą noc.</p></div>{expanded?<span>WSS / ALFA 0.1</span>:<Link className={s.openPlanetarium} href="/planetarium">Otwórz planetarium <ArrowUpRight size={15}/></Link>}</div><div id="obserwacje">{loaded?<Sky expanded={expanded}/>:<div className={s.loading}><button type="button" onClick={()=>setLoaded(true)}>Uruchom mapę nieba i planer</button></div>}</div></section>
}
