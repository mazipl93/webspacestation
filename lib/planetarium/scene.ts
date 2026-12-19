import {outerIds} from "./outer-moons";
import * as THREE from "three";
import {starColor} from "./catalogue-star";
import {BodyRenderer} from "./body-render";
import {HipsLayer} from "./hips-layer";
import {OpticalLayer} from "./optical-layer";
import type {OpticalLibrary} from "./engine/library";
import {createBrowserPlatform,type ObservatoryPlatform} from "./engine/platform";
import {StarStream} from "./star-stream";
import type {StarManifest} from "./engine/star-pages";
import {engineBudget,framePixelRatio,FrameMeter,textureBytes} from "./engine/resources";
import {estimatedTextureBytes,fitTextureImage} from "./engine/texture-fit";
import {activeSurvey} from "./survey";
import type {BodyDisc} from "./bodies";
import {horizonBasis,catalogueDirection,type Vec3} from "./star-transform";
import {DEFAULT_BRIGHTNESS,clampBrightness,galacticDirections,DEFAULT_BORTLE,pollutionStrength,lunarGlow,environmentalMagnitude} from "./sky-appearance";
import {FIGURES,STAR_BY_ID} from "./named-stars";
import {CONSTELLATIONS} from "./constellations";
import {GALILEAN_IDS,type GalileanMoon} from "./jupiter-moons";
import {direction,eqVector,canShowAltitude,type CameraPose} from "./geometry";
import type {SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import type {SkyPathSample} from "@/lib/astronomy/sky-engine";
import type {MountState} from "./telescope/core.mjs";
import {limitingMagnitude,visibleStarCount,type StarRow} from "./star-catalogue";
export type {StarRow} from "./star-catalogue";
export type ScreenPoint={id:string;x:number;y:number;name:string;kind:SkyObject["kind"]|"compass"|"constellation"|"telescope";selected:boolean;mag?:number;diameter?:number;below?:boolean;satellite?:boolean;occulted?:boolean};
const estimatedPanorama8k=textureBytes(8192,4096);
const skyVertex=`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const skyFragment=`varying vec3 vDir;
vec4 periodicSample(sampler2D image, vec2 uv){vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);return textureGrad(image,uv,dx,dy);}
uniform float sunAlt;uniform vec3 sunDirection;uniform vec3 galPole;uniform vec3 galCenter;
uniform float exposure;uniform float milkyWay;uniform float groundVisible;uniform float atmosphere;uniform float panoramaFade;
uniform float pollution;uniform float moonGlow;uniform vec3 moonDirection;uniform float terrainMode;
uniform samplerCube photoSky;uniform float photoReady;uniform sampler2D detailSky;uniform float detailReady;uniform float skyCrop;uniform sampler2D nasaSky;uniform float nasaReady;uniform sampler2D landscapePhoto;uniform float landscapeReady;uniform vec3 eqX;uniform vec3 eqY;uniform vec3 eqZ;
float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.23,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float clouds(vec3 p){return .55*noise3(p)+.28*noise3(p*2.03)+.12*noise3(p*4.07)+.05*noise3(p*8.13);}
void main(){
 vec3 d=normalize(vDir);float day=smoothstep(-18.,3.,sunAlt)*atmosphere;float nightVis=1.-smoothstep(-18.,-7.,sunAlt)*atmosphere;float h=groundVisible>.5?max(0.,d.y):abs(d.y);
 vec3 night=mix(vec3(.095,.120,.170),vec3(.024,.037,.064),pow(h,.42));
 float lp=pollution*atmosphere;float lunar=moonGlow*atmosphere;
 float az=atan(d.x,-d.z);float dome=.42+.58*pow(.5+.5*cos(az-.8),3.);
 float haze=exp(-h*5.5);float moonHalo=pow(max(0.,dot(d,moonDirection)),14.);
 night+=lp*(vec3(.13,.090,.053)*haze*dome+vec3(.026,.032,.048));
 night+=lunar*(vec3(.055,.078,.115)*(.32+.68*haze)+vec3(.16,.18,.22)*moonHalo);
 vec3 daylight=mix(vec3(.69,.78,.85),vec3(.085,.29,.58),pow(h,.52));
 float sunDot=max(0.,dot(d,sunDirection));float forward=pow(sunDot,18.);
 vec3 c=mix(night*exposure,daylight,day);
 c+=vec3(.32,.23,.13)*forward*day;
 float sunGlow=pow(max(0.,dot(normalize(vec3(d.x,.06,d.z)),normalize(vec3(sunDirection.x,.06,sunDirection.z)))),3.);
 float twilight=(1.-smoothstep(2.,11.,abs(sunAlt+5.)))*exp(-h*7.)*(.25+.75*sunGlow);
 c+=vec3(.32,.115,.035)*twilight*atmosphere;
 c+=vec3(.024,.014,.025)*exp(-h*16.)*(1.-day)*atmosphere;
 nightVis*=1.-.86*lp;nightVis*=1.-.68*lunar;
 // Procedural, not photographic: true Galactic great circle and central direction.
 // Noise represents illustrative unresolved glow/dust, never additional point stars.
 if(milkyWay>.5&&nightVis>.001&&panoramaFade>.001&&(d.y>0.||groundVisible<.5)){
   if(nasaReady>.5||detailReady>.5){
     vec3 eq=normalize(vec3(dot(d,eqX),dot(d,eqY),dot(d,eqZ)));
     vec3 g=vec3(dot(eq,vec3(-.05487556,-.87343709,-.48383502)),dot(eq,vec3(.49410943,-.44482963,.74698224)),dot(eq,vec3(-.86766615,-.19807637,.45598378)));
     vec2 uv=vec2(fract(.5-atan(g.y,g.x)/6.283185307),.5-asin(clamp(g.z,-1.,1.))/3.141592654);
     uv.y=.5+(uv.y-.5)*skyCrop;
     vec3 photo=nasaReady>.5?periodicSample(nasaSky,uv).rgb:periodicSample(detailSky,uv).rgb;
     float lum=dot(photo,vec3(.2126,.7152,.0722));
     vec3 natural=mix(vec3(lum)*vec3(.95,.97,1.),photo,.78);
     // Keep the photographic band diffuse, without detached misregistered deep-sky blobs.
     float band=1.-smoothstep(.24,.62,abs(g.z));
     c+=natural*(nasaReady>.5?.24:.19)*nightVis*exposure*band*panoramaFade*mix(1.,smoothstep(0.,.045,h),atmosphere);
   }else if(photoReady>.5){
     vec3 eq=normalize(vec3(dot(d,eqX),dot(d,eqY),dot(d,eqZ)));
     vec3 glow=textureCube(photoSky,eq).rgb;
     c+=pow(max(glow,vec3(0.)),vec3(1.10))*.44*nightVis*exposure*panoramaFade*smoothstep(0.,.07,h);
   }else{
   vec3 tangent=normalize(cross(galPole,galCenter));
   vec3 g=vec3(dot(d,galCenter),dot(d,tangent),dot(d,galPole));
   float b=abs(g.z);float core=pow(max(0.,g.x),5.);
   float n=clouds(g*14.);float detail=clouds(g*39.+vec3(5.,1.,3.));
   float wide=exp(-pow(b/(.115+.07*core),2.));
   float narrow=exp(-pow(b/(.040+.025*core),2.));
   float dust=1.-.75*smoothstep(.43,.69,detail)*exp(-pow(g.z/.053,2.));
   float light=(wide*(.30+.68*n)+narrow*(.35+.65*detail))*(.046+.052*core)*dust;
   c+=vec3(.83,.88,1.)*light*nightVis*exposure*panoramaFade*smoothstep(0.,.12,h);
   }
 }
 // Original procedural landscape, kept below geometric horizon to preserve astronomy.
 // Distinct near/middle/far layers, ground-plane perspective and terrain texture.
 if(d.y<0.&&groundVisible>.5){
   float a=atan(d.x,-d.z),down=-d.y;
   float far=.004+.012*(.5+.5*sin(a*5.+.3))+.006*(.5+.5*cos(a*13.));
   float mid=.012+.025*(.5+.5*cos(a*4.-.5))+.009*(.5+.5*sin(a*17.));
   float cell=floor((a+3.14159265)*95.);float local=fract((a+3.14159265)*95.);
   float treeH=.018+.035*hash(vec3(cell,7.,1.));
   float treeProfile=pow(max(0.,1.-abs(local-.5)*2.),.78)*treeH;
   float treeLine=mid+treeProfile*(.55+.45*sin(a*4.));
   vec3 plane=vec3(d.x,0.,d.z)*min(85.,1.5/max(.017,down));
   float turf=clouds(plane*.8+vec3(3.,1.,6.));float detail=noise3(plane*13.);
   vec3 soil=mix(vec3(.11,.14,.085),vec3(.32,.35,.19),turf)*(.8+.24*detail);
   vec3 moonTint=vec3(.19,.28,.40);
   float illum=.055+.20*lunar+.10*lp+.90*day;
   vec3 land=soil*illum*(1.-.36*exp(-down*15.))+moonTint*.045*lunar;
   vec3 ridge=mix(vec3(.020,.034,.045),vec3(.28,.36,.33),day)+vec3(.019,.028,.041)*lunar;
   vec3 trees=mix(vec3(.006,.014,.019),vec3(.065,.13,.084),day)+vec3(.012,.022,.035)*lunar;
   float distant=smoothstep(far-.002,far+.002,down);
   float forest=smoothstep(treeLine-.001,treeLine+.001,down);
   vec3 scenery=mix(ridge,trees,distant);scenery=mix(scenery,land,forest);
   // Flat horizon mode uses only a low, uncluttered grass field.
   if(terrainMode<.5)scenery=mix(ridge,land,smoothstep(.002,.026,down));
   if(terrainMode>.5&&landscapeReady>.5){
     float u=fract(.5+a/6.283185307);
     float v=.5+asin(clamp(down,0.,1.))/3.141592654;
     vec3 photograph=periodicSample(landscapePhoto,vec2(u,v)).rgb;
     float lum=dot(photograph,vec3(.2126,.7152,.0722));
     vec3 nocturnal=mix(vec3(lum)*vec3(.60,.76,1.),photograph,.22);
     float light=.30+.22*lunar+.10*lp;
     vec3 groundColor=mix(nocturnal*light,photograph,day)*(.82+.18*exposure);
     scenery=groundColor+vec3(.018,.021,.027)*exp(-down*11.)*(1.-day);
   }
   c=scenery;
 }
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
const starVertex=`attribute float mag;attribute vec3 tint;uniform float pixelRatio;uniform float zoom;uniform float shimmer;uniform float magLimit;uniform float sunAlt;uniform float exposure;uniform float groundVisible;uniform float atmosphere;uniform float pollution;uniform float moonGlow;varying vec3 vTint;varying float vAlpha;varying float vSigma;varying float vHalo;varying float vSize;void main(){
 vec4 world=modelMatrix*vec4(position,1.);vTint=tint;
 float visibility=1.-smoothstep(-15.,-3.,sunAlt)*atmosphere;
 float altitude=groundVisible>.5?max(0.,world.y/90.):abs(world.y/90.);
 float air=1./max(.045,altitude+.025*exp(-altitude*18.));
 float loss=atmosphere*min(3.5,.16*max(0.,air-1.));
 float apparent=mag+loss;
 float bright=1.-smoothstep(-1.6,5.6,apparent);
 float cutoff=smoothstep(-.1,.85,magLimit-apparent);
 float skyContrast=1.-atmosphere*(.23*pollution+.18*moonGlow);
 // Reduce chroma at low light and warm the starlight near the horizon.
 vec3 chroma=tint*vec3(1.,1.-loss*.036,1.-loss*.078);
 vTint=mix(vec3(.94,.965,1.),chroma,.10+.59*bright);
 float intensity=exp2(-.43*(apparent-2.));
 vAlpha=visibility*skyContrast*cutoff*exposure*min(2.7,intensity)*(groundVisible>.5?smoothstep(0.,.025,altitude):1.);
 if(apparent>6.)vAlpha*=exp2(-.36*(apparent-6.));
 gl_Position=projectionMatrix*viewMatrix*world;
 float seed=dot(position,vec3(3.13,7.71,1.19));
 vAlpha*=1.+atmosphere*bright*(.016+.065*pow(1.-clamp(altitude,0.,1.),3.))*sin(shimmer*4.9+seed)*sin(shimmer*9.7+seed*.41);
 float seeing=clamp(pow(zoom,.055),1.,1.24);
 vSigma=(.56+.73*bright)*seeing*pixelRatio;
 vHalo=bright*bright;
 vSize=ceil(max(6.,vSigma*(7.+19.*vHalo)));gl_PointSize=vSize;
}`;
const starFragment=`varying vec3 vTint;varying float vAlpha;varying float vSigma;varying float vHalo;varying float vSize;
void main(){
 vec2 p=(gl_PointCoord-.5)*vSize;
 // Approximate pixel integration with added variance and Moffat wings.
 float variance=vSigma*vSigma;
 float q=dot(p,p)/(variance+.0833333);
 float core=exp(-.5*q)*variance/(variance+.0833333);
 float wing=1./(1.+q*.119);
 float glow=(.06+.20*vHalo)*wing*wing+.039*vHalo*exp(-q*.018);
 float edge=1.-smoothstep(.65,1.,4.*dot(p,p)/(vSize*vSize));
 float light=1.-exp(-(core+glow)*vAlpha*1.22);
 vec3 colour=mix(vTint,vec3(1.),smoothstep(.22,1.9,core*vAlpha)*.91);
 gl_FragColor=vec4(colour,light*edge);
}`;
export class SkyScene{
 readonly renderer:THREE.WebGLRenderer;readonly camera=new THREE.PerspectiveCamera(65,1,.1,1200);readonly scene=new THREE.Scene();
 private sky:THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>;
 private budget:ReturnType<typeof engineBudget>;private meter=new FrameMeter();private nativeRatio=1;private frameRatio=1;
 private hips:HipsLayer;private localOptical:OpticalLayer;private infrared=false;private opticalDetail=true;private lastImageStatus="";private imageStatus?:(value:string)=>void;
 private stars:THREE.Points<THREE.BufferGeometry,THREE.ShaderMaterial>|null=null;private rows:StarRow[]=[];private starStream:StarStream|null=null;
 private telescope:((time:Date,loc:SkyPosition,basis:[Vec3,Vec3,Vec3])=>MountState|null)|null=null;
 private skyTime:Date|null=null;private skyLocation:SkyPosition|null=null;
 setTelescope(provider:typeof this.telescope){this.telescope=provider;this.invalidate()}
 private track=new THREE.Group();private grid=new THREE.Group();private horizon:THREE.Line|null=null;private photo:THREE.CubeTexture|null=null;private detailPhoto:THREE.Texture|null=null;private landPhoto:THREE.Texture|null=null;private nasaPhoto:THREE.Texture|null=null;private maskedPhoto:THREE.Texture|null=null;private maskedGround:THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>|null=null;private landMask:ImageData|null=null;private terrainMode:"natural"|"flat"="natural";private figures=new THREE.Group();private figuresOn=true;private groundVisible=true;private atmosphere=true;private pollution=pollutionStrength(DEFAULT_BORTLE);private moonGlow=0;private satellites:GalileanMoon[]=[];private path:SkyPathSample[]=[];private bodies:BodyRenderer;private discs:BodyDisc[]=[];private brightness=DEFAULT_BRIGHTNESS;private milkyWayOn=true;private basis:[Vec3,Vec3,Vec3]|null=null;private stopResize:()=>void=()=>{};private stopLifecycle:()=>void=()=>{};private active=true;private width=1;private height=1;private objects:SkyObject[]=[];private selected:string|null=null;private pose:CameraPose={az:180,alt:25,fov:65};private frame=0;private disposed=false;private projected:(p:ScreenPoint[])=>void;
 constructor(host:HTMLElement,projected:(p:ScreenPoint[])=>void,photoStatus?:(loaded:boolean)=>void,landStatus?:(loaded:boolean)=>void,detailStatus?:(loaded:boolean)=>void,assetStatus?:(loaded:number,total:number,done:boolean,failed:number)=>void,imageStatus?:(value:string)=>void,private platform:ObservatoryPlatform=createBrowserPlatform()){
  this.imageStatus=imageStatus;
  const manager=new THREE.LoadingManager();let failed=0,loaded=0,total=0;manager.onProgress=(_url,n,t)=>{loaded=n;total=t;assetStatus?.(n,t,false,failed)};manager.onError=()=>{failed++};manager.onLoad=()=>assetStatus?.(loaded,total,true,failed);
  this.active=platform.isActive();this.projected=projected;this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});this.renderer.setPixelRatio(Math.min(Math.max(platform.pixelRatio(),1.5),2));this.renderer.domElement.setAttribute("aria-label","Interaktywne niebo 3D");this.renderer.domElement.style.display="block";host.appendChild(this.renderer.domElement);this.renderer.domElement.addEventListener("webglcontextlost",this.onContextLost);this.renderer.domElement.addEventListener("webglcontextrestored",this.onContextRestored);
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(900,48,32),new THREE.ShaderMaterial({vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false,uniforms:{sunAlt:{value:-24},sunDirection:{value:new THREE.Vector3(0,0,-1)},galPole:{value:new THREE.Vector3(0,1,0)},galCenter:{value:new THREE.Vector3(0,0,-1)},exposure:{value:this.brightness},milkyWay:{value:1},panoramaFade:{value:1},groundVisible:{value:1},atmosphere:{value:1},pollution:{value:this.pollution},moonGlow:{value:0},moonDirection:{value:new THREE.Vector3(0,-1,0)},terrainMode:{value:1},photoSky:{value:null},photoReady:{value:0},detailSky:{value:null},detailReady:{value:0},skyCrop:{value:1},nasaSky:{value:null},nasaReady:{value:0},landscapePhoto:{value:null},landscapeReady:{value:0},eqX:{value:new THREE.Vector3(1,0,0)},eqY:{value:new THREE.Vector3(0,1,0)},eqZ:{value:new THREE.Vector3(0,0,1)}}}));this.sky.renderOrder=-10;const device=platform.deviceHints(this.renderer.capabilities.maxTextureSize);this.budget=engineBudget(device);const profile=this.budget.photo;this.bodies=new BodyRenderer(()=>this.invalidate(),this.budget.bodies,this.renderer.capabilities.maxTextureSize,platform);this.hips=new HipsLayer(()=>this.invalidate(),profile,platform.infraredBase,platform);this.localOptical=new OpticalLayer(()=>this.invalidate(),profile,platform);this.scene.add(this.sky,this.hips.group,this.localOptical.group,this.track,this.grid,this.figures,this.bodies.group);this.buildFigures();
  const loadPhoto=(url:string,onLoad:(tex:THREE.Texture)=>void,onError:()=>void,budget:number)=>new THREE.TextureLoader(manager).load(url,tex=>{if(this.disposed){tex.dispose();return}try{fitTextureImage(tex,budget,this.renderer.capabilities.maxTextureSize);tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;tex.wrapS=THREE.RepeatWrapping;tex.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;onLoad(tex);this.invalidate()}catch{tex.dispose();onError()}},undefined,()=>{if(!this.disposed)onError()});
  // The legacy ESO panorama is not astrometric. It repeats M31 about four
  // degrees from its WCS position. Keep the procedural band if Gaia is absent.
  const detailFallback=()=>{detailStatus?.(false);photoStatus?.(false);this.invalidate()};
  const acceptNASA=(tex:THREE.Texture)=>{this.nasaPhoto?.dispose();this.nasaPhoto=tex;this.sky.material.uniforms.nasaSky.value=tex;this.sky.material.uniforms.nasaReady.value=1;detailStatus?.(true);photoStatus?.(true)};
  const high=this.budget.sky>=estimatedPanorama8k&&this.renderer.capabilities.maxTextureSize>=8192&&!device.saveData;
  const nasa4=()=>loadPhoto(platform.assetUrl("sky/nasa-milkyway-4k.webp"),acceptNASA,detailFallback,this.budget.sky);
  const band=()=>{
   if(device.saveData||device.maxTextureSize<6144||this.budget.sky<textureBytes(6144,1408))return nasa4();
   loadPhoto(platform.assetUrl("sky/nasa-band-6k.webp"),tex=>{
    this.sky.material.uniforms.skyCrop.value=3072/1408;
    acceptNASA(tex);
   },nasa4,this.budget.sky);
  };
  if(high)loadPhoto(platform.assetUrl("sky/nasa-milkyway-8k.webp"),acceptNASA,band,this.budget.sky);else band();
  const landFallback=()=>loadPhoto(platform.assetUrl("sky/evening-field.webp"),tex=>{this.landPhoto=tex;this.sky.material.uniforms.landscapePhoto.value=tex;this.sky.material.uniforms.landscapeReady.value=1},()=>{},this.budget.land);
  loadPhoto(platform.assetUrl("sky/stara-lesna-mask.webp"),tex=>{
   this.maskedPhoto=tex;const u=this.sky.material.uniforms;
   const material=new THREE.ShaderMaterial({vertexShader:skyVertex,fragmentShader:`varying vec3 vDir;uniform sampler2D photo;uniform float sunAlt;uniform float atmosphere;uniform float moonGlow;uniform float pollution;uniform float exposure;
    vec4 periodicSample(sampler2D image, vec2 uv){vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);return textureGrad(image,uv,dx,dy);}
    void main(){vec3 d=normalize(vDir);float a=atan(d.x,-d.z);vec2 uv=vec2(fract(.5+a/6.283185307),.5-asin(clamp(d.y,-1.,1.))/3.141592654);vec4 p=periodicSample(photo,uv);if(p.a<.5)discard;
     float day=smoothstep(-14.,3.,sunAlt)*atmosphere;float lum=dot(p.rgb,vec3(.2126,.7152,.0722));
     vec3 night=mix(vec3(lum)*vec3(.62,.75,.98),p.rgb,.18)*(.12+.25*moonGlow*atmosphere+.09*pollution*atmosphere);
     gl_FragColor=vec4(clamp(mix(night,p.rgb,day)*(.85+.15*exposure),0.,1.),1.);
    }`,side:THREE.BackSide,depthWrite:true,depthTest:true,uniforms:{photo:{value:tex},sunAlt:u.sunAlt,atmosphere:u.atmosphere,moonGlow:u.moonGlow,pollution:u.pollution,exposure:u.exposure}});
   this.maskedGround=new THREE.Mesh(new THREE.SphereGeometry(45,64,32),material);this.maskedGround.renderOrder=-5;this.maskedGround.visible=this.groundVisible&&this.terrainMode==="natural";this.scene.add(this.maskedGround);
   try{const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;const ctx=canvas.getContext("2d",{willReadFrequently:true});if(ctx){ctx.drawImage(tex.image as HTMLImageElement,0,0,1024,512);this.landMask=ctx.getImageData(0,0,1024,512)}}catch{/* depth still occludes physical points */}
   landStatus?.(true);this.invalidate();
  },()=>{landStatus?.(false);landFallback()},this.budget.land);
  for(const alt of [0,30,60]){const points=Array.from({length:181},(_,i)=>new THREE.Vector3(...direction(alt,i*2)).multiplyScalar(85));const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x9badbc,transparent:true,opacity:alt===0?.34:.12}));if(alt===0){this.horizon=line;this.scene.add(line);line.visible=false}else this.grid.add(line)}
  this.stopResize=platform.observeSize(host,()=>{this.width=Math.max(1,host.clientWidth);this.height=Math.max(1,host.clientHeight);this.nativeRatio=framePixelRatio(this.width,this.height,Math.max(1.5,platform.pixelRatio()),this.budget.frame);this.applyRenderRatio();this.camera.aspect=this.width/this.height;this.camera.updateProjectionMatrix();this.invalidate()});this.stopLifecycle=platform.onActiveChange(active=>this.setActive(active));this.setPose(this.pose);
 }
 private applyRenderRatio(){this.frameRatio=this.nativeRatio*this.meter.scale;this.renderer.setPixelRatio(this.frameRatio);if(this.stars)this.stars.material.uniforms.pixelRatio.value=this.frameRatio;this.renderer.setSize(this.width,this.height)}
 private terrainOccludes(alt:number,az:number){if(!this.groundVisible||this.terrainMode!=="natural"||!this.landMask)return false;const m=this.landMask,u=((.5+az/360)%1+1)%1,v=Math.max(0,Math.min(.999999,.5-alt/180));return m.data[(Math.floor(v*m.height)*m.width+Math.floor(u*m.width))*4+3]>=128}
 prepareFirstFrame(){if(this.disposed||!this.active||this.contextLost)return false;this.render();this.renderer.getContext().flush();return !this.renderer.getContext().isContextLost();}
 private contextLost=false;
 private onContextLost=(event:Event)=>{event.preventDefault();this.contextLost=true;if(this.frame)this.platform.cancelFrame(this.frame);this.frame=0;};
 private onContextRestored=()=>{this.contextLost=false;this.invalidate()};
 private invalidate(){if(this.disposed||!this.active||this.contextLost||this.frame)return;this.frame=this.platform.requestFrame(()=>{this.frame=0;this.render()})}
 private render(){if(this.contextLost||this.disposed||!this.active)return;const frameStart=this.platform.now();this.camera.updateMatrixWorld();const dir=this.camera.getWorldDirection(new THREE.Vector3());const dec=this.basis?Math.asin(Math.max(-1,Math.min(1,dir.dot(new THREE.Vector3(...this.basis[2])))))*180/Math.PI:0;const source=activeSurvey(this.infrared,false,this.pose.fov,this.sky.material.uniforms.sunAlt.value,this.atmosphere,dec);this.hips.setSource(source);const archiveTiles=this.basis?this.hips.update(this.camera,this.basis,this.height*this.renderer.getPixelRatio()):0;if(this.stars)this.stars.visible=archiveTiles===0;if(this.starStream&&this.basis&&this.stars){const eq=this.basis.map(b=>dir.dot(new THREE.Vector3(...b))) as Vec3,cone=Math.atan(Math.tan(this.camera.fov*Math.PI/360)*Math.hypot(1,this.camera.aspect));this.starStream.update(eq,cone,this.stars.material.uniforms.magLimit.value,archiveTiles===0&&(!this.atmosphere||this.sky.material.uniforms.sunAlt.value< -3))}const localPlates=this.basis?this.localOptical.update(this.camera,this.basis,this.height*this.nativeRatio,!this.infrared&&this.opticalDetail,this.atmosphere?1-THREE.MathUtils.smoothstep(this.sky.material.uniforms.sunAlt.value,-18,-6):1):[];const imageStatus=source?archiveTiles?source+":ready":source+":fallback":localPlates.length?"local:"+localPlates.join(","):"natural";if(this.lastImageStatus!==imageStatus){this.lastImageStatus=imageStatus;this.imageStatus?.(imageStatus)}this.bodies.update(this.camera,this.height*this.nativeRatio);this.renderer.render(this.scene,this.camera);const points:ScreenPoint[]=[];const forward=new THREE.Vector3();this.camera.getWorldDirection(forward);
  const project=(id:string,name:string,kind:ScreenPoint["kind"],alt:number,az:number,mag?:number)=>{if(kind!=="compass"&&this.terrainOccludes(alt,az))return;const v=new THREE.Vector3(...direction(alt,az));if(v.dot(forward)<=0)return;v.multiplyScalar(80).project(this.camera);if(Math.abs(v.x)>1.05||Math.abs(v.y)>1.05||v.z>1)return;points.push({id,name,kind,x:(v.x+1)*this.width/2,y:(1-v.y)*this.height/2,selected:id===this.selected,mag,diameter:this.discs.find(d=>d.id===id)?.diameter??this.satellites.find(m=>m.id===id)?.diameter,below:alt<0,satellite:GALILEAN_IDS.has(id)||outerIds.has(id),occulted:this.satellites.find(m=>m.id===id)?.occulted})};
  for(const p of this.objects)if((!outerIds.has(p.id)||this.pose.fov<=.65||p.id===this.selected)&&(p.kind!=="star"||p.id===this.selected||(p.mag??0)<=(this.pose.fov>30?3:this.pose.fov>6?6:12))&&((!p.messier&&!/^ngc[0-9]+$/.test(p.id))||p.id===this.selected||((!this.atmosphere||this.sky.material.uniforms.sunAlt.value< -6)&&(this.pose.fov<=25||((p.mag??99)<=6&&this.pose.fov<=70))))&&canShowAltitude(p.alt,this.groundVisible)&&(!GALILEAN_IDS.has(p.id)||((this.pose.fov<=2||p.id===this.selected)&&!this.satellites.find(m=>m.id===p.id)?.occulted)))project(p.id,p.name,p.kind,p.alt,p.az,p.mag);
  // A telescope reticle shares the exact camera, viewport, horizon basis and projection
  // used by every other point in this render. Never use React's delayed HUD pose.
  if(this.telescope&&this.skyTime&&this.skyLocation&&this.basis){
   const mount=this.telescope(this.skyTime,this.skyLocation,this.basis);
   if(mount&&Number.isFinite(mount.az)&&Number.isFinite(mount.alt)&&canShowAltitude(mount.alt,this.groundVisible)){
    project("wss-telescope",mount.mode,"telescope",mount.alt,mount.az);
    if(mount.mode==="demo"&&mount.slewing)this.invalidate();
   }
  }
  for(const [name,az] of [["N",0],["NE",45],["E",90],["SE",135],["S",180],["SW",225],["W",270],["NW",315]] as const)project("direction-"+name,name,"compass",0,az);
  if(this.figures.visible&&this.pose.fov>=8){
   const placed:{x:number;y:number}[]=[];
   for(const f of CONSTELLATIONS)for(const [i,p] of f.labels.entries()){
    const v=new THREE.Vector3(...eqVector(p[0],p[1])).applyMatrix4(this.figures.matrix);
    if((this.groundVisible&&v.y<0)||v.dot(forward)<=0||this.terrainOccludes(Math.asin(Math.max(-1,Math.min(1,v.y)))*180/Math.PI,Math.atan2(v.x,-v.z)*180/Math.PI))continue;
    v.multiplyScalar(80).project(this.camera);if(Math.abs(v.x)>.96||Math.abs(v.y)>.94||v.z>1)continue;
    const x=(v.x+1)*this.width/2,y=(1-v.y)*this.height/2;
    if(placed.some(q=>Math.abs(q.x-x)<78&&Math.abs(q.y-y)<20))continue;
    placed.push({x,y});points.push({id:"con-"+f.id+"-"+i,name:f.name,kind:"constellation",x,y,selected:false});
   }
  }
  const reserved:{x:number;y:number;w:number}[]=[];
  const ordered=points.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(b.kind==="solar")-Number(a.kind==="solar")||(a.mag??8)-(b.mag??8));
  this.projected(ordered.filter(p=>{if(p.kind==="compass"||p.kind==="telescope")return true;const w=Math.min(180,Math.max(40,p.name.length*6));if(p.selected){reserved.push({x:p.x,y:p.y,w});return true}if(reserved.some(q=>Math.abs(p.y-q.y)<19&&p.x<q.x+q.w+8&&q.x<p.x+w+8))return false;reserved.push({x:p.x,y:p.y,w});return true}));
  if(this.meter.record(frameStart,this.platform.now())){this.applyRenderRatio();this.invalidate()}
 }
 setPose(p:CameraPose){const zoomChanged=this.camera.fov!==p.fov;this.pose=p;this.sky.material.uniforms.panoramaFade.value=THREE.MathUtils.smoothstep(p.fov,4,22);this.camera.fov=p.fov;this.camera.lookAt(new THREE.Vector3(...direction(p.alt,p.az)));if(zoomChanged)this.camera.updateProjectionMatrix();if(zoomChanged&&this.stars){this.stars.material.uniforms.zoom.value=65/p.fov;this.updateStarLimit()}this.invalidate()}
 /** Picking uses the exact rendered catalogue geometry and current draw range, only on pointer release. */
 pickStar(x:number,y:number,radius=12):StarRow|null{
  if(!this.stars||!this.stars.visible||!this.basis||!this.rows.length||this.atmosphere&&this.sky.material.uniforms.sunAlt.value>=-3)return null;
  this.camera.updateMatrixWorld();this.scene.updateMatrixWorld(true);
  const v=new THREE.Vector3(),forward=new THREE.Vector3();
  this.camera.getWorldDirection(forward);let best:StarRow|null=null,bestScore=Infinity;
  for(const chunk of [{points:this.stars,rows:this.rows},...(this.starStream?.visibleChunks()??[])]){const a=chunk.points.geometry.getAttribute("position"),count=Math.min(a.count,chunk.points.geometry.drawRange.count);for(let i=0;i<count;i++){const row=chunk.rows[i];if(row[2]>=this.stars.material.uniforms.magLimit.value-.04)continue;
   v.fromBufferAttribute(a,i).applyMatrix4(chunk.points.matrixWorld);
   if(this.groundVisible&&v.y<=0||v.dot(forward)<=0)continue;
   if(this.landMask&&this.terrainOccludes(Math.asin(Math.max(-1,Math.min(1,v.y/90)))*180/Math.PI,Math.atan2(v.x,-v.z)*180/Math.PI))continue;
   v.project(this.camera);if(v.z>1||Math.abs(v.x)>1.05||Math.abs(v.y)>1.05)continue;
   const d=Math.hypot((v.x+1)*this.width/2-x,(1-v.y)*this.height/2-y);
   if(d>radius)continue;
   const score=d+Math.max(0,row[2]+1)*.12;if(score<bestScore){bestScore=score;best=row}
  }}return best;
 }
 private updateStarLimit(){if(!this.stars)return;const limit=environmentalMagnitude(limitingMagnitude(this.pose.fov),this.pollution,this.moonGlow,this.atmosphere);this.stars.material.uniforms.magLimit.value=limit;const mags=this.stars.geometry.getAttribute("mag").array;this.stars.geometry.setDrawRange(0,visibleStarCount(mags,limit));}
 setStarManifest(manifest:StarManifest){if(this.starStream){this.scene.remove(this.starStream.group);this.starStream.dispose()}this.starStream=new StarStream(manifest,()=>this.invalidate(),Math.min(120000,Math.floor(this.budget.geometry/100)),Math.min(2,this.budget.photo.concurrency),this.platform);if(this.basis)this.starStream.setBasis(this.basis);if(this.stars)this.starStream.setMaterial(this.stars.material);this.scene.add(this.starStream.group);this.invalidate()}
 setStars(rows:StarRow[]){rows=[...rows].sort((a,b)=>a[2]-b[2]);this.rows=rows;if(this.stars){this.scene.remove(this.stars);this.stars.geometry.dispose();this.stars.material.dispose()}
  const positions=new Float32Array(rows.length*3),mags=new Float32Array(rows.length),tints=new Float32Array(rows.length*3);
  rows.forEach((p,i)=>{positions.set(eqVector(p[0],p[1]).map(x=>x*90),i*3);mags[i]=p[2];tints.set(starColor(p[3]),i*3)});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(positions,3));g.setAttribute("mag",new THREE.BufferAttribute(mags,1));g.setAttribute("tint",new THREE.BufferAttribute(tints,3));
  this.stars=new THREE.Points(g,new THREE.ShaderMaterial({vertexShader:starVertex,fragmentShader:starFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{shimmer:{value:0},pixelRatio:{value:this.renderer.getPixelRatio()},zoom:{value:65/this.pose.fov},magLimit:{value:limitingMagnitude(this.pose.fov)},sunAlt:{value:this.sky.material.uniforms.sunAlt.value},exposure:{value:this.brightness},groundVisible:{value:this.groundVisible?1:0},atmosphere:{value:this.atmosphere?1:0},pollution:{value:this.pollution},moonGlow:{value:this.moonGlow}}}));this.stars.matrixAutoUpdate=false;this.stars.frustumCulled=false;this.scene.add(this.stars);this.starStream?.setMaterial(this.stars.material);if(this.basis){const [x,y,z]=this.basis.map(v=>new THREE.Vector3(...v));this.stars.matrix.makeBasis(x,y,z);this.stars.matrixWorldNeedsUpdate=true}this.updateStarLimit();this.invalidate();
 }
 setSolarImage(image:HTMLImageElement|null){this.bodies.setSolarImage(image)}
 setSky(time:Date,loc:SkyPosition,sunAlt:number,objects:SkyObject[],selected:string|null,sunAz=0,discs:BodyDisc[]=[],satellites:GalileanMoon[]=[],frameBasis?:[Vec3,Vec3,Vec3]){this.skyTime=time;this.skyLocation=loc;this.discs=discs;this.satellites=satellites;this.bodies.set(discs,this.groundVisible);this.objects=objects;this.selected=selected;this.sky.material.uniforms.sunAlt.value=sunAlt;this.sky.material.uniforms.sunDirection.value.set(...direction(sunAlt,sunAz));
  const moon=objects.find(o=>o.id==="ksiezyc"),moonDisc=discs.find(d=>d.id==="ksiezyc");
  this.moonGlow=moon&&moonDisc?lunarGlow(moon.alt,moonDisc.phase):0;
  this.sky.material.uniforms.moonGlow.value=this.moonGlow;
  if(moon)this.sky.material.uniforms.moonDirection.value.set(...direction(moon.alt,moon.az));
  if(this.stars){this.stars.material.uniforms.shimmer.value=this.platform.now()*.001;this.stars.material.uniforms.moonGlow.value=this.moonGlow;this.updateStarLimit()}
  this.basis=frameBasis??horizonBasis(time,loc);this.starStream?.setBasis(this.basis);this.hips.setBasis(this.basis);this.localOptical.setBasis(this.basis);
  const [ex,ey,ez]=this.basis;this.sky.material.uniforms.eqX.value.set(...ex);this.sky.material.uniforms.eqY.value.set(...ey);this.sky.material.uniforms.eqZ.value.set(...ez);
  const gal=galacticDirections(this.basis);this.sky.material.uniforms.galPole.value.set(...gal.pole);this.sky.material.uniforms.galCenter.value.set(...gal.center);
  if(this.stars){const [x,y,z]=this.basis.map(v=>new THREE.Vector3(...v));this.stars.matrix.makeBasis(x,y,z);this.stars.matrixWorldNeedsUpdate=true;this.stars.material.uniforms.sunAlt.value=sunAlt}
  this.updateFigures();this.invalidate();
 }
 private buildFigures(){
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{opacity:{value:.35},groundVisible:{value:this.groundVisible?1:0}},vertexShader:`varying float alt;void main(){vec4 w=modelMatrix*vec4(position,1.);alt=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying float alt;uniform float opacity;uniform float groundVisible;void main(){if(alt<0.&&groundVisible>.5)discard;gl_FragColor=vec4(.60,.71,.82,opacity);}`});
  const vertices:number[]=[];
  const extra=FIGURES.filter(f=>f.name==="Trójkąt Letni").flatMap(f=>f.paths.map(path=>path.flatMap(id=>{const s=STAR_BY_ID.get(id);return s?[[s.ra,s.dec] as const]:[]})));
  const paths=[...CONSTELLATIONS.flatMap(f=>f.paths),...extra];
  for(const path of paths)for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   const va=new THREE.Vector3(...eqVector(a[0],a[1])),vb=new THREE.Vector3(...eqVector(b[0],b[1]));
   let previous=va.clone().multiplyScalar(86);
   for(let j=1;j<=16;j++){const v=va.clone().lerp(vb,j/16).normalize().multiplyScalar(86);vertices.push(...previous.toArray(),...v.toArray());previous=v}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  this.figures.add(new THREE.LineSegments(geo,mat));this.figures.matrixAutoUpdate=false;this.figures.visible=false;
 }
 private updateFigures(){this.figures.visible=this.figuresOn&&!!this.basis;
  const lines=this.figures.children[0] as THREE.LineSegments<THREE.BufferGeometry,THREE.ShaderMaterial>;
  if(lines)lines.material.uniforms.opacity.value=this.atmosphere&&this.sky.material.uniforms.sunAlt.value > -6 ? .78 : .35;
  if(this.basis){const [x,y,z]=this.basis.map(v=>new THREE.Vector3(...v));this.figures.matrix.makeBasis(x,y,z);this.figures.matrixWorldNeedsUpdate=true}}
 setFigures(on:boolean){this.figuresOn=on;this.updateFigures();this.invalidate()}
 setBrightness(v:number){this.brightness=clampBrightness(v);this.sky.material.uniforms.exposure.value=this.brightness;if(this.stars)this.stars.material.uniforms.exposure.value=this.brightness;this.invalidate()}
 setOpticalLibrary(library:OpticalLibrary){this.localOptical.setLibrary(library)}
 setImageMode(infrared:boolean,opticalDetail:boolean){if(infrared&&!this.infrared)this.localOptical.releaseCached();this.infrared=infrared;this.opticalDetail=opticalDetail;this.invalidate()}
 setMilkyWay(on:boolean){this.milkyWayOn=on;this.sky.material.uniforms.milkyWay.value=this.milkyWayOn?1:0;this.invalidate()}
 setGround(visible:boolean){this.groundVisible=visible;this.hips.setGround(visible);this.localOptical.setGround(visible);if(this.maskedGround)this.maskedGround.visible=visible&&this.terrainMode==="natural";if(this.horizon)this.horizon.visible=!visible||this.grid.visible;this.sky.material.uniforms.groundVisible.value=visible?1:0;if(this.stars)this.stars.material.uniforms.groundVisible.value=visible?1:0;const line=this.figures.children[0] as THREE.LineSegments<THREE.BufferGeometry,THREE.ShaderMaterial>;line.material.uniforms.groundVisible.value=visible?1:0;this.bodies.set(this.discs,visible);this.setPath(this.path);this.invalidate()}
 setAtmosphere(on:boolean){this.atmosphere=on;this.sky.material.uniforms.atmosphere.value=on?1:0;if(this.stars)this.stars.material.uniforms.atmosphere.value=on?1:0;this.updateStarLimit();this.updateFigures();this.invalidate()}
 setBortle(level:number){this.pollution=pollutionStrength(level);this.sky.material.uniforms.pollution.value=this.pollution;if(this.stars){this.stars.material.uniforms.pollution.value=this.pollution;this.updateStarLimit()}this.invalidate()}
 setTerrain(mode:"natural"|"flat"){this.terrainMode=mode;if(this.maskedGround)this.maskedGround.visible=this.groundVisible&&mode==="natural";this.sky.material.uniforms.terrainMode.value=mode==="natural"?1:0;this.invalidate()}
 setGrid(visible:boolean){this.grid.visible=visible;if(this.horizon)this.horizon.visible=visible||!this.groundVisible;this.invalidate()}
 setPath(path:SkyPathSample[]){this.path=path;for(const c of [...this.track.children]){this.track.remove(c);const line=c as THREE.Line;line.geometry.dispose();(line.material as THREE.Material).dispose()}
  let current:THREE.Vector3[]=[];const flush=()=>{if(current.length>1){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(current),new THREE.LineDashedMaterial({color:0xe9bd83,dashSize:1.6,gapSize:.75,transparent:true,opacity:.85}));line.computeLineDistances();this.track.add(line)}current=[]};
  for(const p of path){if(!canShowAltitude(p.alt,this.groundVisible)){flush();continue}current.push(new THREE.Vector3(...direction(p.alt,p.az)).multiplyScalar(83))}flush();this.invalidate()
 }
 setActive(active:boolean){if(this.disposed||active===this.active)return;this.active=active;this.meter.resetActivity();if(!active){if(this.frame)this.platform.cancelFrame(this.frame);this.frame=0;this.hips.setSource(null);this.localOptical.releaseCached();this.starStream?.suspend()}else this.invalidate()}
 engineStats(){const optical=this.localOptical.stats(),ir=this.hips.stats(),stream=this.starStream?.stats()??{streamTotal:0,streamRows:0,streamVisible:0,streamPages:0,streamPending:0,streamBytes:0,streamMaxRows:0},skyBytes=estimatedTextureBytes(this.photo)+estimatedTextureBytes(this.detailPhoto)+estimatedTextureBytes(this.nasaPhoto),landBytes=estimatedTextureBytes(this.landPhoto)+estimatedTextureBytes(this.maskedPhoto),bodyBytes=this.bodies.textureUsage(),starBytes=(this.stars?Object.values(this.stars.geometry.attributes).reduce((n,a)=>n+(a instanceof THREE.BufferAttribute?a.array.byteLength:0),0):0)+stream.streamBytes,frameBytes=Math.ceil(this.width*this.height*this.frameRatio*this.frameRatio*24),irBytes=textureBytes(512)*(ir.irTiles+ir.irPending);return {active:this.active,...optical,...ir,...stream,...this.meter.stats(this.platform.now()),skyBytes,landBytes,bodyBytes,starBytes,frameBytes,totalBudgetBytes:this.budget.total,estimatedTotalBytes:skyBytes+landBytes+bodyBytes+starBytes+frameBytes+irBytes+optical.textureBytes+optical.reservedBytes+optical.detailBytes,pixelRatio:this.frameRatio,gpuTextures:this.renderer.info.memory.textures,gpuGeometries:this.renderer.info.memory.geometries,drawCalls:this.renderer.info.render.calls,contextLost:this.renderer.getContext().isContextLost()}}
 dispose(){if(this.disposed)return;this.disposed=true;if(this.frame)this.platform.cancelFrame(this.frame);this.frame=0;this.stopResize();this.stopLifecycle();this.photo?.dispose();this.detailPhoto?.dispose();this.landPhoto?.dispose();this.nasaPhoto?.dispose();this.maskedPhoto?.dispose();if(this.starStream){this.scene.remove(this.starStream.group);this.starStream.dispose()}this.bodies.dispose();this.hips.dispose();this.localOptical.dispose();this.scene.remove(this.bodies.group,this.hips.group,this.localOptical.group);this.scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.Points){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)m.dispose()}});this.renderer.domElement.removeEventListener("webglcontextlost",this.onContextLost);this.renderer.domElement.removeEventListener("webglcontextrestored",this.onContextRestored);this.renderer.dispose();this.renderer.forceContextLoss();this.scene.clear();this.rows=[];this.stars=null;this.starStream=null;this.landMask=null;this.renderer.domElement.remove()}
}
