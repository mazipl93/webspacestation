// Small platform contract; the native entry owns Capacitor imports.
export interface NativeObservatoryBridge{
 readonly platform:"android"|"ios";
 getLocation():Promise<{lat:number;lon:number}>;
 onActiveChange(callback:(active:boolean)=>void):Promise<()=>void>;
}
export function nativeBridge():NativeObservatoryBridge|undefined{return (globalThis as typeof globalThis&{wssNative?:NativeObservatoryBridge}).wssNative}
