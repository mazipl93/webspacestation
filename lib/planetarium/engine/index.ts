// Public DOM/WebGL engine boundary. UI shells own layout, routing, authentication and Atlas API.
import {SkyScene,type ScreenPoint} from "../scene";
import {createBrowserPlatform,type ObservatoryPlatform} from "./platform";
export type EngineEvents={projected?:(points:ScreenPoint[])=>void;photoStatus?:(loaded:boolean)=>void;landStatus?:(loaded:boolean)=>void;detailStatus?:(loaded:boolean)=>void;assetStatus?:(loaded:number,total:number,done:boolean,failed:number)=>void;imageStatus?:(value:string)=>void};
export type ObservatoryEngine=Pick<SkyScene,"setPose"|"setSolarImage"|"setSky"|"setTelescope"|"setStars"|"setStarManifest"|"setOpticalLibrary"|"setGround"|"setAtmosphere"|"setBortle"|"setTerrain"|"setBrightness"|"setMilkyWay"|"setGrid"|"setFigures"|"setPath"|"setImageMode"|"pickStar"|"prepareFirstFrame"|"engineStats"|"setActive"|"dispose">;
export function createObservatoryEngine(host:HTMLElement,events:EngineEvents={},platform:ObservatoryPlatform=createBrowserPlatform()):ObservatoryEngine{
 return new SkyScene(host,events.projected??(()=>{}),events.photoStatus,events.landStatus,events.detailStatus,events.assetStatus,events.imageStatus,platform);
}
export {createBrowserPlatform} from "./platform";
export type {ObservatoryPlatform,AssetTransport,PlatformOptions} from "./platform";
export {createCatalogueLoader} from "./catalogue-loader";
export {cameraPose,dragCamera,zoomCamera,MIN_FOV} from "../geometry";
export type {CameraPose} from "../geometry";
export type {ScreenPoint} from "../scene";
export type {StarRow} from "../star-catalogue";
export {planetariumAt,planetariumPath} from "../model";
export {EMPTY_CATALOGUE} from "../../astronomy/sky-engine";
export type {SkyCatalogue,SkyObject,SkyPosition} from "../../astronomy/sky-types";
