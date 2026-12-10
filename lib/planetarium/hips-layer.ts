import * as THREE from "three";
import {cellDirection,cellKey,selectHipsCells,tileOrder,tileUrl,type HipsCell} from "./hips-geometry";
import type {Vec3} from "./star-transform";
import {SURVEYS,type SurveyId} from "./survey";
import {infraredLimits,type ResourceProfile} from "./engine/quality";
import type {AssetTransport} from "./engine/platform";
type Entry={cell:HipsCell;state:"pending"|"ready"|"failed";mesh?:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;texture?:THREE.Texture;last:number;retryAt?:number};
const vertex="varying vec2 tileUv;varying float altitude;void main(){tileUv=uv;vec4 w=modelMatrix*vec4(position,1.);altitude=w.y;gl_Position=projectionMatrix*viewMatrix*w;}";
const fragment="varying vec2 tileUv;varying float altitude;uniform sampler2D tile;uniform float ground;uniform float optical;void main(){if(ground>.5&&altitude<0.)discard;vec3 c=texture2D(tile,tileUv).rgb;if(optical>.5){float l=dot(c,vec3(.2126,.7152,.0722));float adjusted=pow(clamp((l-.045)/.955,0.,1.),1.65);vec3 hue=mix(vec3(l),c,.52);c=hue*(adjusted/max(l,.001));c=c/(1.+.32*c);c+=vec3(.008,.010,.015);}gl_FragColor=vec4(clamp(c,0.,1.),1.);}";
export class HipsLayer{
 readonly group=new THREE.Group();
 private cache=new Map<string,Entry>();private wanted=new Set<string>();private queue:HipsCell[]=[];private inflight=0;private generation=0;private stamp=0;private disposed=false;private source:SurveyId|null=null;private ground={value:1};private selectionKey="";private lastVisible=0;private controllers=new Map<string,AbortController>();
 private lastError:string|null=null;private retryTimer:ReturnType<typeof setTimeout>|undefined;
 private readonly limits:ReturnType<typeof infraredLimits>;
 constructor(private invalidate:()=>void,profile:ResourceProfile,private infraredBase:string|undefined,private transport:AssetTransport){this.limits=infraredLimits(profile);this.group.matrixAutoUpdate=false;this.group.visible=false}
 setSource(source:SurveyId|null){if(this.source===source)return;this.generation++;this.source=source;this.clear();this.lastError=null;this.selectionKey="";this.lastVisible=0;this.group.visible=!!source;this.invalidate()}
 setBasis(basis:[Vec3,Vec3,Vec3]){const [a,b,c]=basis.map(v=>new THREE.Vector3(...v));this.group.matrix.makeBasis(a,b,c);this.group.matrixWorldNeedsUpdate=true}
 setGround(on:boolean){this.ground.value=on?1:0}
 get active(){return this.source!==null}
 update(camera:THREE.PerspectiveCamera,basis:[Vec3,Vec3,Vec3],height:number){
  if(!this.source||this.disposed)return 0;
  const dir=camera.getWorldDirection(new THREE.Vector3()),eq=basis.map(b=>dir.dot(new THREE.Vector3(...b))) as Vec3;
  const a=camera.fov*Math.PI/360,cone=Math.atan(Math.tan(a)*Math.hypot(1,camera.aspect));
  const order=tileOrder(camera.fov,height,this.source==="optical"?9:this.source==="2mass"?9:8);
  const key=[order,eq.map(v=>v.toFixed(5)).join(","),cone.toFixed(5)].join(":");if(key===this.selectionKey)return this.lastVisible;this.selectionKey=key;
  let nodes=selectHipsCells(eq,cone,order,this.limits.maxLeaves);let level=order;
  while(level>0&&nodes.length>this.limits.maxTiles){nodes=selectHipsCells(eq,cone,--level,this.limits.maxLeaves)}
  this.stamp++;this.wanted=new Set(nodes.map(cellKey));let visible=0;
  for(const [k,e] of this.cache)if(e.state==="failed"&&this.wanted.has(k)&&(e.retryAt??0)<=Date.now())this.remove(k,e);
  for(const [key,e] of this.cache){if(e.mesh)e.mesh.visible=this.wanted.has(key);if(this.wanted.has(key)){e.last=this.stamp;if(e.state==="ready")visible++}}
  for(const [k,ctl] of this.controllers)if(!this.wanted.has(k))ctl.abort();
  this.queue=nodes.filter(c=>!this.cache.has(cellKey(c)));this.evict();this.pump();
  this.scheduleRetry();this.lastVisible=visible;return visible;
 }
 private scheduleRetry(){if(this.retryTimer)clearTimeout(this.retryTimer);this.retryTimer=undefined;if(this.disposed||!this.source)return;let next=Infinity;for(const [k,e] of this.cache)if(e.state==="failed"&&this.wanted.has(k))next=Math.min(next,e.retryAt??Date.now());if(Number.isFinite(next))this.retryTimer=setTimeout(()=>{this.retryTimer=undefined;this.selectionKey="";this.invalidate()},Math.max(1,next-Date.now()+30))}
 private evict(reserve=0){const expired=[...this.cache].filter(([key,e])=>!this.wanted.has(key)&&e.state!=="pending").sort((a,b)=>a[1].last-b[1].last);for(const [key,e] of expired){if(this.cache.size+reserve<=this.limits.maxTiles)break;this.remove(key,e)}}
 private pump(){while(this.source&&!this.disposed&&this.inflight<this.limits.concurrency&&this.queue.length){this.evict(1);if(this.cache.size>=this.limits.maxTiles)break;const cell=this.queue.shift()!,key=cellKey(cell);if(this.cache.has(key)||!this.wanted.has(key))continue;const source=this.source,generation=this.generation,e:Entry={cell,state:"pending",last:this.stamp};this.cache.set(key,e);this.inflight++;
   const ctl=new AbortController();this.controllers.set(key,ctl);let timedOut=false;const timeout=setTimeout(()=>{timedOut=true;ctl.abort()},12000);
   this.transport.fetch(tileUrl(source==="2mass"&&this.infraredBase?this.infraredBase.replace(/\/+$/,""):SURVEYS[source].url,cell),{signal:ctl.signal,mode:"cors",credentials:"omit",referrerPolicy:"no-referrer"}).then(async r=>{if(!r.ok)throw Error("HTTP "+r.status);const blob=await r.blob();if(blob.size>4000000)throw Error("Oversized tile");const bitmap=await createImageBitmap(blob);if(bitmap.width>512||bitmap.height>512){bitmap.close();throw Error("Oversized decoded tile")}return bitmap}).then(bitmap=>{
    if(this.disposed||generation!==this.generation||ctl.signal.aborted){bitmap.close();if(generation===this.generation){this.cache.delete(key);this.selectionKey="";this.invalidate()}return}const tex=new THREE.Texture(bitmap);
    tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
    const steps=cell.order===0?32:cell.order<4?12:4,vertices:number[]=[],uv:number[]=[],indices:number[]=[];
    for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){const u=i/steps,v=j/steps;vertices.push(...cellDirection(cell,u,v).map(x=>x*800));/* JPEG top-left is south; horizontal NW, vertical NE. */uv.push(v,u)}
    for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){const n=j*(steps+1)+i;indices.push(n,n+1,n+steps+1,n+1,n+steps+2,n+steps+1)}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();
    const m=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,depthTest:true,depthWrite:false,transparent:false,uniforms:{tile:{value:tex},ground:this.ground,optical:{value:source==="optical"?1:0}}});
    const mesh=new THREE.Mesh(g,m);mesh.renderOrder=-9+cell.order*.1;mesh.visible=this.wanted.has(key);this.group.add(mesh);e.mesh=mesh;e.texture=tex;e.state="ready";this.selectionKey="";this.invalidate();
   }).catch(error=>{if(!this.disposed&&generation===this.generation){if(ctl.signal.aborted&&!timedOut)this.cache.delete(key);else{e.state="failed";e.retryAt=Date.now()+30000;this.lastError=key+": "+(timedOut?"timeout":error instanceof Error?error.message:String(error));this.scheduleRetry()}this.selectionKey="";this.invalidate()}}).finally(()=>{clearTimeout(timeout);if(this.controllers.get(key)===ctl)this.controllers.delete(key);this.inflight--;this.pump()});
 }}
 private remove(key:string,e:Entry){if(e.mesh){this.group.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose()}if(e.texture){const bitmap=e.texture.image as ImageBitmap|undefined;e.texture.dispose();bitmap?.close?.()}this.cache.delete(key)}
 private clear(){if(this.retryTimer)clearTimeout(this.retryTimer);this.retryTimer=undefined;for(const ctl of this.controllers.values())ctl.abort();this.controllers.clear();this.queue=[];this.wanted.clear();for(const [key,e] of this.cache)this.remove(key,e)}
 stats(){let ready=0,visible=0,failed=0;for(const e of this.cache.values()){if(e.state==="ready"){ready++;if(e.mesh?.visible)visible++}else if(e.state==="failed")failed++}return {irSource:this.source,irVisible:visible,irWanted:this.wanted.size,irFailed:failed,irError:this.lastError,irCached:this.cache.size,irTiles:ready,irPending:this.inflight,irMaxTiles:this.limits.maxTiles,irBudgetBytes:this.limits.maxBytes}}
 dispose(){this.disposed=true;this.generation++;this.clear()}
}
