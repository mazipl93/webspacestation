"use client";
import {useEffect,useRef,useState} from "react";
import {X,Plus,Download,Upload} from "lucide-react";
import {createUserTarget,validateUserTarget,parseUserTargetFile,mergeUserTargets,serializeUserTargets,MAX_TARGET_FILE_BYTES,MAX_USER_TARGETS,isMovingTarget,type UserTarget,type UserTargetInput} from "@/lib/planetarium/user-targets";
import {asteroidElements,minorValidityDays} from "@/lib/planetarium/user-motion";
import s from "./Planetarium3D.module.css";
type Draft={name:string;ra:string;dec:string;kind:UserTarget["kind"];note:string;magnitude:string;epochJD:string;q:string;e:string;i:string;node:string;arg:string;tpJD:string;a:string;M:string;line1:string;line2:string;asteroidFormat:"perihelion"|"mean"};
const empty:Draft={name:"",ra:"",dec:"",kind:"deep",note:"",magnitude:"",epochJD:"",q:"",e:"",i:"",node:"",arg:"",tpJD:"",a:"",M:"",line1:"",line2:"",asteroidFormat:"mean"};
const labels:Record<UserTarget["kind"],string>={deep:"Obiekt głębokiego nieba",star:"Gwiazda",asteroid:"Planetoida",comet:"Kometa",satellite:"Satelita (TLE)"};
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
  }catch(e){setError(e instanceof Error?e.message:"Nie udało się zapisać obiektu.")}
 }
 function imported(){
  try{const next=mergeUserTargets(items,parseUserTargetFile(raw));change(next);setTransfer(null);setRaw("");setError("")}
  catch(e){setError(e instanceof Error?e.message:"Nieprawidłowy plik.")}
 }
 return <div className={s.locationOverlay}><section ref={panel} className={s.locationPanel} role="dialog" aria-modal="true" aria-labelledby="wss-target-title" onKeyDown={e=>{
  if(e.key==="Escape"){e.stopPropagation();close();return}
  if(e.key!=="Tab"||!panel.current)return;
  const nodes=Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),select,textarea")).filter(x=>x.offsetParent!==null);
  if(!nodes.length)return;
  if(e.shiftKey&&(document.activeElement===nodes[0]||document.activeElement===heading.current)){e.preventDefault();nodes.at(-1)?.focus()}
  else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
 }}>
 <header><div><small>WSS / OBSERVATORY</small><h2 id="wss-target-title" ref={heading} tabIndex={-1}>Moje obiekty</h2></div><button type="button" onClick={close} aria-label="Zamknij"><X size={24}/></button></header>
 <div className={s.locationBody}>
 <p>Własne punkty nieba, komety, planetoidy i satelity. Dane pozostają na urządzeniu, nie trafiają do publicznego Atlasu. {items.length}/{MAX_USER_TARGETS}.</p>
 {storageError&&<p role="alert">{storageError}</p>}{error&&<p role="alert">{error}</p>}
 {edit!==null?<form className={s.userTargetForm} onSubmit={e=>{e.preventDefault();save()}}>
  <label className={s.locationField}>Nazwa<input value={draft.name} maxLength={120} required onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
  <label className={s.locationField}>Typ<select value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value as Draft["kind"]})}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  {(draft.kind==="star"||draft.kind==="deep")?<><p>Współrzędne ICRS/J2000.</p>
   <label className={s.locationField}>Rektascensja RA (stopnie, nie godziny)<input inputMode="decimal" value={draft.ra} required placeholder="0–360°" onChange={e=>setDraft({...draft,ra:e.target.value})}/></label>
   <label className={s.locationField}>Deklinacja Dec (stopnie)<input inputMode="decimal" value={draft.dec} required placeholder="−90–90°" onChange={e=>setDraft({...draft,dec:e.target.value})}/></label></>:draft.kind==="satellite"?<>
   <p>Wklej aktualne elementy TLE z zaufanego źródła. Model SGP4 wyświetla położenie tylko w ciągu ±24 h od epoki. Nie prognozuje oświetlenia ani jasności satelity.</p>
   <label className={s.locationField}>TLE — linia 1<textarea rows={2} value={draft.line1} required onChange={e=>setDraft({...draft,line1:e.target.value})}/></label>
   <label className={s.locationField}>TLE — linia 2<textarea rows={2} value={draft.line2} required onChange={e=>setDraft({...draft,line2:e.target.value})}/></label>
  </>:<>
   <p>Elementy oskulacyjne heliocentryczne, ekliptyka J2000, czas JD TDB. Model przybliżony (±{minorValidityDays(draft.kind)} dni od epoki, bez perturbacji i bliskich przelotów). Nie służy do precyzyjnego celowania.</p>
   {draft.kind==="asteroid"&&<label className={s.locationField}>Format<select value={draft.asteroidFormat} onChange={e=>setDraft({...draft,asteroidFormat:e.target.value==="mean"?"mean":"perihelion"})}><option value="mean">a, M (planetoida)</option><option value="perihelion">q, Tp</option></select></label>}
   {([["epochJD","Epoka JD TDB"],["e","Mimośród e"],["i","Nachylenie i (°)"],["node","Długość węzła wstępującego Ω (°)"],["arg","Argument peryhelium ω (°)"],...(draft.kind==="asteroid"&&draft.asteroidFormat==="mean"?[["a","Półoś wielka a (au)"],["M","Anomalia średnia M (°)"]]:[["q","Odległość peryhelium q (au)"],["tpJD","Czas peryhelium Tp (JD TDB)"]])] as [keyof Draft,string][]).map(([key,title])=><label key={key} className={s.locationField}>{title}<input value={draft[key]} inputMode="decimal" required onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}
   <small>Źródło elementów: np. JPL Small-Body Database. Nie pobieramy ani nie wymyślamy elementów za użytkownika.</small>
  </>}
  <label className={s.locationField}>Jasność (mag, opcjonalna)<input inputMode="decimal" value={draft.magnitude} onChange={e=>setDraft({...draft,magnitude:e.target.value})}/></label>
  <label className={s.locationField}>Notatka (opcjonalna)<textarea rows={3} value={draft.note} maxLength={1000} onChange={e=>setDraft({...draft,note:e.target.value})}/></label>
  <button className={s.locationPrimary} type="submit">Zapisz obiekt</button><button type="button" onClick={()=>{setEdit(null);setError("")}}>Anuluj</button>
 </form>:transfer?<div className={s.userTargetForm}>
  {transfer==="import"?<><p>Wczytaj plik JSON lub wklej dane. Import nie nadpisuje istniejących obiektów.</p><input type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>MAX_TARGET_FILE_BYTES){setError("Plik przekracza 512 KiB.");return}try{setRaw(await f.text());setError("")}catch{setError("Nie można odczytać pliku.")}}}/></>:<p>Skopiuj JSON i zachowaj jako kopię zapasową.</p>}
  <textarea aria-label="Dane JSON" rows={8} value={raw} readOnly={transfer==="export"} onChange={e=>setRaw(e.target.value)}/>
  {transfer==="import"?<button type="button" className={s.locationPrimary} onClick={imported}>Importuj</button>:<button type="button" className={s.locationPrimary} onClick={async()=>{try{await navigator.clipboard.writeText(raw);setError("")}catch{setError("Zaznacz i skopiuj tekst ręcznie.")}}}>Kopiuj JSON</button>}
  <button type="button" onClick={()=>{setTransfer(null);setRaw("");setError("")}}>Wróć</button>
 </div>:<>
  <button type="button" className={s.locationPrimary} disabled={items.length>=MAX_USER_TARGETS} onClick={()=>start()}><Plus size={19}/> Dodaj obiekt</button>
  <div className={s.userTargetActions}><button type="button" onClick={()=>{setTransfer("import");setRaw("");setError("")}}><Upload size={16}/> Import JSON</button><button type="button" onClick={()=>{setTransfer("export");setRaw(serializeUserTargets(items));setError("")}}><Download size={16}/> Eksport JSON</button></div>
  {!items.length&&<p>Nie masz jeszcze własnych obiektów.</p>}
  <div className={s.locationResults}>{items.map(item=><div key={item.id} className={s.userTargetRow}>
   <button type="button" disabled={!available.has(item.id)} onClick={()=>choose(item.id)}><strong>{item.name}</strong><small>{isMovingTarget(item)?labels[item.kind]+(available.has(item.id)?" · położenie dostępne":" · brak wiarygodnej pozycji dla ustawionej daty"):"RA "+item.ra.toFixed(5)+"° · Dec "+item.dec.toFixed(5)+"°"}</small></button>
   <div className={s.userTargetActions}><button type="button" onClick={()=>start(item)}>Edytuj</button><button type="button" onClick={()=>setRemove(item.id)}>Usuń</button></div>
   {remove===item.id&&<><p>Usunąć ten obiekt?</p><div className={s.userTargetActions}><button type="button" onClick={()=>{change(items.filter(x=>x.id!==item.id));setRemove(null)}}>Usuń trwale</button><button type="button" onClick={()=>setRemove(null)}>Anuluj</button></div></>}
  </div>)}</div>
 </>}
 </div></section></div>
}
