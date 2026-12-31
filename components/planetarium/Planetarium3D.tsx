"use client";
import {SolarMonitor} from "./SolarMonitor";
import {parseSurveyCards,surveyCardForObject,surveyImageKey,withSurveyTargets,SURVEY_CREDIT,type SurveyCard} from "@/lib/planetarium/survey-cards";
import {useEffect,useMemo,useRef,useState,type PointerEvent} from "react";
import Link from "next/link";
import WssLogoWordmark from "@/components/brand/WssLogoWordmark";
import {objectFov,searchNgc,type NgcEntry} from "@/lib/planetarium/survey";
import {OPTICAL_FIELDS} from "@/lib/planetarium/optical-geometry";
import {createBrowserPlatform,createCatalogueLoader,createObservatoryEngine,type ObservatoryEngine,type StarRow,type ScreenPoint,planetariumAt,planetariumPath} from "@/lib/planetarium/engine";
import {readProfile,saveProfile,type Target} from "./observer-profile";
import {fieldNote} from "@/lib/planetarium/field-notes";
import {Telescope,Bookmark,ArrowUpRight,Compass,Crosshair,Maximize,Minimize,Minus,Plus,Search,Play,Pause,ChevronLeft,ChevronRight,Grid3X3,Route,Info,Network,Sun,Mountain,Eye,EyeOff,Clock3,SlidersHorizontal} from "lucide-react";
import {equatorialInfo,horizonEvents,parseCatalogueQuery,parseTychoQuery} from "@/lib/planetarium/object-info";
import {catalogueStarId,starObject,starKey,catalogueStarPath,type StarMetadata} from "@/lib/planetarium/catalogue-star";
import {FAINT_LOAD_FOV} from "@/lib/planetarium/star-catalogue";
import {DeepSkyIndex,parseDeepSkyCatalogue} from "@/lib/planetarium/engine/deep-sky-index";
import {cameraPose,dragCamera,zoomCamera,MIN_FOV,direction,type CameraPose} from "@/lib/planetarium/geometry";
import {EMPTY_CATALOGUE} from "@/lib/astronomy/sky-engine";
import {DEFAULT_BRIGHTNESS,clampBrightness,DEFAULT_BORTLE,clampBortle} from "@/lib/planetarium/sky-appearance";
import {loadTables,outerIds} from "@/lib/planetarium/outer-moons";
import {GALILEAN_IDS} from "@/lib/planetarium/jupiter-moons";
import {between,moveDiscs} from "@/lib/planetarium/motion";
import {advanceSimulation,MIN_SIM_TIME,MAX_SIM_TIME} from "@/lib/planetarium/clock";
import {MESSIER_PHOTOS} from "@/lib/planetarium/messier-photos";
import {STAR_BY_ID} from "@/lib/planetarium/named-stars";
import {catalogueDirection,horizontalAngles,horizonBasis,type Vec3} from "@/lib/planetarium/star-transform";
import {dayInPoland,localClock,localClockSeconds,localTimeAt} from "@/lib/astronomy/warsaw-time";
import type {SkyCatalogue,SkyObject} from "@/lib/astronomy/sky-types";
import {OBSERVATION_CITIES,isObservationCity,type ObservationCity} from "@/lib/ops/observation-weather";
import {headingGuard,followAim} from "@/lib/planetarium/aim";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import {parseObserverLocation,type ObserverLocation} from "@/lib/planetarium/observer-location";
import {validLocation} from "@/lib/planetarium/engine/touch";
import type {SkyPosition} from "@/lib/astronomy/sky-types";
import ObservatorySettings,{type SettingsPage} from "./ObservatorySettings";
import ObservatoryTime from "./ObservatoryTime";
import {ChevronDown,ZoomIn,X} from "lucide-react";
import s from "./Planetarium3D.module.css";
import {SkyPreview,ObservatoryHub,LargePhoto} from "./ObservatoryHub";
import {offerDetails,deferCatalogue,skyFetch,syncSky,origin,networkMode,mergeLibrary,preview,allowed} from "@/lib/planetarium/sky-network";
import {orbitObjects,loadOrbits,type Orbits} from "@/lib/planetarium/sky-orbits";
const webPlatform=createBrowserPlatform({assetBase:process.env.NEXT_PUBLIC_OBSERVATORY_ASSET_BASE,infraredBase:process.env.NEXT_PUBLIC_OBSERVATORY_IR_BASE});
function standalonePlatform(){const native=nativeBridge(),browser=createBrowserPlatform({fetch:skyFetch,device:native?{mobile:true}:undefined});let nativeActive=true;return {...browser,isActive:()=>nativeActive&&browser.isActive(),onActiveChange:(cb:(active:boolean)=>void)=>{let stopped=false,removeNative:(()=>void)|undefined;const sync=()=>cb(nativeActive&&browser.isActive());const removeBrowser=browser.onActiveChange(sync);if(native)void native.onActiveChange(active=>{if(!stopped){nativeActive=active;sync()}}).then(remove=>{if(stopped)remove();else removeNative=remove}).catch(()=>{});return()=>{stopped=true;removeBrowser();removeNative?.()}}}}
const fieldAngle=(fov:number)=>fov<.01?(fov*3600).toLocaleString("pl-PL",{maximumFractionDigits:3})+"″":fov.toFixed(fov<1?3:1)+"°";
const initialPose={az:180,alt:25,fov:65};
const directions=["N","NE","E","SE","S","SW","W","NW"];
const angle=(n:number)=>n.toFixed(1)+"°";
import {photos,discoveryFrames,withGalacticCentre} from "@/lib/planetarium/sky-photos";
import TelescopeControl from "./TelescopeControl";
import {type MountSampler,type MountState,type MountContext} from "@/lib/planetarium/telescope/core.mjs";
import {mountHorizontal,simulatorDateFrame,solarMountTarget,projectMount,estimating} from "@/lib/planetarium/telescope/sky";
import {PhotoPlate,StationIcon} from "./SkyPhoto";
const norm=(s:string)=>s.toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
const atLocal=localTimeAt;
type Projection = (input:string,fly:(ra:number,dec:number)=>()=>void)=>Promise<void>;
export default function Planetarium3D({standalone=false,projection}:{standalone?:boolean;projection?:Projection}={}){
 const platform=useMemo(()=>standalone?standalonePlatform():webPlatform,[standalone]),assetUrl=platform.assetUrl,catalogueLoader=useMemo(()=>createCatalogueLoader(platform),[platform]);
 const [profile] = useState(()=>readProfile(standalone));
 const [favorites,setFavorites] = useState<Target[]>(profile.favorites ?? []);
 const [recent,setRecent] = useState<Target[]>(profile.recent ?? []);
 const [shelf,setShelf] = useState<"discover"|"favorites"|"recent">("discover");
 const [saved,setSaved] = useState(true);
 const [groundPreference,setGroundPreference] = useState(profile.ground ?? true);
 const activeNgc = useRef<NgcEntry|null>(null);
 const [gpsLoc,setGpsLoc]=useState<SkyPosition|null>(null),[gpsStatus,setGpsStatus]=useState(""),[gpsBusy,setGpsBusy]=useState(false);
 const [manual,setManual]=useState<ObserverLocation|null>(null);
 useEffect(()=>{
  try{
   const saved=parseObserverLocation(JSON.parse(localStorage.getItem("wss.web.site.v1")||"null"));
   if(saved&&saved.mode!=="gps"){setManual(saved);setGpsLoc({lat:saved.lat,lon:saved.lon})}
  }catch{}
 },[]);
 function remember(place:ObserverLocation|null){
  setManual(place);
  try{if(place)localStorage.setItem("wss.web.site.v1",JSON.stringify(place));else localStorage.removeItem("wss.web.site.v1")}catch{}
 }
 function chooseSite(place:ObserverLocation){
  remember(place);setGpsLoc({lat:place.lat,lon:place.lon});setGpsStatus("");openSky();
 }
 async function requestGps(){setGpsBusy(true);setGpsStatus("");try{const native=nativeBridge();const p=native?await native.getLocation():await new Promise<SkyPosition>((resolve,reject)=>{if(!navigator.geolocation){reject(Error("Brak geolokalizacji"));return}navigator.geolocation.getCurrentPosition(v=>resolve({lat:v.coords.latitude,lon:v.coords.longitude}),reject,{enableHighAccuracy:false,timeout:15000,maximumAge:60000})});if(!validLocation(p.lat,p.lon))throw Error("Nieprawidłowa lokalizacja");remember(null);setGpsLoc(p);setGpsStatus(p.lat.toFixed(3)+"°, "+p.lon.toFixed(3)+"°")}catch{setGpsStatus("Brak lokalizacji. Wybierz miasto.")}finally{setGpsBusy(false)}}
 const host=useRef<HTMLDivElement>(null),root=useRef<HTMLElement>(null),scene=useRef<ObservatoryEngine|null>(null),poseRef=useRef<CameraPose>(initialPose),pointers=useRef(new Map<number,{x:number;y:number}>());
 const [pose,setPose]=useState(initialPose),[points,setPoints]=useState<ScreenPoint[]>([]),[time,setTime]=useState<number|null>(null),[city,setCity]=useState<ObservationCity>(profile.city ?? "Gdańsk"),[remoteCatalogue,setCatalogue]=useState<SkyCatalogue>(()=>withGalacticCentre(EMPTY_CATALOGUE)),[catalogueError,setCatalogueError]=useState(false),[starCount,setStarCount]=useState(0),[starError,setStarError]=useState(false),[error,setError]=useState(""),[query,setQuery]=useState(""),[selected,setSelected]=useState<string|null>(null),[tracking,setTracking]=useState(false),[pathOn,setPathOn]=useState(false),[grid,setGrid]=useState(profile.grid ?? false),[figures,setFigures]=useState(profile.figures ?? false),[starNames,setStarNames]=useState(profile.starNames ?? false),[speed,setSpeed]=useState(0),[full,setFull]=useState(false),[help,setHelp]=useState(false),[dateError,setDateError]=useState("");
 const [baseLibrary,setBaseLibrary]=useState<import("@/lib/planetarium/engine/library").OpticalLibrary>();
 const [surveyCards,setSurveyCards]=useState<SurveyCard[]>([]);
 useEffect(()=>{const ctl=new AbortController();void platform.fetch(assetUrl("survey/manifest.json"),{signal:ctl.signal}).then(r=>{if(!r.ok)throw Error("Survey catalogue unavailable");return r.json()}).then(data=>{if(!ctl.signal.aborted)setSurveyCards(parseSurveyCards(data))}).catch(()=>{});return()=>ctl.abort()},[platform,assetUrl]);
 const surveyMap=useMemo(()=>new Map(surveyCards.map(c=>[c.id,c])),[surveyCards]);
 const catalogue=useMemo(()=>withSurveyTargets(remoteCatalogue,surveyCards),[remoteCatalogue,surveyCards]);
 const [opticalFields,setOpticalFields]=useState<readonly (typeof OPTICAL_FIELDS)[number][]>(OPTICAL_FIELDS);
 const [mobilePanel,setMobilePanel]=useState<"search"|"object"|"tools"|"time"|"settings"|"telescope"|null>(null),[cleanView,setCleanView]=useState(false);
 const telescopeEnabled=standalone;
 const [mount,setMount]=useState<MountState|null>(null);
 const demoSampler=useRef<MountSampler|null>(null),lastRenderedMount=useRef<MountState|null>(null);
 const mountActive=!!mount;
 function openTelescope(){openSky();setMobilePanel("telescope")}
 const [settingsPage,setSettingsPage]=useState<SettingsPage>("home");
 function openSettings(page:SettingsPage="home"){setSettingsPage(page);setQuery("");setAppearance(false);setHelp(false);setMobilePanel("settings")}
 function openSky(){setMobilePanel(null);setHelp(false);setAppearance(false);setQuery("");setPhotoOpen(false)}
 function togglePanel(panel:"search"|"object"|"tools"|"time"|"settings"){setAppearance(false);setHelp(false);setQuery("");setMobilePanel(v=>v===panel?null:panel)}
 function toggleClean(){setMobilePanel(null);setAppearance(false);setHelp(false);setQuery("");setCleanView(v=>!v)}
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!(e.target instanceof HTMLInputElement)){setCleanView(false);setMobilePanel(null);setAppearance(false);setHelp(false);setPhotoOpen(false)}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[]);
 const [infrared,setInfrared]=useState(false),[opticalDetail,setOpticalDetail]=useState(profile.opticalDetail ?? true),[imageStatus,setImageStatus]=useState("natural");
 const [ngcRows,setNgcRows]=useState<NgcEntry[]|null>(null),[ngcError,setNgcError]=useState(false);
 const [nearbyNgc,setNearbyNgc]=useState(false);
 const wantsNgc=/^(NGC|IC)\s*\d/i.test(query.trim());
 useEffect(()=>{if((!wantsNgc&&!(help&&nearbyNgc))||ngcRows!==null||ngcError)return;const ctl=new AbortController();platform.fetch(assetUrl("openngc.json"),{signal:ctl.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then((data:NgcEntry[])=>{if(!ctl.signal.aborted)setNgcRows(parseDeepSkyCatalogue(data))}).catch(()=>{if(!ctl.signal.aborted)setNgcError(true)});return()=>ctl.abort()},[wantsNgc,help,nearbyNgc,ngcRows,ngcError]);
 const ngcMatches=useMemo(()=>wantsNgc&&ngcRows?searchNgc(ngcRows,query.trim()).slice(0,8):[],[wantsNgc,ngcRows,query]);
 const [assets,setAssets]=useState({loaded:0,total:0,done:false,failed:0}),[atlasSettled,setAtlasSettled]=useState(false),[revealed,setRevealed]=useState(false),[loadSlow,setLoadSlow]=useState(false),[frameError,setFrameError]=useState(false);
 const [ready,setReady]=useState(false),[photoOpen,setPhotoOpen]=useState(false),[pickedStar,setPickedStar]=useState<StarRow|null>(null),[starMeta,setStarMeta]=useState<StarMetadata|undefined>();
 const tap=useRef<{id:number;x:number;y:number;cancelled:boolean}|null>(null);
 const [lookupResult,setLookupResult]=useState<{query:string;row:StarRow|null;status:"done"|"error"}|null>(null);
 const lookup=lookupResult?.query===query?lookupResult.row:null;
 const lookupStatus=lookupResult?.query===query?lookupResult.status:"pending";
 const baseStars=useRef<StarRow[]|null>(null);
 const [faintRequested,setFaintRequested]=useState(true),[faintError,setFaintError]=useState(false),[deepError,setDeepError]=useState(false),[deepSettled,setDeepSettled]=useState(false);
 const [streamCount,setStreamCount]=useState(0);
 const baseReady=starCount>0;
 const [brightness,setBrightness]=useState(profile.brightness ?? DEFAULT_BRIGHTNESS),[milkyWay,setMilkyWay]=useState(profile.milkyWay ?? true),[appearance,setAppearance]=useState(false);
 const [bortle,setBortle]=useState(profile.bortle ?? DEFAULT_BORTLE),[terrain,setTerrain]=useState<"natural"|"flat">(profile.terrain ?? "natural");
 const [ground,setGround]=useState(profile.ground ?? true),[atmosphere,setAtmosphere]=useState(profile.atmosphere ?? true),[photoReady,setPhotoReady]=useState(false),[landReady,setLandReady]=useState(false),[detailReady,setDetailReady]=useState(false);
 useEffect(()=>{
   if (standalone) setSaved(saveProfile({city,brightness,bortle,terrain,ground:groundPreference,
     atmosphere,figures,starNames,grid,milkyWay,opticalDetail,favorites,recent}));
 },[standalone,city,brightness,bortle,terrain,groundPreference,atmosphere,figures,starNames,grid,milkyWay,opticalDetail,favorites,recent]);
 function changeGround(value:boolean) {
   setGround(value);
   setGroundPreference(value);
 }
 const loc=useMemo(()=>gpsLoc??({lat:OBSERVATION_CITIES[city][0],lon:OBSERVATION_CITIES[city][1]}),[city,gpsLoc]);
 const [aiming,setAiming]=useState(false);
 const [aimNote,setAimNote]=useState("");
 const [bias,setBias]=useState(0);
 const lastAz=useRef<number|null>(null);
 function stopAim(){setAiming(false);setAimNote("")}
 function toggleAim(){
   stopGlide();
   openSky();
   if(aiming){stopAim();return}
   setTracking(false);
   lastAz.current=null;
   setAimNote("Skieruj tył telefonu na niebo");
   setAiming(true);
 }
 useEffect(()=>{
   if(!aiming)return;
   const bridge=nativeBridge();
   let closed=false,first=true,release:(()=>void)|undefined;
   let frame=0,lastFrame=0,targetAz=0,targetAlt=0;
   function sample(now:number){
     frame=0;
     if(closed||!platform.isActive())return;
     const next=followAim(poseRef.current,targetAz,targetAlt,first,now-lastFrame);
     first=false;
     lastFrame=now;
     if(next===poseRef.current)return;
     move(next);
     frame=platform.requestFrame(sample);
   }
   const fail=()=>{
     if(closed)return;
     setAiming(false);
     setAimNote("Brak odczytu kompasu. Przesuwaj mapę palcem.");
   };
   let weakSince=0;const guard=headingGuard();
   let timer=window.setTimeout(fail,4000);
   const remove=platform.onActiveChange(active=>{if(!active)stopAim()});
   if(!bridge?.watchSky)fail();
   else bridge.watchSky(loc,({az,alt,weak})=>{
     if(closed||!Number.isFinite(az)||!Number.isFinite(alt))return;
     window.clearTimeout(timer);
     timer=window.setTimeout(fail,5000);
     if(!guard(az,alt,performance.now()))return;
     lastAz.current=az;
     targetAz=az+bias;
     targetAlt=alt;
     if(!frame)frame=platform.requestFrame(sample);
     const now=performance.now();
     weakSince=weak?(weakSince||now):0;
     setAimNote(weak&&now-weakSince>2000?(now-weakSince<8500?"Odsuń telefon od magnesów i metalu":"Kierunek przybliżony"):"");
   }).then(fn=>{if(closed)fn();else release=fn}).catch(fail);
   return ()=>{closed=true;platform.cancelFrame(frame);window.clearTimeout(timer);remove();release?.()};
 },[aiming,platform,loc,bias]);
 useEffect(()=>{if(mobilePanel||tracking)stopAim()},[mobilePanel,tracking]);
 const ngcIndex=useMemo(()=>ngcRows?new DeepSkyIndex(ngcRows):null,[ngcRows]);
 const nearbyObjects=useMemo(()=>{if(!help||!nearbyNgc||!ngcIndex||time===null)return null;const dir=direction(pose.alt,pose.az),basis=horizonBasis(new Date(time),loc),eq=basis.map(b=>b.reduce((n,x,i)=>n+x*dir[i],0)) as Vec3;const aspect=Math.max(.1,(host.current?.clientWidth??1)/Math.max(1,host.current?.clientHeight??1));return ngcIndex.query(eq,Math.atan(Math.tan(pose.fov*Math.PI/360)*Math.hypot(1,aspect)),12)},[help,nearbyNgc,ngcIndex,time,loc,pose]);
 const [issOn,issSwitch]=useState(true),[starOn,starSwitch]=useState(false),[issRows,setIss]=useState<Orbits>([]),[starRows,setStar]=useState<Orbits>([]);
 const [syncStatus,report]=useState("Katalog lokalny"),[refresh,request]=useState(0);
 const [night,setNight]=useState(false),[haptic,setHaptic]=useState(false);
 useEffect(()=>{try{setNight(localStorage.getItem("wss-red")==="1");setHaptic(localStorage.getItem("wss-vibrate")==="1")}catch{}},[]);
 const [offer,setOffer]=useState(""),[notice,setNotice]=useState("");
 const approved=useRef("");
 const [desktop,setDesktop]=useState(false);
 useEffect(()=>{
   const media=matchMedia("(min-width: 960px) and (hover:hover) and (pointer:fine)");
   const resize=()=>setDesktop(!nativeBridge()&&media.matches);
   const ask=(e:Event)=>setOffer((e as CustomEvent<string>).detail);
   resize();media.addEventListener("change",resize);
   window.addEventListener("wss-catalogue-offer",ask);
   return ()=>{media.removeEventListener("change",resize);window.removeEventListener("wss-catalogue-offer",ask)};
 },[]);
 useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(""),4500);return ()=>clearTimeout(id)},[notice]);
 const lastRefresh=useRef(0),targetDone=useRef(false);
 useEffect(()=>{
  try{issSwitch(localStorage.getItem("wss-iss")!=="0"||new URLSearchParams(location.search).get("target")==="iss");starSwitch(localStorage.getItem("wss-star")==="1")}catch{}
 },[]);
 useEffect(()=>{
  let live=true;
  const run=(force=false)=>{
   if(document.hidden)return;
   const revision=approved.current;
   void syncSky(c=>{if(live)setCatalogue(withGalacticCentre(c))},force,revision).then(status=>{
     if(!live)return;
     report(status);
     if(revision){
       approved.current="";
       setNotice(status==="Katalog aktualny"?"Katalog zaktualizowany":status==="Tryb lokalny"?"Brak dozwolonej sieci. Sprawdź ponownie w sekcji Dane.":status);
     }
   });
   if(issOn)void loadOrbits(false,force).then(r=>{if(live)setIss(r)});
   if(starOn)void loadOrbits(true,force).then(r=>{if(live)setStar(r)});
  };
  run(lastRefresh.current!==refresh);lastRefresh.current=refresh;
  const timer=setInterval(()=>run(),1800000);
  const wake=()=>run();
  document.addEventListener("visibilitychange",wake);
  window.addEventListener("online",wake);
  return ()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",wake);window.removeEventListener("online",wake)};
 },[refresh,issOn,starOn]);
 const [ephemeris,loaded]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  void fetch("/observatory-moons/2026-27.bin",{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>{loadTables(b);loaded(true)}).catch(()=>{if(!controller.signal.aborted)setNotice("Dodatkowe efemerydy księżyców niedostępne")});
  return ()=>controller.abort();
 },[]);
 const sky=useMemo(()=>{
   if(time===null)return null;
   const result=planetariumAt(new Date(time),loc,catalogue,!mountActive);
   result.objects.push(...orbitObjects([...(issOn?issRows:[]),...(starOn?starRows:[])],time,loc));
   return result;
 },[mountActive,ephemeris,time,loc,catalogue,issOn,starOn,issRows,starRows]);
 useEffect(()=>{
  let live=true;
  if(baseLibrary)void Promise.resolve().then(()=>{
   if(!live)return;
   const merged=mergeLibrary(baseLibrary,catalogue);
   scene.current?.setOpticalLibrary(merged);setOpticalFields(merged.fields);
  });
  return ()=>{live=false};
 },[baseLibrary,catalogue,refresh]);
 const searchFrames=useMemo(()=>{
   if(!sky||mobilePanel!=="search"||shelf!=="discover"||query.trim())return [];
   const featured=new Set(["m101","m76","m13","m81"]);
   return discoveryFrames(sky.objects,[...opticalFields].sort((a,b)=>Number(featured.has(b.id))-Number(featured.has(a.id))));
 },[sky,mobilePanel,shelf,query,opticalFields]);
 const orbital=selected==="iss"||!!selected?.startsWith("sat-");
 useEffect(()=>{
  if(!sky||targetDone.current)return;
  const target=new URLSearchParams(location.search).get("target");
  if(!target){targetDone.current=true;return}
  const item=sky.objects.find(o=>o.id===target||o.id===target.replace(/^ngc-/,"ngc")||o.href?.endsWith("/"+target));
  if(item){targetDone.current=true;choose(item)}
 },[sky,refresh]);
 useEffect(()=>{
  const wake=()=>{targetDone.current=false;request(x=>x+1)};
  window.addEventListener("wss-open-sky",wake);
  return ()=>window.removeEventListener("wss-open-sky",wake);
 },[]);
 const pickedObject=useMemo(()=>pickedStar&&time!==null?starObject(pickedStar,new Date(time),loc,starMeta):undefined,[pickedStar,time,loc,starMeta]);
 const chosen=sky?.objects.find(p=>p.id===selected)??(pickedObject?.id===selected?pickedObject:undefined),disc=sky?.discs.find(p=>p.id===selected),satellite=sky?.satellites.find(p=>p.id===selected),day=time===null?"":dayInPoland(time);
 const favorite = favorites.some(item=>item.id===selected);
 function currentTarget():Target|undefined {
   if (!chosen) return;
   const target:Target = {id:chosen.id,name:chosen.name};
   if (chosen.id.startsWith("wss-ngc-") && activeNgc.current) target.ngc=activeNgc.current;
   else if (pickedStar && !STAR_BY_ID.has(chosen.id)) target.star=pickedStar;
   return target;
 }
 const currentId=chosen?.id;
 useEffect(()=>{
   if (!standalone || !currentId) return;
   const target=currentTarget();
   if (target) setRecent(items=>[target,...items.filter(item=>item.id!==target.id)].slice(0,12));
 },[standalone,currentId]);
 function toggleFavorite() {
   const target=currentTarget();
   if (target) setFavorites(items=>favorite ? items.filter(item=>item.id!==target.id) : [target,...items]);
 }
 function revisit(target:Target) {
   if (target.ngc) return chooseNgc(target.ngc);
   if (target.star) return chooseCatalogue(target.star,true);
   const object=sky?.objects.find(item=>item.id===target.id||!!item.messier&&("wss-messier-"+item.messier===target.id||"m"+item.messier===target.id));
   if (object) choose(object);
 }
 const localField = chosen
   ? opticalFields.find(field => field.id===chosen.id||field.id === "m" + chosen.messier)
   : undefined;
 const remotePhoto = chosen?.messier ? MESSIER_PHOTOS[chosen.messier] : undefined;
 const surveyCard=chosen?surveyCardForObject(chosen,surveyMap):undefined;
 const selectedPhoto = localField ? {
   url: preview(localField.id),
   source: localField.source,
   credit: localField.credit,
   note: localField.name + " · CC BY 4.0."
 } : surveyCard ? {url:assetUrl(surveyImageKey(surveyCard)),credit:SURVEY_CREDIT,source:surveyCard.source,note:"Legacy Surveys DR10 · CC BY 4.0"} : remotePhoto && (!standalone||networkMode()==="auto") && {
   ...remotePhoto,
   source: "https://esahubble.org/images/" + remotePhoto.asset + "/",
   url: "https://cdn.esahubble.org/archives/images/screen/" + remotePhoto.asset + ".jpg"
 };
 const samples=useMemo(()=>selected&&!orbital&&day?(pickedStar?catalogueStarPath(pickedStar,day,loc):planetariumPath(selected,day,loc,catalogue)):[],[selected,day,loc,catalogue,pickedStar]);
 const trajectory=useMemo(()=>pathOn?samples:[],[pathOn,samples]);
 const events=useMemo(()=>horizonEvents(samples),[samples]);
 const eqInfo=useMemo(()=>chosen&&!orbital&&time!==null?equatorialInfo(chosen,new Date(time),loc,catalogue,pickedStar):undefined,[chosen,time,loc,catalogue,pickedStar]);
 // Named stars must use the same canonical coordinates as planetariumAt, not a
 // nearly identical picked catalogue row. This matters at arcsecond-scale zoom.
 const namedMountStar=chosen?STAR_BY_ID.get(chosen.id):undefined;
 const mountEq=namedMountStar?{ra:namedMountStar.ra/15,dec:namedMountStar.dec,epoch:"J2000"}:eqInfo;
 const mountContext:MountContext={time,speed,lat:loc.lat,lon:loc.lon,sunAlt:sky?.sunAlt??NaN,sunAz:sky?.sunAz??NaN,target:telescopeEnabled&&chosen?.kind==="solar"?solarMountTarget(chosen.id,chosen.name,{...loc,time}):telescopeEnabled&&chosen&&mountEq?.epoch==="J2000"&&!orbital&&time!==null?{name:chosen.name,ra:mountEq.ra,dec:mountEq.dec,...simulatorDateFrame(mountEq.ra,mountEq.dec,time),az:chosen.az,alt:chosen.alt}:null};
 const mountContextRef=useRef(mountContext);mountContextRef.current=mountContext;
 const mountSiteOk=!!mount&&(mount.mode==="demo"||(time!==null&&Math.abs(time-Date.now())<5000&&speed===1&&mount.lat!==null&&mount.lon!==null&&Math.abs(mount.lat-loc.lat)<=.1&&Math.abs(((mount.lon-loc.lon+540)%360)-180)<=.1));
 useEffect(()=>{
  if(!ready||!telescopeEnabled)return;
  const engine=scene.current;if(!engine)return;
  engine.setTelescope(!mount?null:(frameTime,frameLoc,basis)=>{
   const ctx={...mountContextRef.current,time:frameTime.getTime(),lat:frameLoc.lat,lon:frameLoc.lon,basis};
   if(mount.mode==="demo"){
    const value=demoSampler.current?.(ctx)??null;lastRenderedMount.current=value;return value;
   }
   lastRenderedMount.current=projectMount(mount,ctx);return lastRenderedMount.current;
  });
  if(!mount)lastRenderedMount.current=null;
  return()=>{engine.setTelescope(null);lastRenderedMount.current=null};
 },[ready,telescopeEnabled,mount]);

 const lookupObject=useMemo(()=>lookup&&time!==null?starObject(lookup,new Date(time),loc):undefined,[lookup,time,loc]);
 const matches=useMemo(()=>{
   const term=norm(query.trim());
   if(!term)return [];
   const results:SkyObject[]=[];
   for(const p of sky?.objects??[]){
     if(norm(p.name)===term||norm(p.id)===term)results.unshift(p);
     else if(results.length<12&&norm([p.name,p.id,p.constellation,p.aliases,STAR_BY_ID.get(p.id)?.alias].join(" ")).includes(term))results.push(p);
   }
   return results.slice(0,12)
 },[query,sky]);
 const motion=useRef({frame:0,hud:0,x:0,y:0,time:0,height:1});
 function stopGlide(){
   const m=motion.current;
   cancelAnimationFrame(m.frame);
   m.frame=m.x=m.y=m.time=0;
 }
 useEffect(()=>{
   const m=motion.current;
   function interrupt(){stopGlide();pointers.current.clear();tap.current=null}
   window.addEventListener("blur",interrupt);
   document.addEventListener("visibilitychange",interrupt);
   return ()=>{
     window.removeEventListener("blur",interrupt);
     document.removeEventListener("visibilitychange",interrupt);
     stopGlide();cancelAnimationFrame(m.hud);
   };
 },[]);
 function flyToField(ra:number,dec:number){
   const from=poseRef.current, start=performance.now();
   const target=horizontalAngles(catalogueDirection(ra,dec,horizonBasis(new Date(time??Date.now()),loc)));
   const delta=(target.az-from.az+540)%360-180;
   openSky();stopAim();setTracking(false);setGround(false);setCleanView(true);
   let raf=0;
   function step(now:number){
     const u=Math.min(1,(now-start)/4600), v=Math.min(1,u*2.2), s=v*v*(3-2*v);
     const z=Math.max(0,(u-.32)/.68);
     move(cameraPose(from.az+delta*s,from.alt+(target.alt-from.alt)*s,from.fov*Math.pow(.12/from.fov,z*z*(3-2*z))));
     if(u<1)raf=requestAnimationFrame(step);
   }
   raf=requestAnimationFrame(step);
   return ()=>{cancelAnimationFrame(raf);move(from);setGround(ground);setCleanView(false);setTracking(tracking)};
 }
 function move(p:CameraPose){
   stopGlide();poseRef.current=p;setPose(p);scene.current?.setPose(p)
 }
 // The renderer batches invalidations. Keep the HUD on the same display clock.
 function pan(p:CameraPose){
   poseRef.current=p;
   scene.current?.setPose(p);
   const m=motion.current;
   if(!m.hud)m.hud=requestAnimationFrame(()=>{m.hud=0;setPose(poseRef.current)});
 }
 function glide(){
   const m=motion.current;
   const start=performance.now();
   let prev=0;
   function step(now:number){
     const ms=Math.min(300,Math.max(0,now-start));
     // Integrate exponential decay exactly, independent of display refresh rate.
     const distance=88*(Math.exp(-prev/88)-Math.exp(-ms/88));
     pan(dragCamera(poseRef.current,m.x*distance,m.y*distance,m.height));
     prev=ms;
     if(ms<300)m.frame=requestAnimationFrame(step);
     else stopGlide();
   }
   m.frame=requestAnimationFrame(step);
 }
 function center(p:SkyObject){stopAim();if(standalone)setGround(p.alt>=0 && groundPreference);else if(p.alt<0)setGround(false);move(cameraPose(p.az,p.alt,(GALILEAN_IDS.has(p.id)||outerIds.has(p.id))?Math.min(poseRef.current.fov,.35):Math.min(poseRef.current.fov,50)))}
 function choose(p:SkyObject){setMobilePanel(standalone?"object":null);const named=STAR_BY_ID.get(p.id);const row=named?baseStars.current?.find(r=>Math.abs(r[0]-named.ra)<.00001&&Math.abs(r[1]-named.dec)<.00001&&Math.abs(r[2]-named.mag)<.001):undefined;setPickedStar(row??null);setStarMeta(undefined);setPhotoOpen(false);setSelected(p.id);setQuery("");setTracking(true);center(p)}
 function chooseNgc(row:NgcEntry){activeNgc.current=row;if(time===null)return;const existing=sky?.objects.find(p=>p.aliases?.toUpperCase().split(" · ").includes(row.id.toUpperCase())&&Math.hypot(p.alt-horizontalAngles(catalogueDirection(row.ra,row.dec,horizonBasis(new Date(time),loc))).alt)<.2);if(existing){choose(existing);return}const id="wss-ngc-"+row.id.toLowerCase().replace(/\s+/g,"-"),name=row.id+(row.name?" · "+row.name:"");const position=horizontalAngles(catalogueDirection(row.ra,row.dec,horizonBasis(new Date(time),loc)));setCatalogue(c=>({...c,fixed:[...c.fixed.filter(p=>!p.slug.startsWith("wss-ngc-")),{slug:id,name,category:"deep",href:"",ra:row.ra,dec:row.dec,constellation:"",equipment:"telescope",note:"OpenNGC · pozycja J2000",source:"https://github.com/mattiaverga/OpenNGC",angularSize:row.size?.toString(),magnitude:row.mag??undefined}]}));choose({id,name,kind:"deep",equipment:"telescope",...position,mag:row.mag??undefined,angularSize:row.size?.toString()})}
 function chooseCatalogue(row:StarRow,follow=false){setMobilePanel(standalone?"object":null);if(time===null)return;const p=starObject(row,new Date(time),loc);const named=sky?.objects.find(o=>{const s=STAR_BY_ID.get(o.id);return s&&Math.abs(s.ra-row[0])<.00001&&Math.abs(s.dec-row[1])<.00001&&Math.abs(s.mag-row[2])<.001});setPhotoOpen(false);setStarMeta(undefined);setPickedStar(row);setSelected(named?.id??p.id);setQuery("");setTracking(follow);if(follow)center(named??p)}
 useEffect(()=>{const tycho=parseTychoQuery(query),q=tycho??parseCatalogueQuery(query);if(!q)return;const ctl=new AbortController();
  platform.fetch(assetUrl((tycho?"tycho2/lookup-":"hyg-lookup-")+q.shard+".json"),{signal:ctl.signal}).then(async r=>{if(!r.ok)throw Error();return await r.json() as Record<string,StarRow|null>}).then(data=>{if(!ctl.signal.aborted)setLookupResult({query,row:data[q.key]??null,status:"done"})}).catch(()=>{if(!ctl.signal.aborted)setLookupResult({query,row:null,status:"error"})});return()=>ctl.abort();
 },[query]);
 useEffect(()=>{if(!pickedStar)return;const ctl=new AbortController();const key=starKey(pickedStar);setStarMeta(undefined);
  const shard=Math.min(23,Math.floor(pickedStar[0]/15));
  void platform.fetch(assetUrl("hyg-meta-"+shard+".json"),{signal:ctl.signal}).then(async r=>{if(!r.ok)throw Error();return (await r.json() as Record<string,StarMetadata>)[key]}).catch(()=>undefined).then(async meta=>{
   if(ctl.signal.aborted)return;
   if(meta){setStarMeta(meta);return}
   const r=await platform.fetch(assetUrl("tycho2/meta-"+shard+".json"),{signal:ctl.signal});
   if(!r.ok)return;
   const tyc=(await r.json() as Record<string,string>)[key];
   if(!ctl.signal.aborted&&typeof tyc==="string"&&/^\d{1,4}-\d{1,5}-[1-3]$/.test(tyc))setStarMeta({tyc,estimatedJohnson:true});
  }).catch(()=>{});return()=>ctl.abort();
 },[pickedStar]);
 useEffect(()=>{const now=Date.now();setTime(standalone?now:atLocal(dayInPoland(now),"21:00")??now);if(standalone)setSpeed(1)},[standalone]);
 useEffect(()=>{if(!host.current)return;let disposed=false;const ctl=new AbortController();let sc:ObservatoryEngine;
  try{sc=createObservatoryEngine(host.current,{projected:p=>{if(!disposed)setPoints(p)},photoStatus:loaded=>{if(!disposed)setPhotoReady(loaded)},landStatus:loaded=>{if(!disposed)setLandReady(loaded)},detailStatus:loaded=>{if(!disposed)setDetailReady(loaded)},assetStatus:(loaded,total,done,failed)=>{if(!disposed)setAssets({loaded,total,done,failed})},imageStatus:value=>{if(!disposed)setImageStatus(value)}},platform);scene.current=sc;setReady(true)}catch{setError("WebGL jest niedostępny w tej przeglądarce. Otwórz planer obserwacji WSS.");return}
  catalogueLoader.optical(ctl.signal).then(library=>{if(!disposed){setBaseLibrary(library)}}).catch(()=>{});
  catalogueLoader.base(ctl.signal).then(rows=>{if(!disposed){baseStars.current=rows;sc.setStars(rows);setStarCount(rows.length)}}).catch(()=>{if(!disposed)setStarError(true)});
  setAtlasSettled(true);
  return()=>{disposed=true;ctl.abort();sc.dispose();scene.current=null}
 },[]);
 useEffect(()=>{if(pose.fov<=FAINT_LOAD_FOV)setFaintRequested(true)},[pose.fov]);
 useEffect(()=>{if(!ready||!baseReady||!faintRequested)return;const ctl=new AbortController();let disposed=false;
  const base=baseStars.current;if(!base)return;
  catalogueLoader.supplemental(base,ctl.signal).then(result=>{if(disposed||!scene.current)return;scene.current.setStars(result.rows);if(result.manifest)scene.current.setStarManifest(result.manifest);setStreamCount(result.manifest?.count??0);setStarCount(result.rows.length);setFaintError(result.faintError);setDeepError(result.deepError);setDeepSettled(true)}).catch(()=>{if(!disposed&&!ctl.signal.aborted){setDeepError(true);setDeepSettled(true)}});
  return()=>{disposed=true;ctl.abort()};
 },[ready,baseReady,faintRequested]);
 const clockAnchor=useRef(0);
 useEffect(()=>{
  if(!ready||!sky||time===null)return;
  const objects=pickedObject&&pickedObject.id===selected?[...sky.objects,pickedObject]:sky.objects;
  const follow=(target:typeof chosen,notify:boolean)=>{
   if(!tracking||!target||(ground&&target.alt<0))return;
   const p=cameraPose(target.az,target.alt,poseRef.current.fov);
   poseRef.current=p;if(notify)setPose(p);scene.current?.setPose(p);
  };
  follow(chosen,true);
  scene.current?.setSky(new Date(time),loc,sky.sunAlt,objects,selected,sky.sunAz,sky.discs,sky.satellites);
  if(!standalone||!speed||(!mountActive&&Math.abs(speed)<=1)||!platform.isActive())return;
  const frameSpan=Math.abs(speed)===1?1000:100;
  const end=advanceSimulation(time,frameSpan,speed);
  if(end===time)return;
  const next=planetariumAt(new Date(end),loc,catalogue,!mountActive);
  if(pickedStar&&pickedObject?.id===selected)next.objects.push(starObject(pickedStar,new Date(end),loc,starMeta));
  const animate=between(objects,next.objects);
  const anchor=clockAnchor.current||performance.now();
  let frame=0;
  function paint(now:number){
   if(!platform.isActive()||!sky||time===null)return;
   const t=Math.min(1,Math.max(0,(now-anchor)/frameSpan));
   const date=new Date(time+(end-time)*t);
   const current=animate(t).filter(p=>p.id!=="iss"&&!p.id.startsWith("sat-"));
   current.push(...orbitObjects([...(issOn?issRows:[]),...(starOn?starRows:[])],date.getTime(),loc));
   const sun=current[0];
   if(mountActive&&mountContext.target&&!mountContext.target.movingId&&selected){
    const fixed=current.find(o=>o.id===selected);
    if(fixed)Object.assign(fixed,horizontalAngles(catalogueDirection(mountContext.target.ra*15,mountContext.target.dec,horizonBasis(date,loc))));
   }
   scene.current?.setSky(date,loc,sun.alt,current,selected,sun.az,moveDiscs(sky.discs,next.discs,t),sky.satellites);
   if(tracking)follow(current.find(o=>o.id===selected),false);
   if(t<1)frame=platform.requestFrame(paint);
  }
  frame=platform.requestFrame(paint);
  return ()=>platform.cancelFrame(frame);
 },[ready,sky,time,loc,selected,tracking,chosen,starCount,ground,pickedObject,standalone,speed,platform,catalogue,pickedStar,starMeta,issOn,issRows,starOn,starRows,mountActive]);
 useEffect(()=>{if(ready)scene.current?.setGround(ground)},[ground,ready]);useEffect(()=>{if(ready)scene.current?.setAtmosphere(atmosphere)},[atmosphere,ready]);
 useEffect(()=>{if(ready)scene.current?.setBortle(bortle)},[bortle,ready]);useEffect(()=>{if(ready)scene.current?.setTerrain(terrain)},[terrain,ready]);
 useEffect(()=>{if(ready)scene.current?.setBrightness(brightness)},[brightness,ready]);useEffect(()=>{if(ready)scene.current?.setMilkyWay(milkyWay)},[milkyWay,ready]);
 useEffect(()=>{if(ready)scene.current?.setGrid(grid)},[grid,ready]);useEffect(()=>{if(ready)scene.current?.setFigures(figures)},[figures,ready]);useEffect(()=>{if(ready)scene.current?.setPath(trajectory)},[trajectory,ready]);
 useEffect(()=>{if(!speed)return;
 if(standalone){
   let id=0,last=performance.now();
   const step=Math.abs(speed)===1?1000:100;
   function update(){
     if(!platform.isActive())return;
     const now=performance.now(),elapsed=now-last;
     last=now;clockAnchor.current=now;
     setTime(t=>t===null?null:advanceSimulation(t,elapsed,speed));
     id=window.setTimeout(update,step);
   }
   function resume(active:boolean){
     window.clearTimeout(id);
     if(active){last=performance.now();clockAnchor.current=last;id=window.setTimeout(update,step)}
   }
   resume(platform.isActive());
   const unsubscribe=platform.onActiveChange(resume);
   return ()=>{window.clearTimeout(id);unsubscribe()};
 }
 let frame=0,last:number|null=null;function tick(ts:number){if(!platform.isActive()){last=null;return}if(last===null)last=ts;else if(!standalone||ts-last>=(Math.abs(speed)===1?1000:100)){const elapsed=ts-last;last=ts;setTime(t=>t===null?null:advanceSimulation(t,elapsed,speed))}frame=requestAnimationFrame(tick)}function sync(){cancelAnimationFrame(frame);last=null;if(platform.isActive())frame=requestAnimationFrame(tick)}sync();const remove=platform.onActiveChange(sync);return()=>{cancelAnimationFrame(frame);remove()}},[speed,platform,standalone]);
 useEffect(()=>{const change=()=>setFull(document.fullscreenElement===root.current);document.addEventListener("fullscreenchange",change);return()=>document.removeEventListener("fullscreenchange",change)},[]);
 useEffect(()=>{const h=host.current;if(!h)return;const wheel=(e:WheelEvent)=>{stopGlide();e.preventDefault();const p=zoomCamera(poseRef.current,Math.exp(e.deltaY*.0015));poseRef.current=p;setPose(p);scene.current?.setPose(p)};h.addEventListener("wheel",wheel,{passive:false});return()=>h.removeEventListener("wheel",wheel)},[]);
 useEffect(()=>{if(ready)scene.current?.setImageMode(infrared,opticalDetail)},[ready,infrared,opticalDetail]);
 const catalogueSettled=starError||deepSettled;
 const progress=Math.min(99,Math.round((assets.total?assets.loaded/assets.total:0)*55+(catalogueSettled?30:starCount?12:0)+(atlasSettled?10:0)+(time!==null?5:0)));
 useEffect(()=>{const timer=window.setTimeout(()=>setLoadSlow(true),30000);return()=>window.clearTimeout(timer)},[]);
 useEffect(()=>{if(revealed||!ready||!assets.done||!catalogueSettled||!atlasSettled||time===null||starError||frameError)return;let first=0,second=0,cancelled=false;const cancel=()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);first=second=0};const start=()=>{cancel();if(cancelled||document.hidden)return;first=requestAnimationFrame(()=>{first=0;try{const engine=scene.current;if(!engine||document.hidden||!engine.engineStats().active)return;if(!engine.prepareFirstFrame()){setFrameError(true);return}second=requestAnimationFrame(()=>{second=0;if(!cancelled&&!document.hidden)setRevealed(true)})}catch{if(!cancelled)setFrameError(true)}})};document.addEventListener("visibilitychange",start);window.addEventListener("pageshow",start);start();return()=>{cancelled=true;cancel();document.removeEventListener("visibilitychange",start);window.removeEventListener("pageshow",start)}},[ready,assets.done,catalogueSettled,atlasSettled,time,starError,frameError,revealed]);
 function down(e:PointerEvent<HTMLDivElement>){
   if(e.pointerType==="mouse"&&e.button!==0)return;
   stopAim();stopGlide();
   motion.current.height=Math.max(1,e.currentTarget.clientHeight);
   motion.current.time=e.timeStamp;
   e.currentTarget.setPointerCapture(e.pointerId);
   if(!pointers.current.size)tap.current={id:e.pointerId,x:e.clientX,y:e.clientY,cancelled:false};
   else if(tap.current)tap.current.cancelled=true;
   pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   setTracking(false);
 }
 function drag(e:PointerEvent<HTMLDivElement>){
   const active=pointers.current,last=active.get(e.pointerId);
   if(!last)return;
   const x=e.clientX,y=e.clientY,m=motion.current;
   if(tap.current&&Math.hypot(x-tap.current.x,y-tap.current.y)>6)tap.current.cancelled=true;
   if(active.size===2){
     const other=Array.from(active.values()).find(v=>v!==last)!;
     const before=Math.hypot(last.x-other.x,last.y-other.y),after=Math.hypot(x-other.x,y-other.y);
     if(before>5&&after>5)pan(zoomCamera(poseRef.current,before/after));
   }else if(active.size===1){
     const gain=e.pointerType==="touch"?1.5:1;
     const dx=(x-last.x)*gain,dy=(y-last.y)*gain,dt=e.timeStamp-m.time;
     if(m.time&&dt>0&&dt<80){
       const w=1-Math.exp(-dt/32);
       m.x+=(dx/dt-m.x)*w;m.y+=(dy/dt-m.y)*w;
     }else if(dt>=80){m.x=m.y=0}
     m.time=e.timeStamp;
     pan(dragCamera(poseRef.current,dx,dy,m.height));
   }
   last.x=x;last.y=y;
 }
 function end(e:PointerEvent<HTMLDivElement>){
   const t=tap.current,m=motion.current;
   if(!pointers.current.delete(e.pointerId))return;
   if(pointers.current.size)tap.current=null;
   const speed=Math.hypot(m.x,m.y);
   if(!pointers.current.size&&e.type==="pointerup"&&e.pointerType==="touch"&&
      t?.cancelled&&speed>.23&&e.timeStamp-m.time<55&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
     const scale=Math.min(1,Math.min(2.1,m.height/330)/speed)*(1-.23/speed);
     m.x*=scale;m.y*=scale;glide();
   }else stopGlide();
   if(t?.id!==e.pointerId)return;
   tap.current=null;
  if(e.type!=="pointerup"||t.cancelled||!host.current||Math.hypot(e.clientX-t.x,e.clientY-t.y)>6)return;
  const r=host.current.getBoundingClientRect(),row=scene.current?.pickStar(e.clientX-r.left,e.clientY-r.top,e.pointerType==="touch"?20:12);
  if(row)chooseCatalogue(row,true)
 }
 function setLocal(d:string,c:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d<"1900-01-01"||d>"2100-12-31")return;const t=atLocal(d,c);if(t===null){setDateError("Ta godzina nie istnieje w czasie polskim (zmiana czasu).");return}setInstant(t)}
 const changeTime=(delta:number)=>{setSpeed(0);setTime(t=>t===null?null:advanceSimulation(t,Math.abs(delta)*60000,Math.sign(delta)))};
 function setInstant(t:number){if(!Number.isFinite(t))return;setSpeed(0);setDateError("");setTime(Math.max(MIN_SIM_TIME,Math.min(MAX_SIM_TIME,t)))}
 async function fullscreen(){if(standalone)return;try{if(document.fullscreenElement)await document.exitFullscreen();else await root.current?.requestFullscreen()}catch{setHelp(true)}}
 return <main ref={root} className={s.app} data-night={night} onClickCapture={e=>{if(haptic&&e.target instanceof Element&&e.target.closest("button"))navigator.vibrate?.(9)}} data-standalone={standalone} data-desktop={desktop&&standalone} data-ready={revealed} data-search-open={!!query.trim()} data-clean={cleanView} data-mobile-panel={mobilePanel??"none"} data-photo-open={photoOpen} aria-label="Planetarium WSS 3D" aria-busy={!revealed} onDragStart={e=>e.preventDefault()}>
 {!revealed&&<section className={s.startup} aria-label="Uruchamianie obserwatorium">{standalone&&<img className={s.launchSky} src={assetUrl("optical/m31/512.webp")} alt=""/>}
 <div className={s.startupContent}><div className={s.startupMark} role="img" aria-label="Web Space Station"><WssLogoWordmark height={112}/></div><h1>{standalone?"Observatory":"Obserwatorium"}</h1><p>{error||frameError?"Nie udało się uruchomić widoku nieba.":starError?"Nie udało się pobrać katalogu gwiazd.":!catalogueSettled?"Wczytywanie katalogu gwiazd":!assets.done?"Przygotowywanie tekstur i panoramy":!atlasSettled?"Łączenie z Atlasem kosmosu":"Przygotowywanie widoku nieba"}</p><div className={s.startupProgress} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Postęp ładowania"><i style={{width:progress+"%"}}/></div><div className={s.startupMetrics}><span>{starCount.toLocaleString("pl-PL")} GWIAZD</span><span>{progress}%</span></div>{(assets.failed>0||faintError||deepError||catalogueError)&&<small>Nie wszystkie zasoby są dostępne. Wyświetlimy dostępny widok.</small>}{(loadSlow||error||frameError||starError)&&<div className={s.startupActions}><button type="button" onClick={()=>window.location.reload()}>Spróbuj ponownie</button>{ready&&!frameError&&!error&&<button type="button" onClick={()=>{try{if(scene.current?.engineStats().active){if(scene.current.prepareFirstFrame())setRevealed(true);else setFrameError(true)}}catch{setFrameError(true)}}}>Otwórz z dostępnymi zasobami</button>}<Link href="/">Wróć do WSS</Link></div>}</div><div className={s.startupBottom}>{standalone&&<>M31 · Galaktyka Andromedy<br/><a href="https://esahubble.org/images/heic1502b/">NASA, ESA, Digitized Sky Survey 2 (Acknowledgement: Davide De Martin)</a> · CC BY 4.0 · kadr</>}</div></section>}
 <div className={s.instrument} inert={!revealed}>
 {notice&&<div role="status" className={s.syncToast}>{notice}</div>}
 {offer&&<section className={s.syncOffer} role="dialog" aria-label="Aktualizacja katalogu">
   <strong>Nowa wersja katalogu nieba</strong>
   <p>{offerDetails.photos>0?"Nowe kadry: "+offerDetails.photos+". ":""}Pobrać zmiany w katalogu{offerDetails.bytes?" ("+Math.ceil(offerDetails.bytes/1024)+" KiB, pierwsza strona)":""}? Pełne zdjęcia pobierzesz dopiero przy zbliżeniu.</p>
   <small>{networkMode()==="wifi"?"Tylko Wi-Fi":"Wi-Fi i dane komórkowe"}</small>
   <div><button type="button" onClick={()=>{void deferCatalogue(offer).catch(()=>{});setOffer("");report("Aktualizacja odłożona")}}>Później</button>
   <button type="button" onClick={()=>{approved.current=offer;setOffer("");request(x=>x+1);setNotice("Pobieranie katalogu…")}}>Pobierz</button></div>
 </section>}
 <div ref={host} className={s.canvas} tabIndex={0} role="application" aria-label="Niebo 3D. Przeciągnij, użyj strzałek, plusa lub minusa." onPointerDown={e=>{if(mobilePanel==="object")openSky();down(e)}} onPointerMove={drag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={e=>{const p=poseRef.current;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","-","="].includes(e.key)){e.preventDefault();setTracking(false);move(e.key==="+"||e.key==="="?zoomCamera(p,.8):e.key==="-"?zoomCamera(p,1.25):cameraPose(p.az+(e.key==="ArrowLeft"?-5:e.key==="ArrowRight"?5:0),p.alt+(e.key==="ArrowUp"?5:e.key==="ArrowDown"?-5:0),p.fov))}}}/>
 {pose.fov<8&&points.some(p=>p.id==="slonce")&&<SolarMonitor scene={scene} current={time!==null&&Math.abs(time-Date.now())<900000} />}
 <div className={s.labels}>{points.filter(p=>p.kind!=="star"||p.selected||!atmosphere||(sky?.sunAlt??-24)<-6).map(p=>p.kind==="telescope"?<div className={s.telescopeMarker} key={p.id} data-mount-mode={p.name} style={{left:p.x,top:p.y}} aria-label={"Celownik teleskopu"}><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15" fill="none" stroke="currentColor"/><circle cx="24" cy="24" r="5" fill="none" stroke="currentColor"/><path d="M2 24h12m20 0h12M24 2v12m0 20v12" fill="none" stroke="currentColor"/></svg><span>{p.name==="demo"?"SYMULATOR":mount&&estimating(mount)?"MONTAŻ · ESTYMACJA":"MONTAŻ"}</span></div>:p.kind==="compass"?<span key={p.id} className={s.cardinal} style={{left:p.x,top:p.y}}>{p.name}</span>:p.kind==="constellation"?<span key={p.id} className={s.constellationLabel} style={{left:p.x,top:p.y}}>{p.name}</span>:<button key={p.id} type="button" className={s.object} data-kind={p.kind} data-object={p.id} data-selected={p.selected} data-below={p.below} data-satellite={p.satellite} data-disc={(p.diameter??0)/pose.fov*(host.current?.clientHeight??600)>5} data-name={p.kind!=="star"||starNames||p.selected||(p.mag??9)<.6} style={{left:p.x,top:p.y}} onClick={()=>{const obj=sky?.objects.find(x=>x.id===p.id);if(obj)choose(obj);else if(pickedObject?.id===p.id&&pickedStar)chooseCatalogue(pickedStar,true)}} aria-label={p.name}>{p.id==="iss"?<StationIcon/>:p.id==="sgr"&&pose.fov<=.05?<div className={s.radioInset} style={{width:Math.min(340,Math.min(host.current?.clientWidth??360,host.current?.clientHeight??600)*.003/pose.fov)}}><img src="/sky-photos/sgr.webp" alt=""/><small>SGR A* · EHT · POWIĘKSZENIE RADIOWE</small></div>:<i/>}
 {!(p.id==="sgr"&&pose.fov<=.05)&&<span style={p.diameter&&p.diameter/pose.fov*(host.current?.clientHeight??600)>30?{top:"calc(50% + "+(p.diameter/pose.fov*(host.current?.clientHeight??600)*.5+8)+"px)",left:"50%",transform:"translateX(-50%)"}:undefined}>{p.name}</span>}</button>)}</div>
 <header className={s.header}><div className={s.brand}><Link href="/" aria-label="Web Space Station, wróć do portalu" title="Wróć do portalu"><WssLogoWordmark height={44}/></Link><div><strong>{standalone?"Observatory":"Obserwatorium"}</strong></div></div><div className={s.search}><Search size={18}/><input aria-label="Znajdź obiekt" value={query} onChange={e=>{setLookupResult(null);setQuery(e.target.value)}} onKeyDown={e=>{if(e.key==="Escape")setQuery("");if(e.key==="Enter"){if(lookup)chooseCatalogue(lookup,true);else if(matches.length)choose(matches[0]);else if(ngcMatches.length)chooseNgc(ngcMatches[0]);else if(projection){e.preventDefault();e.stopPropagation();if(!e.repeat)void projection(query,flyToField)}}}} placeholder="Obiekt, HIP, HD, HYG…"/>{standalone&&mobilePanel==="search"&&!query.trim()&&<div className={s.results}><div className={s.shelves}>
   <button type="button" aria-pressed={shelf==="discover"} onClick={()=>setShelf("discover")}>Odkrywaj</button>
   <button type="button" aria-pressed={shelf==="favorites"} onClick={()=>setShelf("favorites")}>Ulubione</button>
   <button type="button" aria-pressed={shelf==="recent"} onClick={()=>setShelf("recent")}>Ostatnie</button>
 </div>
 {!saved&&<p role="status">Brak miejsca na zapis. Zmiany będą dostępne do zamknięcia aplikacji.</p>}
 {shelf!=="discover" ? <>
   {(shelf==="favorites"?favorites:recent).map(item=>{
     const position=sky?.objects.find(o=>o.id===item.id);
     return <button type="button" key={item.id} onClick={()=>revisit(item)}>
       <strong>{item.name}</strong>
       {position&&<small>{position.alt>=0?"Nad horyzontem":"Pod horyzontem"} · {angle(position.alt)}</small>}
     </button>
   })}
   {shelf==="favorites"&&!favorites.length&&<p>Otwórz kartę obiektu i dotknij zakładki, aby go tu zapisać.</p>}
   {shelf==="recent"&&(recent.length?<button type="button" onClick={()=>setRecent([])}>Wyczyść historię</button>:<p>Tu pojawią się ostatnio oglądane obiekty.</p>)}
 </> : <><p className={s.searchSuggestionTitle}>Na zdjęciach · {searchFrames.length}</p>
 <div className={s.photoStrip}>
   {searchFrames.map(({fieldId,obj,title,label})=><button key={obj.id} type="button" onClick={()=>choose(obj)} aria-label={title}>
     <SkyPreview lazy src={fieldId?preview(fieldId):photos[obj.id].url}/>
     <span>{fieldId?label:title}</span>
   </button>)}
 </div>
 <p className={s.searchSuggestionTitle}>Popularne obiekty</p>{(sky?.objects??[]).filter(o=>[31,42,45,13,57].includes(o.messier??0)||["ksiezyc","jowisz","saturn","mars"].includes(o.id)).slice(0,9).map(o=><button type="button" key={o.id} onClick={()=>choose(o)}><strong>{o.name}</strong><small>{o.alt>=0?"Nad horyzontem":"Pod horyzontem"} · {angle(o.alt)}</small></button>)}<p>Wpisz nazwę, numer Messiera, NGC, IC, HIP, HD lub HYG.</p></>}</div>}{query.trim()&&<div className={s.results}>{lookup&&lookupObject&&<button type="button" onClick={()=>chooseCatalogue(lookup,true)}><strong>{query.toUpperCase()}</strong><small>{angle(lookupObject.alt)} · {lookupObject.alt>=0?"nad":"pod"} horyzontem · {lookup[2].toFixed(2)} mag</small></button>}{ngcMatches.map(r=><button type="button" key={r.id} onClick={()=>chooseNgc(r)}><strong>{r.id} {r.name}</strong><small>OpenNGC · {r.mag!=null?r.mag.toFixed(1)+" mag":"jasność niepodana"}</small></button>)}{matches.length?matches.map(p=><button type="button" key={p.id} onClick={()=>choose(p)}><strong>{p.id==="iss"?<StationIcon/>:photos[p.id]?<img className={s.resultPortrait} src={photos[p.id].url} alt=""/>:null}{p.name}</strong><small>{angle(p.alt)} · {p.alt>=0?"nad":"pod"} horyzontem</small></button>):!lookup&&!ngcMatches.length&&<p>{wantsNgc?ngcError?"Katalog NGC/IC niedostępny.":ngcRows===null?"Wczytywanie katalogu NGC/IC…":"Brak tego obiektu.":(parseTychoQuery(query)||parseCatalogueQuery(query))?lookupStatus==="pending"?"Szukam identyfikatora katalogowego…":lookupStatus==="error"?"Katalog identyfikatorów chwilowo niedostępny.":"Brak tego identyfikatora w katalogu widocznych gwiazd.":"Brak obiektu w katalogu. Spróbuj np. HIP 32349."}</p>}</div>}</div>{standalone?<button className={s.icon} type="button" onClick={toggleClean} aria-label="Czysty widok"><EyeOff size={20}/></button>:<button className={s.icon} type="button" onClick={()=>{setHelp(v=>!v);setAppearance(false)}} aria-label="Pomoc i źródła"><Info size={20}/></button>}</header>
 <div className={s.status}><span className={s.dot}/>{standalone?<button type="button" className={s.statusPlace} onClick={()=>openSettings("location")}>{manual?.name??(gpsLoc?"GPS":city)}<ChevronDown size={11}/></button>:manual?.name??(gpsLoc?"GPS":city)} · {time===null?"Ładowanie":localClockSeconds(time)} <span> / {sky&&sky.sunAlt>=0?"Dzień":sky&&sky.sunAlt>-18?"Zmierzch":"Noc"}</span></div>
 {!standalone&&<aside className={s.tools}><button type="button" className={s.icon} onClick={toggleClean} aria-label="Ukryj interfejs" title="Czysty widok"><EyeOff/></button><button type="button" className={s.icon} aria-pressed={infrared} title={infrared?"Wróć do naturalnego nieba":"Włącz podczerwień"} aria-label={infrared?"Wyłącz podczerwień":"Włącz podczerwień"} onClick={()=>setInfrared(v=>!v)}>IR</button><button type="button" className={s.icon} onClick={()=>move(zoomCamera(poseRef.current,.8))} aria-label="Przybliż"><Plus/></button><button type="button" className={s.icon} onClick={()=>move(zoomCamera(poseRef.current,1.25))} aria-label="Oddal"><Minus/></button><button type="button" className={s.icon} aria-pressed={grid} onClick={()=>setGrid(v=>!v)} aria-label="Siatka wysokości"><Grid3X3/></button><button type="button" className={s.icon} aria-pressed={ground} onClick={()=>changeGround(!ground)} aria-label={ground?"Ukryj grunt":"Pokaż grunt"} title={ground?"Ukryj grunt":"Pokaż grunt"}><Mountain/></button><button type="button" className={s.icon} aria-pressed={figures} onClick={()=>setFigures(v=>!v)} aria-label="Linie gwiazdozbiorów" title="Linie gwiazdozbiorów"><Network/></button><button type="button" className={s.icon} aria-expanded={appearance} onClick={()=>{setAppearance(v=>!v);setHelp(false)}} aria-label="Jasność i wygląd nieba" title="Jasność nieba"><Sun/></button><button type="button" className={s.icon} onClick={()=>{setTracking(false);move(initialPose)}} aria-label="Widok południowy"><Compass/></button>{!standalone&&<button type="button" className={s.icon} onClick={fullscreen} aria-label={full?"Wyjdź z pełnego ekranu":"Pełny ekran"}>{full?<Minimize/>:<Maximize/>}</button>}</aside>}
 {standalone&&mobilePanel===null&&!help&&<div className={s.nativeQuick}>
 {chosen&&<button type="button" aria-label="Karta obiektu" onClick={()=>togglePanel("object")}>ⓘ</button>}<button type="button" aria-label="Moje ulubione" onClick={()=>{setShelf("favorites");togglePanel("search")}}>★</button><button type="button" onClick={()=>move(zoomCamera(poseRef.current,.8))} aria-label="Przybliż"><Plus size={20}/></button><button type="button" onClick={()=>move(zoomCamera(poseRef.current,1.25))} aria-label="Oddal"><Minus size={20}/></button><button type="button" onClick={()=>{stopAim();setTracking(false);move(initialPose)}} aria-label="Przywróć widok południowy">S</button>
 <button type="button" aria-label="Linie gwiazdozbiorów" title="Linie gwiazdozbiorów" aria-pressed={figures} onClick={()=>setFigures(v=>!v)}>
   <svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
     <path d="M3 16 8 6l7 6 6-7M15 12l3 7" stroke="currentColor" strokeWidth="1.35" fill="none"/>
     <circle cx="3" cy="16" r="1.7"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="1.8"/><circle cx="21" cy="5" r="1.5"/><circle cx="18" cy="19" r="1.5"/>
   </svg>
 </button>
 <button type="button" aria-label="Atmosfera" title={atmosphere?"Wyłącz atmosferę":"Włącz atmosferę"} aria-pressed={atmosphere} onClick={()=>setAtmosphere(v=>!v)}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2 19Q12 11 22 19M2 14Q12 5 22 14M5 7Q12 2 19 7"/></svg></button>
 <button type="button" aria-label="Horyzont i grunt" title="Horyzont i grunt" aria-pressed={ground} onClick={()=>changeGround(!ground)}><Mountain size={21}/></button>
 <button type="button" aria-pressed={infrared} onClick={()=>setInfrared(v=>!v)} aria-label={infrared?"Wyłącz podczerwień":"Włącz podczerwień"}>IR</button></div>}
 {!standalone&&!ground&&<div className={s.groundNotice}>Grunt ukryty · widok symulacyjny <button type="button" onClick={()=>changeGround(true)}>Przywróć grunt</button></div>}
 <div className={s.imageMode}><span>{imageStatus==="2mass:ready"?"PODCZERWIEŃ · 2MASS":imageStatus.startsWith("local:")?"NIEBO · FOTOGRAFIE WSS":imageStatus.endsWith(":fallback")?"NIEBO · OCZEKIWANIE NA KAFELKI":"NIEBO NATURALNE"}</span>{infrared?<button type="button" onClick={()=>setInfrared(false)}>Wyłącz IR ×</button>:<button type="button" aria-pressed={opticalDetail} onClick={()=>setOpticalDetail(v=>!v)}>{opticalDetail?"Detal optyczny: auto":"Detal optyczny: wył."}</button>}<small>{infrared?"Archiwalne dane 2MASS / IPAC / NASA / NSF":imageStatus.startsWith("local:")?<>Fotografie archiwalne, barwy kompozytowe · {imageStatus.includes("@approximate")?"Pozycja kadru przybliżona":imageStatus.includes("@avm")?"WCS z metadanych AVM":"WCS z plate solving"} · {opticalFields.filter(f=>imageStatus.slice(6).split(",").some(t=>t.split("@")[0]===f.id)).map(f=><a key={f.id} href={f.source} target="_blank" rel="noreferrer">{f.name}: {f.credit} · </a>)}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></>:opticalDetail?"Lokalne fotografie: "+opticalFields.length+" pól · auto przy zbliżeniu":"Symulacja gwiazd katalogowych"} · <a href={assetUrl("CREDITS.txt")} target="_blank" rel="noreferrer">Źródła</a></small></div>
 {standalone&&!cleanView&&!mobilePanel&&!help&&<>
   <div className={s.scale} aria-hidden="true">
     {Array.from({length:19},(_,i)=>{
       const mark=(Math.floor(pose.az/5)+i-9)*5;
       const degree=(mark+360)%360;
       return <i key={mark} style={{left:(50+(mark-pose.az)*1.25)+"%"}} data-major={degree%15===0}>
         {degree%15===0?(degree%45===0?directions[degree/45]:degree):""}</i>
     })}
   </div>
   {(aiming||aimNote)&&<div className={s.aim}>
     <span role="status">{aimNote||(bias?"Kompas · korekta "+bias.toFixed(1)+"°":"Kompas aktywny")}</span>
     {aiming&&chosen&&<button type="button" onClick={()=>{
       if(lastAz.current!==null)setBias(((chosen.az-lastAz.current+540)%360+360)%360-180)
     }}>Celuję w {chosen.name} · skalibruj</button>}
     {aiming&&bias!==0&&<button type="button" onClick={()=>setBias(0)}>Cofnij korektę</button>}
     {!aiming&&<button type="button" onClick={stopAim}>Zamknij</button>}
   </div>}
   {aiming&&<div className={s.reticle} aria-hidden="true"/>}
 </>}
 {standalone&&!cleanView&&!mobilePanel&&!help&&<div className={s.bearing}>
   <b>{directions[Math.round(pose.az/45)%8]} {Math.round(pose.az)%360}°</b>
   <span>Wys. {angle(pose.alt)}</span>
   <span>Pole {fieldAngle(pose.fov)}</span>

 </div>}
 <div className={s.orientation}><Crosshair size={15}/> {directions[Math.round(pose.az/45)%8]} {Math.round(pose.az)}° / {Math.round(pose.alt)}° <span>· FOV {fieldAngle(pose.fov)}</span></div>
 {chosen&&<section key={chosen.id} className={s.detail} aria-label="Informacje o obiekcie"><div><span>{orbital?"SATELITA":chosen.kind==="solar"?"UKŁAD SŁONECZNY":chosen.kind==="star"?"GWIAZDA":"GŁĘBOKI KOSMOS"}</span><button type="button" onClick={()=>{setSelected(null);setPickedStar(null);setTracking(false);setMobilePanel(null)}} aria-label="Zamknij informacje"><X size={21}/></button><button type="button" className={s.mobileDismiss} onClick={()=>setMobilePanel(null)} aria-label="Zwiń informacje bez odznaczania">Zwiń</button></div> <h2>{chosen.id==="iss"&&<StationIcon/>}{chosen.name}</h2><p className={s.altitude}>{chosen.alt>=0?"Nad horyzontem":"Pod horyzontem"} · {angle(chosen.alt)} · {directions[Math.round(chosen.az/45)%8]}</p>{standalone&&<div className={s.objectQuick}><button type="button" onClick={openTelescope}><Telescope size={19}/><span>Teleskop</span></button><button type="button" onClick={()=>{center(chosen);setTracking(true);openSky()}}><Crosshair size={19}/><span>Wycentruj</span></button>{(chosen.kind==="deep"||disc)&&<button type="button" onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,disc?Math.max(MIN_FOV,disc.diameter*(chosen.id==="saturn"?6:2.5)*Math.max(1,(host.current?.clientHeight??1)/(host.current?.clientWidth||1))):chosen.id==="sgr"?.005:objectFov(chosen.angularSize)));openSky()}}><ZoomIn size={19}/><span>Zbliż</span></button>}{!orbital&&<button type="button" aria-pressed={pathOn} onClick={()=>{setPathOn(v=>!v);openSky()}}><Route size={19}/><span>{pathOn?"Ukryj trasę":"Pokaż trasę"}</span></button>}{selectedPhoto&&<button type="button" onClick={()=>setPhotoOpen(true)}><Eye size={19}/><span>Zdjęcie</span></button>}</div>}
 <div className={s.navActions}>
 <a href={origin()+(chosen.href?.startsWith("/atlas/")?chosen.href:"/atlas")} target="_blank" rel="noreferrer">Przejdź do Atlasu <ArrowUpRight size={17}/></a>
 {standalone&&<div className={s.targetTools}>
   <button type="button" aria-pressed={tracking} onClick={()=>{if(!tracking)center(chosen);setTracking(!tracking)}}><Crosshair size={18}/>{tracking?"Przestań śledzić":"Śledź"}</button>
   <button type="button" onClick={toggleFavorite} aria-pressed={favorite} aria-label={favorite?"Usuń z ulubionych":"Dodaj do ulubionych"}>
     <Bookmark size={18} fill={favorite?"currentColor":"none"}/>{favorite?"W ulubionych":"Zapisz"}
   </button>
   {localField&&<button type="button" onClick={()=>setPhotoOpen(true)} aria-label="Powiększ fotografię">
     <SkyPreview src={preview(localField.id)}/>
   </button>}
 </div>}
</div>
 {photos[chosen.id]&&<PhotoPlate id={chosen.id}/>}
 {fieldNote(chosen,starMeta)&&<p className={s.fieldNote}>{fieldNote(chosen,starMeta)}</p>}
 <dl><div><dt>Wysokość</dt><dd>{angle(chosen.alt)}</dd></div><div><dt>Azymut</dt><dd>{angle(chosen.az)}</dd></div>{chosen.mag!==undefined&&<div><dt>Magnitudo</dt><dd>{chosen.mag.toFixed(2)}</dd></div>}{eqInfo&&<><div><dt>RA ({eqInfo.epoch})</dt><dd>{eqInfo.ra.toFixed(4)} h</dd></div><div><dt>Deklinacja ({eqInfo.epoch})</dt><dd>{angle(eqInfo.dec)}</dd></div>{eqInfo.distanceAu!==undefined&&<div><dt>Odległość od obserwatora</dt><dd>{chosen.id==="ksiezyc"?Math.round(eqInfo.distanceAu*149597870.7).toLocaleString("pl-PL")+" km":eqInfo.distanceAu.toFixed(3)+" au"}</dd></div>}</>}{pickedStar&&<>{pickedStar[3]!==null&&<div><dt>Indeks B−V</dt><dd>{pickedStar[3].toFixed(2)}</dd></div>}{starMeta?.tyc&&<div><dt>TYC</dt><dd>{starMeta.tyc}</dd></div>}{starMeta?.hyg&&<div><dt>HYG</dt><dd>{starMeta.hyg}</dd></div>}{starMeta?.spectrum&&<div><dt>Typ widmowy</dt><dd>{starMeta.spectrum}</dd></div>}{starMeta?.distance!==undefined&&<div><dt>Odległość</dt><dd>{(starMeta.distance*3.26156).toFixed(1)} l.św.</dd></div>}</>}{disc&&<div><dt>Średnica</dt><dd>{disc.diameter<1/60?(disc.diameter*3600).toFixed(2)+"″":(disc.diameter*60).toFixed(2)+"′"}</dd></div>}</dl>{pickedStar&&<p>{starMeta?[starMeta.hip?"HIP "+starMeta.hip:"",starMeta.hd?"HD "+starMeta.hd:"",starMeta.hr?"HR "+starMeta.hr:"",starMeta.bayer,starMeta.flam,starMeta.con].filter(Boolean).join(" · "):"HYG v41 · pozycja i jasność katalogowa; dodatkowy identyfikator niedostępny."}</p>}{chosen.constellation&&<p>Gwiazdozbiór: {chosen.constellation}</p>}{events.state!=="unavailable"&&<div className={s.riseSet}><strong>Widoczność w ciągu doby</strong><span>Wschód: {events.rise!==undefined?localClock(events.rise)+(dayInPoland(events.rise)!==day?" (+1 dzień)":""):"Brak"}</span><span>Zachód: {events.set!==undefined?localClock(events.set)+(dayInPoland(events.set)!==day?" (+1 dzień)":""):"Brak"}</span><small>{events.state==="above"?"Całą dobę nad horyzontem.":events.state==="below"?"Całą dobę pod horyzontem.":"Przybliżone przejścia przez 0°; bez lokalnych przeszkód."}</small></div>}{chosen.messier&&<p>{chosen.aliases} {chosen.mag!==undefined?" · "+chosen.mag.toFixed(1)+" mag":""}{chosen.angularSize?" · "+chosen.angularSize+"′":""}</p>}{!standalone&&chosen.kind==="deep"&&<button type="button" className={s.photoButton} onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,objectFov(chosen.angularSize)));setMobilePanel(null)}}>Zbliż w planetarium</button>}{!standalone&&selectedPhoto&&<button type="button" className={s.photoButton} onClick={()=>setPhotoOpen(true)}>Zobacz zdjęcie teleskopowe</button>}{disc&&<p>Oświetlenie tarczy: {(disc.phase*100).toLocaleString("pl-PL",{maximumFractionDigits:3})}%</p>}<div className={s.actions}>{!standalone&&<><button type="button" onClick={()=>{center(chosen);setTracking(true);setMobilePanel(null)}}><Crosshair size={15}/> Wycentruj</button><button type="button" aria-pressed={pathOn} onClick={()=>setPathOn(v=>!v)}><Route size={15}/> {pathOn?"Ukryj trasę":"Pokaż trasę"}</button></>}{!standalone&&disc&&<button type="button" onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,Math.max(MIN_FOV,disc.diameter*(chosen.id==="saturn"?6:2.5)*Math.max(1,(host.current?.clientHeight??1)/(host.current?.clientWidth||1)))))}}>Zbliż tarczę</button>}</div>{satellite&&<p>{satellite.occulted?"Aktualnie za tarczą Jowisza (model przybliżony).":"Księżyc galileuszowy Jowisza."}</p>}{chosen.id==="jowisz"&&<button className={s.moonsView} type="button" onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,1.2))}}>Zobacz księżyce Jowisza</button>}{!orbital&&pathOn&&<small>Tor od południa do następnego południa{ground?", tylko nad horyzontem":", również pod horyzontem"}.</small>}</section>}
 {photoOpen&&selectedPhoto&&chosen&&<section className={s.photoOverlay} role="dialog" aria-label="Fotografia astronomiczna"><div><header><div><small>FOTOGRAFIA ASTRONOMICZNA</small><h2>{chosen.name}</h2></div><button type="button" onClick={()=>setPhotoOpen(false)} aria-label="Zamknij fotografię">×</button></header><a href={selectedPhoto.source} target="_blank" rel="noreferrer">{localField?<LargePhoto key={localField.id} id={localField.id} preview={selectedPhoto.url} name={chosen.name}/>:<img src={selectedPhoto.url} alt={chosen.name} referrerPolicy="no-referrer"/>}</a><p>{selectedPhoto.note} Długa ekspozycja odsłania szczegóły niewidoczne gołym okiem.</p><p><a href={selectedPhoto.source} target="_blank" rel="noreferrer">{selectedPhoto.credit}</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p><button className={s.photoButton} onClick={()=>setPhotoOpen(false)}>Powrót do obserwacji</button></div></section>}
 {appearance&&<section className={s.appearance} aria-label="Wygląd nieba"><div><h2>Wygląd nieba</h2><button type="button" onClick={()=>setAppearance(false)} aria-label="Zamknij ustawienia wyglądu">×</button></div><label htmlFor="sky-brightness">Jasność wizualna <strong>{Math.round(brightness*100)}%</strong></label><input id="sky-brightness" type="range" min=".7" max="2" step=".05" value={brightness} onChange={e=>setBrightness(clampBrightness(Number(e.target.value)))}/><div className={s.exposurePresets}>{[{label:"Ciemne",v:.8},{label:"Czytelne",v:DEFAULT_BRIGHTNESS},{label:"Jasne",v:1.85}].map(p=><button type="button" key={p.label} aria-pressed={Math.abs(p.v-brightness)<.01} onClick={()=>setBrightness(p.v)}>{p.label}</button>)}</div><label htmlFor="sky-bortle">Zanieczyszczenie światłem <strong>{bortle}/9</strong></label><input id="sky-bortle" type="range" min="1" max="9" step="1" value={bortle} onChange={e=>setBortle(clampBortle(Number(e.target.value)))}/><div className={s.exposurePresets}>{[{label:"Ciemne niebo",v:1},{label:"Wieś",v:4},{label:"Miasto",v:8}].map(p=><button type="button" key={p.v} aria-pressed={bortle===p.v} onClick={()=>setBortle(p.v)}>{p.label}</button>)}</div><label>Krajobraz <select aria-label="Krajobraz" value={terrain} onChange={e=>setTerrain(e.target.value==="flat"?"flat":"natural")}><option value="natural">Fotograficzny (Tatry)</option><option value="flat">Płaski horyzont</option></select></label><label className={s.milkyToggle}><input type="checkbox" checked={milkyWay} onChange={e=>setMilkyWay(e.target.checked)}/> Pas Drogi Mlecznej</label><label className={s.milkyToggle}><input type="checkbox" checked={ground} onChange={e=>setGround(e.target.checked)}/> Widoczny grunt</label><label className={s.milkyToggle}><input type="checkbox" checked={atmosphere} onChange={e=>setAtmosphere(e.target.checked)}/> Atmosfera i światło dzienne</label><p>Księżyc i zmierzch rozjaśniają niebo automatycznie. Skala Bortle jest przybliżonym ustawieniem wizualnym, nie pomiarem dla miasta. {landReady?"Krajobraz: Stara Lesna / Ľubomír Hambálek, panorama z przezroczystym horyzontem, nie zdjęcie wybranego miasta.":"Krajobraz: tekstura zastępcza (panorama niedostępna)."} Jasność ekranu nie jest prognozą widoczności. {detailReady?"Droga Mleczna: mapa NASA SVS / Gaia DR2 (do 8K) lub fotograficzne tło zastępcze ESO.":photoReady?"Droga Mleczna: starsza, rozmyta panorama zastępcza ESO.":"Tło zastępcze: ilustracyjny pas Galaktyki."}</p></section>}
 {help&&<section className={s.help}><button type="button" onClick={()=>setHelp(false)} aria-label="Zamknij pomoc">×</button><h2>Jak obserwować?</h2><button className={s.namesToggle} type="button" aria-expanded={nearbyNgc} onClick={()=>setNearbyNgc(v=>!v)}>Obiekty NGC/IC w kierunku obserwacji</button>{nearbyNgc&&<div>{ngcError?<p>Katalog niedostępny.</p>:!nearbyObjects?<p>Wczytywanie katalogu…</p>:<><p>{nearbyObjects.total} obiektów w przybliżonym stożku widzenia. Najbliższe środka:</p>{nearbyObjects.matches.map(({object:r,distanceDeg})=><button className={s.namesToggle} type="button" key={r.id} onClick={()=>{chooseNgc(r);setHelp(false)}}>{r.id} {r.name} · {distanceDeg.toFixed(2)}°</button>)}</>}</div>}<p>Wyszukanie obiektu pod horyzontem automatycznie ukrywa grunt, bez zmiany daty ani położenia. Możesz go przywrócić ikoną krajobrazu. Pozycje 16 dodatkowych księżyców są dostępne od 1.12.2026 do 1.02.2027 (czas TDB, NASA/JPL Horizons). Poza tym okresem ich znaczniki znikają. Księżyce Jowisza są oznaczane przy zbliżeniu; zakrycia są przybliżone, zaćmienia i cienie nie są modelowane. Pierścienie Saturna mają obliczane nachylenie, a pasma są ilustracyjne. Przeciągnij niebo, użyj kółka myszy lub dwóch palców, aby przybliżyć. Wyszukaj planetę albo obiekt Atlasu. Zmień datę, godzinę i miasto. Tarcze Słońca, Księżyca i planet mają obliczane rozmiary kątowe i oświetlenie; małe znaczniki ułatwiają odnalezienie. Tekstury są statycznymi mapami ilustracyjnymi, nie bieżącymi fotografiami; Wenus pokazuje chmury, a Słońce obraz poglądowy. Orientacja szczegółów powierzchni jest przybliżona. Nigdy nie obserwuj Słońca przez teleskop bez właściwego filtra.</p><p>Linie i polskie nazwy obejmują wszystkie 88 gwiazdozbiorów (d3-celestial / Olaf Frohn, BSD-3-Clause), w tym obie części Węża. Linie są umownymi figurami, nie oficjalnymi granicami IAU. Trójkąt Letni jest dodatkowym asteryzmem WSS. Nazwy są ukrywane przy bardzo dużym zbliżeniu; nakładające się etykiety są pomijane. Atmosfera i krajobraz są przybliżonym modelem wizualnym; skala Bortle jest ustawieniem użytkownika, nie pomiarem lokalnym. Wpływ Księżyca uwzględnia fazę i wysokość. Tło Drogi Mlecznej: NASA Goddard SVS / ESA Gaia DR2 (mapa bez jasnego katalogu Hipparcos/Tycho), alternatywnie ESO/S. Brunier CC BY 4.0. Katalog HYG dostarcza klikalne gwiazdy; słabsze źródła w mapie tła nie są osobnymi znacznikami. Krajobraz: Stara Lesna Meadows / Ľubomír Hambálek, CC BY-SA 4.0, z maską przezroczystości; oświetlenie symulowane. Zastępcza panorama: Poly Haven, CC0. Nie odwzorowuje wybranego miasta. W razie błędu ładowania używamy tła zastępczego. Katalog HYG zawiera 5 070 jasnych, 36 417 słabszych do 8 mag oraz dodatkowe źródła do 12 mag, jeśli dostępne; kliknij dowolną widoczną gwiazdę, aby sprawdzić jej dane. Granica jasności zależy od pola widzenia i jest ustawieniem graficznym, nie przewidywaniem zasięgu teleskopu. Katalog gwiazd nie uwzględnia jeszcze ruchu własnego ani refrakcji atmosferycznej. Pozycje oblicza Astronomy Engine. Gwiazdy: HYG v41, David Nash / Astronexus, CC BY-SA 4.0. Tekstury planet: Solar System Scope, CC BY 4.0.</p><button className={s.namesToggle} type="button" aria-pressed={starNames} onClick={()=>setStarNames(v=>!v)}>Nazwy jasnych gwiazd: {starNames?"włączone":"wyłączone"}</button><a href={assetUrl("CREDITS.txt")} target="_blank" rel="noreferrer">Źródła i licencja katalogu</a> · <Link href="/#niebo">Planer obserwacji</Link></section>}
 {(error||starError)&&<div className={s.warning}>{error||(starError?"Katalog gwiazd niedostępny.":"")} <Link href="/#niebo">Planer</Link></div>}{catalogueError&&<span className={s.atlasNotice}>Atlas offline · katalogi lokalne aktywne</span>}
 {standalone&&mobilePanel==="time"&&<ObservatoryTime time={time} speed={speed} onSpeed={setSpeed} onNow={()=>{setDateError("");setTime(Date.now());setSpeed(1)}} onLocal={setLocal} onInstant={setInstant} onShift={seconds=>changeTime(seconds/60)} onClose={openSky} error={dateError}/>}
 {!standalone&&<footer className={s.footer}>{milkyWay&&photoReady&&<div className={s.skyCredit}><a href="https://svs.gsfc.nasa.gov/4851/" target="_blank" rel="noreferrer">NASA SVS / ESA Gaia</a> · <a href="https://www.eso.org/public/images/eso0932a/" target="_blank" rel="noreferrer">ESO/S. Brunier (CC BY 4.0, zapas)</a>{landReady&&ground&&terrain==="natural"&&<> · <a href="https://stellarium.org/landscapes-europe.html" target="_blank" rel="noreferrer">Ľ. Hambálek / CC BY-SA 4.0</a></>}</div>}<div className={s.hint}>{starCount?(starCount+streamCount).toLocaleString("pl-PL")+" gwiazd w katalogu"+(faintError||deepError?" (częściowy katalog)":faintRequested&&starCount===5070?" · Doczytywanie słabszych…":""):"Ładowanie katalogu"} · Przeciągnij, aby rozejrzeć się <span>· Kółko / gest szczypania: zoom</span></div><div className={s.clock}><label>Obserwator<select value={manual?.name??(gpsLoc?"GPS":city)} onChange={e=>{if(isObservationCity(e.target.value)){setCity(e.target.value);setGpsLoc(null);setGpsStatus("")}}}>{gpsLoc&&<option value="GPS">GPS</option>}{Object.keys(OBSERVATION_CITIES).map(c=><option key={c}>{c}</option>)}</select></label><label>Data<input type="date" min="1900-01-01" max="2100-12-31" value={day} onChange={e=>{if(time!==null)setLocal(e.target.value,localClockSeconds(time))}}/></label><label>Godzina PL<input type="time" step="1" value={time===null?"":localClockSeconds(time)} onChange={e=>setLocal(day,e.target.value)}/></label><div className={s.play}><button type="button" aria-label="Cofnij godzinę" onClick={()=>changeTime(-60)}><ChevronLeft size={18}/></button><button type="button" aria-label={speed?"Pauza":"Przyspiesz czas"} onClick={()=>setSpeed(v=>v?0:600)}>{speed?<Pause size={18}/>:<Play size={18}/>}</button><button type="button" aria-label="Przesuń o godzinę" onClick={()=>changeTime(60)}><ChevronRight size={18}/></button><button type="button" onClick={()=>{setSpeed(1);setTime(Date.now())}}>Teraz</button></div><label>Tempo<select aria-label="Tempo symulacji" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={0}>Pauza</option><option value={1}>1×</option><option value={60}>60×</option><option value={600}>600×</option><option value={-600}>−600×</option></select></label>{standalone&&<div className={s.nativeLocation}><button type="button" disabled={gpsBusy} onClick={()=>void requestGps()}><Crosshair size={15}/> {gpsBusy?"Ustalanie…":"Użyj GPS"}</button>{gpsStatus&&<small role="status">{gpsStatus}</small>}</div>}</div>{dateError&&<p role="alert">{dateError}</p>}</footer>}
 {standalone&&mobilePanel==="settings"&&<ObservatorySettings onTelescope={openTelescope} night={night} haptic={haptic} onNight={v=>{setNight(v);try{localStorage.setItem("wss-red",v?"1":"0")}catch{}}} onHaptic={v=>{setHaptic(v);try{localStorage.setItem("wss-vibrate",v?"1":"0")}catch{}}} page={settingsPage} onPage={setSettingsPage} onClose={openSky} city={city} place={manual?.name??(gpsLoc?"GPS":city)} choose={chooseSite} gps={!!gpsLoc} gpsStatus={gpsStatus} gpsBusy={gpsBusy} onGps={()=>void requestGps()} onCity={c=>{remember(null);setCity(c);setGpsLoc(null);setGpsStatus("")}} setGround={changeGround} atmosphere={atmosphere} setAtmosphere={setAtmosphere} setFigures={setFigures} grid={grid} setGrid={setGrid} starNames={starNames} setStarNames={setStarNames} milkyWay={milkyWay} setMilkyWay={setMilkyWay} brightness={brightness} setBrightness={v=>setBrightness(clampBrightness(v))} bortle={bortle} setBortle={v=>setBortle(clampBortle(v))} terrain={terrain} setTerrain={setTerrain} infrared={infrared} setInfrared={setInfrared} optical={opticalDetail} setOptical={setOpticalDetail} fieldCount={opticalFields.length} starCount={starCount+streamCount} onReset={()=>{setTracking(false);move(initialPose);openSky()}} onClean={toggleClean} onHelp={()=>{setMobilePanel(null);setHelp(true)}} credits={assetUrl("CREDITS.txt")}/>}
 {telescopeEnabled&&<TelescopeControl onNow={()=>{clockAnchor.current=performance.now();setTime(Date.now());setSpeed(1)}} open={mobilePanel==="telescope"} ctx={mountContext} close={openSky} onSnapshot={setMount} onSampler={sampler=>{demoSampler.current=sampler}} onCenter={value=>{if(value.mode!=="demo"&&(!mountSiteOk||!projectMount(value,mountContext))){setNotice("Ustaw zgodny czas i lokalizację montażu.");return}setTracking(false);stopAim();const pointing=(value.mode==="demo"?lastRenderedMount.current:projectMount(value,mountContext))??value;if(pointing.alt<0)setGround(false);move(cameraPose(pointing.az,pointing.alt,poseRef.current.fov));openSky()}}/>}
 {standalone&&mobilePanel==="tools"&&<ObservatoryHub time={time??Date.now()} loc={loc} catalogue={catalogue} fields={opticalFields} objects={sky?.objects??[]} choose={choose} close={openSky} iss={issOn} star={starOn} toggle={k=>{const next=k==="iss"?!issOn:!starOn;if(k==="iss")issSwitch(next);else starSwitch(next);try{localStorage.setItem("wss-"+k,next?"1":"0")}catch{}}} sync={()=>{report("Odświeżanie…");request(n=>n+1)}} status={syncStatus}/>}
 {standalone?<nav className={s.mobileDock} aria-label="Sterowanie niebem">
   <button type="button" aria-expanded={mobilePanel==="search"&&(!!chosen||shelf!=="favorites")} onClick={()=>{
     if(mobilePanel==="search"&&shelf==="favorites"){setShelf("discover");setQuery("")}
     else{setShelf("discover");togglePanel("search")}
   }}>Szukaj</button>
   <button type="button" aria-expanded={mobilePanel==="tools"} onClick={()=>togglePanel("tools")}>Odkrywaj</button>
   {!desktop&&<button type="button" className={s.rose} aria-label={aiming?"Wyłącz kompas":"Włącz kompas"} aria-pressed={aiming} onClick={toggleAim}>
     <svg viewBox="0 0 56 56" aria-hidden="true">
       <circle cx="28" cy="28" r="25" fill="none" stroke="currentColor" strokeDasharray="1 3.36" strokeWidth="3"/>
       <g transform={"rotate("+(-pose.az)+" 28 28)"}>
         <path d="M28 5 35 28 28 25 21 28Z" fill="#ffb170"/>
         <path d="M28 51 35 28 28 31 21 28Z" fill="currentColor"/>
       </g>
     </svg>
     <span>{aiming?"Wyłącz kompas":"Włącz kompas"}</span>
   </button>}
   <button type="button" aria-expanded={mobilePanel==="time"} onClick={()=>togglePanel("time")}>Czas</button>
   <button type="button" aria-expanded={mobilePanel==="settings"} onClick={()=>mobilePanel==="settings"?openSky():openSettings()}>Ustawienia</button>
 </nav>:<nav className={s.mobileDock} aria-label="Sterowanie niebem"><button type="button" aria-expanded={mobilePanel==="search"} onClick={()=>togglePanel("search")}><Search size={20}/><span>Szukaj</span></button><button type="button" aria-expanded={mobilePanel==="object"} disabled={!chosen} onClick={()=>togglePanel("object")}><Info size={20}/><span>Obiekt</span></button><button type="button" aria-expanded={mobilePanel==="tools"} onClick={()=>togglePanel("tools")}><SlidersHorizontal size={20}/><span>Narzędzia</span></button><button type="button" aria-expanded={mobilePanel==="time"} onClick={()=>togglePanel("time")}><Clock3 size={20}/><span>Czas</span></button><button type="button" onClick={toggleClean}><EyeOff size={20}/><span>Ukryj</span></button></nav>}
 {cleanView&&<button type="button" className={s.restoreUi} onClick={toggleClean} aria-label="Pokaż interfejs"><Eye size={20}/> <span>Interfejs</span></button>}
 </div>
 </main>
}
