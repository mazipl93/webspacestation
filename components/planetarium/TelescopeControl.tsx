"use client";
import {useEffect,useRef,useState} from "react";
import {Telescope,X,Crosshair,Square,Play,Pause,House,RefreshCw} from "lucide-react";

import {browserAlpaca} from "@/lib/planetarium/telescope/browser";

import {endpoint,demoMount,alpacaMount,targetBlock,angularDistance,type MountSampler,type MountContext,type MountDriver,type MountMode,type MountState} from "@/lib/planetarium/telescope/core.mjs";
import {mountHorizontal,mountEquatorial,axisError,estimating,solarMountTarget,projectMount} from "@/lib/planetarium/telescope/sky";
import s from "./Planetarium3D.module.css";
type Props={onNow:()=>void;open:boolean;ctx:MountContext;close:()=>void;onSnapshot:(state:MountState|null)=>void;onSampler:(sampler:MountSampler|null)=>void;onCenter:(state:MountState)=>void};
export default function TelescopeControl(p:Props){

 const [mode,setMode]=useState<MountMode>("demo"),[host,setHost]=useState(""),[port,setPort]=useState("32323"),[device,setDevice]=useState("0"),[consent,setConsent]=useState(false),[snapshot,setSnapshot]=useState<MountState|null>(null),[connected,setConnected]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[log,setLog]=useState<string[]>([]);
 const [commandError,setCommandError]=useState("");
 const driver=useRef<MountDriver|null>(null),ctx=useRef(p.ctx),session=useRef(0),working=useRef(false),polling=useRef(false),active=useRef(true),state=useRef<MountState|null>(null),mounted=useRef(false),notify=useRef(p.onSnapshot),notifySampler=useRef(p.onSampler),frameContext=useRef<MountContext|null>(null);
 ctx.current=p.ctx;notify.current=p.onSnapshot;notifySampler.current=p.onSampler;
 function currentContext(){const f=frameContext.current,c=ctx.current;return f&&Math.abs(f.lat-c.lat)<1e-8&&Math.abs(f.lon-c.lon)<1e-8&&f.speed===c.speed&&f.time!==null&&c.time!==null&&Math.abs(f.time-c.time)<=Math.max(1500,Math.abs(c.speed)*200)?{...c,time:f.time,basis:f.basis}:c}
 function report(msg:string){setLog(old=>[new Date().toLocaleTimeString()+" · "+msg,...old].slice(0,20))}
 function publish(value:MountState|null){if(!mounted.current)return;state.current=value;setSnapshot(value);notify.current(value)}
 const errorText=(e:unknown)=>e instanceof Error?e.message:String(e);
 function deadline<T>(task:()=>Promise<T>,ms:number,label:string):Promise<T>{
  return new Promise<T>((resolve,reject)=>{
   const timer=window.setTimeout(()=>reject(Error(label+": "+"przekroczono czas oczekiwania")),ms);
   Promise.resolve().then(task).then(v=>{window.clearTimeout(timer);resolve(v)},e=>{window.clearTimeout(timer);reject(e)});
  });
 }
 function disconnect(){setCommandError("");session.current++;driver.current=null;notifySampler.current(null);frameContext.current=null;working.current=false;setBusy(false);setConnected(false);publish(null);setConsent(false);setError("");report("Rozłączono")}
 async function poll(){
  const d=driver.current,id=session.current;if(!d||working.current||polling.current||!active.current)return;polling.current=true;
  try{const value=await d.read(d.sample?currentContext():ctx.current);if(mounted.current&&id===session.current&&active.current&&!working.current){publish(value);setError("")}}
  catch(e){if(mounted.current&&id===session.current&&!working.current){publish(null);setError(errorText(e));}}
  finally{polling.current=false}
 }
 useEffect(()=>{
  mounted.current=true;const timer=window.setInterval(()=>void poll(),1250);
  let cleanup:(()=>void)|undefined;
  {
   const visibility=()=>{
    active.current=!document.hidden;
    if(document.hidden&&driver.current&&!driver.current.sample)disconnect();
    else if(document.hidden&&working.current)disconnect();
    else if(active.current)void poll();
   };
   document.addEventListener("visibilitychange",visibility);
   cleanup=()=>document.removeEventListener("visibilitychange",visibility);
  }

  return()=>{mounted.current=false;session.current++;driver.current=null;notifySampler.current(null);frameContext.current=null;window.clearInterval(timer);cleanup?.();notify.current(null)};
 },[]);
 async function connect(){
  if(working.current)return;working.current=true;setBusy(true);setError("");const id=++session.current;driver.current=null;notifySampler.current(null);frameContext.current=null;publish(null);setConnected(false);
  let opening=true,abandoned=false;
  try{
   let d:MountDriver;
   if(mode==="demo")d=demoMount(mountHorizontal,mountEquatorial);
   else{
    if(mode==="alpaca-sim"&&!consent)throw Error("Potwierdź, że to wyłącznie symulator");
    const ep=endpoint(host.trim(),Number(port),Number(device));
    {
     const isSimulator=mode==="alpaca-sim";
     const transport=browserAlpaca(ep,isSimulator,()=>!abandoned&&mounted.current&&active.current&&!document.hidden&&
      (opening?id===session.current:driver.current===d),
      "Nie udało się połączyć z Alpaca. Sprawdź adres, dostęp przeglądarki do sieci lokalnej i zgodę serwera na połączenia z tej strony.");
     d=alpacaMount(transport,ep,isSimulator);
    }
   }
   const v=await deadline(()=>d.read(ctx.current),65000,"Odczyt montażu");if(id!==session.current||!mounted.current||!active.current)return;opening=false;
   driver.current=d;notifySampler.current(d.sample?(frame=>{if(!active.current||driver.current!==d)return null;frameContext.current=frame;return d.sample!(frame)}):null);setConnected(true);publish(v);report("Połączono: "+v.name);
  }catch(e){if(id===session.current){setError(errorText(e));report(errorText(e))}}
  finally{abandoned=opening;if(id===session.current){working.current=false;setBusy(false)}}
 }
 async function command(k:"goto"|"track"|"abort"|"park"|"unpark"){
  const d=driver.current,v=state.current;if(!d||!v||!v.control||working.current||!active.current)return;
  const id=++session.current;working.current=true;setBusy(true);setError("");setCommandError("");
  const commandContext=d.sample?currentContext():ctx.current;
  try{
   if(k==="goto"){if(Date.now()-v.at>6000)throw Error("stale");const block=targetBlock(commandContext,v);if(block)throw Error(block);await d.goto(commandContext,()=>{
     const live=ctx.current,old=commandContext.target;
     if(!mounted.current||!active.current||id!==session.current||!old||!live.target||
        old.name!==live.target.name||old.movingId!==live.target.movingId||(!old.movingId&&(old.ra!==live.target.ra||old.dec!==live.target.dec)))throw Error("target");
     if(!old.movingId||live.time===null||Math.abs(live.time-Date.now())>5000)return live;
     const time=Date.now();
     return {...live,time,target:solarMountTarget(old.movingId,old.name,{...live,time})};
   })}
   if(k==="track")await d.track(!v.tracking,commandContext);
   if(k==="abort")await d.abort(commandContext);
   if(k==="park")await d.park();
   if(k==="unpark")await d.unpark();
   if(id!==session.current||!active.current)return;
   const fresh=await d.read(d.sample?currentContext():ctx.current);if(id!==session.current||!active.current)return;publish(fresh);report(k==="goto"?"GoTo":k==="abort"?"Stop":k);
  }catch(e){if(id===session.current){publish(null);setCommandError(errorText(e));report(errorText(e))}}
  finally{if(id===session.current){working.current=false;setBusy(false)}}
 }
 const block=snapshot?targetBlock(p.ctx,snapshot):"readonly";
 // Only compare positions at the same epoch. For physical data the independent
 // timestamp/axis sampling and refraction make this an indicative measurement.
 const target=p.ctx.target,reference=snapshot&&target?mountHorizontal(target.ra,target.dec,{...p.ctx,time:snapshot.mode==="demo"?snapshot.skyTime??p.ctx.time:snapshot.at,lat:snapshot.lat??p.ctx.lat,lon:snapshot.lon??p.ctx.lon,basis:undefined}):null;
 const age=snapshot?Date.now()-snapshot.at:0;
 const stale=age>3000||age<0;
 const errorArcsec=snapshot&&snapshot.mode!=="demo"&&snapshot.mode!=="synscan"&&target?(projectMount(snapshot,p.ctx)?axisError(snapshot,target,p.ctx):null):snapshot&&reference&&(snapshot.mode==="demo"||snapshot.lat!==null&&snapshot.lon!==null)?angularDistance(snapshot.az,snapshot.alt,reference.az,reference.alt)*3600:null;
 const reasons:Record<string,string>={noSlew:"Sterownik nie obsługuje asynchronicznego GoTo. W OmniSim włącz Equatorial Asynchronous i połącz ponownie.",target:"Wybierz gwiazdę, planetę, księżyc lub obiekt głębokiego nieba z dostępną pozycją.",horizon:"Cel poniżej bezpiecznej wysokości 5°.",sun:"Cel zbyt blisko Słońca (minimum 30°).",parked:"Montaż zaparkowany.",slewing:"Montaż jest w ruchu.",readonly:"Fizyczny montaż: tylko odczyt.",time:"Ustaw czas rzeczywisty i tempo 1×.",site:"Ustaw tę samą lokalizację w symulatorze i WSS.",frame:"Nieobsługiwany układ współrzędnych.",tracking:"Najpierw włącz śledzenie.",stale:"Nieaktualne dane montażu."};
 if(!p.open)return null;
 return <section className={s.telescopePanel} role="region" aria-label={"Teleskop"}>
 <header className={s.telescopeHeader}><Telescope size={25}/><div><small>WSS / TELESCOPE CONTROL</small><h2>{"Teleskop"}</h2></div><button type="button" onClick={p.close} aria-label={"Zamknij teleskop"}><X size={23}/></button></header>
 <div className={s.telescopeBody}>
 <p className={s.telescopeNotice}>{"Sterowanie działa tylko w symulatorach. Z fizycznego montażu możesz odczytać położenie."}</p>
 {!connected?<><label>{"Tryb połączenia"}<select aria-label={"Tryb połączenia"} value={mode} disabled={busy} onChange={e=>{const m=e.target.value as MountMode;setMode(m);setPort("32323");setConsent(false);setError("")}}><option value="demo">{"Wirtualny teleskop (offline)"}</option><option value="alpaca-sim">{"ASCOM Alpaca – symulator"}</option><option value="alpaca">{"ASCOM Alpaca – odczyt"}</option></select></label>
 {mode==="alpaca"&&<p>{"HEQ5 i inne montaże ASCOM · Uruchom sterownik i ASCOM Remote na komputerze. Użyj adresu i portu serwera Alpaca."}</p>}
  {mode!=="demo"&&<><p>{"Wpisz lokalny adres IPv4 serwera w tej samej sieci."}</p><div className={s.telescopeFields}><label>IP<input aria-label="IP" value={host} onChange={e=>setHost(e.target.value)} placeholder="192.168.1.10" disabled={busy} autoComplete="off"/></label><label>{"Port"}<input value={port} onChange={e=>setPort(e.target.value)} inputMode="numeric" disabled={busy}/></label>{mode!=="synscan"&&<label>{"Urządzenie"}<input value={device} onChange={e=>setDevice(e.target.value)} inputMode="numeric" disabled={busy}/></label>}</div>

 {<p>{"Przeglądarka łączy się bezpośrednio z serwerem. Obsługa ruchu tylko w OmniSim. Zmiana karty rozłącza panel. Montaż może nadal pracować."}</p>}
 {mode==="alpaca-sim"&&<label className={s.telescopeCheck}><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>{"Potwierdzam: wyłącznie symulator, bez fizycznego sprzętu."}</label>}</>}
 <button type="button" className={s.telescopePrimary} disabled={busy||mode==="alpaca-sim"&&!consent} onClick={()=>void connect()}>{busy?"Łączenie…":"Połącz"}</button>
 {busy&&<button type="button" onClick={disconnect}>{"Anuluj"}</button>}

 </>:<><div className={s.telescopeConnected}><strong>{snapshot?.name??"Utrata danych"}</strong><span>{snapshot?"Połączono":"Sprawdzanie połączenia"}</span><button type="button" disabled={busy} onClick={disconnect}>{"Rozłącz"}</button></div>
 {snapshot&&<><div className={s.telescopeTelemetry}><div><small>RA</small><strong>{snapshot.ra.toFixed(7)} h</strong></div><div><small>Dec</small><strong>{snapshot.dec.toFixed(6)}°</strong></div><div><small>Az</small><strong>{snapshot.az.toFixed(2)}°</strong></div><div><small>Alt</small><strong>{snapshot.alt.toFixed(2)}°</strong></div></div><p>{snapshot.frame===2?"J2000":snapshot.frame===1?"Topocentryczny":"Układ nieznany"} · {snapshot.parkUnknown?"Stan parkowania nieznany":snapshot.parked?"Zaparkowany":snapshot.slewing?"Ruch GoTo":snapshot.tracking?"Śledzenie":"Zatrzymany"}</p>
 {snapshot.mode!=="demo"&&<>
 <p>{snapshot.mode==="synscan"?"SynScan":"ASCOM Alpaca"} · {snapshot.frame===1?"EQD":snapshot.frame===2?"J2000":"ASCOM "+snapshot.frame} · {snapshot.control?"Symulator":"Tylko odczyt"}</p>
 {block==="site"&&<p role="status">WSS {p.ctx.lat.toFixed(4)}°, {p.ctx.lon.toFixed(4)}° · Δ {Math.abs((snapshot.lat??0)-p.ctx.lat).toFixed(3)}°, {Math.abs((((snapshot.lon??0)-p.ctx.lon+540)%360)-180).toFixed(3)}°</p>}
 <p>{snapshot.lat!==null&&snapshot.lon!==null&&<>{"Montaż"} {snapshot.lat.toFixed(5)}°, {snapshot.lon.toFixed(5)}° · </>}
 {stale?reasons.stale:"Wiek pomiaru"+" "+(age/1000).toFixed(2)+" s"}
 {snapshot.span!==undefined&&<> · {"Odczyt osi"} {snapshot.span} ms</>}</p>
 <p>{estimating(snapshot)?"Celownik szacowany z RA i Dec do 3 s od pomiaru.":"Celownik według pomiaru Az i Alt."}
 {snapshot.tracking&&<> · {"Tempo"} {snapshot.rate===0?"gwiazdowe":snapshot.rate===1?"księżycowe":snapshot.rate===2?"słoneczne":snapshot.rate===3?"King":"nieznane"}</>}</p>
 <button type="button" onClick={p.onNow}>{"Ustaw bieżący czas (1×)"}</button></>}
 <button type="button" disabled={snapshot.mode!=="demo"&&stale} onClick={()=>p.onCenter(snapshot)}><Crosshair size={17}/> {"Pokaż celownik na niebie"}</button>
 <div className={s.telescopeTarget}>{target?.movingId&&<span>{"Jednorazowe GoTo. Tempo śledzenia pozostaje bez zmian."}</span>}<small>{"Wybrany cel"}</small><strong>{p.ctx.target?.name??"Brak – wybierz obiekt na niebie"}</strong>{p.ctx.target&&<span>{p.ctx.target.alt.toFixed(1)}° Alt · {p.ctx.target.az.toFixed(1)}° Az</span>}{errorArcsec!==null&&<span data-pointing-error={errorArcsec.toFixed(6)}>{snapshot.mode==="demo"?"Odchylenie symulowane":"Odchylenie orientacyjne"}: {errorArcsec.toFixed(2)}″</span>}</div>
 {snapshot.control?<><button type="button" className={s.telescopePrimary} disabled={busy||!!block} onClick={()=>void command("goto")}><Crosshair size={20}/> {"Skieruj na obiekt – GoTo"}</button>{block&&<p>{reasons[block]??block}</p>}<div className={s.telescopeActions}><button type="button" disabled={busy||!snapshot.canTrack||snapshot.parked||snapshot.slewing} onClick={()=>void command("track")}>{snapshot.tracking?<Pause size={18}/>:<Play size={18}/>} {snapshot.tracking?"Wyłącz śledzenie":"Włącz śledzenie"}</button><button type="button" className={s.telescopeStop} disabled={busy} onClick={()=>void command("abort")}><Square size={18}/> {"Zatrzymaj"}</button><button type="button" disabled={busy||!(snapshot.parked?snapshot.canUnpark:snapshot.canPark)} onClick={()=>void command(snapshot.parked?"unpark":"park")}><House size={18}/> {snapshot.parked?"Odparkuj":"Parkuj"}</button></div></>:<p className={s.telescopeNotice}>{"Tryb odczytu. Wszelkie ruchy i zatrzymanie wykonuj w aplikacji producenta lub pilotem. WSS nie steruje silnikami fizycznego sprzętu."}</p>}</>}
 {!snapshot&&<button type="button" onClick={()=>void poll()} disabled={busy}><RefreshCw size={17}/> {"Ponów odczyt"}</button>}</>}
 {commandError&&<p role="alert" className={s.telescopeError}>{reasons[commandError]??commandError} <button type="button" onClick={()=>setCommandError("")}>{"Zamknij"}</button></p>}
 {error&&<p role="alert" className={s.telescopeError}>{reasons[error]??error}</p>}
 <details open={busy||!!error||undefined}><summary>{"Diagnostyka"}</summary>{log.length?log.map((l,i)=><p key={i}>{l}</p>):<p>{"Brak zdarzeń"}</p>}</details>
 <p className={s.telescopeFoot}>{"Zamknięcie panelu nie rozłącza montażu. Dane są odczytywane tylko przy aktywnej aplikacji. "}</p>
 </div></section>
}
