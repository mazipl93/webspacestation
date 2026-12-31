"use client";
import SkyTour,{firstTour} from "./SkyTour";
import {SolarMonitor} from "./SolarMonitor";
import {useEffect,useMemo,useRef,useState,type PointerEvent,type ReactNode} from "react";
import Link from "next/link";
import WssLogoWordmark from "@/components/brand/WssLogoWordmark";
import {objectFov,searchNgc,type NgcEntry} from "@/lib/planetarium/survey";
import {parseSurveyCards,surveyCardForObject,surveyImageKey,withSurveyTargets,SURVEY_CREDIT,type SurveyCard} from "@/lib/planetarium/survey-cards";
import {OPTICAL_FIELDS} from "@/lib/planetarium/optical-geometry";
import {createBrowserPlatform,createCatalogueLoader,createObservatoryEngine,type ObservatoryEngine,type ObservatoryPlatform,type StarRow,type ScreenPoint,planetariumAt,planetariumPath} from "@/lib/planetarium/engine";
import {readProfile,saveProfile,type Target} from "./observer-profile";
import {fieldNote} from "@/lib/planetarium/field-notes";
import {displayObjectName,englishObjectName,displayConstellation,englishSyncStatus} from "@/lib/planetarium/english-objects";
import {atlasCardUrl} from "@/lib/planetarium/atlas-link";
import {Bookmark,ArrowUpRight,Compass,Crosshair,Maximize,Minimize,Minus,Plus,Search,Play,Pause,ChevronLeft,ChevronRight,Grid3X3,Route,Info,Network,Sun,Mountain,Eye,EyeOff,Clock3,SlidersHorizontal} from "lucide-react";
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
import {simulationClock,advanceSimulation,MIN_SIM_TIME,MAX_SIM_TIME} from "@/lib/planetarium/clock";
import {MESSIER_PHOTOS} from "@/lib/planetarium/messier-photos";
import {STAR_BY_ID} from "@/lib/planetarium/named-stars";
import {catalogueDirection,horizontalAngles,horizonBasis,type Vec3} from "@/lib/planetarium/star-transform";
import {observerDay,observerClock,observerInstant} from "@/lib/astronomy/observer-time";
import type {ObserverLocation} from "@/lib/planetarium/observer-location";
import ObserverLocationGate from "./ObserverLocationGate";
import {ObservatoryLocale,ObservatoryLanguageSwitch,useObservatoryLocale} from "./ObservatoryLocale";
import {locationLabel} from "./LocationPicker";
import UserTargets from "./UserTargets";
import {loadUserTargets,saveUserTargets,withUserTargets,isUserTargetId,isMovingTarget,type UserTarget} from "@/lib/planetarium/user-targets";
import {movingTargetObjects} from "@/lib/planetarium/user-motion";
import type {SkyCatalogue,SkyObject} from "@/lib/astronomy/sky-types";
import {headingGuard,followAim} from "@/lib/planetarium/aim";
import {nativeBridge} from "@/lib/planetarium/engine/native-bridge";
import TelescopeControl from "./TelescopeControl";
import {type MountSampler,type MountState,type MountContext} from "@/lib/planetarium/telescope/core.mjs";
import {mountHorizontal,simulatorDateFrame,solarMountTarget,projectMount,estimating} from "@/lib/planetarium/telescope/sky";
import type {SkyPosition} from "@/lib/astronomy/sky-types";
import ObservatorySettings,{type SettingsPage} from "./ObservatorySettings";
import ObservatoryTime from "./ObservatoryTime";
import {ChevronDown,MapPin,ZoomIn,X} from "lucide-react";
import s from "./Planetarium3D.module.css";
import {SkyPreview,ObservatoryHub,LargePhoto} from "./ObservatoryHub";
import PhotoStrip from "./PhotoStrip";
import {ngcEditorial} from "@/lib/planetarium/ngc-editorial";
import {offerDetails,deferCatalogue,skyFetch,syncSky,networkMode,mergeLibrary,preview,allowed} from "@/lib/planetarium/sky-network";
import {orbitObjects,loadOrbits,type Orbits} from "@/lib/planetarium/sky-orbits";
const webPlatform=createBrowserPlatform({assetBase:process.env.NEXT_PUBLIC_OBSERVATORY_ASSET_BASE,infraredBase:process.env.NEXT_PUBLIC_OBSERVATORY_IR_BASE});
function standalonePlatform(){const native=nativeBridge(),browser=createBrowserPlatform({fetch:skyFetch,device:native?{mobile:true}:undefined});let nativeActive=true;return {...browser,isActive:()=>nativeActive&&browser.isActive(),onActiveChange:(cb:(active:boolean)=>void)=>{let stopped=false,removeNative:(()=>void)|undefined;const sync=()=>cb(nativeActive&&browser.isActive());const removeBrowser=browser.onActiveChange(sync);if(native)void native.onActiveChange(active=>{if(!stopped){nativeActive=active;sync()}}).then(remove=>{if(stopped)remove();else removeNative=remove}).catch(()=>{});return()=>{stopped=true;removeBrowser();removeNative?.()}}}}
const fieldAngle=(fov:number)=>fov<.01?(fov*3600).toLocaleString("pl-PL",{maximumFractionDigits:3})+"″":fov.toFixed(fov<1?3:1)+"°";
const initialPose={az:180,alt:25,fov:65};
const directions=["N","NE","E","SE","S","SW","W","NW"];
const angle=(n:number)=>n.toFixed(1)+"°";
import {photos as moonImages,withGalacticCentre} from "@/lib/planetarium/sky-photos";
export function StationIcon(){
 return <svg className={s.station} viewBox="0 0 42 32" width="32" height="25" aria-hidden="true">
 <g transform="rotate(-24 21 16)" strokeLinejoin="round">
 <path d="M3 16H39M21 7V25" stroke="#f4fbff" strokeWidth="2"/>
 {[4,10,27,33].map(x=><g key={x}>
 <path d={`M${x} 5h5v9h-5z M${x} 18h5v9h-5z`} fill="#4083c7" stroke="#bce6ff"/>
 <path d={`M${x} 9.5h5 M${x} 22.5h5`} stroke="#9adfff"/></g>)}
 <path d="M19 9h4v14h-4zM16 13h10v6H16z" fill="#fff3cd" stroke="#e1ae61"/>
 </g></svg>
}


