"use client";
import {useEffect,useRef,useState} from "react";
import {Telescope,X,Crosshair,Wifi,Usb,Square,Play,Pause,House,RefreshCw} from "lucide-react";
import {useObservatoryLocale} from "./ObservatoryLocale";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import {endpoint,demoMount,alpacaMount,synscanMount,targetBlock,angularDistance,type MountSampler,type MountContext,type MountDriver,type MountMode,type MountState} from "@/lib/planetarium/telescope/core.mjs";
import {mountHorizontal,mountEquatorial,axisError,estimating,solarMountTarget,projectMount} from "@/lib/planetarium/telescope/sky";
import s from "./Planetarium3D.module.css";
type Props={onNow:()=>void;open:boolean;ctx:MountContext;close:()=>void;onSnapshot:(state:MountState|null)=>void;onSampler:(sampler:MountSampler|null)=>void;onCenter:(state:MountState)=>void};
export default function TelescopeControl(p:Props){
 const {t}=useObservatoryLocale(),[mode,setMode]=useState<MountMode>("demo"),[host,setHost]=useState(""),[port,setPort]=useState("32323"),[device,setDevice]=useState("0"),[consent,setConsent]=useState(false),[snapshot,setSnapshot]=useState<MountState|null>(null),[connected,setConnected]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[log,setLog]=useState<string[]>([]),[found,setFound]=useState<{host:string;port:number}[]>([]),[usb,setUsb]=useState<{name:string;vendor:number;product:number}[]|null>(null);
 const [commandError,setCommandError]=useState("");
 const driver=useRef<MountDriver|null>(null),ctx=useRef(p.ctx),session=useRef(0),working=useRef(false),permissionPending=useRef(false),polling=useRef(false),active=useRef(true),state=useRef<MountState|null>(null),mounted=useRef(false),notify=useRef(p.onSnapshot),notifySampler=useRef(p.onSampler),frameContext=useRef<MountContext|null>(null);
 ctx.current=p.ctx;notify.current=p.onSnapshot;notifySampler.current=p.onSampler;
 function currentContext(){const f=frameContext.current,c=ctx.current;return f&&Math.abs(f.lat-c.lat)<1e-8&&Math.abs(f.lon-c.lon)<1e-8&&f.speed===c.speed&&f.time!==null&&c.time!==null&&Math.abs(f.time-c.time)<=Math.max(1500,Math.abs(c.speed)*200)?{...c,time:f.time,basis:f.basis}:c}
 const tr=(pl:string,en:string)=>t(pl,en);
 function report(msg:string){setLog(old=>[new Date().toLocaleTimeString()+" · "+msg,...old].slice(0,20))}
 function publish(value:MountState|null){if(!mounted.current)return;state.current=value;setSnapshot(value);notify.current(value)}
 const errorText=(e:unknown)=>e instanceof Error?e.message:String(e);
 // Native promises may never settle. Never return the raw Capacitor plugin
 // proxy from an async function: its synthetic "then" can hang adoption.
 function deadline<T>(task:()=>Promise<T>,ms:number,label:string):Promise<T>{
  return new Promise<T>((resolve,reject)=>{
   const timer=window.setTimeout(()=>reject(Error(label+": "+tr("przekroczono czas oczekiwania","timed out"))),ms);
   Promise.resolve().then(task).then(v=>{window.clearTimeout(timer);resolve(v)},e=>{window.clearTimeout(timer);reject(e)});
  });
 }
 function disconnect(){setCommandError("");session.current++;permissionPending.current=false;driver.current=null;notifySampler.current(null);frameContext.current=null;working.current=false;setBusy(false);setConnected(false);publish(null);setConsent(false);setError("");report(tr("Rozłączono","Disconnected"))}
 async function poll(){
  const d=driver.current,id=session.current;if(!d||working.current||polling.current||!active.current)return;polling.current=true;
  try{const value=await d.read(d.sample?currentContext():ctx.current);if(mounted.current&&id===session.current&&active.current&&!working.current){publish(value);setError("")}}
  catch(e){if(mounted.current&&id===session.current&&!working.current){publish(null);setError(errorText(e));}}
  finally{polling.current=false}
 }
 useEffect(()=>{
  mounted.current=true;const timer=window.setInterval(()=>void poll(),1250);
  let cleanup:(()=>void)|undefined;
  const native=nativeBridge();if(native)void native.onActiveChange(value=>{active.current=value;if(!value){publish(null);if(!permissionPending.current){session.current++;working.current=false;setBusy(false)}}else void poll()}).then(remove=>{if(mounted.current)cleanup=remove;else remove()}).catch(()=>{});
  return()=>{mounted.current=false;session.current++;driver.current=null;notifySampler.current(null);frameContext.current=null;window.clearInterval(timer);cleanup?.();notify.current(null)};
 },[]);
 async function allowed(id:number){
  const bridge=nativeBridge()?.telescope;if(!bridge)throw Error(tr("Wymagany Android","Android required"));
  permissionPending.current=true;report(tr("Sprawdzanie zgody na sieć lokalną","Checking local network permission"));
  try{
   if(!(await deadline(()=>bridge.permission(),20000,tr("Zgoda na sieć lokalną","Local network permission"))).granted)throw Error(tr("Brak zgody na sieć lokalną","Local network permission denied"));
   if(id!==session.current)throw Error("Cancelled");
   report(tr("Zgoda na sieć lokalną: OK","Local network permission: OK"));
   return {bridge};
  }finally{if(id===session.current)permissionPending.current=false}
 }
 async function connect(){
  if(working.current)return;working.current=true;setBusy(true);setError("");const id=++session.current;driver.current=null;notifySampler.current(null);frameContext.current=null;publish(null);setConnected(false);
  let opening=true,abandoned=false;
  try{
   let d:MountDriver;
   if(mode==="demo")d=demoMount(mountHorizontal,mountEquatorial);
   else{
    if(mode==="alpaca-sim"&&!consent)throw Error(tr("Potwierdź, że to wyłącznie symulator","Confirm this is a simulator only"));
    const ep=endpoint(host.trim(),Number(port),Number(device)),{bridge}=await allowed(id);
    if(id!==session.current)return;if(!active.current)throw Error(tr("Wróć do aplikacji i ponów połączenie.","Return to the app and retry the connection."));
    const transport=async(req:Parameters<typeof bridge.request>[0])=>{
     if(abandoned||!active.current||!mounted.current||(opening&&id!==session.current))throw Error("Cancelled");
     if(opening)report(req.method+" "+req.member);
     return (await deadline(()=>bridge.request(req),25000,req.method+" "+req.member)).body;
    };
    d=mode==="synscan"?synscanMount(transport,ep):alpacaMount(transport,ep,mode==="alpaca-sim");
   }
   const v=await deadline(()=>d.read(ctx.current),65000,tr("Odczyt montażu","Mount read"));if(id!==session.current||!mounted.current||!active.current)return;opening=false;
   driver.current=d;notifySampler.current(d.sample?(frame=>{if(!active.current||driver.current!==d)return null;frameContext.current=frame;return d.sample!(frame)}):null);setConnected(true);publish(v);report(tr("Połączono: ","Connected: ")+v.name);
  }catch(e){if(id===session.current){setError(errorText(e));report(errorText(e))}}
  finally{abandoned=opening;if(id===session.current){permissionPending.current=false;working.current=false;setBusy(false)}}
 }
 async function auxiliary(kind:"discover"|"usb"){
  if(working.current)return;working.current=true;setBusy(true);setError("");const id=++session.current;
  try{if(kind==="discover"){const {bridge:b}=await allowed(id);if(id!==session.current||!active.current)return;report(tr("Rozgłoszenie Alpaca UDP","Alpaca UDP discovery"));const r=await deadline(()=>b.discover(),8000,tr("Wykrywanie Alpaca","Alpaca discovery"));if(id!==session.current)return;setFound(r.devices);report(tr("Wykryto serwery: ","Discovered servers: ")+r.devices.length)}else{const b=nativeBridge()?.telescope;if(!b)throw Error("Android required");report(tr("Sprawdzanie USB","Checking USB"));const r=await deadline(()=>b.usb(),8000,"USB");if(id!==session.current)return;setUsb(r.devices);report(tr("Urządzenia USB: ","USB devices: ")+r.devices.length)}}catch(e){if(id===session.current){setError(errorText(e));report(errorText(e))}}
  finally{if(id===session.current){working.current=false;setBusy(false)}}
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
 const reasons:Record<string,string>={noSlew:tr("Sterownik nie obsługuje asynchronicznego GoTo. W OmniSim włącz Equatorial Asynchronous i połącz ponownie.","Enable Equatorial Asynchronous in OmniSim and reconnect."),target:tr("Wybierz gwiazdę, planetę, księżyc lub obiekt głębokiego nieba z dostępną pozycją.","Select a star, planet, moon or deep-sky object with a known position."),horizon:tr("Cel poniżej bezpiecznej wysokości 5°.","Target below the 5° minimum altitude."),sun:tr("Cel zbyt blisko Słońca (minimum 30°).","Target too close to the Sun (minimum 30°)."),parked:tr("Montaż zaparkowany.","Mount parked."),slewing:tr("Montaż jest w ruchu.","Mount is slewing."),readonly:tr("Fizyczny montaż: tylko odczyt.","Physical mount: read-only."),time:tr("Ustaw czas rzeczywisty i tempo 1×.","Use real time and 1× speed."),site:tr("Ustaw tę samą lokalizację w symulatorze i WSS.","Set the same location in the simulator and WSS."),frame:tr("Nieobsługiwany układ współrzędnych.","Unsupported coordinate frame."),tracking:tr("Najpierw włącz śledzenie.","Enable tracking first."),stale:tr("Nieaktualne dane montażu.","Stale mount data.")};
 if(!p.open)return null;
 return <section className={s.telescopePanel} role="region" aria-label={tr("Teleskop","Telescope")}>
 <header className={s.telescopeHeader}><Telescope size={25}/><div><small>WSS / TELESCOPE CONTROL</small><h2>{tr("Teleskop","Telescope")}</h2></div><button type="button" onClick={p.close} aria-label={tr("Zamknij teleskop","Close telescope")}><X size={23}/></button></header>
 <div className={s.telescopeBody}>
 <p className={s.telescopeNotice}>{tr("Ruch wyłącznie w symulatorach. Fizyczne montaże: odczyt. Nie podłączaj symulatora do prawdziwego montażu.","Motion in simulators only. Physical mounts: read-only. Do not connect a simulator to a physical mount.")}</p>
 {!connected?<><label>{tr("Tryb połączenia","Connection mode")}<select aria-label={tr("Tryb połączenia","Connection mode")} value={mode} disabled={busy} onChange={e=>{const m=e.target.value as MountMode;setMode(m);setPort(m==="synscan"?"11881":"32323");setConsent(false);setFound([]);setError("")}}><option value="demo">{tr("Wirtualny teleskop (offline)","Virtual telescope (offline)")}</option><option value="alpaca-sim">{tr("ASCOM Alpaca – symulator","ASCOM Alpaca – simulator")}</option><option value="alpaca">{tr("ASCOM Alpaca – odczyt","ASCOM Alpaca – monitor")}</option><option value="synscan">{tr("SynScan – odczyt","SynScan – monitor")}</option></select></label>
 {mode==="alpaca"&&<p>{tr("HEQ5 i inne montaże ASCOM · Uruchom sterownik i ASCOM Remote na komputerze. Użyj adresu i portu serwera Alpaca.","HEQ5 and other ASCOM mounts · Start the driver and ASCOM Remote on your computer. Enter its Alpaca address and port.")}</p>}
  {mode==="synscan"&&<p>{tr("Podaj adres urządzenia z uruchomioną aplikacją SynScan i port jej serwera (domyślnie 11881).","Enter the address of the device running SynScan and its server port (default 11881).")}</p>}
 {mode!=="demo"&&<><p>{tr("Telefon i serwer w tej samej sieci Wi-Fi/Ethernet. Wpisz lokalny adres IPv4.","Phone and server on the same Wi-Fi/Ethernet LAN. Enter a local IPv4 address.")}</p><div className={s.telescopeFields}><label>IP<input aria-label="IP" value={host} onChange={e=>setHost(e.target.value)} placeholder="192.168.1.10" disabled={busy} autoComplete="off"/></label><label>{tr("Port","Port")}<input value={port} onChange={e=>setPort(e.target.value)} inputMode="numeric" disabled={busy}/></label>{mode!=="synscan"&&<label>{tr("Urządzenie","Device")}<input value={device} onChange={e=>setDevice(e.target.value)} inputMode="numeric" disabled={busy}/></label>}</div>
 {mode!=="synscan"&&<><button type="button" disabled={busy} onClick={()=>void auxiliary("discover")}><Wifi size={16}/> {tr("Wykryj serwery Alpaca","Discover Alpaca servers")}</button>{found.map(f=><button type="button" key={f.host+f.port} onClick={()=>{setHost(f.host);setPort(String(f.port))}}>{f.host}:{f.port}</button>)}</>}
 {mode==="alpaca-sim"&&<label className={s.telescopeCheck}><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>{tr("Potwierdzam: wyłącznie symulator, bez fizycznego sprzętu.","I confirm: simulator only, no physical equipment.")}</label>}</>}
 <button type="button" className={s.telescopePrimary} disabled={busy||mode==="alpaca-sim"&&!consent} onClick={()=>void connect()}>{busy?tr("Łączenie…","Connecting…"):tr("Połącz","Connect")}</button>
 {busy&&<button type="button" onClick={disconnect}>{tr("Anuluj","Cancel")}</button>}
  <button type="button" disabled={busy} onClick={()=>void auxiliary("usb")}><Usb size={17}/> {tr("Sprawdź urządzenia USB","Check USB devices")}</button>{usb&&<p>{usb.length?usb.map(x=>x.name).join(" · "):tr("Brak urządzeń USB","No USB devices")}. {tr("Sterowniki USB/Bluetooth wymagają dalszych testów; dostępna jest tylko detekcja USB.","USB/Bluetooth drivers require further tests; USB detection only.")}</p>}
 </>:<><div className={s.telescopeConnected}><strong>{snapshot?.name??tr("Utrata danych","Telemetry unavailable")}</strong><span>{snapshot?tr("Połączono","Connected"):tr("Sprawdzanie połączenia","Checking connection")}</span><button type="button" disabled={busy} onClick={disconnect}>{tr("Rozłącz","Disconnect")}</button></div>
 {snapshot&&<><div className={s.telescopeTelemetry}><div><small>RA</small><strong>{snapshot.ra.toFixed(7)} h</strong></div><div><small>Dec</small><strong>{snapshot.dec.toFixed(6)}°</strong></div><div><small>Az</small><strong>{snapshot.az.toFixed(2)}°</strong></div><div><small>Alt</small><strong>{snapshot.alt.toFixed(2)}°</strong></div></div><p>{snapshot.frame===2?"J2000":snapshot.frame===1?tr("Topocentryczny","Topocentric"):tr("Układ nieznany","Unknown frame")} · {snapshot.parkUnknown?tr("Stan parkowania nieznany","Parking state unknown"):snapshot.parked?tr("Zaparkowany","Parked"):snapshot.slewing?tr("Ruch GoTo","Slewing"):snapshot.tracking?tr("Śledzenie","Tracking"):tr("Zatrzymany","Stopped")}</p>
 {snapshot.mode!=="demo"&&<>
 <p>{snapshot.mode==="synscan"?"SynScan":"ASCOM Alpaca"} · {snapshot.frame===1?"EQD":snapshot.frame===2?"J2000":"ASCOM "+snapshot.frame} · {snapshot.control?tr("Symulator","Simulator"):tr("Tylko odczyt","Read only")}</p>
 {block==="site"&&<p role="status">WSS {p.ctx.lat.toFixed(4)}°, {p.ctx.lon.toFixed(4)}° · Δ {Math.abs((snapshot.lat??0)-p.ctx.lat).toFixed(3)}°, {Math.abs((((snapshot.lon??0)-p.ctx.lon+540)%360)-180).toFixed(3)}°</p>}
 <p>{snapshot.lat!==null&&snapshot.lon!==null&&<>{tr("Montaż","Mount")} {snapshot.lat.toFixed(5)}°, {snapshot.lon.toFixed(5)}° · </>}
 {stale?reasons.stale:tr("Wiek pomiaru","Sample age")+" "+(age/1000).toFixed(2)+" s"}
 {snapshot.span!==undefined&&<> · {tr("Odczyt osi","Axis read")} {snapshot.span} ms</>}</p>
 <p>{estimating(snapshot)?tr("Celownik szacowany z RA i Dec do 3 s od pomiaru.","Reticle estimated from RA and Dec for up to 3 s."):tr("Celownik według pomiaru Az i Alt.","Measured Az and Alt.")}
 {snapshot.tracking&&<> · {tr("Tempo","Rate")} {snapshot.rate===0?tr("gwiazdowe","sidereal"):snapshot.rate===1?tr("księżycowe","lunar"):snapshot.rate===2?tr("słoneczne","solar"):snapshot.rate===3?"King":tr("nieznane","unknown")}</>}</p>
 <button type="button" onClick={p.onNow}>{tr("Ustaw czas telefonu (1×)","Use phone time (1×)")}</button></>}
 <button type="button" disabled={snapshot.mode!=="demo"&&stale} onClick={()=>p.onCenter(snapshot)}><Crosshair size={17}/> {tr("Pokaż celownik na niebie","Show reticle on sky")}</button>
 <div className={s.telescopeTarget}>{target?.movingId&&<span>{tr("Jednorazowe GoTo. Tempo śledzenia pozostaje bez zmian.","One-time GoTo. Tracking rate stays unchanged.")}</span>}<small>{tr("Wybrany cel","Selected target")}</small><strong>{p.ctx.target?.name??tr("Brak – wybierz obiekt na niebie","None – select an object on the sky")}</strong>{p.ctx.target&&<span>{p.ctx.target.alt.toFixed(1)}° Alt · {p.ctx.target.az.toFixed(1)}° Az</span>}{errorArcsec!==null&&<span data-pointing-error={errorArcsec.toFixed(6)}>{snapshot.mode==="demo"?tr("Odchylenie symulowane","Simulated pointing error"):tr("Odchylenie orientacyjne","Indicative pointing error")}: {errorArcsec.toFixed(2)}″</span>}</div>
 {snapshot.control?<><button type="button" className={s.telescopePrimary} disabled={busy||!!block} onClick={()=>void command("goto")}><Crosshair size={20}/> {tr("Skieruj na obiekt – GoTo","Slew to object – GoTo")}</button>{block&&<p>{reasons[block]??block}</p>}<div className={s.telescopeActions}><button type="button" disabled={busy||!snapshot.canTrack||snapshot.parked||snapshot.slewing} onClick={()=>void command("track")}>{snapshot.tracking?<Pause size={18}/>:<Play size={18}/>} {snapshot.tracking?tr("Wyłącz śledzenie","Stop tracking"):tr("Włącz śledzenie","Start tracking")}</button><button type="button" className={s.telescopeStop} disabled={busy} onClick={()=>void command("abort")}><Square size={18}/> {tr("Zatrzymaj","Stop")}</button><button type="button" disabled={busy||!(snapshot.parked?snapshot.canUnpark:snapshot.canPark)} onClick={()=>void command(snapshot.parked?"unpark":"park")}><House size={18}/> {snapshot.parked?tr("Odparkuj","Unpark"):tr("Parkuj","Park")}</button></div></>:<p className={s.telescopeNotice}>{tr("Tryb odczytu. Wszelkie ruchy i zatrzymanie wykonuj w aplikacji producenta lub pilotem. WSS nie steruje silnikami fizycznego sprzętu.","Read-only. Use the manufacturer app or hand controller to move or stop the physical mount. WSS does not control its motors.")}</p>}</>}
 {!snapshot&&<button type="button" onClick={()=>void poll()} disabled={busy}><RefreshCw size={17}/> {tr("Ponów odczyt","Retry telemetry")}</button>}</>}
 {commandError&&<p role="alert" className={s.telescopeError}>{reasons[commandError]??commandError} <button type="button" onClick={()=>setCommandError("")}>{tr("Zamknij","Dismiss")}</button></p>}
 {error&&<p role="alert" className={s.telescopeError}>{reasons[error]??error}</p>}
 <details open={busy||!!error||undefined}><summary>{tr("Diagnostyka","Diagnostics")}</summary>{log.length?log.map((l,i)=><p key={i}>{l}</p>):<p>{tr("Brak zdarzeń","No events")}</p>}</details>
 <p className={s.telescopeFoot}>{tr("Zamknięcie panelu nie rozłącza montażu. Dane są odczytywane tylko przy aktywnej aplikacji. Brak konta, serwera i opłat.","Closing the panel keeps the session. Polling only while the app is active. No account, server or charges.")}</p>
 </div></section>
}
