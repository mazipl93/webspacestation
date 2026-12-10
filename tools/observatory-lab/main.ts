import {createBrowserPlatform,createCatalogueLoader,createObservatoryEngine,planetariumAt,EMPTY_CATALOGUE,cameraPose,type ObservatoryEngine,type CameraPose} from "../../lib/planetarium/engine";
import {OPTICAL_FIELDS} from "../../lib/planetarium/optical-geometry";
import {catalogueDirection,horizonBasis,horizontalAngles} from "../../lib/planetarium/star-transform";
const host=document.getElementById("sky")!,status=document.getElementById("status")!,report=document.getElementById("report")!;
const run=document.getElementById("run") as HTMLButtonElement,context=document.getElementById("context") as HTMLButtonElement,stop=document.getElementById("stop") as HTMLButtonElement;
const platform=createBrowserPlatform(),loader=createCatalogueLoader(platform);
let engine:ObservatoryEngine|null=null,ctl:AbortController|null=null,busy=false;
const lines:string[]=[];
const log=(line:string)=>{lines.push(line);report.textContent=lines.join("\n")};
const state=(value:string,message:string)=>{document.body.dataset.testStatus=value;status.textContent=message};
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
function check(ok:boolean,label:string){if(!ok)throw Error(label);log("OK · "+label)}
async function waitFor(test:()=>boolean,label:string,timeout=20000){
 const start=performance.now();while(!test()){if(document.hidden)throw Error("Karta została ukryta podczas testu");if(performance.now()-start>timeout)throw Error("Timeout: "+label);await sleep(60)}
}
function cleanup(){ctl?.abort();ctl=null;engine?.dispose();engine=null;context.disabled=stop.disabled=true}
const date=new Date("2026-01-15T21:00:00Z"),loc={lat:54.35,lon:18.65},sky=planetariumAt(date,loc,EMPTY_CATALOGUE),basis=horizonBasis(date,loc);
const center=(ra:number,dec:number,fov:number):CameraPose=>{const p=horizontalAngles(catalogueDirection(ra,dec,basis));return cameraPose(p.az,p.alt,fov)};
async function boot(){
 ctl=new AbortController();let done=false,failed=0;
 const scene=createObservatoryEngine(host,{assetStatus:(_l,_t,d,f)=>{done=d;failed=f}},platform);engine=scene;
 scene.setGround(false);scene.setAtmosphere(false);scene.setBortle(1);scene.setSky(date,loc,sky.sunAlt,sky.objects,null,sky.sunAz,sky.discs,sky.satellites);
 log("ETAP · pobieranie podstawowego katalogu gwiazd");const base=await loader.base(ctl.signal);log("OK · katalog podstawowy: "+base.length+" gwiazd");scene.setStars(base);log("ETAP · pobieranie katalogów uzupełniających");const supplement=await loader.supplemental(base,ctl.signal);scene.setStars(supplement.rows);if(supplement.manifest)scene.setStarManifest(supplement.manifest);
 log("ETAP · manifest fotografii");try{scene.setOpticalLibrary(await loader.optical(ctl.signal))}catch(e){log("UWAGA · "+String(e)+"; używam katalogu wbudowanego")}
 log("ETAP · oczekiwanie na panoramę i krajobraz");await waitFor(()=>done,"panorama i krajobraz",30000);
 check(scene.prepareFirstFrame(),"Pierwsza klatka WebGL");
 check(host.querySelectorAll("canvas").length===1,"Dokładnie jeden canvas");
 log("Katalog: "+(supplement.rows.length+(supplement.manifest?.count??0))+" gwiazd; błędy zasobów startowych: "+failed);
 if(supplement.faintError||supplement.deepError)log("UWAGA · niepełny katalog gwiazd");
 if(!supplement.manifest)log("UWAGA · pełny JSON zamiast strumieniowania");
 return scene;
}
function limits(s:ReturnType<ObservatoryEngine["engineStats"]>){
 return s.textureBytes+s.reservedBytes<=s.budgetBytes&&s.detailBytes<=s.detailBudgetBytes&&s.irTiles<=s.irMaxTiles&&s.streamRows<=s.streamMaxRows;
}
run.onclick=async()=>{
 if(busy)return;busy=true;run.disabled=true;cleanup();lines.length=0;report.textContent="";state("running","Test w toku");
 try{
  const sc=await boot();let peak=0,maxGeometries=0;
  // Real fields, zoom in/out repeatedly; no IR network requests in baseline.
  for(let pass=0;pass<2;pass++)for(const f of OPTICAL_FIELDS){for(const fov of [20,.4,.06]){sc.setPose(center(f.ra,f.dec,fov));await sleep(110);const s=sc.engineStats();if(!limits(s))throw Error("Przekroczony limit puli zasobów");peak=Math.max(peak,s.estimatedTotalBytes);maxGeometries=Math.max(maxGeometries,s.gpuGeometries)}}
  check(true,"Limity pul podczas obrotu i zoomu");
  sc.setPose(center(OPTICAL_FIELDS[0].ra,OPTICAL_FIELDS[0].dec,.08));
  await waitFor(()=>sc.engineStats().pending===0&&sc.engineStats().detailPending===0&&sc.engineStats().streamPending===0,"wyciszenie kolejki",30000);
  const a=sc.engineStats();log("Szczyt modelu pamięci: "+Math.round(peak/1048576)+" MiB; geometrie: "+maxGeometries);
  log("Stan końcowy: "+a.visible+" pól optycznych, "+a.detailTiles+" kafelków, "+a.streamRows+" gwiazd strumieniowanych");
  if(a.visible===0)log("UWAGA · brak gotowej fotografii; sprawdź przygotowanie plików");
  if(a.detailTiles===0)log("UWAGA · nie potwierdzono kafelków optycznych");
  if(a.streamRows===0)log("UWAGA · nie potwierdzono strumieniowania gwiazd w polu");
  sc.setActive(false);await sleep(150);check(!sc.engineStats().active,"Wstrzymanie silnika");check(sc.engineStats().cached===0&&sc.engineStats().detailTiles===0,"Zwolnienie fotografii w tle");check(sc.engineStats().irTiles===0,"Zwolnienie IR w tle");
  sc.setActive(true);await sleep(120);check(sc.engineStats().active&&sc.prepareFirstFrame(),"Wznowienie silnika");
  sc.dispose();sc.dispose();engine=null;check(host.querySelectorAll("canvas").length===0,"Idempotentny dispose bez pozostawionego canvasu");
  await boot();check(host.querySelectorAll("canvas").length===1,"Ponowne utworzenie sceny");
  state("passed","Test podstawowy zaliczony — sprawdź uwagi");context.disabled=stop.disabled=false;
 }catch(e){log("BŁĄD · "+String(e));state("failed","Test niezaliczony");cleanup()}
 finally{busy=false;run.disabled=false}
};
context.onclick=async()=>{
 if(busy||!engine)return;busy=true;run.disabled=context.disabled=stop.disabled=true;
 try{const sc=engine,canvas=host.querySelector("canvas");const ext=canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context");if(!ext){log("POMINIĘTO · WEBGL_lose_context niedostępne");return}
 ext.loseContext();await waitFor(()=>sc.engineStats().contextLost,"utrata WebGL",5000);await sleep(300);ext.restoreContext();await waitFor(()=>!sc.engineStats().contextLost,"odzyskanie WebGL",10000);await sleep(150);check(sc.prepareFirstFrame(),"Render po odzyskaniu WebGL");
 }catch(e){log("BŁĄD WebGL · "+String(e));state("failed","Test WebGL niezaliczony");cleanup()}finally{busy=false;run.disabled=false;context.disabled=stop.disabled=!engine}
};
stop.onclick=()=>{cleanup();log("Scena zwolniona");state("idle","Zatrzymano")};
window.addEventListener("pagehide",()=>{if(!busy)cleanup()});
