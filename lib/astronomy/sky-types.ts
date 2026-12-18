import type {Equipment} from "./observing-profile";
export type FixedSkyObject={slug:string;name:string;category:string;href:string;ra:number;dec:number;constellation:string;equipment:Equipment;note:string;noteEn?:string;source:string;messier?:number;aliases?:string;angularSize?:string;magnitude?:number};
export type SkyCatalogue={fixed:FixedSkyObject[];solarLinks:Record<string,string>;limited:boolean};
export type SkyObject={id:string;name:string;kind:"solar"|"star"|"deep";equipment:Equipment;href?:string;note?:string;noteEn?:string;source?:string;alt:number;az:number;mag?:number;constellation?:string;messier?:number;aliases?:string;angularSize?:string};
export type SkyPosition={lat:number;lon:number};
