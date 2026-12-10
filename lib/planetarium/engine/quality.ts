export const MiB=1024*1024;
export type OpticalLevel=512|2048|4096;
export type ResourceProfile={textureBudget:number;maxLevel:OpticalLevel;concurrency:number;maxVisible:number;maxCached:number};
export function resourceProfile(input:{mobile:boolean;memory?:number;saveData?:boolean;maxTextureSize:number}):ResourceProfile{
 const low=input.saveData||((input.memory??8)<=2),mobile=input.mobile;
 const maxLevel:OpticalLevel=input.maxTextureSize<2048?512:input.maxTextureSize<4096||low||(mobile&&(input.memory??4)<6)?2048:4096;
 return {textureBudget:(low?64:mobile?128:256)*MiB,maxLevel,concurrency:low?1:mobile?2:3,maxVisible:mobile?8:12,maxCached:mobile?16:32};
}
/** Conservative RGBA8 allocation including complete mip chain. Not actual driver memory. */
export function textureBytes(width:number,height=width){return Math.ceil(width*height*4*4/3)}
export function chooseLevels<T>(candidates:readonly {value:T;level:OpticalLevel}[],profile:ResourceProfile){
 let available=profile.textureBudget;const chosen:{value:T;level:OpticalLevel}[]=[];
 for(const c of candidates){if(chosen.length>=profile.maxVisible)break;const level=([4096,2048,512] as const).find(n=>n<=c.level&&n<=profile.maxLevel&&textureBytes(n)<=available);
 if(level){chosen.push({value:c.value,level});available-=textureBytes(level)}}
 return chosen;
}
