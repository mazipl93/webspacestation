"use client";
import {useEffect,useRef,useState} from "react";
import {X,Plus,Download,Upload} from "lucide-react";
import {createUserTarget,validateUserTarget,parseUserTargetFile,mergeUserTargets,serializeUserTargets,MAX_TARGET_FILE_BYTES,MAX_USER_TARGETS,isMovingTarget,type UserTarget,type UserTargetInput} from "@/lib/planetarium/user-targets";
import {asteroidElements,minorValidityDays} from "@/lib/planetarium/user-motion";
import s from "./Planetarium3D.module.css";
import {useObservatoryLocale} from "./ObservatoryLocale";
import {userTargetError} from "@/lib/planetarium/user-target-errors";
type Draft={name:string;ra:string;dec:string;kind:UserTarget["kind"];note:string;magnitude:string;epochJD:string;q:string;e:string;i:string;node:string;arg:string;tpJD:string;a:string;M:string;line1:string;line2:string;asteroidFormat:"perihelion"|"mean"};
const empty:Draft={name:"",ra:"",dec:"",kind:"deep",note:"",magnitude:"",epochJD:"",q:"",e:"",i:"",node:"",arg:"",tpJD:"",a:"",M:"",line1:"",line2:"",asteroidFormat:"mean"};

