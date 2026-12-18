import type {Request} from "../telescope/core.mjs";
export interface NativeTelescopeBridge{
 permission():Promise<{granted:boolean}>;
 request(req:Request):Promise<{body:string}>;
 discover():Promise<{devices:{host:string;port:number}[]}>;
 usb():Promise<{devices:{name:string;vendor:number;product:number}[]}>;
}
// Small platform contract; the native entry owns Capacitor imports.
export interface NativeObservatoryBridge{
 readonly platform:"android"|"ios";
 telescope?:NativeTelescopeBridge;
 wifi?():Promise<boolean>;
 watchSky?(loc:{lat:number;lon:number},callback:(angle:{az:number;alt:number;weak:boolean})=>void):Promise<()=>void>;
 getLocation(requestPermission?:boolean):Promise<{lat:number;lon:number;accuracy?:number}>;
 onActiveChange(callback:(active:boolean)=>void):Promise<()=>void>;
}
export function nativeBridge():NativeObservatoryBridge|undefined{return (globalThis as typeof globalThis&{wssNative?:NativeObservatoryBridge}).wssNative}
