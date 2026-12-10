import * as THREE from "three";
import {horizonBasis,catalogueDirection,type Vec3} from "./star-transform";
import {FIGURES,STAR_BY_ID} from "./named-stars";
import {direction,eqVector,type CameraPose} from "./geometry";
import type {SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import type {SkyPathSample} from "@/lib/astronomy/sky-engine";
export type StarRow=[number,number,number,number|null];
export type ScreenPoint={id:string;x:number;y:number;name:string;kind:SkyObject["kind"]|"compass";selected:boolean;mag?:number};
const skyVertex=`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const skyFragment=`varying vec3 vDir;uniform float sunAlt;uniform vec3 sunDirection;void main(){
 vec3 d=normalize(vDir);float day=smoothstep(-18.,3.,sunAlt);float h=max(0.,d.y);
 vec3 night=mix(vec3(.026,.054,.084),vec3(.003,.008,.022),pow(h,.42));
 vec3 daylight=mix(vec3(.60,.72,.81),vec3(.10,.34,.58),pow(h,.44));
 vec3 c=mix(night,daylight,day);
 float sunGlow=pow(max(0.,dot(normalize(vec3(d.x,.06,d.z)),normalize(vec3(sunDirection.x,.06,sunDirection.z)))),3.);float twilight=(1.-smoothstep(-2.,10.,abs(sunAlt+5.)))*exp(-h*8.)*(.25+.75*sunGlow);
 c+=vec3(.18,.07,.025)*twilight;
 if(d.y<0.){float a=atan(d.x,-d.z);float ridges=.022*sin(a*7.)+.014*sin(a*17.)+.008*cos(a*31.);float g=smoothstep(-.11,-.015,d.y+ridges);c=mix(vec3(.008,.015,.021),vec3(.021,.036,.044),g);c=mix(c,c*2.7,day);}
 gl_FragColor=vec4(c,1.);
}`;
const starVertex=`attribute float mag;attribute vec3 tint;uniform float pixelRatio;uniform float zoom;uniform float sunAlt;varying vec3 vTint;varying float vAlpha;void main(){
 vec4 world=modelMatrix*vec4(position,1.);vTint=tint;
 float visibility=1.-smoothstep(-14.,-3.,sunAlt);
 vAlpha=visibility*clamp(1.05-mag*.105,.25,1.)*smoothstep(-.015,.035,world.y/90.);
 gl_Position=projectionMatrix*viewMatrix*world;
 gl_PointSize=clamp((2.3-mag*.24)*sqrt(zoom),1.,7.)*pixelRatio;
}`;
const starFragment=`varying vec3 vTint;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=exp(-r*r*5.)*vAlpha;gl_FragColor=vec4(vTint,a);}`;
function color(ci:number|null){if(ci===null)return [1,1,1];if(ci<.2)return [.73,.83,1];if(ci>.9)return [1,.75,.49];return [1,.94,.82]}
export class SkyScene{
 readonly renderer:THREE.WebGLRenderer;readonly camera=new THREE.PerspectiveCamera(65,1,.1,1200);readonly scene=new THREE.Scene();
 private sky:THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>;
 private stars:THREE.Points<THREE.BufferGeometry,THREE.ShaderMaterial>|null=null;
 private track=new THREE.Group();private grid=new THREE.Group();private figures=new THREE.Group();private figuresOn=true;private basis:[Vec3,Vec3,Vec3]|null=null;private resize:ResizeObserver;private width=1;private height=1;private objects:SkyObject[]=[];private selected:string|null=null;private pose:CameraPose={az:180,alt:25,fov:65};private frame=0;private disposed=false;private projected:(p:ScreenPoint[])=>void;
 constructor(host:HTMLElement,projected:(p:ScreenPoint[])=>void){
  this.projected=projected;this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));this.renderer.domElement.setAttribute("aria-label","Interaktywne niebo 3D");this.renderer.domElement.style.display="block";host.appendChild(this.renderer.domElement);
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(900,48,32),new THREE.ShaderMaterial({vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false,uniforms:{sunAlt:{value:-24},sunDirection:{value:new THREE.Vector3(0,0,-1)}}}));this.sky.renderOrder=-10;this.scene.add(this.sky,this.track,this.grid,this.figures);
  for(const alt of [0,30,60]){const points=Array.from({length:181},(_,i)=>new THREE.Vector3(...direction(alt,i*2)).multiplyScalar(85));const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x9badbc,transparent:true,opacity:alt===0?.34:.12}));this.grid.add(line)}
  this.resize=new ResizeObserver(()=>{this.width=Math.max(1,host.clientWidth);this.height=Math.max(1,host.clientHeight);this.renderer.setSize(this.width,this.height);this.camera.aspect=this.width/this.height;this.camera.updateProjectionMatrix();this.invalidate()});this.resize.observe(host);this.setPose(this.pose);
 }
 private invalidate(){if(this.disposed||this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=0;this.render()})}
 private render(){this.camera.updateMatrixWorld();this.renderer.render(this.scene,this.camera);const points:ScreenPoint[]=[];const forward=new THREE.Vector3();this.camera.getWorldDirection(forward);
  const project=(id:string,name:string,kind:ScreenPoint["kind"],alt:number,az:number,mag?:number)=>{const v=new THREE.Vector3(...direction(alt,az));if(v.dot(forward)<=0)return;v.multiplyScalar(80).project(this.camera);if(Math.abs(v.x)>1.05||Math.abs(v.y)>1.05||v.z>1)return;points.push({id,name,kind,x:(v.x+1)*this.width/2,y:(1-v.y)*this.height/2,selected:id===this.selected,mag})};
  for(const p of this.objects)if(p.alt>=0)project(p.id,p.name,p.kind,p.alt,p.az,p.mag);
  for(const [name,az] of [["N",0],["NE",45],["E",90],["SE",135],["S",180],["SW",225],["W",270],["NW",315]] as const)project("direction-"+name,name,"compass",0,az);
  this.projected(points);
 }
 setPose(p:CameraPose){this.pose=p;this.camera.fov=p.fov;this.camera.lookAt(new THREE.Vector3(...direction(p.alt,p.az)));this.camera.updateProjectionMatrix();if(this.stars)this.stars.material.uniforms.zoom.value=65/p.fov;this.invalidate()}
 setStars(rows:StarRow[]){if(this.stars){this.scene.remove(this.stars);this.stars.geometry.dispose();this.stars.material.dispose()}
  const positions=new Float32Array(rows.length*3),mags=new Float32Array(rows.length),tints=new Float32Array(rows.length*3);
  rows.forEach((p,i)=>{positions.set(eqVector(p[0],p[1]).map(x=>x*90),i*3);mags[i]=p[2];tints.set(color(p[3]),i*3)});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(positions,3));g.setAttribute("mag",new THREE.BufferAttribute(mags,1));g.setAttribute("tint",new THREE.BufferAttribute(tints,3));
  this.stars=new THREE.Points(g,new THREE.ShaderMaterial({vertexShader:starVertex,fragmentShader:starFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{pixelRatio:{value:this.renderer.getPixelRatio()},zoom:{value:65/this.pose.fov},sunAlt:{value:this.sky.material.uniforms.sunAlt.value}}}));this.stars.matrixAutoUpdate=false;this.stars.frustumCulled=false;this.scene.add(this.stars);this.invalidate();
 }
 setSky(time:Date,loc:SkyPosition,sunAlt:number,objects:SkyObject[],selected:string|null,sunAz=0){this.objects=objects;this.selected=selected;this.sky.material.uniforms.sunAlt.value=sunAlt;this.sky.material.uniforms.sunDirection.value.set(...direction(sunAlt,sunAz));
  this.basis=horizonBasis(time,loc);
  if(this.stars){const [x,y,z]=this.basis.map(v=>new THREE.Vector3(...v));this.stars.matrix.makeBasis(x,y,z);this.stars.matrixWorldNeedsUpdate=true;this.stars.material.uniforms.sunAlt.value=sunAlt}
  this.drawFigures();this.invalidate();
 }
 private clearFigures(){for(const c of [...this.figures.children]){this.figures.remove(c);const line=c as THREE.Line;line.geometry.dispose();(line.material as THREE.Material).dispose()}}
 private drawFigures(){this.clearFigures();if(!this.figuresOn||!this.basis||this.sky.material.uniforms.sunAlt.value>-6)return;
  for(const f of FIGURES)for(const path of f.paths){for(let i=1;i<path.length;i++){
   const a=STAR_BY_ID.get(path[i-1]),b=STAR_BY_ID.get(path[i]);if(!a||!b)continue;
   const va=new THREE.Vector3(...catalogueDirection(a.ra,a.dec,this.basis)),vb=new THREE.Vector3(...catalogueDirection(b.ra,b.dec,this.basis));
   let run:THREE.Vector3[]=[];const flush=()=>{if(run.length>1){this.figures.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(run),new THREE.LineBasicMaterial({color:0x9ab3cf,transparent:true,opacity:.35}))) }run=[]};
   for(let j=0;j<=16;j++){const v=va.clone().lerp(vb,j/16).normalize();if(v.y<0){flush();continue}run.push(v.multiplyScalar(86))}flush();
  }}
 }
 setFigures(on:boolean){this.figuresOn=on;this.drawFigures();this.invalidate()}
 setGrid(visible:boolean){this.grid.visible=visible;this.invalidate()}
 setPath(path:SkyPathSample[]){for(const c of [...this.track.children]){this.track.remove(c);const line=c as THREE.Line;line.geometry.dispose();(line.material as THREE.Material).dispose()}
  let current:THREE.Vector3[]=[];const flush=()=>{if(current.length>1){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(current),new THREE.LineDashedMaterial({color:0xe9bd83,dashSize:1.6,gapSize:.75,transparent:true,opacity:.85}));line.computeLineDistances();this.track.add(line)}current=[]};
  for(const p of path){if(p.alt<0){flush();continue}current.push(new THREE.Vector3(...direction(p.alt,p.az)).multiplyScalar(83))}flush();this.invalidate()
 }
 dispose(){this.disposed=true;if(this.frame)cancelAnimationFrame(this.frame);this.resize.disconnect();this.scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.Points){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)m.dispose()}});this.renderer.dispose();this.renderer.domElement.remove()}
}