function draftFor(item?:UserTarget):Draft{
 if(!item)return empty;
 const common={...empty,name:item.name,note:item.note,kind:item.kind,magnitude:item.magnitude===undefined?"":String(item.magnitude)};
 if(item.kind==="satellite")return {...common,...item.tle};
 if(isMovingTarget(item)){
  const o=item.orbit;
  return {...common,asteroidFormat:"perihelion",epochJD:String(o.epochJD),q:String(o.q),e:String(o.e),i:String(o.i),node:String(o.node),arg:String(o.arg),tpJD:String(o.tpJD)};
 }
 return {...common,ra:String(item.ra),dec:String(item.dec)};
}
const numeric=(s:string)=>/^[+-]?\d+(?:[.,]\d+)?$/.test(s.trim())?Number(s.trim().replace(",",".")):NaN;
export default function UserTargets({items,change,close,choose,storageError,available}:{items:UserTarget[];change:(next:UserTarget[])=>void;close:()=>void;choose:(id:string)=>void;storageError:string;available:ReadonlySet<string>}){
 const {t,language}=useObservatoryLocale();
 const labels:Record<UserTarget["kind"],string>={deep:t("Obiekt głębokiego nieba","Deep-sky object"),star:t("Gwiazda","Star"),asteroid:t("Planetoida","Asteroid"),comet:t("Kometa","Comet"),satellite:t("Satelita (TLE)","Satellite (TLE)")};
 const [edit,setEdit]=useState<string|null>(null),[draft,setDraft]=useState<Draft>(empty),[error,setError]=useState(""),[remove,setRemove]=useState<string|null>(null),[transfer,setTransfer]=useState<"import"|"export"|null>(null),[raw,setRaw]=useState("");
 const panel=useRef<HTMLElement>(null),heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const previous=document.activeElement;heading.current?.focus();return()=>{if(previous instanceof HTMLElement&&previous.isConnected)requestAnimationFrame(()=>previous.focus())}},[]);
 function start(item?:UserTarget){
  setEdit(item?.id??"new");setTransfer(null);setRemove(null);setError("");
  setDraft(draftFor(item));
 }
 function save(){
  try{
   const common={name:draft.name,note:draft.note,...(draft.magnitude.trim()?{magnitude:numeric(draft.magnitude)}:{})};
   let input:UserTargetInput;
   if(draft.kind==="satellite")input={...common,kind:"satellite",tle:{line1:draft.line1.trim(),line2:draft.line2.trim()}};
   else if(draft.kind==="comet"||draft.kind==="asteroid"){
    const epochJD=numeric(draft.epochJD),e=numeric(draft.e),i=numeric(draft.i),node=numeric(draft.node),arg=numeric(draft.arg);
    const orbit=draft.kind==="asteroid"&&draft.asteroidFormat==="mean"?asteroidElements(epochJD,numeric(draft.a),e,i,node,arg,numeric(draft.M)):{epochJD,q:numeric(draft.q),e,i,node,arg,tpJD:numeric(draft.tpJD)};
    input={...common,kind:draft.kind,orbit};
   }else input={...common,kind:draft.kind,ra:numeric(draft.ra),dec:numeric(draft.dec)};
   const target=edit==="new"?createUserTarget(input):validateUserTarget({...input,id:edit});
   const next=edit==="new"?[...items,target]:items.map(x=>x.id===edit?target:x);
   serializeUserTargets(next);change(next);setEdit(null);setError("");
  }catch(e){setError(e instanceof Error?userTargetError(e,language):t("Nie udało się zapisać obiektu.","Could not save object."))}
 }
 function imported(){
  try{const next=mergeUserTargets(items,parseUserTargetFile(raw));change(next);setTransfer(null);setRaw("");setError("")}
  catch(e){setError(e instanceof Error?userTargetError(e,language):t("Nieprawidłowy plik.","Invalid file."))}
 }
 return <div className={s.locationOverlay}><section ref={panel} className={s.locationPanel} role="dialog" aria-modal="true" aria-labelledby="wss-target-title" onKeyDown={e=>{
  if(e.key==="Escape"){e.stopPropagation();close();return}
  if(e.key!=="Tab"||!panel.current)return;
  const nodes=Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),select,textarea")).filter(x=>x.offsetParent!==null);
  if(!nodes.length)return;
  if(e.shiftKey&&(document.activeElement===nodes[0]||document.activeElement===heading.current)){e.preventDefault();nodes.at(-1)?.focus()}
  else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
 }}>
 <header><div><small>WSS / OBSERVATORY</small><h2 id="wss-target-title" ref={heading} tabIndex={-1}>{t("Moje obiekty","My objects")}</h2></div><button type="button" onClick={close} aria-label={t("Zamknij","Close")}><X size={24}/></button></header>
 <div className={s.locationBody}>
 <p>{t("Własne punkty nieba, komety, planetoidy i satelity. Dane pozostają na urządzeniu, nie trafiają do publicznego Atlasu.","Custom sky targets, comets, asteroids and satellites. Data remains on this device and is not sent to the public Atlas.")} {items.length}/{MAX_USER_TARGETS}.</p>
 {storageError&&<p role="alert">{storageError}</p>}{error&&<p role="alert">{error}</p>}
 {edit!==null?<form className={s.userTargetForm} onSubmit={e=>{e.preventDefault();save()}}>
  <label className={s.locationField}>{t("Nazwa","Name")}<input value={draft.name} maxLength={120} required onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
  <label className={s.locationField}>{t("Typ","Type")}<select value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value as Draft["kind"]})}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  {(draft.kind==="star"||draft.kind==="deep")?<><p>{t("Współrzędne ICRS/J2000.","ICRS/J2000 coordinates.")}</p>
   <label className={s.locationField}>{t("Rektascensja RA (stopnie, nie godziny)","Right ascension RA (degrees, not hours)")}<input inputMode="decimal" value={draft.ra} required placeholder="0–360°" onChange={e=>setDraft({...draft,ra:e.target.value})}/></label>
   <label className={s.locationField}>{t("Deklinacja Dec (stopnie)","Declination Dec (degrees)")}<input inputMode="decimal" value={draft.dec} required placeholder="−90–90°" onChange={e=>setDraft({...draft,dec:e.target.value})}/></label></>:draft.kind==="satellite"?<>
   <p>{t("Wklej aktualne elementy TLE z zaufanego źródła. Model SGP4 wyświetla położenie tylko w ciągu ±24 h od epoki. Nie prognozuje oświetlenia ani jasności satelity.","Paste current TLE elements from a trusted source. SGP4 displays positions only within ±24 h of the epoch. Satellite illumination and brightness are not predicted.")}</p>
   <label className={s.locationField}>{t("TLE — linia 1","TLE — line 1")}<textarea rows={2} value={draft.line1} required onChange={e=>setDraft({...draft,line1:e.target.value})}/></label>
   <label className={s.locationField}>{t("TLE — linia 2","TLE — line 2")}<textarea rows={2} value={draft.line2} required onChange={e=>setDraft({...draft,line2:e.target.value})}/></label>
  </>:<>
   <p>{t("Elementy oskulacyjne heliocentryczne, ekliptyka J2000, czas JD TDB. Model przybliżony (±","Heliocentric osculating elements, J2000 ecliptic, JD TDB. Approximate model (±")}{minorValidityDays(draft.kind)}{t(" dni od epoki, bez perturbacji i bliskich przelotów). Nie służy do precyzyjnego celowania."," days from epoch, excluding perturbations and close encounters). Not for precision pointing.")}</p>
   {draft.kind==="asteroid"&&<label className={s.locationField}>{t("Format","Format")}<select value={draft.asteroidFormat} onChange={e=>setDraft({...draft,asteroidFormat:e.target.value==="mean"?"mean":"perihelion"})}><option value="mean">{t("a, M (planetoida)","a, M (asteroid)")}</option><option value="perihelion">q, Tp</option></select></label>}
   {([["epochJD",t("Epoka JD TDB","Epoch JD TDB")],["e",t("Mimośród e","Eccentricity e")],["i",t("Nachylenie i (°)","Inclination i (°)")],["node",t("Długość węzła wstępującego Ω (°)","Longitude of ascending node Ω (°)")],["arg",t("Argument peryhelium ω (°)","Argument of perihelion ω (°)")],...(draft.kind==="asteroid"&&draft.asteroidFormat==="mean"?[["a",t("Półoś wielka a (au)","Semi-major axis a (au)")],["M",t("Anomalia średnia M (°)","Mean anomaly M (°)")]]:[["q",t("Odległość peryhelium q (au)","Perihelion distance q (au)")],["tpJD",t("Czas peryhelium Tp (JD TDB)","Perihelion time Tp (JD TDB)")]])] as [keyof Draft,string][]).map(([key,title])=><label key={key} className={s.locationField}>{title}<input value={draft[key]} inputMode="decimal" required onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}
   <small>{t("Źródło elementów: np. JPL Small-Body Database. Nie pobieramy ani nie wymyślamy elementów za użytkownika.","Example element source: JPL Small-Body Database. Elements must be supplied by the user.")}</small>
  </>}
  <label className={s.locationField}>{t("Jasność (mag, opcjonalna)","Magnitude (optional)")}<input inputMode="decimal" value={draft.magnitude} onChange={e=>setDraft({...draft,magnitude:e.target.value})}/></label>
  <label className={s.locationField}>{t("Notatka (opcjonalna)","Note (optional)")}<textarea rows={3} value={draft.note} maxLength={1000} onChange={e=>setDraft({...draft,note:e.target.value})}/></label>
  <button className={s.locationPrimary} type="submit">{t("Zapisz obiekt","Save object")}</button><button type="button" onClick={()=>{setEdit(null);setError("")}}>{t("Anuluj","Cancel")}</button>
 </form>:transfer?<div className={s.userTargetForm}>
  {transfer==="import"?<><p>{t("Wczytaj plik JSON lub wklej dane. Import nie nadpisuje istniejących obiektów.","Load a JSON file or paste data. Import does not overwrite existing objects.")}</p><input type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>MAX_TARGET_FILE_BYTES){setError(t("Plik przekracza 512 KiB.","File exceeds 512 KiB."));return}try{setRaw(await f.text());setError("")}catch{setError(t("Nie można odczytać pliku.","Unable to read file."))}}}/></>:<p>{t("Skopiuj JSON i zachowaj jako kopię zapasową.","Copy JSON and keep it as a backup.")}</p>}
  <textarea aria-label={t("Dane JSON","JSON data")} rows={8} value={raw} readOnly={transfer==="export"} onChange={e=>setRaw(e.target.value)}/>
  {transfer==="import"?<button type="button" className={s.locationPrimary} onClick={imported}>{t("Importuj","Import")}</button>:<button type="button" className={s.locationPrimary} onClick={async()=>{try{await navigator.clipboard.writeText(raw);setError("")}catch{setError(t("Zaznacz i skopiuj tekst ręcznie.","Select and copy the text manually."))}}}>{t("Kopiuj JSON","Copy JSON")}</button>}
  <button type="button" onClick={()=>{setTransfer(null);setRaw("");setError("")}}>{t("Wróć","Back")}</button>
 </div>:<>
  <button type="button" className={s.locationPrimary} disabled={items.length>=MAX_USER_TARGETS} onClick={()=>start()}><Plus size={19}/> {t("Dodaj obiekt","Add object")}</button>
  <div className={s.userTargetActions}><button type="button" onClick={()=>{setTransfer("import");setRaw("");setError("")}}><Upload size={16}/> {t("Import JSON","Import JSON")}</button><button type="button" onClick={()=>{setTransfer("export");setRaw(serializeUserTargets(items));setError("")}}><Download size={16}/> {t("Eksport JSON","Export JSON")}</button></div>
  {!items.length&&<p>{t("Nie masz jeszcze własnych obiektów.","You have no custom objects yet.")}</p>}
  <div className={s.locationResults}>{items.map(item=><div key={item.id} className={s.userTargetRow}>
   <button type="button" disabled={!available.has(item.id)} onClick={()=>choose(item.id)}><strong>{item.name}</strong><small>{isMovingTarget(item)?labels[item.kind]+(available.has(item.id)?t(" · położenie dostępne"," · position available"):t(" · brak wiarygodnej pozycji dla ustawionej daty"," · no reliable position at selected time")):"RA "+item.ra.toFixed(5)+"° · Dec "+item.dec.toFixed(5)+"°"}</small></button>
   <div className={s.userTargetActions}><button type="button" onClick={()=>start(item)}>{t("Edytuj","Edit")}</button><button type="button" onClick={()=>setRemove(item.id)}>{t("Usuń","Delete")}</button></div>
   {remove===item.id&&<><p>{t("Usunąć ten obiekt?","Delete this object?")}</p><div className={s.userTargetActions}><button type="button" onClick={()=>{change(items.filter(x=>x.id!==item.id));setRemove(null)}}>{t("Usuń trwale","Delete permanently")}</button><button type="button" onClick={()=>setRemove(null)}>{t("Anuluj","Cancel")}</button></div></>}
  </div>)}</div>
 </>}
 </div></section></div>
}
