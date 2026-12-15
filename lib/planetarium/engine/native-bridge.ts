// Small platform contract; the native entry owns Capacitor imports.
export interface NativeObservatoryBridge{
 readonly platform:"android"|"ios";
 wifi?():Promise<boolean>;
 watchSky?(loc:{lat:number;lon:number},callback:(angle:{az:number;alt:number;weak:boolean})=>void):Promise<()=>void>;
 getLocation(requestPermission?:boolean):Promise<{lat:number;lon:number;accuracy?:number}>;
 onActiveChange(callback:(active:boolean)=>void):Promise<()=>void>;
}
export function nativeBridge():NativeObservatoryBridge|undefined{return (globalThis as typeof globalThis&{wssNative?:NativeObservatoryBridge}).wssNative}
