type Vector=readonly [number,number,number];
export type SpatialField<T>={value:T;center:Vector;radius:number};
type Node<T>={min:number[];max:number[];items?:SpatialField<T>[];left?:Node<T>;right?:Node<T>};
const chord=(angle:number)=>2*Math.sin(Math.min(Math.PI,Math.max(0,angle))/2);
function build<T>(items:SpatialField<T>[]):Node<T>{
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const p of items){const r=chord(p.radius);for(let i=0;i<3;i++){min[i]=Math.min(min[i],p.center[i]-r);max[i]=Math.max(max[i],p.center[i]+r)}}
 const node:Node<T>={min,max};if(items.length<=12){node.items=items;return node}
 let axis=0;for(let i=1;i<3;i++)if(max[i]-min[i]>max[axis]-min[axis])axis=i;
 items.sort((a,b)=>a.center[axis]-b.center[axis]);const middle=items.length>>1;
 node.left=build(items.slice(0,middle));node.right=build(items.slice(middle));return node;
}
/** Conservative spherical-cap index in Cartesian unit-vector coordinates; no RA seam or pole special cases. */
export class SpatialIndex<T>{
 private root:Node<T>|null;
 constructor(fields:readonly SpatialField<T>[]){this.root=fields.length?build([...fields]):null}
 query(center:Vector,radius:number){const matches:{value:T;distance:number}[]=[],r=chord(radius);let visited=0,examined=0;
 const visit=(node:Node<T>)=>{visited++;let d=0;for(let i=0;i<3;i++){const v=center[i];d+=Math.max(0,node.min[i]-v,v-node.max[i])**2}if(d>r*r+1e-12)return;
 if(node.items){for(const p of node.items){examined++;const dot=p.center.reduce((s,n,i)=>s+n*center[i],0),distance=Math.acos(Math.max(-1,Math.min(1,dot)));if(distance<=radius+p.radius+1e-9)matches.push({value:p.value,distance})}}else{if(node.left)visit(node.left);if(node.right)visit(node.right)}};
 if(this.root)visit(this.root);return {matches,visited,examined};
 }
}
