"use client";
import {useRef,useState} from "react";
import {Expand,X,ChevronLeft,ChevronRight,Minus,Plus} from "lucide-react";
import type {AtlasImage} from "@/lib/atlas/editorial";
import css from "./AtlasExperience.module.css";
type Photo=AtlasImage&{title:string};
export default function AtlasPhoto({photos,index=0,mode="chapter",priority=false}:{photos:Photo[];index?:number;mode?:"hero"|"chapter"|"gallery";priority?:boolean}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const [opened,setOpened]=useState(false);const [active,setActive]=useState(index);const [zoom,setZoom]=useState(1);const [failed,setFailed]=useState<Record<string,boolean>>({});
 const original=photos[index];const photo=photos[active]??original;if(!original||!photo)return null;
 function step(d:number){setActive(i=>(i+d+photos.length)%photos.length);setZoom(1);}
 return <><figure className={mode==="hero"?css.heroFigure:css.photoFigure}>
 <button type="button" className={`${css.photoButton} ${mode==="hero"?css.heroPhoto:mode==="gallery"?css.galleryPhoto:css.chapterPhoto}`} aria-label={`Powiększ: ${original.title}`} onClick={()=>{setActive(index);setZoom(1);setOpened(true);dialog.current?.showModal();}}>{failed[original.url]?<span className={css.photoMissing}>Zdjęcie chwilowo niedostępne. Materiał źródłowy w podpisie.</span>:<img src={original.url} alt={original.title} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} decoding="async" onError={()=>setFailed(s=>({...s,[original.url]:true}))}/>}<span className={css.expand}><Expand size={18}/> Przybliż</span></button>
 {mode!=="hero"&&<figcaption className={css.caption}><strong>{original.title}</strong>{original.caption&&<p>{original.caption}</p>}<a href={original.sourceUrl} target="_blank" rel="noreferrer">{original.credit} · {original.license}</a></figcaption>}</figure>
 <dialog ref={dialog} className={css.dialog} aria-label="Eksplorator zdjęć" onClose={()=>{setOpened(false);setZoom(1)}} onKeyDown={e=>{if(e.key==="ArrowRight")step(1);if(e.key==="ArrowLeft")step(-1);}}>
 {opened&&<><div className={css.dialogBar}><span>{active+1} / {photos.length} · {photo.title}</span><button type="button" aria-label="Zamknij" onClick={()=>dialog.current?.close()}><X/></button></div>
 <div className={css.zoomViewport}><div style={{width:zoom*100+"%",height:zoom*100+"%"}}>{failed[photo.url]?<p className={css.caption}>Nie można pobrać zdjęcia. <a href={photo.sourceUrl} target="_blank" rel="noreferrer">Otwórz materiał źródłowy</a>.</p>:<img src={photo.url} alt={photo.title} onError={()=>setFailed(s=>({...s,[photo.url]:true}))}/>}</div></div>
 <div className={css.dialogControls}><button type="button" aria-label="Poprzednie zdjęcie" disabled={photos.length<2} onClick={()=>step(-1)}><ChevronLeft/></button><button type="button" aria-label="Pomniejsz" disabled={zoom<=1} onClick={()=>setZoom(z=>Math.max(1,z-.5))}><Minus/></button><span>{zoom.toFixed(1)}×</span><button type="button" aria-label="Powiększ" disabled={zoom>=4} onClick={()=>setZoom(z=>Math.min(4,z+.5))}><Plus/></button><button type="button" aria-label="Następne zdjęcie" disabled={photos.length<2} onClick={()=>step(1)}><ChevronRight/></button></div>
 <div className={css.caption}>{photo.caption&&<p>{photo.caption}</p>}<a href={photo.sourceUrl} target="_blank" rel="noreferrer">{photo.credit} · {photo.license} · Materiał źródłowy</a></div>
 </>}</dialog></>;
}