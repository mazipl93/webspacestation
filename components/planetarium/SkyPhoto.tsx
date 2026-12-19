"use client";
import {useRef,useState} from "react";
import {Expand,X,ChevronLeft,ChevronRight} from "lucide-react";
import {photos,photoIds} from "@/lib/planetarium/sky-photos";
import s from "./Planetarium3D.module.css";

export function StationIcon(){
 return <svg className={s.station} viewBox="0 0 42 32" width="32" height="25" aria-hidden="true">
 <g transform="rotate(-24 21 16)" strokeLinejoin="round">
 <path d="M3 16H39M21 7V25" stroke="#f4fbff" strokeWidth="2"/>
 {[4,10,27,33].map(x=><g key={x}>
 <path d={`M${x} 5h5v9h-5z M${x} 18h5v9h-5z`} fill="#4083c7" stroke="#bce6ff"/>
 <path d={`M${x} 9.5h5 M${x} 22.5h5`} stroke="#9adfff"/></g>)}
 <path d="M19 9h4v14h-4zM16 13h10v6H16z" fill="#fff3cd" stroke="#e1ae61"/>
 </g></svg>
}

export function PhotoPlate({id,thumbnail=false}:{id:string;thumbnail?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 const [active,setActive]=useState<string|null>(null);
 const item=photos[id],photo=active?photos[active]:null;
 if(!item)return null;
 function move(delta:number){setActive(prev=>photoIds[(photoIds.indexOf(prev??id)+delta+photoIds.length)%photoIds.length])}
 const trigger=<button type="button" className={thumbnail?s.albumTile:s.plateButton} aria-label={"Powiększ zdjęcie · "+item.name} onClick={()=>{setActive(id);ref.current?.showModal()}}>
 <img src={item.url} alt={item.name} loading="lazy" decoding="async"/>
 {thumbnail?<span>{item.name}</span>:<Expand size={18}/>}</button>;
 return <>{thumbnail?trigger:<figure className={s.moonPlate}>{trigger}<figcaption><a href={item.source} target="_blank" rel="noreferrer">{item.credit}</a></figcaption></figure>}
 <dialog ref={ref} className={s.album} aria-label={photo?.name??item.name} onClose={()=>setActive(null)} onKeyDown={e=>{e.stopPropagation();if(e.key==="ArrowLeft")move(-1);if(e.key==="ArrowRight")move(1)}}>
 {photo&&<><header><strong>{photo.name}</strong><button onClick={()=>ref.current?.close()} aria-label="Zamknij fotografię"><X/></button></header>
 <img src={photo.url} alt={photo.name}/>
 <footer>{photo.note&&<p>{photo.note}</p>}<a href={photo.source} target="_blank" rel="noreferrer">{photo.credit}</a>
 <nav><button onClick={()=>move(-1)} aria-label="Poprzednie zdjęcie"><ChevronLeft/></button>
 <span>{photoIds.indexOf(active!)+1} / {photoIds.length}</span>
 <button onClick={()=>move(1)} aria-label="Następne zdjęcie"><ChevronRight/></button></nav></footer></>}
 </dialog></>
}
