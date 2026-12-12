import test from "node:test";
import assert from "node:assert/strict";
import {planetariumAt,planetariumPath} from "./model";
import {OPTICAL_FIELDS} from "./optical-geometry";
import {MESSIER} from "./messier";

test("Every offline plate has an object whose track follows the geometric sky",()=>{
 const catalogue={fixed:[],solarLinks:{},limited:false};
 for(const [lat,lon,day] of [[54.35,18.65,"2026-12-12"],[-33.87,151.21,"2026-06-21"]] as const){
  const loc={lat,lon};
  const paths=OPTICAL_FIELDS.map(field=>{
    const n=Number(field.id.slice(1));
    assert.ok(MESSIER.some(m=>m.n===n),field.id);
    const path=planetariumPath("wss-messier-"+n,day,loc,catalogue);
    assert.ok(path.length>=93,field.id);
    return {n,path};
  });
  for(let i=0;i<paths[0].path.length;i+=8){
    const sky=planetariumAt(new Date(paths[0].path[i].time),loc,catalogue);
    for(const {n,path} of paths){
      const o=sky.objects.find(x=>x.messier===n);
      assert.ok(o && Math.abs(o.alt-path[i].alt)<1e-6 && Math.abs(o.az-path[i].az)<1e-6,"M"+n);
    }
  }
 }
});
