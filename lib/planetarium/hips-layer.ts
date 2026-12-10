import * as THREE from "three";
import {cellDirection,cellKey,selectHipsCells,tileOrder,tileUrl,type HipsCell} from "./hips-geometry";
import type {Vec3} from "./star-transform";
import {SURVEYS,type SurveyId} from "./survey";
type Entry={cell:HipsCell;state:"pending"|"ready"|"failed";mesh?:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;texture?:THREE.Texture;last:number};
const vertex="varying vec2 tileUv;varying float altitude;void main(){tileUv=uv;vec4 w=modelMatrix*vec4(position,1.);altitude=w.y;gl_Position=projectionMatrix*viewMatrix*w;}";
const fragment="varying vec2 tileUv;varying float altitude;uniform sampler2D tile;uniform float ground;void main(){if(ground>.5&&altitude<0.)discard;gl_FragColor=vec4(texture2D(tile,tileUv).rgb,1.);}";
export class HipsLayer{
 readonly group=new THREE.Group();
 private cache=new Map<string,Entry>();private wanted=new Set<string>();private queue:HipsCell[]=[];private inflight=0;private generation=0;private stamp=0;private disposed=false;private source:SurveyId|null=null;private ground={value:1};
 constructor(private invalidate:()=>void){this.group.matrixAutoUpdate=false;this.group.visible=false}
 setSource(source:SurveyId|null){if(this.source===source)return;this.generation++;this.source=source;this.clear();this.group.visible=!!source;this.invalidate()}
 setBasis(basis:[Vec3,Vec3,Vec3]){const [a,b,c]=basis.map(v=>new THREE.Vector3(...v));this.group.matrix.makeBasis(a,b,c);this.group.matrixWorldNeedsUpdate=true}
 setGround(on:boolean){this.ground.value=on?1:0}
 get active(){return this.source!==null}
 update(camera:THREE.PerspectiveCamera,basis:[Vec3,Vec3,Vec3],height:number){
  if(!this.source||this.disposed)return 0;
  const dir=camera.getWorldDirection(new THREE.Vector3()),eq=basis.map(b=>dir.dot(new THREE.Vector3(...b))) as Vec3;
  const a=camera.fov*Math.PI/360,cone=Math.atan(Math.tan(a)*Math.hypot(1,camera.aspect));
  const order=tileOrder(camera.fov,height,this.source==="2mass"?9:8),nodes=selectHipsCells(eq,cone,order);
  this.stamp++;this.wanted=new Set(nodes.map(cellKey));let visible=0;
  for(const [key,e] of this.cache){if(e.mesh)e.mesh.visible=this.wanted.has(key);if(this.wanted.has(key)){e.last=this.stamp;if(e.state==="ready")visible++}}
  this.queue=nodes.filter(c=>!this.cache.has(cellKey(c)));this.pump();
  if(this.cache.size>128){const expired=[...this.cache].filter(([key,e])=>!this.wanted.has(key)&&e.state!=="pending").sort((a,b)=>a[1].last-b[1].last);for(const [key,e] of expired){if(this.cache.size<=96)break;this.remove(key,e)}}
  return visible;
 }
 private pump(){while(this.source&&!this.disposed&&this.inflight<6&&this.queue.length){const cell=this.queue.shift()!,key=cellKey(cell);if(this.cache.has(key)||!this.wanted.has(key))continue;const source=this.source,generation=this.generation,e:Entry={cell,state:"pending",last:this.stamp};this.cache.set(key,e);this.inflight++;
   new THREE.TextureLoader().setCrossOrigin("anonymous").load(tileUrl(SURVEYS[source].url,cell),tex=>{
    this.inflight--;if(this.disposed||generation!==this.generation){tex.dispose();this.pump();return}
    tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
    const steps=cell.order===0?32:cell.order<4?12:4,vertices:number[]=[],uv:number[]=[],indices:number[]=[];
    for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){const u=i/steps,v=j/steps;vertices.push(...cellDirection(cell,u,v).map(x=>x*800));/* JPEG top-left is south; horizontal NW, vertical NE. */uv.push(v,u)}
    for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){const n=j*(steps+1)+i;indices.push(n,n+1,n+steps+1,n+1,n+steps+2,n+steps+1)}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();
    const m=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,depthTest:true,depthWrite:false,uniforms:{tile:{value:tex},ground:this.ground}});
    const mesh=new THREE.Mesh(g,m);mesh.renderOrder=-9+cell.order*.1;mesh.visible=this.wanted.has(key);this.group.add(mesh);e.mesh=mesh;e.texture=tex;e.state="ready";this.invalidate();this.pump();
   },undefined,()=>{this.inflight--;if(!this.disposed&&generation===this.generation){e.state="failed";this.invalidate()}this.pump()});
 }}
 private remove(key:string,e:Entry){if(e.mesh){this.group.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose()}e.texture?.dispose();this.cache.delete(key)}
 private clear(){this.queue=[];this.wanted.clear();for(const [key,e] of this.cache)this.remove(key,e)}
 dispose(){this.disposed=true;this.generation++;this.clear()}
}
