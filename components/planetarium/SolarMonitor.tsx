"use client";
import {useEffect,useState,type RefObject} from "react";
import type {ObservatoryEngine} from "@/lib/planetarium/engine";
import {allowed} from "@/lib/planetarium/sky-network";
import styles from "./Planetarium3D.module.css";

const interval=900000;
export function SolarMonitor({scene,current,english=false}:{scene:RefObject<ObservatoryEngine|null>;current:boolean;english?:boolean}){
 const [stamp,setStamp]=useState(0);
 useEffect(()=>{
  if(!current)return;
  const controller=new AbortController();
  const {signal}=controller;
  let last=0,busy=false,expiry=0;
  const clear=()=>{scene.current?.setSolarImage(null);setStamp(0)};
  const refresh=async()=>{
   if(busy||document.hidden||signal.aborted||Date.now()-last<interval)return;
   busy=true;
   try{
    if(!await allowed()||signal.aborted)return;
    last=Date.now();
    const request=new AbortController();const stop=()=>request.abort();signal.addEventListener("abort",stop);const timeout=setTimeout(stop,25000);
    try{
     const r=await fetch("https://webspacestation.pl/api/ops/solar-disc",{credentials:"omit",signal:request.signal});
     const date=Date.parse(r.headers.get("last-modified")??"");
     if(!r.ok||!Number.isFinite(date)||date>Date.now()+300000||Date.now()-date>21600000)return;
     const blob=await r.blob();
     if(blob.size>1500000||blob.type!=="image/jpeg")return;
     const img=new Image(),url=URL.createObjectURL(blob);
     try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
     if(signal.aborted||img.width!==1024||img.height!==1024||!scene.current)return;
     scene.current.setSolarImage(img);setStamp(date);
     window.clearTimeout(expiry);expiry=window.setTimeout(clear,Math.max(1,date+21600000-Date.now()));
    }finally{clearTimeout(timeout);signal.removeEventListener("abort",stop)}
   }catch{/* Offline or stale: keep only a non-expired frame. */}
   finally{busy=false}
  };
  void refresh();
  const timer=setInterval(refresh,60000);
  document.addEventListener("visibilitychange",refresh);
  window.addEventListener("online",refresh);
  return ()=>{controller.abort();clearInterval(timer);window.clearTimeout(expiry);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("online",refresh);clear()};
 },[current,scene]);
 return <div className={styles.solarMonitor}>{current&&stamp?
 "SDO / HMI · "+(english?"updated ":"aktualizacja ")+new Date(stamp).toLocaleString(english?"en-GB":"pl-PL",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):
 english?"Sun · static model":"Słońce · model statyczny"}</div>
}
