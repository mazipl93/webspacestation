"use client";
import {useEffect,useRef,useState} from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type {IssTrack2D} from "@/lib/ops/iss-orbit-geo";
import type {OpsMapPin} from "@/lib/ops/types";
import css from "./IssDesk.module.css";
type Observer={lat:number;lon:number;name:string};
export default function IssMap2D({track,observer}:{track:IssTrack2D|null;observer:Observer}){
 const host=useRef<HTMLDivElement>(null),shell=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null),orbit=useRef<L.LayerGroup|null>(null),sites=useRef<L.LayerGroup|null>(null),followRef=useRef(true);
 const [ready,setReady]=useState(false),[follow,setFollow]=useState(true),[showSites,setShowSites]=useState(false),[showRange,setShowRange]=useState(true),[expanded,setExpanded]=useState(false);
 const [pins,setPins]=useState<OpsMapPin[]|null>(null),[siteError,setSiteError]=useState(false);
 const iss=track?.iss;
 useEffect(()=>{
  if(!showSites||pins)return;
  const controller=new AbortController();
  setSiteError(false);
  fetch("/api/ops/iss-launch-sites",{signal:controller.signal})
   .then(response=>{if(!response.ok)throw Error();return response.json() as Promise<OpsMapPin[]>})
   .then(data=>{if(!controller.signal.aborted)setPins(data)})
   .catch(()=>{if(!controller.signal.aborted)setSiteError(true)});
  return ()=>controller.abort();
 },[showSites,pins]);
 useEffect(()=>{if(!host.current)return;const m=L.map(host.current,{center:[20,0],zoom:2,minZoom:1,maxZoom:8,worldCopyJump:true,scrollWheelZoom:false,attributionControl:true});map.current=m;
 L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{attribution:"Tiles © Esri, Earthstar Geographics, Maxar and GIS community",maxZoom:8,updateWhenIdle:true,noWrap:false}).addTo(m);
 orbit.current=L.layerGroup().addTo(m);sites.current=L.layerGroup().addTo(m);
 m.on("dragstart",()=>{followRef.current=false;setFollow(false)});
 const ro=new ResizeObserver(()=>m.invalidateSize({pan:false}));ro.observe(host.current);setReady(true);return()=>{ro.disconnect();m.remove();map.current=null;orbit.current=null;sites.current=null}},[]);
 useEffect(()=>{if(!ready||!orbit.current||!map.current)return;const layer=orbit.current;layer.clearLayers();
 for(const [segments,color,dash] of [[track?.orbitPast??[],"#f4eee6",undefined],[track?.orbitFuture??[],"#e1bd84","6 6"]] as const){
 for(const seg of segments)if(seg.length>1)L.polyline(seg.map(p=>[p.lat,p.lon] as L.LatLngTuple),{color,weight:2,dashArray:dash}).addTo(layer)}
 L.circleMarker([observer.lat,observer.lon],{radius:5,color:"#fff",fillColor:"#84c8e1",fillOpacity:1,weight:1}).bindTooltip("Miejsce obserwacji").addTo(layer);
 if(iss){L.circleMarker([iss.latitude,iss.longitude],{radius:8,color:"#fff",weight:2,fillColor:"#17222c",fillOpacity:1}).bindTooltip("ISS",{permanent:true,direction:"top"}).addTo(layer);
 if(showRange&&typeof iss.altitudeKm==="number"&&iss.altitudeKm>0){const r=6371000*Math.acos(6371/(6371+iss.altitudeKm));L.circle([iss.latitude,iss.longitude],{radius:r,color:"#e1bd84",weight:1,fillOpacity:.04}).addTo(layer)}
 if(followRef.current)map.current.panTo([iss.latitude,iss.longitude],{animate:false})}
 },[ready,track,iss,observer,showRange]);
 useEffect(()=>{if(!ready||!sites.current)return;sites.current.clearLayers();if(showSites)for(const p of pins??[]){if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon))continue;const label=document.createElement("span");label.textContent=p.label+" · "+p.sublabel;L.circleMarker([p.lat,p.lon],{radius:5,color:"#e1bd84",fillOpacity:.8,weight:1}).bindTooltip(label).addTo(sites.current)}},[ready,showSites,pins]);
 useEffect(()=>{if(!expanded)return;const previous=document.body.style.overflow;document.body.style.overflow="hidden";const key=(e:KeyboardEvent)=>{if(e.key==="Escape")setExpanded(false)};document.addEventListener("keydown",key);return()=>{document.body.style.overflow=previous;document.removeEventListener("keydown",key)}},[expanded]);
 return <div ref={shell} className={expanded?css.expandedMap:css.mapShell}><div className={css.mapControls}><button type="button" aria-pressed={follow} onClick={()=>{followRef.current=!follow;setFollow(!follow);if(!follow&&iss)map.current?.panTo([iss.latitude,iss.longitude])}}>Śledź ISS</button><button type="button" aria-pressed={showRange} onClick={()=>setShowRange(v=>!v)}>Zasięg horyzontu</button><button type="button" aria-pressed={showSites} onClick={()=>setShowSites(v=>!v)}>Kosmodromy</button><button type="button" onClick={()=>{followRef.current=false;setFollow(false);map.current?.setView([20,0],2)}}>Cały świat</button><button type="button" onClick={()=>setExpanded(v=>!v)}>{expanded?"Zamknij pełny ekran":"Pełny ekran"}</button></div>{showSites&&siteError&&<p role="status" className={css.note}>Nie udało się pobrać kosmodromów. Wyłącz i włącz warstwę, aby spróbować ponownie.</p>}<div ref={host} className={css.leafletMap} aria-label="Interaktywna mapa ISS"/></div>
}
