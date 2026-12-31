import {discoveryFrames,photos} from "@/lib/planetarium/sky-photos";
import {useObservatoryLocale} from "./ObservatoryLocale";
import {displayObjectName,englishSyncStatus} from "@/lib/planetarium/english-objects";
import {Tonight} from "./Tonight";
import type {SkyCatalogue,SkyPosition} from "@/lib/astronomy/sky-types";
import {useEffect,useState} from "react";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import {photoLimit,setPhotoLimit,allowed,preview as platePreview,clearPhotos,photoBytes,networkMode,photo,type Mode} from "@/lib/planetarium/sky-network";
import type {OpticalField} from "@/lib/planetarium/optical-geometry";
import {surveyCardForObject,surveyImageKey,type SurveyCard} from "@/lib/planetarium/survey-cards";
import type {SkyObject} from "@/lib/astronomy/sky-types";
import s from "./Planetarium3D.module.css";

export function SkyPreview({src,alt="",lazy=false}:{src:string;alt?:string;lazy?:boolean}){
 const remote=src.startsWith("https:");
 const [permitted,set]=useState("");
 useEffect(()=>{
   if(!remote)return;
   let live=true;
   const check=()=>void allowed().then(ok=>{if(live)set(ok?src:"")});
   check();
   window.addEventListener("online",check);
   window.addEventListener("wss-mode",check);
   return ()=>{live=false;window.removeEventListener("online",check);window.removeEventListener("wss-mode",check)};
 },[remote,src]);
 return <img alt={alt} loading={lazy?"lazy":"eager"} referrerPolicy="no-referrer" src={!remote||permitted===src?src:undefined}/>;
}
export function LargePhoto({id,preview,name}:{id:string;preview:string;name:string}){
 const {t}=useObservatoryLocale();
 const [src,setSrc]=useState(preview),[status,setStatus]=useState<"loading"|"unavailable"|"">("loading");
 useEffect(()=>{
  let url="";
  const ctl=new AbortController();
  const timer=setTimeout(()=>ctl.abort(),30000);
  photo(id,ctl.signal).then(blob=>{
   if(ctl.signal.aborted)return;
   url=URL.createObjectURL(blob);setSrc(url);setStatus("");
  }).catch(()=>setStatus("unavailable"));
  return ()=>{clearTimeout(timer);ctl.abort();if(url)URL.revokeObjectURL(url)};
 },[id]);
 return <><SkyPreview src={src} alt={name}/>{status&&<small>{status==="loading"?t("Pobieranie pełnego kadru","Loading full image"):t("Podgląd · pełny kadr niedostępny","Preview · full image unavailable")}</small>}</>;
}
type Props={zone:string;time:number;loc:SkyPosition;catalogue:SkyCatalogue;fields:readonly OpticalField[];surveyCards:readonly SurveyCard[];assetUrl:(key:string)=>string;objects:SkyObject[];choose:(obj:SkyObject)=>void;openPhoto:(obj:SkyObject)=>void;close:()=>void;iss:boolean;star:boolean;toggle:(group:"iss"|"star")=>void;sync:()=>void;status:string};
export function ObservatoryHub({zone,time,loc,catalogue,fields,surveyCards,assetUrl,objects,choose,openPhoto,close,iss,star,toggle,sync,status}:Props){
 const {language,t}=useObservatoryLocale();
 const [limit,setLimit]=useState(photoLimit);
 const [tab,select]=useState(0),[above,filter]=useState(false),[bytes,size]=useState(0),[mode,change]=useState(networkMode);
 useEffect(()=>{if(tab===2)void photoBytes().then(size).catch(()=>{})},[tab]);
 const list=tab===0?discoveryFrames(objects,fields).filter(({obj})=>!above||obj.alt>=0):[];
 const shown=new Set(list.map(({obj})=>obj.id));
 const surveyMap=new Map(surveyCards.map(c=>[c.id,c]));
 const surveyList=objects.flatMap(obj=>{const card=surveyCardForObject(obj,surveyMap);return card&&!shown.has(obj.id)&&(!above||obj.alt>=0)?[{card,obj}]:[]});
 const sats=objects.filter(o=>o.id==="iss"||o.id.startsWith("sat-"));
 return <section className={s.hub} aria-label={t("Odkrywaj","Explore")}>
 <header><small>WSS / OBSERVATORY</small><button onClick={close} aria-label={t("Zamknij galerię","Close gallery")}>×</button></header>
 <nav>{[t("Fotografie","Photos"),t("Satelity","Satellites"),t("Dane","Data"),t("Tej nocy","Tonight")].map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>select(i)}>{t}</button>)}</nav>
 <div key={tab} className={s.hubPage}>
 {tab===3?<Tonight zone={zone} time={time} loc={loc} catalogue={catalogue} choose={o=>{const current=objects.find(p=>p.id===o.id);if(current)choose(current)}}/>:tab===0?<><label>{list.length+surveyList.length} {t("kadrów","images")} <span><input type="checkbox" checked={above} onChange={()=>filter(!above)}/> {t("Nad horyzontem","Above horizon")}</span></label>
 <div className={s.frames}>{list.map(({fieldId,obj,label})=>{
   const name=displayObjectName(obj,language);
   const credit=t("Autorzy i licencja","Credits and licence");
   return <button key={obj.id} type="button" data-target={obj.id}
     onClick={()=>fieldId?openPhoto(obj):choose(obj)} aria-label={name+" · "+(fieldId?credit:t("Pokaż na niebie","Show in sky"))}>
     <SkyPreview lazy src={fieldId?platePreview(fieldId):photos[obj.id].url}/>
     <div className={s.frameCaption}><small>{fieldId?label:language==="pl"?label:""} {obj.alt>0?"+":""}{obj.alt.toFixed(1)}°</small>
     <strong>{name}</strong><small>{fieldId?credit:t("Pokaż na niebie","Show in sky")} ↗</small></div>
   </button>
 })}{surveyList.map(({card,obj})=><button key={"survey-"+card.id} type="button" onClick={()=>openPhoto(obj)} aria-label={displayObjectName(obj,language)+" · "+t("Fotografia, autorzy i licencja","Photograph, credits and licence")}><SkyPreview lazy src={assetUrl(surveyImageKey(card))}/><div className={s.frameCaption}><small>{card.name} · {obj.alt.toFixed(1)}°</small><strong>{displayObjectName(obj,language)}</strong><small>{t("Autorzy i licencja","Credits and licence")} ↗</small></div></button>)}</div></>:tab===1?<>
 <label>{t("Stacja ISS","International Space Station")}<input type="checkbox" checked={iss} onChange={()=>toggle("iss")}/></label>
 <label>{t("Starlink · do 24 obiektów","Starlink · up to 24 objects")}<input type="checkbox" checked={star} onChange={()=>toggle("star")}/></label>
 <p>{t("Położenie obliczone z orbity. Widoczność zależy także od oświetlenia satelity i jasności nieba.","Positions calculated from orbital elements. Visibility also depends on illumination and sky brightness.")}</p>
 {iss&&!sats.some(o=>o.id==="iss")&&<p>{t("Brak aktualnej orbity ISS dla tej chwili.","No valid ISS orbit for this instant.")}</p>}
 {star&&!sats.some(o=>o.id.startsWith("sat-"))&&<p>{t("Brak aktualnych orbit Starlink dla tej chwili.","No valid Starlink orbits for this instant.")}</p>}
 {sats.map(o=><button key={o.id} onClick={()=>choose(o)}>{o.name} · {o.alt.toFixed(1)}°　↗</button>)}
 <p>{t("Źródła orbit · CelesTrak, Where the ISS at, SatNOGS, TLE API (Ivan Stanojević)","Orbit sources · CelesTrak, Where the ISS at, SatNOGS, TLE API (Ivan Stanojević)")}</p></>:<>
 <p>{language==="en"?englishSyncStatus(status):status}</p>
 <label>{t("Pobieranie","Downloads")}<select value={mode} onChange={e=>{const m=e.target.value as Mode;localStorage.setItem("wss-network",m);change(m);window.dispatchEvent(new Event("wss-mode"));sync()}}><option value="auto">{nativeBridge()?t("Wi-Fi i dane komórkowe","Wi-Fi and mobile data"):t("Dostęp do internetu","Internet access")}</option>{nativeBridge()&&<option value="wifi">{t("Tylko Wi-Fi","Wi-Fi only")}</option>}<option value="offline">Offline</option></select></label>
 <button onClick={sync}>{t("Odśwież katalog i orbity","Refresh catalogue and orbits")}</button>
 <p>{t("Pozycje liczymy na urządzeniu. Synchronizacja nie wymaga przesyłania współrzędnych GPS.","Positions are calculated on the device. Synchronization does not transmit GPS coordinates.")}</p>
 <label>{t("Pełne zdjęcia na żądanie","Full-resolution photos on demand")} <span>{(bytes/1048576).toFixed(1)} / {limit} MiB</span></label>
 <label>{t("Limit zdjęć","Photo storage limit")}<select value={limit} onChange={e=>{const value=Number(e.target.value);void setPhotoLimit(value).then(()=>{setLimit(value);return photoBytes()}).then(size).catch(()=>setLimit(photoLimit()))}}>{[0,32,64,128,256].map(n=><option key={n} value={n}>{n?n+" MiB":t("Bez zapisu","Do not store")}</option>)}</select></label>
 <button onClick={()=>void clearPhotos().then(()=>size(0)).catch(()=>{})}>{t("Wyczyść pobrane zdjęcia","Clear downloaded photos")}</button>
 </>}
 </div></section>;
}
