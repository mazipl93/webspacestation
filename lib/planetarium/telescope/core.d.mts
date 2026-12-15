
export type MountMode="demo"|"alpaca"|"alpaca-sim"|"synscan";
export type MountTarget={name:string;ra:number;dec:number;raDate:number;decDate:number;az:number;alt:number};
export type MountContext={time:number|null;speed:number;lat:number;lon:number;sunAlt:number;sunAz:number;target:MountTarget|null};
export type MountState={mode:MountMode;name:string;at:number;ra:number;dec:number;az:number;alt:number;tracking:boolean;slewing:boolean;parked:boolean;frame:number;lat:number|null;lon:number|null;control:boolean;canSlew:boolean;canTrack:boolean;canPark:boolean;canUnpark:boolean};
export type Endpoint={host:string;port:number;device:number};
export type Request=Endpoint&{protocol:"alpaca"|"synscan";member:string;method:"GET"|"PUT";args:Record<string,string|number|boolean>;simulator:boolean};
export type Transport=(req:Request)=>Promise<string>;
export type MountDriver={read(ctx:MountContext):Promise<MountState>;goto(ctx:MountContext):Promise<void>;track(on:boolean,ctx:MountContext):Promise<void>;abort():Promise<void>;park():Promise<void>;unpark():Promise<void>};
export function endpoint(host:string,port:number,device?:number):Endpoint;
export function alpacaValue(body:string):unknown;
export function synscanValues(body:string,command:string,count:number):number[];
export function angularDistance(a1:number,h1:number,a2:number,h2:number):number;
export function targetBlock(ctx:MountContext,state:MountState,now?:number):string|null;
export function skyProjection(az:number,alt:number,pose:{az:number;alt:number;fov:number},aspect:number):{x:number;y:number}|null;
export function demoMount(horizontal:(ra:number,dec:number,ctx:MountContext)=>{az:number;alt:number},equatorial:(az:number,alt:number,ctx:MountContext)=>{ra:number;dec:number},clock?:()=>number):MountDriver;
export function alpacaMount(transport:Transport,ep:Endpoint,simulation?:boolean,clock?:()=>number):MountDriver;
export function synscanMount(transport:Transport,ep:Endpoint,clock?:()=>number):MountDriver;
