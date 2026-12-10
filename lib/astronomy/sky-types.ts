import type {Equipment} from "./observing-profile";
export type FixedSkyObject={slug:string;name:string;category:string;href:string;ra:number;dec:number;constellation:string;equipment:Equipment;note:string;source:string};
export type SkyCatalogue={fixed:FixedSkyObject[];solarLinks:Record<string,string>;limited:boolean};
export type SkyObject={id:string;name:string;kind:"solar"|"star"|"deep";equipment:Equipment;href?:string;note?:string;source?:string;alt:number;az:number;mag?:number;constellation?:string};
export type SkyPosition={lat:number;lon:number};
