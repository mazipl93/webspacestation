import {Tonight} from "./Tonight";
import type {SkyCatalogue,SkyPosition} from "@/lib/astronomy/sky-types";
import {useEffect,useState} from "react";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import {PhotoPlate,StationIcon} from "./SkyPhoto";
import {photoIds} from "@/lib/planetarium/sky-photos";
import {photoLimit,setPhotoLimit,allowed,preview as platePreview,clearPhotos,photoBytes,networkMode,photo,type Mode} from "@/lib/planetarium/sky-network";
import type {OpticalField} from "@/lib/planetarium/optical-geometry";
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
 const [src,setSrc]=useState(preview),[status,setStatus]=useState("Pobieranie pełnego kadru");
 useEffect(()=>{
  let url="";
  const ctl=new AbortController();
  const timer=setTimeout(()=>ctl.abort(),30000);
  photo(id,ctl.signal).then(blob=>{
   if(ctl.signal.aborted)return;
   url=URL.createObjectURL(blob);setSrc(url);setStatus("");
  }).catch(()=>setStatus("Podgląd · pełny kadr niedostępny"));
  return ()=>{clearTimeout(timer);ctl.abort();if(url)URL.revokeObjectURL(url)};
 },[id]);
 return <><SkyPreview src={src} alt={name}/>{status&&<small>{status}</small>}</>;
}
type Props={time:number;loc:SkyPosition;catalogue:SkyCatalogue;fields:readonly OpticalField[];objects:SkyObject[];choose:(obj:SkyObject)=>void;close:()=>void;iss:boolean;star:boolean;toggle:(group:"iss"|"star")=>void;sync:()=>void;status:string};
export function ObservatoryHub({time,loc,catalogue,fields,objects,choose,close,iss,star,toggle,sync,status}:Props){
 const [limit,setLimit]=useState(photoLimit);
 const [tab,select]=useState(0),[above,filter]=useState(false),[bytes,size]=useState(0),[mode,change]=useState(networkMode);
 useEffect(()=>{if(tab===2)void photoBytes().then(size).catch(()=>{})},[tab]);
 const list=fields.flatMap(field=>{
  const obj=objects.find(o=>o.id===field.id||"m"+o.messier===field.id);
  return obj&&(!above||obj.alt>=0)?[{field,obj}]:[];
 });
 const portraits=photoIds.filter(id=>!above||objects.some(o=>o.id===id&&o.alt>=0));
 const sats=objects.filter(o=>o.id==="iss"||o.id.startsWith("sat-"));
 return <section className={s.hub} aria-label="Odkrywaj">
 <header><small>WSS / OBSERVATORY</small><button onClick={close} aria-label="Zamknij galerię">×</button></header>
 <nav>{["Fotografie","Satelity","Dane","Tej nocy"].map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>select(i)}>{t}</button>)}</nav>
 <div key={tab} className={s.hubPage}>
 {tab===3?<Tonight time={time} loc={loc} catalogue={catalogue} choose={o=>{const current=objects.find(p=>p.id===o.id);if(current)choose(current)}}/>:tab===0?<><label>{list.length+portraits.length} kadrów <span><input type="checkbox" checked={above} onChange={()=>filter(!above)}/> Nad horyzontem</span></label>
 {portraits.length>0&&<><h3>Układ Słoneczny, ISS i Sagittarius A*</h3><div className={s.albumGrid}>{portraits.map(id=><PhotoPlate key={id} id={id} thumbnail/>)}</div></>}
 <h3>Głęboki kosmos</h3><div className={s.frames}>{list.map(({field,obj})=><button key={field.id} onClick={()=>choose(obj)}>
 <SkyPreview lazy src={platePreview(field.id)}/><small>{field.id.toUpperCase()}　{obj.alt>0?"+":""}{obj.alt.toFixed(1)}°</small><strong>{field.name.replace(/^M[0-9]+ · /,"")}</strong></button>)}</div></>:tab===1?<>
 <label><span><StationIcon/>Stacja ISS</span><input type="checkbox" checked={iss} onChange={()=>toggle("iss")}/></label>
 <label>Starlink · do 24 obiektów<input type="checkbox" checked={star} onChange={()=>toggle("star")}/></label>
 <p>Położenie obliczone z orbity. Widoczność zależy także od oświetlenia satelity i jasności nieba.</p>
 {iss&&!sats.some(o=>o.id==="iss")&&<p>Brak aktualnej orbity ISS dla tej chwili.</p>}
 {star&&!sats.some(o=>o.id.startsWith("sat-"))&&<p>Brak aktualnych orbit Starlink dla tej chwili.</p>}
 {sats.map(o=><button key={o.id} onClick={()=>choose(o)}>{o.id==="iss"&&<StationIcon/>}{o.name} · {o.alt.toFixed(1)}°　↗</button>)}
 <p>Źródła orbit · CelesTrak, Where the ISS at, SatNOGS, TLE API (Ivan Stanojević)</p></>:<>
 <p>{status}</p>
 <label>Pobieranie<select value={mode} onChange={e=>{const m=e.target.value as Mode;localStorage.setItem("wss-network",m);change(m);window.dispatchEvent(new Event("wss-mode"));sync()}}><option value="auto">{nativeBridge()?"Wi-Fi i dane komórkowe":"Dostęp do internetu"}</option>{nativeBridge()&&<option value="wifi">Tylko Wi-Fi</option>}<option value="offline">Offline</option></select></label>
 <button onClick={sync}>Odśwież katalog i orbity</button>
 <p>Pozycje liczymy na urządzeniu. Synchronizacja nie wymaga przesyłania współrzędnych GPS.</p>
 <label>Pełne zdjęcia na żądanie <span>{(bytes/1048576).toFixed(1)} / {limit} MiB</span></label>
 <label>Limit zdjęć<select value={limit} onChange={e=>{const value=Number(e.target.value);void setPhotoLimit(value).then(()=>{setLimit(value);return photoBytes()}).then(size).catch(()=>setLimit(photoLimit()))}}>{[0,32,64,128,256].map(n=><option key={n} value={n}>{n?n+" MiB":"Bez zapisu"}</option>)}</select></label>
 <button onClick={()=>void clearPhotos().then(()=>size(0)).catch(()=>{})}>Wyczyść pobrane zdjęcia</button>
 </>}
 </div></section>;
}
