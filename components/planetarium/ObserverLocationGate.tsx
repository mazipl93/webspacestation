"use client";
import {useObservatoryLocale} from "./ObservatoryLocale";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {loadObserverLocations,storeObserverLocations,observerDeviceZone,parseObserverLocation,validCoordinates,type ObserverLocation,type ObserverLocations} from "@/lib/planetarium/observer-location";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import LocationPicker,{readDevicePosition} from "./LocationPicker";
import s from "./Planetarium3D.module.css";

type LocationContext={location:ObserverLocation;openLocation:()=>void;locationPanel:ReactNode;gpsIssue:string};
export default function ObserverLocationGate({assetUrl,children}:{assetUrl:(key:string)=>string;children:(location:LocationContext)=>ReactNode}){
 const {language,t}=useObservatoryLocale();
 const [state,setState]=useState<ObserverLocations|null>(null),[open,setOpen]=useState(false),[closing,setClosing]=useState(false),[storageFailed,setStorageFailed]=useState(false),[gpsIssue,setGpsIssue]=useState("");
 const [selectionVersion,bumpSelection]=useState(0);
 const selectionToken=useRef(0);
 useEffect(()=>{
  try{setState(loadObserverLocations(window.localStorage))}
  catch{setState({selected:null,favorites:[]});setStorageFailed(true)}
 },[]);
 useEffect(()=>{
  if(!state)return;
  try{setStorageFailed(!storeObserverLocations(window.localStorage,state))}
  catch{setStorageFailed(true)}
 },[state]);
 const mode=state?.selected?.mode,auto=state?.selected?.auto,deviceZone=state?.selected?.deviceZone;
 useEffect(()=>{
  if(mode!=="gps"||!auto)return;
  let live=true,busy=false,nativeActive=true,last=0;
  let cleanupNative:(()=>void)|undefined;
  const token=selectionToken.current;
  async function refresh(){
   if(!live||!nativeActive||document.hidden||busy||Date.now()-last<60000)return;
   busy=true;last=Date.now();
   try{
    const fix=await readDevicePosition(false);
    if(!live||token!==selectionToken.current)return;
    if(!validCoordinates(fix.lat,fix.lon))throw Error("Invalid GPS fix");
    const zone=deviceZone?observerDeviceZone():null;
    setState(old=>{
     if(old?.selected?.mode!=="gps"||!old.selected.auto||token!==selectionToken.current)return old;
     const next=parseObserverLocation({...old.selected,...fix,zone:zone??old.selected.zone,fixTime:Date.now()});
     return next?{...old,selected:next}:old;
    });
    setGpsIssue("");
   }catch{if(live&&token===selectionToken.current)setGpsIssue(t("Nie można odświeżyć GPS. Używamy ostatniego zapisanego położenia.","GPS could not be refreshed. Using the last saved location."))}
   finally{busy=false}
  }
  const wake=()=>void refresh();
  const native=nativeBridge();
  if(native)void native.onActiveChange(active=>{nativeActive=active;if(active)wake()}).then(remove=>{if(live)cleanupNative=remove;else remove()}).catch(()=>{});
  const timer=setInterval(wake,60000);
  document.addEventListener("visibilitychange",wake);
  window.addEventListener("pageshow",wake);
  wake();
  return()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",wake);window.removeEventListener("pageshow",wake);cleanupNative?.()};
 },[mode,auto,deviceZone,selectionVersion,t]);
 function closeLocation(){if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setOpen(false);setClosing(false)}else setClosing(true)}
 useEffect(()=>{if(!closing)return;const timer=window.setTimeout(()=>{setOpen(false);setClosing(false)},220);return()=>window.clearTimeout(timer)},[closing]);
 useEffect(()=>{
  const back=(event:Event)=>{if(open&&state?.selected){event.preventDefault();closeLocation()}};
  window.addEventListener("wss-native-back",back,true);
  return()=>window.removeEventListener("wss-native-back",back,true);
 },[open,state?.selected]);
 function choose(p:ObserverLocation){
  const valid=parseObserverLocation(p);if(!valid)return;
  selectionToken.current++;bumpSelection(n=>n+1);setGpsIssue("");
  setState(old=>({selected:valid,favorites:old?.favorites??[]}));if(open)closeLocation();else setOpen(false);
 }
 function favorite(p:ObserverLocation){
  if(p.mode==="gps")return;
  setState(old=>{if(!old)return old;return {...old,favorites:old.favorites.some(f=>f.id===p.id)?old.favorites.filter(f=>f.id!==p.id):[p,...old.favorites].slice(0,100)}});
 }
 if(!state)return <main className={s.app}><div className={s.locationLoading} role="status">{t("Przygotowywanie Obserwatorium…","Preparing Observatory…")}</div></main>;
 const picker=(closable:boolean)=><LocationPicker selected={state.selected} favorites={state.favorites} assetUrl={assetUrl} choose={choose} favorite={favorite} close={closable?closeLocation:undefined} closing={closable&&closing} storageFailed={storageFailed} gpsIssue={gpsIssue}/>;
 // Do not mount the astronomical renderer with an invented initial position.
 // The older profile stored Gdańsk even without an explicit user choice.
 if(!state.selected)return <main className={s.app}>{picker(false)}</main>;
 return <>{children({location:state.selected,openLocation:()=>{setClosing(false);setOpen(true)},locationPanel:open?picker(true):null,gpsIssue})}</>;
}
