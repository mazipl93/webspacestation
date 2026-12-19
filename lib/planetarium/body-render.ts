import * as THREE from "three";
import type {AssetTransport} from "./engine/platform";
import {estimatedTextureBytes,fitTextureImage} from "./engine/texture-fit";
import {canShowAltitude} from "./geometry";
import {BODY_DATA,MOON_DATA,type BodyDisc} from "./bodies";
const surfaces:Record<string,{texture:string;color:readonly [number,number,number]}>={
 ...BODY_DATA,
 ...Object.fromEntries(Object.entries(MOON_DATA).map(([id,[,,name]])=>[id,{texture:"moons/"+name+".webp",color:[.69,.67,.64] as const}]))
};
const vertex=`varying vec3 n;varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment=`varying vec3 n;varying vec3 vWorld;uniform vec3 lightDir;uniform vec3 axis;uniform vec3 prime;uniform vec3 east;uniform vec3 baseColor;uniform float emissive;uniform float hasMap;uniform float atmosphereTint;uniform sampler2D albedo;uniform sampler2D solarImage;uniform float observed;uniform vec3 toObserver;void main(){
 vec3 N=normalize(n);
 if(observed>.5){
   // HMI full disk, solar north up. The nominal limb is 483 px from image centre.
   vec3 right=normalize(cross(axis,toObserver));
   vec3 up=cross(toObserver,right);
   vec2 xy=vec2(dot(N,right),dot(N,up));
   vec3 pixel=texture2D(solarImage,vec2(.5)+.470*xy).rgb;
   gl_FragColor=vec4(pixel,1.);return;
 }
 float u=fract(.5+atan(dot(N,east),dot(N,prime))/(2.*3.14159265359));float v=.5+asin(clamp(dot(N,axis),-1.,1.))/3.14159265359;
 vec2 uv=vec2(u,v);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);vec3 tex=textureGrad(albedo,uv,dx,dy).rgb;
 vec3 c=mix(baseColor,tex,hasMap);
 float lit=max(0.,dot(N,lightDir));float view=max(0.,dot(N,normalize(-vWorld)));float limb=pow(1.-view,3.);float level=emissive>.5?(.48+.52*pow(view,.45)):(.005+.995*pow(lit,.68));
 vec3 shaded=c*level;shaded=mix(shaded,baseColor*level,atmosphereTint*limb*.25);gl_FragColor=vec4(clamp(shaded,0.,1.),1.);
}`;
export class BodyRenderer{
 readonly group=new THREE.Group();
 private meshes=new Map<string,THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>>();
 private geometry=new THREE.SphereGeometry(1,128,64);
 private placeholder=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);private textures=new Map<string,THREE.Texture>();
 private disposed=false;private pending:string|null=null;private failed=new Map<string,number>();private wanted=new Set<string>();private retry:ReturnType<typeof setTimeout>|undefined;private lastUsed=new Map<string,number>();private stamp=0;
 private ringGeometry=new THREE.RingGeometry(1.11,2.27,128,12);
 private ringMaterial=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{illumination:{value:1}},vertexShader:`varying vec3 localPos;void main(){localPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 localPos;uniform float illumination;void main(){float r=length(localPos.xy);float cassini=smoothstep(1.91,1.94,r)*(1.-smoothstep(1.99,2.02,r));float cRing=1.-smoothstep(1.35,1.53,r);float bands=.82+.11*sin(r*115.)+.07*sin(r*249.);float opacity=(1.-.92*cassini)*mix(.78,.28,cRing)*bands;vec3 color=mix(vec3(.74,.65,.49),vec3(.95,.88,.72),bands);gl_FragColor=vec4(color*(.23+.77*illumination),opacity);}`});
 private rings=new THREE.Mesh(this.ringGeometry,this.ringMaterial);
 constructor(private invalidate:()=>void,private budget:number,private maxTextureSize:number,private transport:AssetTransport){this.placeholder.needsUpdate=true;this.rings.visible=false;this.rings.renderOrder=2;this.group.add(this.rings);
  for(const [id,d] of Object.entries(surfaces)){const mat=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{lightDir:{value:new THREE.Vector3(0,1,0)},axis:{value:new THREE.Vector3(0,1,0)},prime:{value:new THREE.Vector3(1,0,0)},east:{value:new THREE.Vector3(0,0,1)},baseColor:{value:new THREE.Vector3(...d.color)},emissive:{value:id==="slonce"?1:0},atmosphereTint:{value:["wenus","jowisz","saturn","uran","neptun"].includes(id)?1:0},hasMap:{value:0},albedo:{value:this.placeholder},solarImage:{value:this.placeholder},observed:{value:0},toObserver:{value:new THREE.Vector3()}}});const mesh=new THREE.Mesh(this.geometry,mat);mesh.visible=false;this.meshes.set(id,mesh);this.group.add(mesh);

  }
 }
 set(discs:BodyDisc[],groundVisible=true){this.rings.visible=false;for(const m of this.meshes.values())m.visible=false;
  for(const p of discs){const m=this.meshes.get(p.id);if(!m||!canShowAltitude(p.alt,groundVisible))continue;m.visible=true;m.position.set(...p.direction).multiplyScalar(p.depth??70);m.scale.setScalar((p.depth??70)*Math.sin(p.diameter*Math.PI/360));const u=m.material.uniforms;u.toObserver.value.set(...p.direction).negate();u.lightDir.value.set(...p.light);u.axis.value.set(...p.axis);u.prime.value.set(...p.prime);u.east.value.set(...p.east);if(p.id==="saturn"){this.rings.visible=true;this.rings.position.copy(m.position);this.rings.scale.copy(m.scale);this.rings.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...p.axis).normalize());this.ringMaterial.uniforms.illumination.value=Math.abs(p.axis.reduce((sum,n,i)=>sum+n*p.light[i],0));}}
 }
 private solar:THREE.Texture|null=null;
 setSolarImage(image:HTMLImageElement|null){
  if(this.disposed)return;
  this.solar?.dispose();this.solar=image?new THREE.Texture(image):null;
  if(this.solar)this.solar.needsUpdate=true;
  const u=this.meshes.get("slonce")!.material.uniforms;
  u.solarImage.value=this.solar??this.placeholder;u.observed.value=this.solar?1:0;
  this.invalidate();
 }
 textureUsage(){let total=estimatedTextureBytes(this.solar);for(const t of this.textures.values())total+=estimatedTextureBytes(t);return total}
 update(camera:THREE.PerspectiveCamera,height:number){if(this.disposed)return;this.stamp++;const forward=camera.getWorldDirection(new THREE.Vector3()),cone=Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.hypot(1,camera.aspect));const wanted:string[]=[];for(const [id,m] of this.meshes){if(!m.visible)continue;const angular=Math.asin(Math.min(1,m.scale.x/m.position.length())),dot=forward.dot(m.position.clone().normalize());if(dot<Math.cos(Math.min(Math.PI,cone+angular))||angular*2*180/Math.PI/camera.fov*height<6)continue;wanted.push(id);this.lastUsed.set(id,this.stamp)}this.wanted=new Set(wanted);if(this.pending)return;const id=wanted.find(id=>!this.textures.has(id)&&(this.failed.get(id)??0)<=Date.now()&&Object.prototype.hasOwnProperty.call(surfaces,id));if(!id)return;this.pending=id;const d=surfaces[id];new THREE.TextureLoader().load(this.transport.assetUrl("textures/"+d.texture+(d.texture.endsWith(".webp")?"":".jpg")),tex=>{this.pending=null;if(this.disposed){tex.dispose();return}try{fitTextureImage(tex,Math.min(this.budget,12*1024*1024),this.maxTextureSize);const needed=estimatedTextureBytes(tex);const old=[...this.textures].sort((a,b)=>(this.lastUsed.get(a[0])??0)-(this.lastUsed.get(b[0])??0));for(const [key,t] of old){if(this.textureUsage()+needed<=this.budget)break;if(this.wanted.has(key))continue;const u=this.meshes.get(key)!.material.uniforms;u.albedo.value=this.placeholder;u.hasMap.value=0;t.dispose();this.textures.delete(key)}if(this.textureUsage()+needed>this.budget){tex.dispose();this.defer(id);return}tex.wrapS=THREE.RepeatWrapping;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=4;this.textures.set(id,tex);const u=this.meshes.get(id)!.material.uniforms;u.albedo.value=tex;u.hasMap.value=1;this.invalidate()}catch{tex.dispose();this.defer(id);this.invalidate()}},undefined,()=>{this.pending=null;this.defer(id);if(!this.disposed)this.invalidate()})}
 private defer(id:string){if(this.disposed)return;this.failed.set(id,Date.now()+15000);if(this.retry)clearTimeout(this.retry);this.retry=setTimeout(()=>{this.retry=undefined;this.invalidate()},15030)}
 dispose(){if(this.disposed)return;this.disposed=true;if(this.retry)clearTimeout(this.retry);this.solar?.dispose();this.geometry.dispose();this.ringGeometry.dispose();this.ringMaterial.dispose();this.placeholder.dispose();for(const t of this.textures.values())t.dispose();for(const m of this.meshes.values())m.material.dispose();this.group.clear()}
}
