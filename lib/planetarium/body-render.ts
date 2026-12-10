import * as THREE from "three";
import {BODY_DATA,type BodyDisc} from "./bodies";
const vertex=`varying vec3 n;void main(){n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment=`varying vec3 n;uniform vec3 lightDir;uniform vec3 axis;uniform vec3 prime;uniform vec3 east;uniform vec3 baseColor;uniform float emissive;uniform float hasMap;uniform sampler2D albedo;void main(){
 vec3 N=normalize(n);float u=fract(.5+atan(dot(N,east),dot(N,prime))/(2.*3.14159265359));float v=.5+asin(clamp(dot(N,axis),-1.,1.))/3.14159265359;
 vec3 tex=texture2D(albedo,vec2(u,v)).rgb;
 vec3 c=mix(baseColor,tex,hasMap);
 float lit=max(0.,dot(N,lightDir));float level=emissive>.5?1.:.015+.985*pow(lit,.72);
 gl_FragColor=vec4(clamp(c*level,0.,1.),1.);
}`;
export class BodyRenderer{
 readonly group=new THREE.Group();
 private meshes=new Map<string,THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>>();
 private geometry=new THREE.SphereGeometry(1,48,32);
 private placeholder=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);private textures=new Map<string,THREE.Texture>();
 private disposed=false;
 constructor(private invalidate:()=>void){this.placeholder.needsUpdate=true;
  for(const [id,d] of Object.entries(BODY_DATA)){const mat=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{lightDir:{value:new THREE.Vector3(0,1,0)},axis:{value:new THREE.Vector3(0,1,0)},prime:{value:new THREE.Vector3(1,0,0)},east:{value:new THREE.Vector3(0,0,1)},baseColor:{value:new THREE.Vector3(...d.color)},emissive:{value:id==="slonce"?1:0},hasMap:{value:0},albedo:{value:this.placeholder}}});const mesh=new THREE.Mesh(this.geometry,mat);mesh.visible=false;this.meshes.set(id,mesh);this.group.add(mesh);
  if(d.texture){new THREE.TextureLoader().load("/planetarium/textures/"+d.texture+".jpg",tex=>{if(this.disposed){tex.dispose();return}tex.wrapS=THREE.RepeatWrapping;tex.minFilter=THREE.LinearMipmapLinearFilter;this.textures.set(id,tex);mat.uniforms.albedo.value=tex;mat.uniforms.hasMap.value=1;this.invalidate()},undefined,()=>{/* fall back to coloured sphere */})}
  }
 }
 set(discs:BodyDisc[]){for(const m of this.meshes.values())m.visible=false;
  for(const p of discs){const m=this.meshes.get(p.id);if(!m||p.alt<0)continue;m.visible=true;m.position.set(...p.direction).multiplyScalar(70);m.scale.setScalar(70*Math.sin(p.diameter*Math.PI/360));const u=m.material.uniforms;u.lightDir.value.set(...p.light);u.axis.value.set(...p.axis);u.prime.value.set(...p.prime);u.east.value.set(...p.east)}
 }
 dispose(){this.disposed=true;this.geometry.dispose();this.placeholder.dispose();for(const t of this.textures.values())t.dispose();for(const m of this.meshes.values())m.material.dispose();this.group.clear()}
}
