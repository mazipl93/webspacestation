import * as THREE from "three";
import type {AssetTransport} from "./engine/platform";
import {textureBytes,type ResourceProfile} from "./engine/quality";
import {tileAssetKey,tileBounds,queryTileBounds,type Pyramid,type PyramidLevel,type TileRect} from "./engine/optical-pyramid";
import type {OpticalField,PlateCalibration} from "./optical-geometry";
import type {Vec3} from "./star-transform";
type Mesh=THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
export type TiledPlate={field:OpticalField;mesh:Mesh;pyramid:Pyramid;cal:PlateCalibration|null;desired:number;opacity:number};
type Target={key:string;plate:TiledPlate;level:PyramidLevel;rect:TileRect;bytes:number};
type Tile={target:Target;mesh:Mesh;texture:THREE.Texture;last:number};
const vertex="varying vec2 vUv;varying float altitude;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);altitude=w.y;gl_Position=projectionMatrix*viewMatrix*w;}";
const fragment="varying vec2 vUv;varying float altitude;uniform sampler2D photo;uniform float opacity;uniform float ground;uniform vec4 rect;uniform vec4 gutter;void main(){if(ground>.5&&altitude<0.)discard;if(vUv.x<rect.x||vUv.x>=rect.z||vUv.y<rect.y||vUv.y>=rect.w)discard;vec2 local=(vUv-rect.xy)/(rect.zw-rect.xy);vec3 c=texture2D(photo,gutter.xy+local*gutter.zw).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float signal=max(0.,l-.035);c*=signal/max(l,.001);float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));gl_FragColor=vec4(c,opacity*smoothstep(0.,.12,edge));}";
export class OpticalTiles{
 private lastError:string|null=null;private bounds=new WeakMap<Mesh,Map<number,ReturnType<typeof tileBounds>>>();private cache=new Map<string,Tile>();private jobs=new Map<string,{ctl:AbortController;bytes:number}>();private wanted=new Map<string,Target>();private failures=new Map<string,number>();private stamp=0;private disposed=false;private retry:ReturnType<typeof setTimeout>|undefined;
 readonly budget:number;readonly maxTiles:number;
 constructor(private group:THREE.Group,private invalidate:()=>void,private ground:{value:number},private profile:ResourceProfile,private transport:AssetTransport){this.budget=Math.floor(profile.textureBudget*.30);this.maxTiles=Math.min(32,Math.floor(this.budget/textureBytes(516)))}
 update(plates:TiledPlate[],forward:Vec3,cone:number,slots:number){
  this.stamp++;this.wanted.clear();let planned=0;
  for(const plate of plates){if(plate.desired<=512)continue;const levels=plate.pyramid.levels.filter(l=>l.size<=plate.desired).sort((a,b)=>b.size-a.size);let selected:{rect:TileRect;distance:number;radius:number}[]=[];let level:PyramidLevel|undefined;
   for(const l of levels){let byLevel=this.bounds.get(plate.mesh);if(!byLevel){byLevel=new Map();this.bounds.set(plate.mesh,byLevel)}let bounds=byLevel.get(l.size);if(!bounds){bounds=tileBounds(plate.field,plate.cal,l);byLevel.set(l.size,bounds)}const candidates=queryTileBounds(bounds,forward,cone);if(candidates.length<=Math.min(16,this.maxTiles-this.wanted.size)||l===levels[levels.length-1]){selected=candidates;level=l;break}}
   if(!level)continue;
   for(const {rect} of selected.slice(0,16)){const bytes=textureBytes(rect.texWidth,rect.texHeight);if(this.wanted.size>=this.maxTiles||planned+bytes>this.budget)break;const key=tileAssetKey(plate.field.id,plate.pyramid,level,rect);this.wanted.set(key,{key,plate,level,rect,bytes});planned+=bytes}
  }
  for(const [key,job] of this.jobs)if(!this.wanted.has(key))job.ctl.abort();
  const byPlate=new Map<Mesh,THREE.Vector4[]>();
  for(const [key,t] of this.cache){const target=this.wanted.get(key);t.mesh.visible=!!target&&target.plate.mesh===t.target.plate.mesh&&target.plate.mesh.visible;if(!t.mesh.visible)continue;t.last=this.stamp;t.mesh.material.uniforms.opacity.value=target!.plate.opacity;const masks=byPlate.get(target!.plate.mesh)??[];masks.push(t.mesh.material.uniforms.rect.value);byPlate.set(target!.plate.mesh,masks)}
  for(const p of plates){const masks=byPlate.get(p.mesh)??[];p.mesh.material.uniforms.maskCount.value=masks.length;const uniform=p.mesh.material.uniforms.masks.value as THREE.Vector4[];for(let i=0;i<masks.length;i++)uniform[i].copy(masks[i])}
  this.trim();this.pump(slots);
 }
 private usage(){let n=0;for(const t of this.cache.values())n+=t.target.bytes;for(const j of this.jobs.values())n+=j.bytes;return n}
 private remove(key:string,t:Tile){this.group.remove(t.mesh);t.mesh.material.dispose();t.texture.dispose();this.cache.delete(key)}
 private trim(extra=0){const cold=[...this.cache].filter(([k])=>!this.wanted.has(k)).sort((a,b)=>a[1].last-b[1].last);for(const [k,t] of cold){if(this.usage()+extra<=this.budget&&this.cache.size+this.jobs.size+(extra?1:0)<=this.maxTiles)break;this.remove(k,t)}}
 private pump(slots:number){
  if(this.disposed)return;
  for(const [key,t] of this.wanted){if(this.jobs.size>=slots)break;if(this.cache.has(key)||this.jobs.has(key)||(this.failures.get(key)??0)>Date.now())continue;this.trim(t.bytes);if(this.usage()+t.bytes>this.budget||this.cache.size+this.jobs.size>=this.maxTiles)continue;
   const ctl=new AbortController(),job={ctl,bytes:t.bytes};this.jobs.set(key,job);let timedOut=false;const timeout=setTimeout(()=>{timedOut=true;ctl.abort()},20000);
   void this.load(t,ctl.signal).catch(error=>{if(!this.disposed&&(!ctl.signal.aborted||timedOut)){this.lastError=key+": "+(timedOut?"timeout":error instanceof Error?error.message:String(error));this.failures.set(key,Date.now()+30000);if(this.failures.size>128)this.failures.delete(this.failures.keys().next().value!)}}).finally(()=>{clearTimeout(timeout);if(this.jobs.get(key)===job)this.jobs.delete(key);if(!this.disposed)this.invalidate()});
  }
  if(this.retry)clearTimeout(this.retry);this.retry=undefined;let next=Infinity;for(const key of this.wanted.keys()){const until=this.failures.get(key)??0;if(until>Date.now())next=Math.min(next,until)}if(Number.isFinite(next))this.retry=setTimeout(()=>{this.retry=undefined;this.invalidate()},Math.max(1,next-Date.now()+30));
 }
 private async load(target:Target,signal:AbortSignal){
  let url:string|undefined,texture:THREE.Texture|undefined;
  try{const response=await this.transport.fetch(this.transport.assetUrl(target.key),{signal});if(!response.ok)throw Error("HTTP "+response.status);const blob=await response.blob();if(blob.size>4*1024*1024)throw Error("Tile too large");url=URL.createObjectURL(blob);const image=new Image();image.src=url;await image.decode();if(signal.aborted)throw Error("Tile request cancelled");if(this.disposed||this.wanted.get(target.key)?.plate.mesh!==target.plate.mesh)return;
   const r=target.rect;if(image.naturalWidth!==r.texWidth||image.naturalHeight!==r.texHeight)throw Error("Tile dimensions");
   texture=new THREE.Texture(image);texture.colorSpace=THREE.NoColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
   const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,uniforms:{photo:{value:texture},opacity:{value:target.plate.opacity},ground:this.ground,rect:{value:new THREE.Vector4(r.u0,r.v0,r.u1,r.v1)},gutter:{value:new THREE.Vector4(2/r.texWidth,2/r.texHeight,r.width/r.texWidth,r.height/r.texHeight)}}});
   const mesh=new THREE.Mesh(target.plate.mesh.geometry,material);mesh.visible=false;mesh.renderOrder=-2;this.group.add(mesh);this.cache.set(target.key,{target,mesh,texture,last:this.stamp});texture=undefined;
  }finally{if(url)URL.revokeObjectURL(url);texture?.dispose()}
 }
 releasePlate(mesh:Mesh){this.bounds.delete(mesh);for(const [key,t] of this.cache)if(t.target.plate.mesh===mesh)this.remove(key,t);for(const [key,t] of this.wanted)if(t.plate.mesh===mesh){this.jobs.get(key)?.ctl.abort();this.wanted.delete(key)}mesh.material.uniforms.maskCount.value=0}
 clear(){if(this.retry)clearTimeout(this.retry);this.retry=undefined;for(const j of this.jobs.values())j.ctl.abort();this.wanted.clear();for(const [key,t] of this.cache)this.remove(key,t)}
 stats(){return {detailVisible:[...this.cache].filter(([,t])=>t.mesh.visible).map(([key])=>key),detailWanted:this.wanted.size,detailError:this.lastError,detailTiles:this.cache.size,detailPending:this.jobs.size,detailBytes:this.usage(),detailBudgetBytes:this.budget}}
 dispose(){this.disposed=true;this.clear()}
}
