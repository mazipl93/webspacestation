// HEALPix NESTED cell coordinates and continuous face projection.
// IVOA HiPS recommendation: https://www.ivoa.net/documents/HiPS/20170519/
import type {Vec3} from "./star-transform";
export type HipsCell={order:number;index:number};
const row=[2,2,2,2,3,3,3,3,4,4,4,4],longitude=[1,3,5,7,0,2,4,6,1,3,5,7];
export function decodeCell(order:number,index:number){
 const n=2**order,face=Math.floor(index/(n*n));let bits=index%(n*n),x=0,y=0;
 for(let k=0;k<order;k++){const digit=bits%4;bits=Math.floor(bits/4);x+=(digit%2)*2**k;y+=Math.floor(digit/2)*2**k}
 return {n,face,x,y};
}
export function faceDirection(face:number,x:number,y:number):Vec3{
 const r=row[face]-x-y,p=Math.max(0,Math.min(1,r,4-r));
 const z=r<1?1-p*p/3:r>3?p*p/3-1:(2-r)*2/3;
 const phi=(longitude[face]+(p>1e-14?(x-y)/p:0))*Math.PI/4,q=Math.sqrt(Math.max(0,1-z*z));
 return [q*Math.cos(phi),q*Math.sin(phi),z];
}
export function cellDirection(cell:HipsCell,u=.5,v=.5):Vec3{
 const {face,x,y,n}=decodeCell(cell.order,cell.index);
 return faceDirection(face,(x+u)/n,(y+v)/n);
}
export const cellKey=(c:HipsCell)=>c.order+"/"+c.index;
export function tileUrl(base:string,c:HipsCell){return base+"/Norder"+c.order+"/Dir"+(Math.floor(c.index/10000)*10000)+"/Npix"+c.index+".jpg"}
export function tileOrder(fov:number,height:number,maxOrder:number){return Math.max(0,Math.min(maxOrder,Math.ceil(Math.log2(58.63*Math.max(1,height)/(512*Math.max(.001,fov))))))}
export function selectHipsCells(forward:Vec3,radius:number,order:number,maxLeaves=64):HipsCell[]{
 const visible=(c:HipsCell)=>{const d=cellDirection(c),extent=Math.min(Math.PI,1.55/2**c.order);return d.reduce((s,n,i)=>s+n*forward[i],0)>=Math.cos(Math.min(Math.PI,radius+extent))};
 for(let level=order;level>=0;level--){const cells:HipsCell[]=[],leaves:HipsCell[]=[];function visit(c:HipsCell){if(!visible(c)||leaves.length>maxLeaves)return;cells.push(c);if(c.order===level){leaves.push(c);return}for(let i=0;i<4;i++)visit({order:c.order+1,index:c.index*4+i})}for(let i=0;i<12;i++)visit({order:0,index:i});if(leaves.length<=maxLeaves||level===0)return cells.sort((a,b)=>a.order-b.order)}
 return [];
}
