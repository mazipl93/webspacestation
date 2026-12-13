"use client";
import {avmTarget,hubbleUrl,readAvm} from "@/lib/planetarium/avm";
import {useState} from "react";
import {INITIAL_PROFILES,type ObservingProfile} from "@/lib/astronomy/observing-profile";
import type {AtlasObservationConfig,HeroCrop} from "@/lib/atlas/observation-config";
const input="w-full rounded-md border border-white/25 bg-black/20 px-3 py-2";
const label="grid min-w-0 gap-1 text-sm";
export function ObservationFields({value,onChange,slug}:{value:AtlasObservationConfig;onChange:(v:AtlasObservationConfig)=>void;slug?:string}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const kind=value.kind;
 const [asset,setAsset]=useState(value.kind==="fixed"?value.plate?.asset??"":"");
 const plate=value.kind==="fixed"?value.plate:undefined;
 let point;
 if(plate&&value.kind==="fixed")try{point=avmTarget(plate,value.ra,value.dec)}catch{}
 async function calibrate(){
  if(value.kind!=="fixed")return;
  setBusy(true);setMessage("");
  try{
   const data=await readAvm(asset.trim());
   avmTarget(data,value.ra,value.dec);
   onChange({...value,plate:data});setMessage("Pozycja obiektu mieści się w kadrze. Sprawdź znacznik przed zapisem.");
  }catch(e){setMessage(e instanceof Error?e.message:"Brak kalibracji.")}
  finally{setBusy(false)}
 }
 const observing=value.kind==="fixed"?(value.observing??(slug?INITIAL_PROFILES[slug]:undefined)):undefined;
 function changeKind(k:string){setMessage("");if(k==="fixed")onChange({kind:"fixed",id:"",ra:0,dec:0,fov:1,constellation:"",source:"",survey:"optical"});else if(k==="moving")onChange({kind:"moving",command:"",fov:2,survey:"optical"});else if(k==="iss")onChange({kind:"iss"});else onChange({kind:"off"})}
 async function resolve(){if(value.kind!=="fixed"||!value.id.trim())return;setBusy(true);setMessage("");try{const r=await fetch("/api/admin/atlas/resolve?name="+encodeURIComponent(value.id.trim()),{cache:"no-store"});const data=await r.json();if(!r.ok||!data.data)throw Error(data.error?.message??"Nie znaleziono współrzędnych.");onChange({...value,id:data.data.id,ra:data.data.ra,dec:data.data.dec,source:data.data.source});setMessage("Pobrano współrzędne. Sprawdź identyfikator i dopasuj pole widzenia.")}catch(e){setMessage(e instanceof Error?e.message:"Błąd katalogu.")}finally{setBusy(false)}}
 return <section className="space-y-3 border border-white/15 p-4"><h2 className="text-xl font-semibold">Położenie i obserwacja</h2><p className="text-sm text-text-secondary">Mapa jest opcjonalna. Ustawienia są zapisywane z rewizją karty.</p>
 <label className={label}>Typ mapy<select className={input} disabled={busy} value={kind} onChange={e=>changeKind(e.target.value)}><option value="off">Bez mapy</option><option value="fixed">Stałe położenie katalogowe</option><option value="moving">Efemerydy NASA JPL Horizons</option>{slug==="iss"&&<option value="iss">Tracker ISS</option>}</select></label>
 {kind==="fixed"&&<><label className={label}>Identyfikator (np. NGC 1300)<input className={input} disabled={busy} value={value.id} onChange={e=>onChange({...value,id:e.target.value,source:""})} maxLength={160} required/></label><button type="button" className="rounded border border-white/25 px-4 py-2" disabled={busy||!value.id.trim()} onClick={resolve}>{busy?"Pobieranie…":"Pobierz współrzędne z SIMBAD"}</button><p role="status" className="text-sm">{message}</p><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Rektascensja (° ICRS)<input className={input} type="number" step="any" min={0} max={359.999999999} value={Number.isFinite(value.ra)?value.ra:""} onChange={e=>onChange({...value,ra:e.target.valueAsNumber})}/></label><label className={label}>Deklinacja (° ICRS)<input className={input} type="number" step="any" min={-90} max={90} value={Number.isFinite(value.dec)?value.dec:""} onChange={e=>onChange({...value,dec:e.target.valueAsNumber})}/></label><label className={label}>Gwiazdozbiór (opcjonalnie)<input className={input} value={value.constellation} onChange={e=>onChange({...value,constellation:e.target.value})}/></label><label className={label}>Źródło współrzędnych<input className={input} type="url" required value={value.source} onChange={e=>onChange({...value,source:e.target.value})}/></label></div></>}
 {value.kind==="fixed"&&<fieldset disabled={busy} className="space-y-3 border-t pt-4">
 <legend>Fotografia na niebie</legend>
 <p>Najpierw pobierz współrzędne obiektu. Wpisz identyfikator zdjęcia z ESA/Hubble z metadanymi AVM i licencją CC BY 4.0. Zdjęcie okładkowe pozostaje oddzielne.</p>
 <label className={label}>Numer zdjęcia ESA/Hubble<input className={input} value={asset} placeholder="heic1803a" onChange={e=>setAsset(e.target.value)}/></label>
 <button type="button" className="rounded border px-4 py-2" disabled={!asset.trim()||!value.source} onClick={calibrate}>Dopasuj zdjęcie do nieba</button>
 {plate&&<><figure style={{maxWidth:460}}><div style={{position:"relative"}}>
 <img alt={"Kadr "+plate.asset} src={hubbleUrl(plate.asset)} style={{width:"100%",display:"block"}} referrerPolicy="no-referrer"/>
 {point&&<span aria-label="Pozycja katalogowa" style={{position:"absolute",left:point.x*100+"%",top:point.y*100+"%",width:22,height:22,borderRadius:"50%",border:"2px solid #fff",boxShadow:"0 0 0 2px #111",transform:"translate(-50%,-50%)"}}/>}</div>
 <figcaption>{plate.asset} · {plate.credit} · CC BY 4.0</figcaption></figure>
 {!point&&<p role="alert">Pozycja poza zdjęciem. Zmień kadr lub usuń dopasowanie.</p>}
 <button type="button" onClick={()=>onChange({...value,plate:undefined})}>Odłącz zdjęcie</button></>}
 </fieldset>}
 {kind==="moving"&&<label className={label}>Identyfikator JPL (np. 499 lub 1;)<input className={input} required value={value.command} onChange={e=>onChange({...value,command:e.target.value})}/></label>}
 {value.kind==="fixed"&&<div className="space-y-3 border-t border-white/15 pt-3"><h3 className="font-semibold">Rekomendacje „Niebo nad Polską”</h3><p className="text-sm text-text-secondary">Minimalny zalecany sprzęt pod ciemnym niebem. Brak profilu nie oznacza widoczności.</p><label className={label}>Sprzęt<select className={input} value={observing?.equipment??"off"} onChange={e=>{const equipment=e.target.value as ObservingProfile["equipment"];onChange({...value,observing:{equipment,source:observing?.source??"",note:observing?.note??""}})}}><option value="off">Nie rekomenduj</option><option value="eye">Gołym okiem</option><option value="binoculars">Lornetka</option><option value="telescope">Teleskop</option></select></label>{observing&&observing.equipment!=="off"&&<><label className={label}>Źródło zaleceń<input className={input} type="url" required value={observing.source} onChange={e=>onChange({...value,observing:{...observing,source:e.target.value}})}/></label><label className={label}>Uwaga dla obserwatora<input className={input} maxLength={400} value={observing.note??""} onChange={e=>onChange({...value,observing:{...observing,note:e.target.value}})}/></label></>}</div>}
 {(kind==="fixed"||kind==="moving")&&<div className="grid gap-3 sm:grid-cols-2"><label className={label}>Pole widzenia (°)<input className={input} type="number" step="any" min={.1} max={15} required value={Number.isFinite(value.fov)?value.fov:""} onChange={e=>onChange({...value,fov:e.target.valueAsNumber})}/></label><label className={label}>Przegląd początkowy<select className={input} value={value.survey} onChange={e=>onChange({...value,survey:e.target.value==="infrared"?"infrared":"optical"})}><option value="optical">DSS2 (optyczny)</option><option value="infrared">2MASS (podczerwień)</option></select></label></div>}
 </section>
}
export function HeroCropFields({value,onChange,url}:{value:HeroCrop;onChange:(v:HeroCrop)=>void;url:string}){
 const axes=[["desktopX","Komputer (poziomo)"],["desktopY","Komputer (pionowo)"],["mobileX","Telefon (poziomo)"],["mobileY","Telefon (pionowo)"]] as const;
 return <div className="space-y-3"><h3 className="font-semibold">Kadrowanie Hero</h3><p className="text-sm text-text-secondary">Oryginalna fotografia pozostaje bez zmian.</p><div className="grid gap-3 sm:grid-cols-2">{axes.map(([k,l])=><label key={k} className={label}>{l}: {value[k]}%<input type="range" min={0} max={100} value={value[k]} onChange={e=>onChange({...value,[k]:Number(e.target.value)})}/></label>)}</div><label className={label}>Powiększenie: {value.zoom.toFixed(2)}×<input type="range" min={1} max={3} step={.05} value={value.zoom} onChange={e=>onChange({...value,zoom:Number(e.target.value)})}/></label>
 {url&&<div className="grid gap-4 sm:grid-cols-2">{(["desktop","mobile"] as const).map(mode=>{const x=mode==="desktop"?value.desktopX:value.mobileX,y=mode==="desktop"?value.desktopY:value.mobileY;return <div key={mode}><p className="mb-1 text-xs">{mode==="desktop"?"PC":"Telefon"}</p><div style={{aspectRatio:mode==="desktop"?"16/9":"4/3",overflow:"hidden",background:"#080b10"}}><img src={url} alt="Podgląd kadru" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:x+"% "+y+"%",transform:"scale("+value.zoom+")",transformOrigin:x+"% "+y+"%"}}/></div></div>})}</div>}
 </div>
}
