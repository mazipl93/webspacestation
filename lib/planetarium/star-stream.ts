import * as THREE from "three";
import type {AssetTransport} from "./engine/platform";
import {starPageIndex,selectStarPages,pageId,pageKey,decodeStarPage,type StarManifest,type StarPage} from "./engine/star-pages";
import {eqVector} from "./geometry";
import {starColor} from "./catalogue-star";
import {visibleStarCount,type StarRow} from "./star-catalogue";
import type {Vec3} from "./star-transform";
type Points=THREE.Points<THREE.BufferGeometry,THREE.ShaderMaterial>;
type Cached={rows:StarRow[];points:Points;last:number};
export class StarStream{
 readonly group=new THREE.Group();
 private index;private cache=new Map<string,Cached>();private jobs=new Map<string,AbortController>();private wanted=new Map<string,StarPage>();private failed=new Map<string,number>();private stamp=0;private disposed=false;private retry:ReturnType<typeof setTimeout>|undefined;private material:THREE.ShaderMaterial|null=null;
 constructor(private manifest:StarManifest,private invalidate:()=>void,private maxRows:number,private concurrency:number,private transport:AssetTransport){this.index=starPageIndex(manifest);this.group.matrixAutoUpdate=false}
 setBasis(basis:[Vec3,Vec3,Vec3]){const [a,b,c]=basis.map(v=>new THREE.Vector3(...v));this.group.matrix.makeBasis(a,b,c);this.group.matrixWorldNeedsUpdate=true}
 setMaterial(material:THREE.ShaderMaterial){this.material=material;for(const c of this.cache.values())c.points.material=material}
 update(forward:Vec3,cone:number,limit:number,enabled:boolean){
  this.stamp++;this.group.visible=enabled;this.wanted.clear();
  if(enabled&&this.material)for(const p of selectStarPages(this.index,forward,cone,limit,this.maxRows,64))this.wanted.set(pageId(p),p);
  for(const [id,ctl] of this.jobs)if(!this.wanted.has(id))ctl.abort();
  for(const [id,c] of this.cache){c.points.visible=this.wanted.has(id);if(c.points.visible){c.last=this.stamp;c.points.geometry.setDrawRange(0,visibleStarCount(c.points.geometry.getAttribute("mag").array,limit))}}
  this.trim();this.pump();
 }
 private used(){let n=0;for(const c of this.cache.values())n+=c.rows.length;return n}
 private reserved(){let n=0;for(const id of this.jobs.keys())n+=this.wanted.get(id)?.count??2048;return n}
 private trim(extra=0){for(const [id,c] of [...this.cache].filter(([id])=>!this.wanted.has(id)).sort((a,b)=>a[1].last-b[1].last)){if(this.used()+this.reserved()+extra<=this.maxRows&&this.cache.size+this.jobs.size+(extra?1:0)<=96)break;this.group.remove(c.points);c.points.geometry.dispose();this.cache.delete(id)}}
 private pump(){
  if(this.disposed||!this.material)return;
  for(const [id,p] of this.wanted){if(this.jobs.size>=this.concurrency)break;if(this.cache.has(id)||this.jobs.has(id)||(this.failed.get(id)??0)>Date.now())continue;this.trim(p.count);if(this.used()+this.reserved()+p.count>this.maxRows||this.cache.size+this.jobs.size>=96)continue;
   const ctl=new AbortController();this.jobs.set(id,ctl);let timeout=false;const timer=setTimeout(()=>{timeout=true;ctl.abort()},15000);
   void this.load(p,ctl.signal).catch(()=>{if(!this.disposed&&(!ctl.signal.aborted||timeout)){this.failed.set(id,Date.now()+30000);if(this.failed.size>128)this.failed.delete(this.failed.keys().next().value!)}}).finally(()=>{clearTimeout(timer);if(this.jobs.get(id)===ctl)this.jobs.delete(id);if(!this.disposed)this.invalidate()});
  }
  if(this.retry)clearTimeout(this.retry);this.retry=undefined;let next=Infinity;for(const id of this.wanted.keys()){const until=this.failed.get(id)??0;if(until>Date.now())next=Math.min(next,until)}if(Number.isFinite(next))this.retry=setTimeout(()=>{this.retry=undefined;this.invalidate()},Math.max(1,next-Date.now()+30));
 }
 private async load(p:StarPage,signal:AbortSignal){
  const res=await this.transport.fetch(this.transport.assetUrl(pageKey(this.manifest,p)),{signal,credentials:"same-origin"});if(!res.ok)throw Error("Star page unavailable");
  const buffer=await res.arrayBuffer();if(buffer.byteLength>512*1024)throw Error("Star page size");
  if(globalThis.crypto?.subtle){const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",buffer));if(Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("")!==p.sha256)throw Error("Star page digest")}
  const rows=decodeStarPage(buffer,p),id=pageId(p);if(signal.aborted)throw Error("Star page cancelled");if(this.disposed||!this.material||!this.wanted.has(id))return;
  const pos=new Float32Array(rows.length*3),mag=new Float32Array(rows.length),tint=new Float32Array(rows.length*3);
  rows.forEach((r,i)=>{pos.set(eqVector(r[0],r[1]).map(n=>n*90),i*3);mag[i]=r[2];tint.set(starColor(r[3]),i*3)});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("mag",new THREE.BufferAttribute(mag,1));g.setAttribute("tint",new THREE.BufferAttribute(tint,3));g.computeBoundingSphere();
  const points=new THREE.Points(g,this.material);points.visible=false;this.group.add(points);this.cache.set(id,{rows,points,last:this.stamp});
 }
 visibleChunks(){return this.group.visible?[...this.cache.values()].filter(c=>c.points.visible):[]}
 stats(){return {streamTotal:this.manifest.count,streamRows:this.used(),streamVisible:this.visibleChunks().reduce((n,c)=>n+c.points.geometry.drawRange.count,0),streamPages:this.cache.size,streamPending:this.jobs.size,streamBytes:this.used()*28,streamMaxRows:this.maxRows}}
 suspend(){this.group.visible=false;this.wanted.clear();for(const ctl of this.jobs.values())ctl.abort();if(this.retry)clearTimeout(this.retry);this.retry=undefined}
 dispose(){this.disposed=true;if(this.retry)clearTimeout(this.retry);for(const ctl of this.jobs.values())ctl.abort();this.jobs.clear();this.wanted.clear();for(const c of this.cache.values())c.points.geometry.dispose();this.cache.clear();this.group.clear()}
}