const norm=(s:string)=>s.toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
export default function Planetarium3D({standalone=false}:{standalone?:boolean}={}){
 const platform=useMemo(()=>standalone?standalonePlatform():webPlatform,[standalone]);
 return <ObservatoryLocale><ObserverLocationGate assetUrl={platform.assetUrl}>{context=><PlanetariumScene standalone={standalone} platform={platform} {...context}/>}</ObserverLocationGate></ObservatoryLocale>;
}
function PlanetariumScene({standalone,platform,location,openLocation,locationPanel,gpsIssue}:{standalone:boolean;platform:ObservatoryPlatform;location:ObserverLocation;openLocation:()=>void;locationPanel:ReactNode;gpsIssue:string}){
 const {language,t}=useObservatoryLocale();
 const assetUrl=platform.assetUrl,catalogueLoader=useMemo(()=>createCatalogueLoader(platform),[platform]);
 const zone=location.zone;
 const dayAt=(t:number|Date)=>observerDay(t,zone);
 const clockAt=(t:number|Date)=>observerClock(t,zone);
 const chooseLocation=()=>{openSky();openLocation()};
 const [profile] = useState(()=>readProfile(standalone));
 const [favorites,setFavorites] = useState<Target[]>(profile.favorites ?? []);
 const [recent,setRecent] = useState<Target[]>(profile.recent ?? []);
 const [shelf,setShelf] = useState<"discover"|"favorites"|"recent">("discover");
 const [saved,setSaved] = useState(true);
 const [groundPreference,setGroundPreference] = useState(profile.ground ?? true);
 const activeNgc = useRef<NgcEntry|null>(null);
 const host=useRef<HTMLDivElement>(null),root=useRef<HTMLElement>(null),scene=useRef<ObservatoryEngine|null>(null),poseRef=useRef<CameraPose>(initialPose),pointers=useRef(new Map<number,{x:number;y:number}>());
 const [pose,setPose]=useState(initialPose),[points,setPoints]=useState<ScreenPoint[]>([]),[time,setTime]=useState<number|null>(null),[remoteCatalogue,setCatalogue]=useState<SkyCatalogue>(EMPTY_CATALOGUE),[catalogueError,setCatalogueError]=useState(false),[starCount,setStarCount]=useState(0),[starError,setStarError]=useState(false),[error,setError]=useState(""),[query,setQuery]=useState(""),[selected,setSelected]=useState<string|null>(null),[tracking,setTracking]=useState(false),[pathOn,setPathOn]=useState(false),[grid,setGrid]=useState(profile.grid ?? false),[figures,setFigures]=useState(profile.figures ?? false),[starNames,setStarNames]=useState(profile.starNames ?? false),[speed,setSpeed]=useState(0),[full,setFull]=useState(false),[help,setHelp]=useState(false),[dateError,setDateError]=useState("");
 const [userTargets,setUserTargets]=useState<UserTarget[]>([]),[userOpen,setUserOpen]=useState(false),[userStorageError,setUserStorageError]=useState("");
 const userLoaded=useRef(false);
 useEffect(()=>{try{setUserTargets(loadUserTargets(localStorage));userLoaded.current=true}catch{setUserStorageError(t("Nie udało się odczytać zapisanych obiektów. Dane nie zostały nadpisane.","Could not read saved objects. Data was not overwritten."))}},[]);
 const [surveyCards,setSurveyCards]=useState<SurveyCard[]>([]);
 useEffect(()=>{const ctl=new AbortController();void platform.fetch(assetUrl("survey/manifest.json"),{signal:ctl.signal}).then(r=>{if(!r.ok)throw Error("Survey catalogue unavailable");return r.json()}).then(data=>{if(!ctl.signal.aborted)setSurveyCards(parseSurveyCards(data))}).catch(()=>{});return()=>ctl.abort()},[platform,assetUrl]);
 const surveyMap=useMemo(()=>new Map(surveyCards.map(c=>[c.id,c])),[surveyCards]);
 const catalogue=useMemo(()=>withUserTargets(withSurveyTargets(withGalacticCentre(remoteCatalogue),surveyCards),userTargets),[remoteCatalogue,userTargets,surveyCards]);
 const movingTargets=useMemo(()=>userTargets.filter(isMovingTarget),[userTargets]);
 const selectedMotion=movingTargets.find(t=>t.id===selected);
 function changeUserTargets(next:UserTarget[]){
  if(!userLoaded.current){setUserStorageError(t("Zapis jest zablokowany, aby nie nadpisać nieodczytanych danych.","Saving is blocked to protect unreadable data."));return}
  try{saveUserTargets(localStorage,next);setUserStorageError("")}
  catch{setUserStorageError(t("Nie można zapisać danych na urządzeniu. Zmiany obowiązują tylko w tej sesji.","Unable to save on this device. Changes apply only to this session."))}
  const ids=new Set(next.map(t=>t.id));
  setUserTargets(next);
  setFavorites(old=>old.filter(t=>!isUserTargetId(t.id)||ids.has(t.id)));
  setRecent(old=>old.filter(t=>!isUserTargetId(t.id)||ids.has(t.id)));
  if(selected&&isUserTargetId(selected)&&!ids.has(selected)){setSelected(null);setTracking(false);setPathOn(false);setPickedStar(null)}
 }
 function openUserTargets(){openSky();setUserOpen(true)}
 const [baseLibrary,setBaseLibrary]=useState<import("@/lib/planetarium/engine/library").OpticalLibrary>();
 const [opticalFields,setOpticalFields]=useState<readonly (typeof OPTICAL_FIELDS)[number][]>(OPTICAL_FIELDS);
 const [tour,setTour]=useState(()=>standalone&&firstTour());
 const [mobilePanel,setMobilePanel]=useState<"search"|"object"|"tools"|"time"|"settings"|"telescope"|null>(null),[cleanView,setCleanView]=useState(false);
 const telescopeEnabled=standalone&&nativeBridge()?.platform==="android"&&!!nativeBridge()?.telescope;
 const [mount,setMount]=useState<MountState|null>(null);
 const demoSampler=useRef<MountSampler|null>(null),lastRenderedMount=useRef<MountState|null>(null);
 const mountActive=!!mount;
 function openTelescope(){openSky();setMobilePanel("telescope")}
 const [settingsPage,setSettingsPage]=useState<SettingsPage>("home");
 const photoReturn=useRef<"search"|"tools"|null>(null);
 function openSettings(page:SettingsPage="home"){setSettingsPage(page);setQuery("");setAppearance(false);setHelp(false);setMobilePanel("settings")}
 function openSky(){photoReturn.current=null;setMobilePanel(null);setHelp(false);setAppearance(false);setQuery("");setPhotoOpen(false)}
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
   if (standalone) setSaved(saveProfile({brightness,bortle,terrain,ground:groundPreference,
     atmosphere,figures,starNames,grid,milkyWay,opticalDetail,favorites,recent}));
 },[standalone,brightness,bortle,terrain,groundPreference,atmosphere,figures,starNames,grid,milkyWay,opticalDetail,favorites,recent]);
 function changeGround(value:boolean) {
   setGround(value);
   setGroundPreference(value);
 }
 const loc=useMemo<SkyPosition>(()=>({lat:location.lat,lon:location.lon}),[location.lat,location.lon]);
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
   setAimNote(t("Skieruj tył telefonu na niebo","Point the back of your phone at the sky"));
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
     setAimNote(t("Brak odczytu kompasu. Przesuwaj mapę palcem.","Compass unavailable. Drag the sky with your finger."));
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
     setAimNote(weak&&now-weakSince>2000?(now-weakSince<8500?t("Odsuń telefon od magnesów i metalu","Move the phone away from magnets and metal"):t("Kierunek przybliżony","Approximate bearing")):"");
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
  try{issSwitch(localStorage.getItem("wss-iss")!=="0"||new URLSearchParams(window.location.search).get("target")==="iss");starSwitch(localStorage.getItem("wss-star")==="1")}catch{}
 },[]);
 useEffect(()=>{
  let live=true;
  const run=(force=false)=>{
   if(document.hidden)return;
   const revision=approved.current;
   void syncSky(c=>{if(live)setCatalogue(c)},force,revision).then(status=>{
     if(!live)return;
     report(status);
     if(revision){
       approved.current="";
       setNotice(status==="Katalog aktualny"?t("Katalog zaktualizowany","Catalogue updated"):status==="Tryb lokalny"?t("Brak dozwolonej sieci. Sprawdź ponownie w sekcji Dane.","No permitted network. Check again in Data."):status);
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
  void fetch("/observatory-moons/2026-12.bin",{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>{loadTables(b);loaded(true)}).catch(()=>{if(!controller.signal.aborted)setNotice(t("Dodatkowe efemerydy księżyców niedostępne","Additional moon ephemerides unavailable"))});
  return ()=>controller.abort();
 },[]);
 const sky=useMemo(()=>{
   if(time===null)return null;
   const result=planetariumAt(new Date(time),loc,catalogue,!mountActive);
   result.objects.push(...orbitObjects([...(issOn?issRows:[]),...(starOn?starRows:[])],time,loc),...movingTargetObjects(movingTargets,new Date(time),loc));
   return result;
 },[mountActive,ephemeris,time,loc,catalogue,issOn,starOn,issRows,starRows,movingTargets]);
 useEffect(()=>{
  let live=true;
  if(baseLibrary)void Promise.resolve().then(()=>{
   if(!live)return;
   const merged=mergeLibrary(baseLibrary,remoteCatalogue);
   scene.current?.setOpticalLibrary(merged);setOpticalFields(merged.fields);
  });
  return ()=>{live=false};
 },[baseLibrary,remoteCatalogue,refresh]);
 const orbital=selected==="iss"||!!selected?.startsWith("sat-")||selectedMotion?.kind==="satellite";
 useEffect(()=>{
  if(!sky||targetDone.current)return;
  const target=new URLSearchParams(window.location.search).get("target");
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
 const chosen=sky?.objects.find(p=>p.id===selected)??(pickedObject?.id===selected?pickedObject:undefined),disc=sky?.discs.find(p=>p.id===selected),satellite=sky?.satellites.find(p=>p.id===selected),day=time===null?"":dayAt(time);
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
 const surveyPhoto=chosen?surveyCardForObject(chosen,surveyMap):undefined;
 const selectedPhoto = localField ? {
   url: preview(localField.id),
   source: localField.source,
   credit: localField.credit,
   note: localField.name + " · CC BY 4.0."
 } : surveyPhoto ? {url:assetUrl(surveyImageKey(surveyPhoto)),source:surveyPhoto.source,credit:SURVEY_CREDIT,note:t("DESI Legacy Imaging Surveys DR10 · fotografia przeglądowa, nie nakładka skalibrowana na niebie.","DESI Legacy Imaging Surveys DR10 · survey photograph, not a calibrated sky overlay.")} : remotePhoto && (!standalone||networkMode()==="auto") && {
   ...remotePhoto,
   source: "https://esahubble.org/images/" + remotePhoto.asset + "/",
   url: "https://cdn.esahubble.org/archives/images/screen/" + remotePhoto.asset + ".jpg"
 };
 const samples=useMemo(()=>selected&&!orbital&&!selectedMotion&&day?(pickedStar?catalogueStarPath(pickedStar,day,loc,zone):planetariumPath(selected,day,loc,catalogue,zone)):[],[selected,day,loc,catalogue,pickedStar,zone,orbital,selectedMotion]);
 const trajectory=useMemo(()=>pathOn?samples:[],[pathOn,samples]);
 const events=useMemo(()=>horizonEvents(samples),[samples]);
 const eqInfo=useMemo(()=>chosen&&!orbital&&time!==null?equatorialInfo(chosen,new Date(time),loc,catalogue,pickedStar):undefined,[chosen,time,loc,catalogue,pickedStar]);
 // Named stars must use the same canonical coordinates as planetariumAt, not a
 // nearly identical picked catalogue row. This matters at arcsecond-scale zoom.
 const namedMountStar=chosen?STAR_BY_ID.get(chosen.id):undefined;
 const mountEq=namedMountStar?{ra:namedMountStar.ra/15,dec:namedMountStar.dec,epoch:"J2000"}:eqInfo;
 const mountContext:MountContext={time,speed,lat:loc.lat,lon:loc.lon,sunAlt:sky?.sunAlt??NaN,sunAz:sky?.sunAz??NaN,target:telescopeEnabled&&chosen?.kind==="solar"?solarMountTarget(chosen.id,displayObjectName(chosen,language),{...loc,time}):telescopeEnabled&&chosen&&mountEq?.epoch==="J2000"&&!orbital&&!selectedMotion&&time!==null?{name:displayObjectName(chosen,language),ra:mountEq.ra,dec:mountEq.dec,...simulatorDateFrame(mountEq.ra,mountEq.dec,time),az:chosen.az,alt:chosen.alt}:null};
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
 const matches=useMemo(()=>query.trim()?(sky?.objects??[]).filter(p=>norm(p.name+" "+englishObjectName(p)+" "+p.id+" "+(p.constellation??"")+" "+(p.aliases??"")+" "+(STAR_BY_ID.get(p.id)?.alias??"")).includes(norm(query.trim()))).sort((a,b)=>Number(norm(b.id)===norm(query.trim()))-Number(norm(a.id)===norm(query.trim()))).slice(0,12):[],[query,sky]);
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
 function choosePhoto(p:SkyObject){const from=mobilePanel;choose(p);photoReturn.current=from==="search"||from==="tools"?from:null;setPhotoOpen(true)}
 function closePhoto(){setPhotoOpen(false);if(photoReturn.current){setMobilePanel(photoReturn.current);photoReturn.current=null}}
 function choose(p:SkyObject){photoReturn.current=null;setMobilePanel(standalone?"object":null);const named=STAR_BY_ID.get(p.id);const row=named?baseStars.current?.find(r=>Math.abs(r[0]-named.ra)<.00001&&Math.abs(r[1]-named.dec)<.00001&&Math.abs(r[2]-named.mag)<.001):undefined;setPickedStar(row??null);setStarMeta(undefined);setPhotoOpen(false);setSelected(p.id);setQuery("");setTracking(true);center(p)}
 function chooseNgc(row:NgcEntry){activeNgc.current=row;if(time===null)return;const existing=sky?.objects.find(p=>p.aliases?.toUpperCase().split(" · ").includes(row.id.toUpperCase())&&Math.hypot(p.alt-horizontalAngles(catalogueDirection(row.ra,row.dec,horizonBasis(new Date(time),loc))).alt)<.2);if(existing){choose(existing);return}const id="wss-ngc-"+row.id.toLowerCase().replace(/\s+/g,"-"),name=row.id+(row.name?" · "+row.name:"");const position=horizontalAngles(catalogueDirection(row.ra,row.dec,horizonBasis(new Date(time),loc))),note=ngcEditorial(row,"pl"),noteEn=ngcEditorial(row,"en");setCatalogue(c=>({...c,fixed:[...c.fixed.filter(p=>!p.slug.startsWith("wss-ngc-")),{slug:id,name,category:"deep",href:"",ra:row.ra,dec:row.dec,constellation:"",equipment:"telescope",note,noteEn,source:"https://github.com/mattiaverga/OpenNGC",angularSize:row.size?.toString(),magnitude:row.mag??undefined}]}));choose({id,name,kind:"deep",equipment:"telescope",...position,note,noteEn,mag:row.mag??undefined,angularSize:row.size?.toString()})}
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
 useEffect(()=>{const now=Date.now();setTime(standalone?now:observerInstant(dayAt(now),"21:00",zone)??now);if(standalone)setSpeed(1)},[standalone]);
 useEffect(()=>{if(!host.current)return;let disposed=false;const ctl=new AbortController();let sc:ObservatoryEngine;
  try{sc=createObservatoryEngine(host.current,{projected:p=>{if(!disposed)setPoints(p)},photoStatus:loaded=>{if(!disposed)setPhotoReady(loaded)},landStatus:loaded=>{if(!disposed)setLandReady(loaded)},detailStatus:loaded=>{if(!disposed)setDetailReady(loaded)},assetStatus:(loaded,total,done,failed)=>{if(!disposed)setAssets({loaded,total,done,failed})},imageStatus:value=>{if(!disposed)setImageStatus(value)}},platform);scene.current=sc;setReady(true)}catch{setError(t("WebGL jest niedostępny w tej przeglądarce. Otwórz planer obserwacji WSS.","WebGL is unavailable in this browser. Open the WSS observation planner."));return}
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
 const [sim]=useState(()=>simulationClock(Date.now()));
 function nowClock(){clockAnchor.current=performance.now();setDateError("");setTime(sim.reset(Date.now()));setSpeed(1)}
 function changeRate(next:number){clockAnchor.current=performance.now();setTime(sim.speed(next,Date.now()));setSpeed(next)}
 useEffect(()=>{
  if(!ready||!sky||time===null)return;
  const objects=pickedObject&&pickedObject.id===selected?[...sky.objects,pickedObject]:sky.objects;
  const follow=(target:typeof chosen,notify:boolean)=>{
   if(!tracking||!target||(ground&&target.alt<0))return;
   const p=cameraPose(target.az,target.alt,poseRef.current.fov);
   poseRef.current=p;if(notify)setPose(p);scene.current?.setPose(p);
  };
  follow(chosen,true);
  scene.current?.setSky(new Date(time),loc,sky.sunAlt,objects,selected,sky.sunAz,sky.discs,sky.satellites,sky.basis);
  if(!standalone||!speed||(!mountActive&&Math.abs(speed)<=1)||!platform.isActive())return;
  const frameSpan=Math.abs(speed)===1?1000:100;
  const end=advanceSimulation(time,frameSpan,speed);
  if(end===time)return;
  const next=planetariumAt(new Date(end),loc,catalogue,!mountActive);
  next.objects.push(...movingTargetObjects(movingTargets.filter(t=>t.kind!=="satellite"),new Date(end),loc));
  if(pickedStar&&pickedObject?.id===selected)next.objects.push(starObject(pickedStar,new Date(end),loc,starMeta));
  const animate=between(objects,next.objects);
  const anchor=clockAnchor.current||performance.now();
  let frame=0;
  function paint(now:number){
   if(!platform.isActive()||!sky||time===null)return;
   const t=Math.min(1,Math.max(0,(now-anchor)/frameSpan));
   const date=new Date(time+(end-time)*t);
   const satIds=new Set(movingTargets.filter(t=>t.kind==="satellite").map(t=>t.id));
   const current=animate(t).filter(p=>p.id!=="iss"&&!p.id.startsWith("sat-")&&!satIds.has(p.id));
   current.push(...orbitObjects([...(issOn?issRows:[]),...(starOn?starRows:[])],date.getTime(),loc),...movingTargetObjects(movingTargets.filter(t=>t.kind==="satellite"),date,loc));
   const sun=current[0],basis=horizonBasis(date,loc);
   // Exact fixed target at this render time, not a linear horizon interpolation.
   // The rest of the sky keeps its existing renderer interpolation/budget.
   if(mountActive&&mountContext.target&&!mountContext.target.movingId&&selected){
    const fixed=current.find(o=>o.id===selected);
    if(fixed)Object.assign(fixed,horizontalAngles(catalogueDirection(mountContext.target.ra*15,mountContext.target.dec,basis)));
   }
   scene.current?.setSky(date,loc,sun.alt,current,selected,sun.az,moveDiscs(sky.discs,next.discs,t),sky.satellites,basis);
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
   let id=0,stopped=false;
   const step=Math.abs(speed)===1?1000:100;
   function update(){
     if(stopped||!platform.isActive())return;
     clockAnchor.current=performance.now();
     setTime(sim.read(Date.now()));
     id=window.setTimeout(update,step);
   }
   function resume(active:boolean){
     window.clearTimeout(id);
     if(active)update();
   }
   resume(platform.isActive());
   const unsubscribe=platform.onActiveChange(resume);
   return ()=>{stopped=true;window.clearTimeout(id);unsubscribe()};
 }
 let frame=0,last:number|null=null;function tick(ts:number){if(!platform.isActive()){last=null;return}if(last===null)last=ts;else if(!standalone||ts-last>=(Math.abs(speed)===1?1000:100)){const elapsed=ts-last;last=ts;setTime(t=>t===null?null:advanceSimulation(t,elapsed,speed))}frame=requestAnimationFrame(tick)}function sync(){cancelAnimationFrame(frame);last=null;if(platform.isActive())frame=requestAnimationFrame(tick)}sync();const remove=platform.onActiveChange(sync);return()=>{cancelAnimationFrame(frame);remove()}},[speed,platform,standalone,sim]);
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
 function setLocal(d:string,c:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d<"1900-01-01"||d>"2100-12-31")return;const instant=observerInstant(d,c,zone);if(instant===null){setDateError(t("Ta godzina nie istnieje w wybranej strefie czasowej lub jest nieprawidłowa.","This time does not exist in the selected time zone or is invalid."));return}setInstant(instant)}
 const changeTime=(delta:number)=>{setSpeed(0);setTime(t=>t===null?null:advanceSimulation(t,Math.abs(delta)*60000,Math.sign(delta)))};
 function setInstant(t:number){if(!Number.isFinite(t))return;setDateError("");if(standalone){clockAnchor.current=performance.now();setTime(sim.seek(t,Date.now()))}else{setSpeed(0);setTime(Math.max(MIN_SIM_TIME,Math.min(MAX_SIM_TIME,t)))}}
 useEffect(()=>{
  const back=(event:Event)=>{
   if(event.defaultPrevented)return;
   if(locationPanel)return; // The location gate handles its own modal.
   if(userOpen){event.preventDefault();setUserOpen(false);return}
   if(photoOpen){event.preventDefault();closePhoto();return}
   if(offer){event.preventDefault();void deferCatalogue(offer).catch(()=>{});setOffer("");return}
   if(help){event.preventDefault();setHelp(false);return}
   if(appearance){event.preventDefault();setAppearance(false);return}
   if(cleanView){event.preventDefault();setCleanView(false);return}
   if(mobilePanel==="settings"&&settingsPage!=="home"){event.preventDefault();setSettingsPage("home");return}
   if(mobilePanel||query){event.preventDefault();openSky();return}
  };
  window.addEventListener("wss-native-back",back);
  return()=>window.removeEventListener("wss-native-back",back);
 },[locationPanel,userOpen,photoOpen,offer,help,appearance,cleanView,mobilePanel,query,settingsPage]);
 async function fullscreen(){if(standalone)return;try{if(document.fullscreenElement)await document.exitFullscreen();else await root.current?.requestFullscreen()}catch{setHelp(true)}}
 return <main ref={root} className={s.app} data-night={night} onClickCapture={e=>{if(haptic&&e.target instanceof Element&&e.target.closest("button"))navigator.vibrate?.(9)}} data-standalone={standalone} data-desktop={desktop&&standalone} data-ready={revealed} data-search-open={!!query.trim()} data-clean={cleanView} data-mobile-panel={mobilePanel??"none"} data-photo-open={photoOpen} aria-label="Planetarium WSS 3D" aria-busy={!revealed} onDragStart={e=>e.preventDefault()}>
 {!revealed&&<section className={s.startup} aria-label={t("Uruchamianie obserwatorium","Starting observatory")}>{standalone&&<img className={s.launchSky} src={assetUrl("optical/m31/512.webp")} alt=""/>}
 <div className={s.startupContent}><div className={s.startupMark} role="img" aria-label="Web Space Station"><WssLogoWordmark height={112}/></div><h1>{standalone?"Observatory":t("Obserwatorium","Observatory")}</h1><p>{error||frameError?t("Nie udało się uruchomić widoku nieba.","Unable to start the sky view."):starError?t("Nie udało się pobrać katalogu gwiazd.","Unable to load the star catalogue."):!catalogueSettled?t("Wczytywanie katalogu gwiazd","Loading star catalogue"):!assets.done?t("Przygotowywanie tekstur i panoramy","Preparing textures and panorama"):!atlasSettled?t("Łączenie z Atlasem kosmosu","Connecting to the Space Atlas"):t("Przygotowywanie widoku nieba","Preparing sky view")}</p><div className={s.startupProgress} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={t("Postęp ładowania","Loading progress")}><i style={{width:progress+"%"}}/></div><div className={s.startupMetrics}><span>{starCount.toLocaleString(language==="pl"?"pl-PL":"en-US")} {t("GWIAZD","STARS")}</span><span>{progress}%</span></div>{(assets.failed>0||faintError||deepError||catalogueError)&&<small>{t("Nie wszystkie zasoby są dostępne. Wyświetlimy dostępny widok.","Some resources are unavailable. Showing the available sky view.")}</small>}{(loadSlow||error||frameError||starError)&&<div className={s.startupActions}><button type="button" onClick={()=>window.location.reload()}>{t("Spróbuj ponownie","Try again")}</button>{ready&&!frameError&&!error&&<button type="button" onClick={()=>{try{if(scene.current?.engineStats().active){if(scene.current.prepareFirstFrame())setRevealed(true);else setFrameError(true)}}catch{setFrameError(true)}}}>{t("Otwórz z dostępnymi zasobami","Open with available resources")}</button>}<Link href="/">{t("Wróć do WSS","Return to WSS")}</Link></div>}</div><div className={s.startupBottom}>{standalone&&<>M31 · {t("Galaktyka Andromedy","Andromeda Galaxy")}<br/><a href="https://esahubble.org/images/heic1502b/">NASA, ESA, Digitized Sky Survey 2 (Acknowledgement: Davide De Martin)</a> · CC BY 4.0 · kadr</>}</div></section>}
 <div className={s.instrument} inert={!revealed||!!locationPanel||userOpen}>
 {notice&&<div role="status" className={s.syncToast}>{language==="en"?englishSyncStatus(notice):notice}</div>}
 {offer&&<section className={s.syncOffer} role="dialog" aria-label={t("Aktualizacja katalogu","Catalogue update")}>
   <strong>{t("Nowa wersja katalogu nieba","New sky catalogue version")}</strong>
   <p>{offerDetails.photos>0?t("Nowe kadry: ","New images: ")+offerDetails.photos+". ":""}{t("Pobrać zmiany w katalogu","Download catalogue changes")}{offerDetails.bytes?" ("+Math.ceil(offerDetails.bytes/1024)+t(" KiB, pierwsza strona)"," KiB, first page)"):""}? {t("Pełne zdjęcia pobierzesz dopiero przy zbliżeniu.","Full-resolution photos are downloaded only when zooming in.")}</p>
   <small>{networkMode()==="wifi"?t("Tylko Wi-Fi","Wi-Fi only"):t("Wi-Fi i dane komórkowe","Wi-Fi and mobile data")}</small>
   <div><button type="button" onClick={()=>{void deferCatalogue(offer).catch(()=>{});setOffer("");report(t("Aktualizacja odłożona","Update postponed"))}}>{t("Później","Later")}</button>
   <button type="button" onClick={()=>{approved.current=offer;setOffer("");request(x=>x+1);setNotice(t("Pobieranie katalogu…","Downloading catalogue…"))}}>{t("Pobierz","Download")}</button></div>
 </section>}
 <div ref={host} className={s.canvas} tabIndex={0} role="application" aria-label={t("Niebo 3D. Przeciągnij, użyj strzałek, plusa lub minusa.","3D sky. Drag, use arrow keys, plus or minus.")} onPointerDown={e=>{if(mobilePanel==="object")openSky();down(e)}} onPointerMove={drag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={e=>{const p=poseRef.current;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","-","="].includes(e.key)){e.preventDefault();setTracking(false);move(e.key==="+"||e.key==="="?zoomCamera(p,.8):e.key==="-"?zoomCamera(p,1.25):cameraPose(p.az+(e.key==="ArrowLeft"?-5:e.key==="ArrowRight"?5:0),p.alt+(e.key==="ArrowUp"?5:e.key==="ArrowDown"?-5:0),p.fov))}}}/>
 {pose.fov<8&&points.some(p=>p.id==="slonce")&&<SolarMonitor scene={scene} current={time!==null&&Math.abs(time-Date.now())<900000} english={language==="en"}/>}
 <div className={s.labels}>{points.filter(p=>p.kind!=="star"||p.selected||!atmosphere||(sky?.sunAlt??-24)<-6).map(p=>p.kind==="telescope"?<div className={s.telescopeMarker} key={p.id} data-mount-mode={p.name} style={{left:p.x,top:p.y}} aria-label={t("Celownik teleskopu","Telescope reticle")}><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15" fill="none" stroke="currentColor"/><circle cx="24" cy="24" r="5" fill="none" stroke="currentColor"/><path d="M2 24h12m20 0h12M24 2v12m0 20v12" fill="none" stroke="currentColor"/></svg><span>{p.name==="demo"?t("SYMULATOR","SIMULATOR"):mount&&estimating(mount)?t("MONTAŻ · ESTYMACJA","MOUNT · ESTIMATE"):t("MONTAŻ","MOUNT")}</span></div>:p.kind==="compass"?<span key={p.id} className={s.cardinal} style={{left:p.x,top:p.y}}>{p.name}</span>:p.kind==="constellation"?<span key={p.id} className={s.constellationLabel} style={{left:p.x,top:p.y}}>{displayConstellation(p.name,language)}</span>:<button key={p.id} type="button" className={s.object} data-kind={p.kind} data-object={p.id} data-selected={p.selected} data-below={p.below} data-satellite={p.satellite} data-disc={(p.diameter??0)/pose.fov*(host.current?.clientHeight??600)>5} data-name={p.kind!=="star"||starNames||p.selected||(p.mag??9)<.6} style={{left:p.x,top:p.y}} onClick={()=>{const obj=sky?.objects.find(x=>x.id===p.id);if(obj)choose(obj);else if(pickedObject?.id===p.id&&pickedStar)chooseCatalogue(pickedStar,true)}} aria-label={displayObjectName(p,language)}>{p.id==="iss"?<StationIcon/>:p.id==="sgr"&&pose.fov<=.05?<div className={s.radioInset} style={{width:Math.min(340,Math.min(host.current?.clientWidth??360,host.current?.clientHeight??600)*.003/pose.fov)}}><img src="/sky-photos/sgr.webp" alt=""/><small>{t("SGR A* · EHT · POWIĘKSZENIE RADIOWE","SGR A* · EHT · MAGNIFIED RADIO IMAGE")}</small></div>:<i/>}
 {!(p.id==="sgr"&&pose.fov<=.05)&&<span style={p.diameter&&p.diameter/pose.fov*(host.current?.clientHeight??600)>30?{top:"calc(50% + "+(p.diameter/pose.fov*(host.current?.clientHeight??600)*.5+8)+"px)",left:"50%",transform:"translateX(-50%)"}:undefined}>{displayObjectName(p,language)}</span>}</button>)}</div>
 <header className={s.header}><div className={s.brand}><Link href="/" aria-label={t("Web Space Station, wróć do portalu","Web Space Station, return to portal")} title={t("Wróć do portalu","Return to the portal")}><WssLogoWordmark height={44}/></Link><div><strong>{standalone?"Observatory":t("Obserwatorium","Observatory")}</strong></div></div><div className={s.search}><Search size={18}/><input aria-label={t("Znajdź obiekt","Find object")} value={query} onChange={e=>{setLookupResult(null);setQuery(e.target.value)}} onKeyDown={e=>{if(e.key==="Escape")setQuery("");if(e.key==="Enter"){if(lookup)chooseCatalogue(lookup,true);else if(matches.length)choose(matches[0]);else if(ngcMatches.length)chooseNgc(ngcMatches[0])}}} placeholder={t("Obiekt, HIP, HD, HYG…","Object, HIP, HD, HYG, TYC…")}/>{standalone&&mobilePanel==="search"&&!query.trim()&&<div className={s.results}><div className={s.shelves}>
   <button type="button" aria-pressed={shelf==="discover"} onClick={()=>setShelf("discover")}>{t("Odkrywaj","Explore")}</button>
   <button type="button" aria-pressed={shelf==="favorites"} onClick={()=>setShelf("favorites")}>{t("Ulubione","Favourites")}</button>
   <button type="button" aria-pressed={shelf==="recent"} onClick={()=>setShelf("recent")}>{t("Ostatnie","Recent")}</button>
 </div>
 {!saved&&<p role="status">{t("Brak miejsca na zapis. Zmiany będą dostępne do zamknięcia aplikacji.","Storage unavailable. Changes last until the app closes.")}</p>}
 {shelf!=="discover" ? <>
   {(shelf==="favorites"?favorites:recent).map(item=>{
     const position=sky?.objects.find(o=>o.id===item.id);
     return <button type="button" key={item.id} onClick={()=>revisit(item)}>
       <strong>{item.name}</strong>
       {position&&<small>{position.alt>=0?t("Nad horyzontem","Above horizon"):t("Pod horyzontem","Below horizon")} · {angle(position.alt)}</small>}
     </button>
   })}
   {shelf==="favorites"&&!favorites.length&&<p>{t("Otwórz kartę obiektu i dotknij zakładki, aby go tu zapisać.","Open an object card and tap the bookmark to save it here.")}</p>}
   {shelf==="recent"&&(recent.length?<button type="button" onClick={()=>setRecent([])}>{t("Wyczyść historię","Clear history")}</button>:<p>{t("Tu pojawią się ostatnio oglądane obiekty.","Recently viewed objects appear here.")}</p>)}
 </> : <><p className={s.searchSuggestionTitle}>{t("Na zdjęciach","In photographs")} · {opticalFields.length+surveyCards.length}</p>
 <PhotoStrip>
   {[...opticalFields].sort((a,b)=>Number(["m101","m76","m13","m81"].includes(b.id))-Number(["m101","m76","m13","m81"].includes(a.id))).map(field => {
     const object = sky?.objects.find(item => item.id===field.id||item.messier && field.id === "m" + item.messier);
     if (!object) return null;
     return <button key={field.id} type="button" onClick={()=>choosePhoto(object)} aria-label={displayObjectName(object,language)+" · "+t("Fotografia, autorzy i licencja","Photograph, credits and licence")}>
       <SkyPreview lazy src={preview(field.id)}/>
       <div className={s.stripCaption}><strong>{displayObjectName(object,language)}</strong><small>{field.id.toUpperCase()} · {t("Autorzy i licencja","Credits and licence")} ↗</small></div>
     </button>;
   })}
   {surveyCards.map(card=>{const object=sky?.objects.find(item=>surveyCardForObject(item,surveyMap)?.id===card.id);return object?<button key={"survey-"+card.id} type="button" onClick={()=>choosePhoto(object)} aria-label={card.name+" · "+t("Fotografia, autorzy i licencja","Photograph, credits and licence")}><SkyPreview lazy src={assetUrl(surveyImageKey(card))}/><div className={s.stripCaption}><strong>{displayObjectName(object,language)}</strong><small>{card.name} · {t("Autorzy i licencja","Credits and licence")} ↗</small></div></button>:null})}
 </PhotoStrip>
 <p className={s.searchSuggestionTitle}>{t("Popularne obiekty","Popular objects")}</p>{(sky?.objects??[]).filter(o=>[31,42,45,13,57].includes(o.messier??0)||["ksiezyc","jowisz","saturn","mars"].includes(o.id)).slice(0,9).map(o=><button type="button" key={o.id} onClick={()=>choose(o)}><strong>{displayObjectName(o,language)}</strong><small>{o.alt>=0?t("Nad horyzontem","Above horizon"):t("Pod horyzontem","Below horizon")} · {angle(o.alt)}</small></button>)}<p>{t("Wpisz nazwę, numer Messiera, NGC, IC, HIP, HD, HYG lub TYC.","Enter a name, Messier, NGC, IC, HIP, HD, HYG or TYC designation.")}</p></>}</div>}{query.trim()&&<div className={s.results}>{lookup&&lookupObject&&<button type="button" onClick={()=>chooseCatalogue(lookup,true)}><strong>{query.toUpperCase()}</strong><small>{angle(lookupObject.alt)} · {lookupObject.alt>=0?t("nad horyzontem","above horizon"):t("pod horyzontem","below horizon")} · {lookup[2].toFixed(2)} mag</small></button>}{ngcMatches.map(r=><button type="button" key={r.id} onClick={()=>chooseNgc(r)}><strong>{r.id} {r.name}</strong><small>OpenNGC · {r.mag!=null?r.mag.toFixed(1)+" mag":t("jasność niepodana","magnitude unavailable")}</small></button>)}{matches.length?matches.map(p=><button type="button" key={p.id} onClick={()=>choose(p)}><strong>{displayObjectName(p,language)}</strong><small>{angle(p.alt)} · {p.alt>=0?t("nad horyzontem","above horizon"):t("pod horyzontem","below horizon")}</small></button>):!lookup&&!ngcMatches.length&&<p>{wantsNgc?ngcError?t("Katalog NGC/IC niedostępny.","NGC/IC catalogue unavailable."):ngcRows===null?t("Wczytywanie katalogu NGC/IC…","Loading NGC/IC catalogue…"):t("Brak tego obiektu.","Object not found."):(parseCatalogueQuery(query)||parseTychoQuery(query))?lookupStatus==="pending"?t("Szukam identyfikatora katalogowego…","Searching catalogue ID…"):lookupStatus==="error"?t("Katalog identyfikatorów chwilowo niedostępny.","Identifier catalogue temporarily unavailable."):t("Brak tego identyfikatora w katalogu widocznych gwiazd.","This identifier is not in the visible star catalogue."):t("Brak obiektu w katalogu. Spróbuj np. HIP 32349.","Object not found. Try e.g. HIP 32349.")}</p>}</div>}</div>{standalone?<button className={s.icon} type="button" onClick={toggleClean} aria-label={t("Czysty widok","Clean view")}><EyeOff size={20}/></button>:<button className={s.icon} type="button" onClick={()=>{setHelp(v=>!v);setAppearance(false)}} aria-label={t("Pomoc i źródła","Help and sources")}><Info size={20}/></button>}</header>
 {standalone?<div className={s.status+" "+s.topChrome}>
 <div className={s.topSummary}>
 <button type="button" data-guide="site" className={s.topLocation} onClick={chooseLocation} aria-expanded={!!locationPanel} aria-haspopup="dialog" aria-label={t("Zmień miejsce obserwacji","Change observation site")} title={gpsIssue||location.zone}><MapPin size={16}/><span>{locationLabel(location,language)}</span>{gpsIssue&&<b className={s.topGpsWarning} aria-hidden="true">!</b>}<ChevronDown size={14}/></button>
 <button type="button" data-guide="time" className={s.topTimeToggle} onClick={()=>togglePanel("time")} aria-label={t("Czas obserwacji","Observation time controls")} aria-expanded={mobilePanel==="time"} aria-controls="wss-top-time">{speed===0?<Pause size={16} aria-label={t("Pauza","Paused")}/>:<Clock3 size={16}/>}<span>{time===null?"—":clockAt(time)}</span><ChevronDown size={15}/></button>
 <button type="button" data-guide="targets" className={s.topObjects} onClick={openUserTargets} aria-label={t("Moje obiekty","My objects")} title={t("Moje obiekty","My objects")}><Plus size={17}/><span>{t("Obiekty","Objects")}</span></button>
 </div>
 <div id="wss-top-time" className={s.topDrawer} data-open={mobilePanel==="time"} inert={mobilePanel!=="time"} aria-hidden={mobilePanel!=="time"}><div className={s.topDrawerInner}><ObservatoryTime zone={zone} time={time} speed={speed} onSpeed={changeRate} onNow={nowClock} onLocal={setLocal} onInstant={setInstant} error={dateError}/></div></div>
 </div>:<div className={s.status}>{!standalone&&<ObservatoryLanguageSwitch/>}<button type="button" className={s.statusPlace} onClick={chooseLocation} aria-label={t("Zmień miejsce obserwacji","Change observation site")} title={gpsIssue||location.zone}><MapPin size={16}/><span>{locationLabel(location,language)}</span><ChevronDown size={14}/></button><button className={s.statusPlace} type="button" onClick={openUserTargets} aria-label={t("Moje obiekty","My objects")}><Plus size={16}/><span>{t("Moje obiekty","My objects")}</span></button><span> {time===null?t("Ładowanie","Loading"):clockAt(time)} · {sky&&sky.sunAlt>=0?t("Dzień","Day"):sky&&sky.sunAlt>-18?t("Zmierzch","Twilight"):t("Noc","Night")}{gpsIssue?t(" · GPS nieodświeżony"," · GPS not refreshed"):""}</span></div>}
 {!standalone&&<aside className={s.tools}><button type="button" className={s.icon} onClick={toggleClean} aria-label={t("Ukryj interfejs","Hide controls")} title={t("Czysty widok","Clean view")}><EyeOff/></button><button type="button" className={s.icon} aria-pressed={infrared} title={infrared?t("Wróć do naturalnego nieba","Return to natural sky"):t("Włącz podczerwień","Enable infrared")} aria-label={infrared?t("Wyłącz podczerwień","Disable infrared"):t("Włącz podczerwień","Enable infrared")} onClick={()=>setInfrared(v=>!v)}>IR</button><button type="button" className={s.icon} onClick={()=>move(zoomCamera(poseRef.current,.8))} aria-label={t("Przybliż","Zoom in")}><Plus/></button><button type="button" className={s.icon} onClick={()=>move(zoomCamera(poseRef.current,1.25))} aria-label={t("Oddal","Zoom out")}><Minus/></button><button type="button" className={s.icon} aria-pressed={grid} onClick={()=>setGrid(v=>!v)} aria-label={t("Siatka wysokości","Altitude grid")}><Grid3X3/></button><button type="button" className={s.icon} aria-pressed={ground} onClick={()=>changeGround(!ground)} aria-label={ground?t("Ukryj grunt","Hide ground"):t("Pokaż grunt","Show ground")} title={ground?t("Ukryj grunt","Hide ground"):t("Pokaż grunt","Show ground")}><Mountain/></button><button type="button" className={s.icon} aria-pressed={figures} onClick={()=>setFigures(v=>!v)} aria-label={t("Linie gwiazdozbiorów","Constellation lines")} title={t("Linie gwiazdozbiorów","Constellation lines")}><Network/></button><button type="button" className={s.icon} aria-expanded={appearance} onClick={()=>{setAppearance(v=>!v);setHelp(false)}} aria-label={t("Jasność i wygląd nieba","Brightness and sky appearance")} title={t("Jasność nieba","Sky brightness")}><Sun/></button><button type="button" className={s.icon} onClick={()=>{setTracking(false);move(initialPose)}} aria-label={t("Widok południowy","South-facing view")}><Compass/></button>{!standalone&&<button type="button" className={s.icon} onClick={fullscreen} aria-label={full?t("Wyjdź z pełnego ekranu","Exit fullscreen"):t("Pełny ekran","Fullscreen")}>{full?<Minimize/>:<Maximize/>}</button>}</aside>}
 {standalone&&mobilePanel===null&&!help&&<div className={s.nativeQuick}>
 {chosen&&<button type="button" aria-label={t("Karta obiektu","Object card")} onClick={()=>togglePanel("object")}>ⓘ</button>}<button type="button" aria-label={t("Moje ulubione","My favourites")} onClick={()=>{setShelf("favorites");togglePanel("search")}}>★</button><button type="button" onClick={()=>move(zoomCamera(poseRef.current,.8))} aria-label={t("Przybliż","Zoom in")}><Plus size={20}/></button><button type="button" onClick={()=>move(zoomCamera(poseRef.current,1.25))} aria-label={t("Oddal","Zoom out")}><Minus size={20}/></button><button type="button" onClick={()=>{stopAim();setTracking(false);move(initialPose)}} aria-label={t("Przywróć widok południowy","Restore south-facing view")}>S</button>
 <button type="button" aria-label={t("Linie gwiazdozbiorów","Constellation lines")} title={t("Linie gwiazdozbiorów","Constellation lines")} aria-pressed={figures} onClick={()=>setFigures(v=>!v)}>
   <svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
     <path d="M3 16 8 6l7 6 6-7M15 12l3 7" stroke="currentColor" strokeWidth="1.35" fill="none"/>
     <circle cx="3" cy="16" r="1.7"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="1.8"/><circle cx="21" cy="5" r="1.5"/><circle cx="18" cy="19" r="1.5"/>
   </svg>
 </button>
 <button type="button" aria-label={t("Atmosfera","Atmosphere")} title={atmosphere?t("Wyłącz atmosferę","Disable atmosphere"):t("Włącz atmosferę","Enable atmosphere")} aria-pressed={atmosphere} onClick={()=>setAtmosphere(v=>!v)}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2 19Q12 11 22 19M2 14Q12 5 22 14M5 7Q12 2 19 7"/></svg></button>
 <button type="button" aria-label={t("Horyzont i grunt","Horizon and ground")} title={t("Horyzont i grunt","Horizon and ground")} aria-pressed={ground} onClick={()=>changeGround(!ground)}><Mountain size={21}/></button>
 <button type="button" aria-pressed={infrared} onClick={()=>setInfrared(v=>!v)} aria-label={infrared?t("Wyłącz podczerwień","Disable infrared"):t("Włącz podczerwień","Enable infrared")}>IR</button></div>}
 {!standalone&&!ground&&<div className={s.groundNotice}>{t("Grunt ukryty · widok symulacyjny","Ground hidden · simulated view")} <button type="button" onClick={()=>changeGround(true)}>{t("Przywróć grunt","Restore ground")}</button></div>}
 <div className={s.imageMode}><span>{imageStatus==="2mass:ready"?t("PODCZERWIEŃ · 2MASS","INFRARED · 2MASS"):imageStatus.startsWith("local:")?t("NIEBO · FOTOGRAFIE WSS","SKY · WSS PHOTOGRAPHS"):imageStatus.endsWith(":fallback")?t("NIEBO · OCZEKIWANIE NA KAFELKI","SKY · WAITING FOR TILES"):t("NIEBO NATURALNE","NATURAL SKY")}</span>{infrared?<button type="button" onClick={()=>setInfrared(false)}>{t("Wyłącz IR ×","Disable IR ×")}</button>:<button type="button" aria-pressed={opticalDetail} onClick={()=>setOpticalDetail(v=>!v)}>{opticalDetail?t("Detal optyczny: auto","Optical detail: auto"):t("Detal optyczny: wył.","Optical detail: off")}</button>}<small>{infrared?t("Archiwalne dane 2MASS / IPAC / NASA / NSF","Archival 2MASS / IPAC / NASA / NSF data"):imageStatus.startsWith("local:")?<>{t("Fotografie archiwalne, barwy kompozytowe","Archival photographs, composite colours")} · {imageStatus.includes("@approximate")?t("Pozycja kadru przybliżona","Approximate image position"):imageStatus.includes("@avm")?t("WCS z metadanych AVM","WCS from AVM metadata"):t("WCS z plate solving","WCS from plate solving")} · {opticalFields.filter(f=>imageStatus.slice(6).split(",").some(t=>t.split("@")[0]===f.id)).map(f=><a key={f.id} href={f.source} target="_blank" rel="noreferrer">{f.name}: {f.credit} · </a>)}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></>:opticalDetail?t("Lokalne fotografie: ","Local photographs: ")+opticalFields.length+t(" pól · auto przy zbliżeniu"," fields · auto when zooming"):t("Symulacja gwiazd katalogowych","Catalogue star simulation")} · <a href={assetUrl("CREDITS.txt")} target="_blank" rel="noreferrer">{t("Źródła","Sources")}</a></small></div>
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
     }}>{t("Celuję w","Pointing at")} {displayObjectName(chosen,language)} · {t("skalibruj","calibrate")}</button>}
     {aiming&&bias!==0&&<button type="button" onClick={()=>setBias(0)}>{t("Cofnij korektę","Undo calibration")}</button>}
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
 {chosen&&<section key={chosen.id} className={s.detail} aria-label={t("Informacje o obiekcie","Object details")}><div><span>{isUserTargetId(chosen.id)?t("OBIEKT UŻYTKOWNIKA","USER OBJECT"):orbital?t("SATELITA","SATELLITE"):chosen.kind==="solar"?t("UKŁAD SŁONECZNY","SOLAR SYSTEM"):chosen.kind==="star"?t("GWIAZDA","STAR"):t("GŁĘBOKI KOSMOS","DEEP SKY")}</span><button type="button" onClick={()=>{setSelected(null);setPickedStar(null);setTracking(false);setMobilePanel(null)}} aria-label={t("Zamknij informacje","Close details")}><X size={21}/></button><button type="button" className={s.mobileDismiss} onClick={()=>setMobilePanel(null)} aria-label={t("Zwiń informacje bez odznaczania","Collapse details without deselecting")}>{t("Zwiń","Collapse")}</button></div> <h2>{chosen.id==="iss"&&<StationIcon/>}{displayObjectName(chosen,language)}</h2><p className={s.altitude}>{chosen.alt>=0?t("Nad horyzontem","Above horizon"):t("Pod horyzontem","Below horizon")} · {angle(chosen.alt)} · {directions[Math.round(chosen.az/45)%8]}</p>{standalone&&<div className={s.objectQuick}>{telescopeEnabled&&<button type="button" onClick={openTelescope}><Crosshair size={19}/><span>{t("Teleskop","Telescope")}</span></button>}<button type="button" onClick={()=>{center(chosen);setTracking(true);openSky()}}><Crosshair size={19}/><span>{t("Wycentruj","Centre")}</span></button>{(chosen.kind==="deep"||disc)&&<button type="button" onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,disc?Math.max(MIN_FOV,disc.diameter*(chosen.id==="saturn"?6:2.5)*Math.max(1,(host.current?.clientHeight??1)/(host.current?.clientWidth||1))):chosen.id==="sgr"?.005:objectFov(chosen.angularSize)));openSky()}}><ZoomIn size={19}/><span>{t("Zbliż","Zoom in")}</span></button>}{!orbital&&!selectedMotion&&<button type="button" aria-pressed={pathOn} onClick={()=>{setPathOn(v=>!v);openSky()}}><Route size={19}/><span>{pathOn?t("Ukryj trasę","Hide path"):t("Pokaż trasę","Show path")}</span></button>}{selectedPhoto&&<button type="button" onClick={()=>setPhotoOpen(true)}><Eye size={19}/><span>{t("Zdjęcie","Photo")}</span></button>}</div>}
 <div className={s.navActions}>
 {atlasCardUrl(chosen,catalogue.solarLinks)?<a href={atlasCardUrl(chosen,catalogue.solarLinks)!} target="_blank" rel="noopener noreferrer">{t("Przejdź do Atlasu","Open Atlas")} <ArrowUpRight size={17}/></a>:<p className={s.atlasUnavailable}>{t("Brak powiązanej karty w Atlasie.","No linked Atlas entry.")}</p>}
 {standalone&&<div className={s.targetTools}>
   <button type="button" aria-pressed={tracking} onClick={()=>{if(!tracking)center(chosen);setTracking(!tracking)}}><Crosshair size={18}/>{tracking?t("Przestań śledzić","Stop tracking"):t("Śledź","Track")}</button>
   <button type="button" onClick={toggleFavorite} aria-pressed={favorite} aria-label={favorite?t("Usuń z ulubionych","Remove from favorites"):t("Dodaj do ulubionych","Add to favorites")}>
     <Bookmark size={18} fill={favorite?"currentColor":"none"}/>{favorite?"W ulubionych":"Zapisz"}
   </button>
   {localField&&<button type="button" onClick={()=>setPhotoOpen(true)} aria-label={t("Powiększ fotografię","Enlarge photo")}>
     <SkyPreview src={preview(localField.id)}/>
   </button>}
 </div>}
</div>
 {moonImages[chosen.id]&&<figure className={s.moonPlate}><img src={moonImages[chosen.id].url} alt={chosen.name}/><figcaption><a href={moonImages[chosen.id].source} target="_blank" rel="noreferrer">{moonImages[chosen.id].credit}</a></figcaption></figure>}
 {fieldNote(chosen,starMeta,language)&&<p className={s.fieldNote}>{fieldNote(chosen,starMeta,language)}</p>}{orbital&&!selectedMotion&&chosen.note&&<p className={s.fieldNote}>{t("Dane orbitalne:","Orbital data:")} {language==="en"?chosen.noteEn??chosen.note:chosen.note}</p>}
 <dl><div><dt>{t("Wysokość","Altitude")}</dt><dd>{angle(chosen.alt)}</dd></div><div><dt>{t("Azymut","Azimuth")}</dt><dd>{angle(chosen.az)}</dd></div>{chosen.mag!==undefined&&<div><dt>{t("Magnitudo","Magnitude")}</dt><dd>{chosen.mag.toFixed(2)}</dd></div>}{eqInfo&&<><div><dt>RA ({eqInfo.epoch})</dt><dd>{eqInfo.ra.toFixed(4)} h</dd></div><div><dt>{t("Deklinacja","Declination")} ({eqInfo.epoch})</dt><dd>{angle(eqInfo.dec)}</dd></div>{eqInfo.distanceAu!==undefined&&<div><dt>{t("Odległość od obserwatora","Distance from observer")}</dt><dd>{chosen.id==="ksiezyc"?Math.round(eqInfo.distanceAu*149597870.7).toLocaleString(language==="pl"?"pl-PL":"en-US")+" km":eqInfo.distanceAu.toFixed(3)+" au"}</dd></div>}</>}{pickedStar&&<>{pickedStar[3]!==null&&<div><dt>{t("Indeks B−V","B−V index")}</dt><dd>{pickedStar[3].toFixed(2)}</dd></div>}{starMeta?.hyg&&<div><dt>HYG</dt><dd>{starMeta.hyg}</dd></div>}{starMeta?.tyc&&<div><dt>Tycho-2</dt><dd>{starMeta.tyc}</dd></div>}{starMeta?.spectrum&&<div><dt>{t("Typ widmowy","Spectral type")}</dt><dd>{starMeta.spectrum}</dd></div>}{starMeta?.distance!==undefined&&<div><dt>{t("Odległość","Distance")}</dt><dd>{(starMeta.distance*3.26156).toFixed(1)} {t("l.św.","ly")}</dd></div>}</>}{disc&&<div><dt>{t("Średnica","Diameter")}</dt><dd>{disc.diameter<1/60?(disc.diameter*3600).toFixed(2)+"″":(disc.diameter*60).toFixed(2)+"′"}</dd></div>}</dl>{pickedStar&&<p>{starMeta?[starMeta.tyc?"TYC "+starMeta.tyc+t(" · V i B−V przeliczone w przybliżeniu"," · Approximate Johnson V and B−V"):"",starMeta.hip?"HIP "+starMeta.hip:"",starMeta.hd?"HD "+starMeta.hd:"",starMeta.hr?"HR "+starMeta.hr:"",starMeta.bayer,starMeta.flam,starMeta.con].filter(Boolean).join(" · "):t("Pozycja i jasność katalogowa; identyfikator źródłowy niedostępny.","Catalogue position and magnitude; source identifier unavailable.")}</p>}{chosen.constellation&&<p>{t("Gwiazdozbiór:","Constellation:")} {displayConstellation(chosen.constellation,language)}</p>}{events.state!=="unavailable"&&<div className={s.riseSet}><strong>{t("Widoczność w ciągu doby","Visibility during the day")}</strong><span>{t("Wschód:","Rise:")} {events.rise!==undefined?clockAt(events.rise).slice(0,5)+(dayAt(events.rise)!==day?t(" (+1 dzień)"," (+1 day)"):""):t("Brak","None")}</span><span>{t("Zachód:","Set:")} {events.set!==undefined?clockAt(events.set).slice(0,5)+(dayAt(events.set)!==day?t(" (+1 dzień)"," (+1 day)"):""):t("Brak","None")}</span><small>{events.state==="above"?t("Całą dobę nad horyzontem.","Above horizon all day."):events.state==="below"?t("Całą dobę pod horyzontem.","Below horizon all day."):t("Przybliżone przejścia przez 0°; bez lokalnych przeszkód.","Approximate 0° crossings, excluding local obstructions.")}</small></div>}{chosen.messier&&<p>{chosen.aliases} {chosen.mag!==undefined?" · "+chosen.mag.toFixed(1)+" mag":""}{chosen.angularSize?" · "+chosen.angularSize+"′":""}</p>}{!standalone&&chosen.kind==="deep"&&<button type="button" className={s.photoButton} onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,objectFov(chosen.angularSize)));setMobilePanel(null)}}>{t("Zbliż w planetarium","Zoom in planetarium")}</button>}{!standalone&&selectedPhoto&&<button type="button" className={s.photoButton} onClick={()=>setPhotoOpen(true)}>{t("Zobacz zdjęcie teleskopowe","View telescope photograph")}</button>}{disc&&<p>Oświetlenie tarczy: {(disc.phase*100).toLocaleString(language==="en"?"en-GB":"pl-PL",{maximumFractionDigits:3})}%</p>}<div className={s.actions}>{!standalone&&<><button type="button" onClick={()=>{center(chosen);setTracking(true);setMobilePanel(null)}}><Crosshair size={15}/> {t("Wycentruj","Centre")}</button><button type="button" aria-pressed={pathOn} onClick={()=>setPathOn(v=>!v)}><Route size={15}/> {pathOn?t("Ukryj trasę","Hide path"):t("Pokaż trasę","Show path")}</button></>}{!standalone&&disc&&<button type="button" onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,Math.max(MIN_FOV,disc.diameter*(chosen.id==="saturn"?6:2.5)*Math.max(1,(host.current?.clientHeight??1)/(host.current?.clientWidth||1)))))}}>{t("Zbliż tarczę","Zoom in on disc")}</button>}</div>{satellite&&<p>{satellite.occulted?t("Aktualnie za tarczą Jowisza (model przybliżony).","Currently behind Jupiter's disc (approximate model)."):t("Księżyc galileuszowy Jowisza.","Galilean moon of Jupiter.")}</p>}{chosen.id==="jowisz"&&<button className={s.moonsView} type="button" onClick={()=>{if(chosen.alt<0)setGround(false);setTracking(true);move(cameraPose(chosen.az,chosen.alt,1.2))}}>{t("Zobacz księżyce Jowisza","View Jupiter’s moons")}</button>}{!orbital&&pathOn&&<small>{t("Tor od południa do następnego południa","Path from noon to the following noon")}{ground?t(", tylko nad horyzontem",", above horizon only"):t(", również pod horyzontem",", including below horizon")}.</small>}</section>}
 {photoOpen&&selectedPhoto&&chosen&&<section className={s.photoOverlay} role="dialog" aria-label={t("Fotografia astronomiczna","Astronomical photograph")}><div><header><div><small>{t("FOTOGRAFIA ASTRONOMICZNA","ASTRONOMICAL PHOTOGRAPH")}</small><h2>{chosen.id==="iss"&&<StationIcon/>}{displayObjectName(chosen,language)}</h2></div><button type="button" onClick={closePhoto} aria-label={t("Zamknij fotografię","Close photo")}>×</button></header><a href={selectedPhoto.source} target="_blank" rel="noreferrer">{localField?<LargePhoto key={localField.id} id={localField.id} preview={selectedPhoto.url} name={chosen.name}/>:<img src={selectedPhoto.url} alt={chosen.name} referrerPolicy="no-referrer"/>}</a><p>{selectedPhoto.note} {t("Długa ekspozycja odsłania szczegóły niewidoczne gołym okiem.","Long exposures reveal details invisible to the naked eye.")}</p><p className={s.fullPhotoCredit}><strong>{t("Autorzy i licencja:","Credits and licence:")}</strong> <a href={selectedPhoto.source} target="_blank" rel="noreferrer">{selectedPhoto.credit}</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>{photoReturn.current&&<button className={s.photoButton} type="button" onClick={()=>{photoReturn.current=null;setPhotoOpen(false);setMobilePanel("object")}}>{t("Informacje o obiekcie","Object details")}</button>}<button className={s.photoButton} onClick={closePhoto}>{photoReturn.current?t("Wróć do galerii","Back to gallery"):t("Powrót do obserwacji","Back to observing")}</button></div></section>}
 {appearance&&<section className={s.appearance} aria-label={t("Wygląd nieba","Sky appearance")}><div><h2>{t("Wygląd nieba","Sky appearance")}</h2><button type="button" onClick={()=>setAppearance(false)} aria-label={t("Zamknij ustawienia wyglądu","Close appearance settings")}>×</button></div><label htmlFor="sky-brightness">{t("Jasność wizualna","Visual brightness")} <strong>{Math.round(brightness*100)}%</strong></label><input id="sky-brightness" type="range" min=".7" max="2" step=".05" value={brightness} onChange={e=>setBrightness(clampBrightness(Number(e.target.value)))}/><div className={s.exposurePresets}>{[{label:t("Ciemne","Dark"),v:.8},{label:t("Czytelne","Clear"),v:DEFAULT_BRIGHTNESS},{label:t("Jasne","Bright"),v:1.85}].map(p=><button type="button" key={p.label} aria-pressed={Math.abs(p.v-brightness)<.01} onClick={()=>setBrightness(p.v)}>{p.label}</button>)}</div><label htmlFor="sky-bortle">{t("Zanieczyszczenie światłem","Light pollution")} <strong>{bortle}/9</strong></label><input id="sky-bortle" type="range" min="1" max="9" step="1" value={bortle} onChange={e=>setBortle(clampBortle(Number(e.target.value)))}/><div className={s.exposurePresets}>{[{label:t("Ciemne niebo","Dark sky"),v:1},{label:t("Wieś","Countryside"),v:4},{label:t("Miasto","City"),v:8}].map(p=><button type="button" key={p.v} aria-pressed={bortle===p.v} onClick={()=>setBortle(p.v)}>{p.label}</button>)}</div><label>{t("Krajobraz","Landscape")} <select aria-label={t("Krajobraz","Landscape")} value={terrain} onChange={e=>setTerrain(e.target.value==="flat"?"flat":"natural")}><option value="natural">{t("Fotograficzny (Tatry)","Photographic (Tatras)")}</option><option value="flat">{t("Płaski horyzont","Flat horizon")}</option></select></label><label className={s.milkyToggle}><input type="checkbox" checked={milkyWay} onChange={e=>setMilkyWay(e.target.checked)}/> {t("Pas Drogi Mlecznej","Milky Way band")}</label><label className={s.milkyToggle}><input type="checkbox" checked={ground} onChange={e=>setGround(e.target.checked)}/> {t("Widoczny grunt","Ground visible")}</label><label className={s.milkyToggle}><input type="checkbox" checked={atmosphere} onChange={e=>setAtmosphere(e.target.checked)}/> {t("Atmosfera i światło dzienne","Atmosphere and daylight")}</label><p>{t("Księżyc i zmierzch rozjaśniają niebo automatycznie. Skala Bortle jest przybliżonym ustawieniem wizualnym, nie pomiarem dla miasta.","Moonlight and twilight brighten the sky automatically. The Bortle scale is an approximate visual setting, not a city measurement.")} {landReady?t("Krajobraz: Stara Lesna / Ľubomír Hambálek, panorama z przezroczystym horyzontem, nie zdjęcie wybranego miasta.","Landscape: Stara Lesna / Ľubomír Hambálek, transparent-horizon panorama, not a photograph of the selected city."):t("Krajobraz: tekstura zastępcza (panorama niedostępna).","Landscape: fallback texture (panorama unavailable).")} {t("Jasność ekranu nie jest prognozą widoczności.","Screen brightness does not predict visibility.")} {detailReady?t("Droga Mleczna: mapa NASA SVS / Gaia DR2 (do 8K) lub fotograficzne tło zastępcze ESO.","Milky Way: NASA SVS / Gaia DR2 map (up to 8K) or ESO photographic fallback."):photoReady?t("Droga Mleczna: starsza, rozmyta panorama zastępcza ESO.","Milky Way: older blurred ESO panorama fallback."):t("Tło zastępcze: ilustracyjny pas Galaktyki.","Fallback: illustrative Galactic band.")}</p></section>}
 {help&&<section className={s.help}><button type="button" onClick={()=>setHelp(false)} aria-label={t("Zamknij pomoc","Close help")}>×</button><h2>{t("Jak obserwować?","How to observe?")}</h2><button className={s.namesToggle} type="button" aria-expanded={nearbyNgc} onClick={()=>setNearbyNgc(v=>!v)}>{t("Obiekty NGC/IC w kierunku obserwacji","NGC/IC objects in view")}</button>{nearbyNgc&&<div>{ngcError?<p>{t("Katalog niedostępny.","Catalogue unavailable.")}</p>:!nearbyObjects?<p>{t("Wczytywanie katalogu…","Loading catalogue…")}</p>:<><p>{nearbyObjects.total} {t("obiektów w przybliżonym stożku widzenia. Najbliższe środka:","objects in the approximate field of view. Closest to the centre:")}</p>{nearbyObjects.matches.map(({object:r,distanceDeg})=><button className={s.namesToggle} type="button" key={r.id} onClick={()=>{chooseNgc(r);setHelp(false)}}>{r.id} {r.name} · {distanceDeg.toFixed(2)}°</button>)}</>}</div>}<p>{t("Wyszukanie obiektu pod horyzontem automatycznie ukrywa grunt, bez zmiany daty ani położenia. Możesz go przywrócić ikoną krajobrazu. Pozycje 16 dodatkowych księżyców są dostępne od 1.12.2026 do 1.02.2027 (czas TDB, NASA/JPL Horizons). Poza tym okresem ich znaczniki znikają. Księżyce Jowisza są oznaczane przy zbliżeniu; zakrycia są przybliżone, zaćmienia i cienie nie są modelowane. Pierścienie Saturna mają obliczane nachylenie, a pasma są ilustracyjne. Przeciągnij niebo, użyj kółka myszy lub dwóch palców, aby przybliżyć. Wyszukaj planetę albo obiekt Atlasu. Zmień datę, godzinę i miasto. Tarcze Słońca, Księżyca i planet mają obliczane rozmiary kątowe i oświetlenie; małe znaczniki ułatwiają odnalezienie. Tekstury są statycznymi mapami ilustracyjnymi, nie bieżącymi fotografiami; Wenus pokazuje chmury, a Słońce obraz poglądowy. Orientacja szczegółów powierzchni jest przybliżona. Nigdy nie obserwuj Słońca przez teleskop bez właściwego filtra.","Finding an object below the horizon automatically hides the ground without changing the date or location. Restore it using the landscape icon. Positions of the 16 additional moons are available from 1 December 2026 to 1 February 2027 (TDB, NASA/JPL Horizons); their markers disappear outside this period. Jupiter's moons are labelled when zooming in. Occultations are approximate; eclipses and shadows are not modelled. Saturn's ring tilt is calculated, but the bands are illustrative. Drag the sky and use the mouse wheel or a two-finger pinch to zoom. Search for a planet or Atlas object. Change the date, time and location. The angular sizes and illumination of the Sun, Moon and planets are calculated; small markers help you find them. Textures are static illustrative maps, not current photographs. Venus shows clouds and the Sun is illustrative. Surface orientation is approximate. Never observe the Sun through a telescope without a suitable solar filter.")}</p><p>{t("Linie i polskie nazwy obejmują wszystkie 88 gwiazdozbiorów (d3-celestial / Olaf Frohn, BSD-3-Clause), w tym obie części Węża. Linie są umownymi figurami, nie oficjalnymi granicami IAU. Trójkąt Letni jest dodatkowym asteryzmem WSS. Nazwy są ukrywane przy bardzo dużym zbliżeniu; nakładające się etykiety są pomijane. Atmosfera i krajobraz są przybliżonym modelem wizualnym; skala Bortle jest ustawieniem użytkownika, nie pomiarem lokalnym. Wpływ Księżyca uwzględnia fazę i wysokość. Tło Drogi Mlecznej: NASA Goddard SVS / ESA Gaia DR2 (mapa bez jasnego katalogu Hipparcos/Tycho), alternatywnie ESO/S. Brunier CC BY 4.0. Katalogi HYG i Tycho-2 dostarczają klikalne gwiazdy; słabsze źródła w mapie tła nie są osobnymi znacznikami. Krajobraz: Stara Lesna Meadows / Ľubomír Hambálek, CC BY-SA 4.0, z maską przezroczystości; oświetlenie symulowane. Zastępcza panorama: Poly Haven, CC0. Nie odwzorowuje wybranego miasta. W razie błędu ładowania używamy tła zastępczego. Katalog HYG zawiera 5 070 jasnych, 36 417 słabszych do 8 mag oraz dodatkowe źródła do 12 mag, jeśli dostępne; kliknij dowolną widoczną gwiazdę, aby sprawdzić jej dane. Granica jasności zależy od pola widzenia i jest ustawieniem graficznym, nie przewidywaniem zasięgu teleskopu. Katalog gwiazd nie uwzględnia jeszcze ruchu własnego ani refrakcji atmosferycznej. Pozycje oblicza Astronomy Engine. Gwiazdy: HYG v41, David Nash / Astronexus, CC BY-SA 4.0; Tycho-2 (Høg i in., 2000), BSD-2-Clause. Tekstury planet: Solar System Scope, CC BY 4.0.","The lines and constellation names cover all 88 constellations (d3-celestial / Olaf Frohn, BSD-3-Clause), including both parts of Serpens. Lines are conventional figures, not official IAU boundaries. The Summer Triangle is an additional WSS asterism. Names are hidden at extreme magnification and overlapping labels are omitted. Atmosphere and landscape are approximate visual models. The Bortle scale is a user setting, not a local measurement. Moonlight takes phase and altitude into account. Milky Way background: NASA Goddard SVS / ESA Gaia DR2 (map without the bright Hipparcos/Tycho catalogue), or ESO/S. Brunier CC BY 4.0 as a fallback. HYG and Tycho-2 provide selectable stars; fainter sources in the background are not individual markers. Landscape: Stara Lesna Meadows / Ľubomír Hambálek, CC BY-SA 4.0, with a transparency mask and simulated lighting. Fallback panorama: Poly Haven, CC0. It does not represent the selected city. A fallback is used if the image cannot load. HYG includes 5,070 bright stars, 36,417 fainter stars to magnitude 8 and additional sources to magnitude 12 when available. Tap any visible catalogue star to inspect its data. The magnitude limit depends on the field of view and is a visual setting, not a prediction of telescope reach. Stellar proper motion and atmospheric refraction are not modelled. Positions are calculated by Astronomy Engine. Star data: HYG v41, David Nash / Astronexus, CC BY-SA 4.0; Tycho-2 (Høg et al., 2000), BSD-2-Clause. Planet textures: Solar System Scope, CC BY 4.0.")}</p><button className={s.namesToggle} type="button" aria-pressed={starNames} onClick={()=>setStarNames(v=>!v)}>{t("Nazwy jasnych gwiazd:","Bright star names:")} {starNames?t("włączone","on"):t("wyłączone","off")}</button><a href={assetUrl("CREDITS.txt")} target="_blank" rel="noreferrer">{t("Źródła i licencja katalogu","Catalogue sources and licence")}</a> · <Link href="/#niebo">{t("Planer obserwacji","Observation planner")}</Link></section>}
 {(error||starError)&&<div className={s.warning}>{error||(starError?t("Katalog gwiazd niedostępny.","Star catalogue unavailable."):"")} <Link href="/#niebo">Planer</Link></div>}{catalogueError&&<span className={s.atlasNotice}>Atlas offline · katalogi lokalne aktywne</span>}

 {!standalone&&<footer className={s.footer}>{milkyWay&&photoReady&&<div className={s.skyCredit}><a href="https://svs.gsfc.nasa.gov/4851/" target="_blank" rel="noreferrer">NASA SVS / ESA Gaia</a> · <a href="https://www.eso.org/public/images/eso0932a/" target="_blank" rel="noreferrer">ESO/S. Brunier (CC BY 4.0, zapas)</a>{landReady&&ground&&terrain==="natural"&&<> · <a href="https://stellarium.org/landscapes-europe.html" target="_blank" rel="noreferrer">Ľ. Hambálek / CC BY-SA 4.0</a></>}</div>}<div className={s.hint}>{starCount?(starCount+streamCount).toLocaleString(language==="pl"?"pl-PL":"en-US")+t(" gwiazd w katalogu"," stars in catalogue")+(faintError||deepError?t(" (częściowy katalog)"," (partial catalogue)"):faintRequested&&starCount===5070?t(" · Doczytywanie słabszych…"," · Loading fainter stars…"):""):t("Ładowanie katalogu","Loading catalogue")} · {t("Przeciągnij, aby rozejrzeć się","Drag to look around")} <span>{t("· Kółko / gest szczypania: zoom","· Wheel / pinch: zoom")}</span></div><div className={s.clock}><label>{t("Miejsce","Location")}<button type="button" className={s.footerLocation} onClick={chooseLocation}>{locationLabel(location,language)}</button></label><label>{t("Data","Date")}<input type="date" min="1900-01-01" max="2100-12-31" value={day} onChange={e=>{if(time!==null)setLocal(e.target.value,clockAt(time))}}/></label><label>{t("Godzina lokalna","Local time")}<input type="time" step="1" value={time===null?"":clockAt(time)} onChange={e=>setLocal(day,e.target.value)}/></label><div className={s.play}><button type="button" aria-label={t("Cofnij godzinę","Go back one hour")} onClick={()=>changeTime(-60)}><ChevronLeft size={18}/></button><button type="button" aria-label={speed?t("Pauza","Pause"):t("Przyspiesz czas","Accelerate time")} onClick={()=>setSpeed(v=>v?0:600)}>{speed?<Pause size={18}/>:<Play size={18}/>}</button><button type="button" aria-label={t("Przesuń o godzinę","Advance one hour")} onClick={()=>changeTime(60)}><ChevronRight size={18}/></button><button type="button" onClick={()=>{setSpeed(1);setTime(Date.now())}}>{t("Teraz","Now")}</button></div><label>{t("Tempo","Speed")}<select aria-label={t("Tempo symulacji","Simulation speed")} value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={0}>{t("Pauza","Pause")}</option><option value={1}>1×</option><option value={60}>60×</option><option value={600}>600×</option><option value={-600}>−600×</option></select></label></div>{dateError&&<p role="alert">{dateError}</p>}</footer>}
 {standalone&&mobilePanel==="settings"&&<ObservatorySettings onTour={()=>{openSky();setCleanView(false);setTour(true)}} night={night} haptic={haptic} onNight={v=>{setNight(v);try{localStorage.setItem("wss-red",v?"1":"0")}catch{}}} onHaptic={v=>{setHaptic(v);try{localStorage.setItem("wss-vibrate",v?"1":"0")}catch{}}} page={settingsPage} onPage={setSettingsPage} onClose={openSky} location={locationLabel(location,language)} onLocation={chooseLocation} onTelescope={telescopeEnabled?openTelescope:undefined} setGround={changeGround} atmosphere={atmosphere} setAtmosphere={setAtmosphere} setFigures={setFigures} grid={grid} setGrid={setGrid} starNames={starNames} setStarNames={setStarNames} milkyWay={milkyWay} setMilkyWay={setMilkyWay} brightness={brightness} setBrightness={v=>setBrightness(clampBrightness(v))} bortle={bortle} setBortle={v=>setBortle(clampBortle(v))} terrain={terrain} setTerrain={setTerrain} infrared={infrared} setInfrared={setInfrared} optical={opticalDetail} setOptical={setOpticalDetail} fieldCount={opticalFields.length} starCount={starCount+streamCount} onReset={()=>{setTracking(false);move(initialPose);openSky()}} onClean={toggleClean} onHelp={()=>{setMobilePanel(null);setHelp(true)}} credits={assetUrl("CREDITS.txt")}/>}
 {telescopeEnabled&&<TelescopeControl onNow={nowClock} open={mobilePanel==="telescope"} ctx={mountContext} close={openSky} onSnapshot={setMount} onSampler={sampler=>{demoSampler.current=sampler}} onCenter={value=>{if(value.mode!=="demo"&&(!mountSiteOk||!projectMount(value,mountContext))){report(t("Ustaw zgodny czas i lokalizację montażu.","Match the mount time and location."));return}setTracking(false);stopAim();const pointing=(value.mode==="demo"?lastRenderedMount.current:projectMount(value,mountContext))??value;if(pointing.alt<0)setGround(false);move(cameraPose(pointing.az,pointing.alt,poseRef.current.fov));openSky()}}/>}
 {standalone&&mobilePanel==="tools"&&<ObservatoryHub zone={zone} time={time??Date.now()} loc={loc} catalogue={catalogue} fields={opticalFields} surveyCards={surveyCards} assetUrl={assetUrl} objects={sky?.objects??[]} choose={choose} openPhoto={choosePhoto} close={openSky} iss={issOn} star={starOn} toggle={k=>{const next=k==="iss"?!issOn:!starOn;if(k==="iss")issSwitch(next);else starSwitch(next);try{localStorage.setItem("wss-"+k,next?"1":"0")}catch{}}} sync={()=>{report(t("Odświeżanie…","Refreshing…"));request(n=>n+1)}} status={syncStatus}/>}
 {standalone?<nav className={s.mobileDock} aria-label={t("Sterowanie niebem","Sky controls")}>
   <button type="button" data-guide="search" aria-expanded={mobilePanel==="search"&&(!!chosen||shelf!=="favorites")} onClick={()=>{
     if(mobilePanel==="search"&&shelf==="favorites"){setShelf("discover");setQuery("")}
     else{setShelf("discover");togglePanel("search")}
   }}>{t("Szukaj","Search")}</button>
   <button type="button" data-guide="explore" aria-expanded={mobilePanel==="tools"} onClick={()=>togglePanel("tools")}>{t("Odkrywaj","Explore")}</button>
   {!desktop&&<button type="button" data-guide="compass" className={s.rose} aria-label={aiming?t("Wyłącz kompas","Disable compass"):t("Włącz kompas","Enable compass")} aria-pressed={aiming} onClick={toggleAim}>
     <svg viewBox="0 0 56 56" aria-hidden="true">
       <circle cx="28" cy="28" r="25" fill="none" stroke="currentColor" strokeDasharray="1 3.36" strokeWidth="3"/>
       <g transform={"rotate("+(-pose.az)+" 28 28)"}>
         <path d="M28 5 35 28 28 25 21 28Z" fill="#ffb170"/>
         <path d="M28 51 35 28 28 31 21 28Z" fill="currentColor"/>
       </g>
     </svg>
     <span>{aiming?t("Wyłącz kompas","Disable compass"):t("Włącz kompas","Enable compass")}</span>
   </button>}
   <button type="button" data-guide="settings" aria-expanded={mobilePanel==="settings"} onClick={()=>mobilePanel==="settings"?openSky():openSettings()}>{t("Ustawienia","Settings")}</button>
 </nav>:<nav className={s.mobileDock} aria-label={t("Sterowanie niebem","Sky controls")}><button type="button" aria-expanded={mobilePanel==="search"} onClick={()=>togglePanel("search")}><Search size={20}/><span>{t("Szukaj","Search")}</span></button><button type="button" aria-expanded={mobilePanel==="object"} disabled={!chosen} onClick={()=>togglePanel("object")}><Info size={20}/><span>{t("Obiekt","Object")}</span></button><button type="button" aria-expanded={mobilePanel==="tools"} onClick={()=>togglePanel("tools")}><SlidersHorizontal size={20}/><span>{t("Narzędzia","Tools")}</span></button><button type="button" aria-expanded={mobilePanel==="time"} onClick={()=>togglePanel("time")}><Clock3 size={20}/><span>{t("Czas","Time")}</span></button><button type="button" onClick={toggleClean}><EyeOff size={20}/><span>{t("Ukryj","Hide")}</span></button></nav>}
 {cleanView&&<button type="button" className={s.restoreUi} onClick={toggleClean} aria-label={t("Pokaż interfejs","Show controls")}><Eye size={20}/> <span>{t("Interfejs","Controls")}</span></button>}
 </div>
 {standalone&&revealed&&tour&&!locationPanel&&!userOpen&&<SkyTour desktop={desktop} telescope={telescopeEnabled} close={()=>setTour(false)}/>}
 {locationPanel}
 {userOpen&&<UserTargets items={userTargets} available={new Set((sky?.objects??[]).map(o=>o.id))} change={changeUserTargets} close={()=>setUserOpen(false)} storageError={userStorageError} choose={id=>{const target=sky?.objects.find(o=>o.id===id);if(target){setUserOpen(false);choose(target)}}}/>}
 </main>
}
