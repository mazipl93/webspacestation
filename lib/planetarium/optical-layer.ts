import * as THREE from "three";
import {OPTICAL_FIELDS,plateDirection,plateLevel,parsePlateCalibration,type OpticalField,type PlateCalibration} from "./optical-geometry";
import type {Vec3} from "./star-transform";
import type {AssetTransport} from "./engine/platform";
import {SpatialIndex} from "./engine/spatial-index";
import {chooseLevels,textureBytes,type OpticalLevel,type ResourceProfile} from "./engine/quality";
import {parsePyramid,type Pyramid} from "./engine/optical-pyramid";
import {OpticalTiles,type TiledPlate} from "./optical-tiles";
import type {OpticalLibrary,LibraryField} from "./engine/library";
type Plate={field:OpticalField;mesh:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;level:number;texture?:THREE.Texture;bytes:number;last:number;calibration:"approximate"|"avm"|"plate-solved";cal:PlateCalibration|null;pyramid:Pyramid|null;};
type Job={controller:AbortController;level:OpticalLevel;reserved:number;timedOut:boolean};
const vertex="varying vec2 vUv;varying float altitude;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);altitude=w.y;gl_Position=projectionMatrix*viewMatrix*w;}";
const fragment="varying vec2 vUv;varying float altitude;uniform sampler2D photo;uniform float opacity;uniform float ground;uniform int maskCount;uniform vec4 masks[16];void main(){if(ground>.5&&altitude<0.)discard;for(int i=0;i<16;i++){if(i>=maskCount)break;vec4 r=masks[i];if(vUv.x>=r.x&&vUv.x<r.z&&vUv.y>=r.y&&vUv.y<r.w)discard;}vec3 c=texture2D(photo,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float signal=max(0.,l-.035);c*=signal/max(l,.001);float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));float feather=smoothstep(0.,.12,edge);gl_FragColor=vec4(c,opacity*feather);}";
export class OpticalLayer{
 readonly group=new THREE.Group();
 private fields:readonly OpticalField[]=OPTICAL_FIELDS;private revision="bundled";private expected=new Map<string,LibraryField>();
 private index=this.buildIndex(this.fields);
 private buildIndex(fields:readonly OpticalField[]){return new SpatialIndex(fields.map(field=>({value:field,center:plateDirection(field,0,0),radius:Math.hypot(field.width,field.height)*Math.PI/180})))}
 setLibrary(library:OpticalLibrary){if(this.disposed||this.revision===library.revision)return;this.releaseCached();this.failed.clear();this.fields=library.fields;this.revision=library.revision;this.expected=new Map(library.fields.map(f=>[f.id,f]));this.index=this.buildIndex(this.fields);this.invalidate()}
 private lastError:string|null=null;private plates=new Map<string,Plate>();private jobs=new Map<string,Job>();private failed=new Map<string,number>();private wanted=new Map<string,{field:OpticalField;level:OpticalLevel;desired:OpticalLevel;opacity:number}>();private disposed=false;private ground={value:1};private stamp=0;private examined=0;private visited=0;private retryTimer:ReturnType<typeof setTimeout>|undefined;
 private tiles:OpticalTiles;private baseProfile:ResourceProfile;
 constructor(private invalidate:()=>void,private profile:ResourceProfile,private transport:AssetTransport){this.group.matrixAutoUpdate=false;this.tiles=new OpticalTiles(this.group,invalidate,this.ground,profile,transport);this.baseProfile={...profile,textureBudget:profile.textureBudget-this.tiles.budget}}
 private create(field:OpticalField,cal:PlateCalibration|null,pyramid:Pyramid|null):Plate{
  const steps=12,verts:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){const u=i/steps,v=j/steps;verts.push(...(cal?.directions[j*(steps+1)+i]??plateDirection(field,2*u-1,2*v-1)).map(x=>x*760));uv.push(u,v)}
  for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){const n=j*(steps+1)+i;idx.push(n,n+1,n+steps+1,n+1,n+steps+2,n+steps+1)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();
  const m=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,uniforms:{photo:{value:null},opacity:{value:0},ground:this.ground,maskCount:{value:0},masks:{value:Array.from({length:16},()=>new THREE.Vector4())}}});
  const mesh=new THREE.Mesh(g,m);mesh.renderOrder=-2;mesh.visible=false;this.group.add(mesh);
  const plate:Plate={field,mesh,level:0,bytes:0,last:this.stamp,calibration:cal?.method??"approximate",cal,pyramid};this.plates.set(field.id,plate);return plate;
 }
 setBasis(basis:[Vec3,Vec3,Vec3]){const [a,b,c]=basis.map(v=>new THREE.Vector3(...v));this.group.matrix.makeBasis(a,b,c);this.group.matrixWorldNeedsUpdate=true}
 setGround(on:boolean){this.ground.value=on?1:0}
 update(camera:THREE.PerspectiveCamera,basis:[Vec3,Vec3,Vec3],height:number,on:boolean,visibility:number){
  this.stamp++;this.group.visible=on&&visibility>.001;this.wanted.clear();this.examined=0;this.visited=0;let eq:Vec3=[1,0,0],cone=0;
  if(this.group.visible){
   const dir=camera.getWorldDirection(new THREE.Vector3());eq=basis.map(b=>dir.dot(new THREE.Vector3(...b))) as Vec3;cone=Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.hypot(1,camera.aspect));
   const result=this.index.query(eq,cone);this.examined=result.examined;this.visited=result.visited;
   const candidates=result.matches.map(({value:field,distance})=>({value:field,distance,pixels:Math.max(field.width,field.height)/camera.fov*height})).filter(p=>p.pixels>=12).sort((a,b)=>a.distance-b.distance||b.pixels-a.pixels);
   const levels=chooseLevels(candidates.map(p=>({value:p,level:this.plates.get(p.value.id)?.pyramid?512:plateLevel(p.pixels) as OpticalLevel})),this.baseProfile);
   for(const {value:p,level} of levels)this.wanted.set(p.value.id,{field:p.value,level,desired:Math.min(this.profile.maxLevel,plateLevel(p.pixels)) as OpticalLevel,opacity:visibility*THREE.MathUtils.smoothstep(p.pixels,12,100)*.95});
  }
  for(const [id,job] of this.jobs){const target=this.wanted.get(id);if(!target||job.level>target.level)job.controller.abort()}
  const visible:string[]=[];
  for(const [id,p] of this.plates){const target=this.wanted.get(id);p.mesh.visible=!!target&&!!p.texture;if(target){p.last=this.stamp;p.mesh.material.uniforms.opacity.value=target.opacity;if(p.mesh.visible)visible.push(id+"@"+p.calibration)}}
  this.trim();this.pump();const tiled:TiledPlate[]=[];for(const [id,p] of this.plates){const target=this.wanted.get(id);p.mesh.material.uniforms.maskCount.value=0;if(target&&p.pyramid&&p.mesh.visible)tiled.push({field:p.field,mesh:p.mesh,pyramid:p.pyramid,cal:p.cal,desired:target.desired,opacity:target.opacity})}this.tiles.update(tiled,eq,cone,Math.max(0,this.profile.concurrency-this.jobs.size));return visible;
 }
 private usage(){let bytes=0;for(const p of this.plates.values())bytes+=p.bytes;return bytes}
 private reserved(){let bytes=0;for(const job of this.jobs.values())bytes+=job.reserved;return bytes}
 private remove(id:string,p:Plate){this.tiles.releasePlate(p.mesh);this.group.remove(p.mesh);p.texture?.dispose();p.mesh.geometry.dispose();p.mesh.material.dispose();this.plates.delete(id)}
 private trim(extra=0){const cold=[...this.plates].filter(([id])=>!this.wanted.has(id)&&!this.jobs.has(id)).sort((a,b)=>a[1].last-b[1].last);for(const [id,p] of cold){if(this.plates.size<=this.profile.maxCached&&this.usage()+this.reserved()+extra<=this.baseProfile.textureBudget)break;this.remove(id,p)}}
 private pump(){
  if(this.disposed)return;
  for(const [id,target] of this.wanted){
   if(this.jobs.size+this.tiles.stats().detailPending>=this.profile.concurrency)break;
   const existing=this.plates.get(id);if(this.jobs.has(id)||existing?.level===target.level)continue;
   const requestLevel:OpticalLevel=existing?target.level:512;
   const failureKey=id+"/"+requestLevel;if((this.failed.get(failureKey)??0)>Date.now())continue;
   // Old and new images can coexist briefly during a LOD swap; reserve the full new texture.
   const bytes=textureBytes(requestLevel);this.trim(bytes);
   if(this.usage()+this.reserved()+bytes>this.baseProfile.textureBudget){
    // If even evicting cold entries is insufficient, release an over-detailed old LOD.
    if(existing&&existing.level>target.level){this.remove(id,existing)}else if(existing&&this.usage()+this.reserved()-existing.bytes+bytes<=this.baseProfile.textureBudget){this.remove(id,existing)}
    if(this.usage()+this.reserved()+bytes>this.baseProfile.textureBudget)continue;
   }
   const job:Job={controller:new AbortController(),level:requestLevel,reserved:bytes,timedOut:false};this.jobs.set(id,job);
   void this.load(target.field,job).catch(error=>{
    if((!job.controller.signal.aborted||job.timedOut)&&!this.disposed){this.lastError=failureKey+": "+(job.timedOut?"timeout":error instanceof Error?error.message:String(error));this.failed.set(failureKey,Date.now()+30000);if(this.failed.size>128)this.failed.delete(this.failed.keys().next().value!)}
   }).finally(()=>{if(this.jobs.get(id)===job)this.jobs.delete(id);if(!this.disposed){this.trim();this.invalidate()}});
  }
  if(this.retryTimer)clearTimeout(this.retryTimer);this.retryTimer=undefined;
  let retry=Infinity;for(const [id,target] of this.wanted){const level=this.plates.has(id)?target.level:512;const next=this.failed.get(id+"/"+level)??0;if(next>Date.now())retry=Math.min(retry,next)}
  if(Number.isFinite(retry))this.retryTimer=setTimeout(()=>{this.retryTimer=undefined;this.invalidate()},Math.max(1,retry-Date.now()+30));
 }
 private async metadata(field:OpticalField,signal:AbortSignal){const root="optical/"+field.id+"/";const json=async(key:string)=>{try{const r=await this.transport.fetch(this.transport.assetUrl(root+key),{signal});return r.ok?await r.json():null}catch{return null}};const [receipt,w,p]=await Promise.all([json("source.json"),json("wcs.json"),json("tiles/index.json")]);const hash=receipt?.asset===field.asset?receipt.sha256:undefined;const expected=this.expected.get(field.id);if(expected&&hash!==expected.sha256)throw Error("Library source mismatch");return {cal:hash?parsePlateCalibration(w,field.asset,hash):null,pyramid:hash?parsePyramid(p,field.asset,hash):null}}
 private async load(field:OpticalField,job:Job){
  const signal=job.controller.signal,timeout=setTimeout(()=>{job.timedOut=true;job.controller.abort()},20000);let url:string|undefined,texture:THREE.Texture|undefined;
  try{
   const existing=this.plates.get(field.id);
   const [response,meta]=await Promise.all([this.transport.fetch(this.transport.assetUrl("optical/"+field.id+"/"+job.level+".webp"),{signal}),existing?Promise.resolve({cal:existing.cal,pyramid:existing.pyramid}):this.metadata(field,signal)]);
   if(!response.ok)throw Error("HTTP "+response.status);if(signal.aborted)throw Error("Cancelled");
   const blob=await response.blob();if(blob.size>24*MiB_LOCAL)throw Error("Optical image too large");
   url=URL.createObjectURL(blob);const image=new Image();image.src=url;try{await image.decode()}catch{throw Error("WebP decode failed ("+blob.type+", "+blob.size+" bytes)")};
   if(signal.aborted)throw Error("Optical request cancelled");if(this.disposed||(this.wanted.get(field.id)?.level??0)<job.level)return;
   if(!image.naturalWidth||!image.naturalHeight||Math.max(image.naturalWidth,image.naturalHeight)>job.level)throw Error("Invalid texture dimensions");
   texture=new THREE.Texture(image);texture.colorSpace=THREE.NoColorSpace;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
   const p=this.plates.get(field.id)??this.create(field,meta.cal,meta.pyramid);p.texture?.dispose();p.texture=texture;p.level=job.level;p.bytes=textureBytes(image.naturalWidth,image.naturalHeight);p.last=this.stamp;p.mesh.material.uniforms.photo.value=texture;p.mesh.material.uniforms.opacity.value=this.wanted.get(field.id)?.opacity??0;texture=undefined;
  }finally{clearTimeout(timeout);if(url)URL.revokeObjectURL(url);texture?.dispose()}
 }
 stats(){return {totalFields:this.fields.length,libraryRevision:this.revision,opticalWanted:[...this.wanted.keys()],opticalVisible:[...this.plates].filter(([,p])=>p.mesh.visible).map(([id])=>id),opticalError:this.lastError,examined:this.examined,indexNodes:this.visited,visible:[...this.plates.values()].filter(p=>p.mesh.visible).length,cached:this.plates.size,pending:this.jobs.size,textureBytes:this.usage(),reservedBytes:this.reserved(),budgetBytes:this.baseProfile.textureBudget,...this.tiles.stats(),maxLevel:this.profile.maxLevel,concurrency:this.profile.concurrency}}
 releaseCached(){this.tiles.clear();this.wanted.clear();this.group.visible=false;for(const job of this.jobs.values())job.controller.abort();for(const [id,p] of this.plates)this.remove(id,p);if(this.retryTimer)clearTimeout(this.retryTimer);this.retryTimer=undefined}
 dispose(){this.disposed=true;this.tiles.dispose();if(this.retryTimer)clearTimeout(this.retryTimer);for(const job of this.jobs.values())job.controller.abort();this.jobs.clear();this.wanted.clear();for(const [id,p] of this.plates)this.remove(id,p);this.group.clear()}
}
const MiB_LOCAL=1024*1024;
