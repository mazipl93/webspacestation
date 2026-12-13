import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MESSIER} from "./messier";
import {OPTICAL_FIELDS,parsePlateCalibration} from "./optical-geometry";
import {eqVector} from "./geometry";
import hashes from "@/data/planetarium/plate-hashes.json";

test("Every photo includes its catalogue target inside the calibrated spherical mesh",()=>{
 for(const f of OPTICAL_FIELDS){
  const grid=JSON.parse(readFileSync("scripts/plates18/"+f.id+".json","utf8"));
  const c=parsePlateCalibration(grid,f.asset,hashes[f.id as keyof typeof hashes]);
  assert.ok(c,f.id);
  const m=f.target??MESSIER.find(m=>"m"+m.n===f.id)!;
  const t=eqVector(m.ra,m.dec);
  const crossDot=(a:number[],b:number[])=>t[0]*(a[1]*b[2]-a[2]*b[1])+t[1]*(a[2]*b[0]-a[0]*b[2])+t[2]*(a[0]*b[1]-a[1]*b[0]);
  const d=c.directions;
  assert.ok(d[84].reduce((r,x,i)=>r+x*t[i],0)>.99,f.id);
  let inside=false;
  for(let j=0;j<12;j++)for(let i=0;i<12;i++){
   const k=j*13+i;
   for(const [a,b,z] of [[k,k+1,k+13],[k+1,k+14,k+13]]){
    const sides=[crossDot(d[a],d[b]),crossDot(d[b],d[z]),crossDot(d[z],d[a])];
    if(sides.every(x=>x>=-1e-14)||sides.every(x=>x<=1e-14))inside=true;
   }
  }
  assert.ok(inside,f.id+" target outside frame");
 }
});
