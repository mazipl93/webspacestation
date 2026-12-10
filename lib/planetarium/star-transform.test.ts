import test from "node:test";import assert from "node:assert/strict";
import {Horizon,Observer,Rotation_EQJ_EQD,RotateVector,VectorFromSphere,Spherical,EquatorFromVector} from "astronomy-engine";
import {NAMED_STARS,STAR_BY_ID,FIGURES} from "./named-stars";
import {horizonBasis,catalogueDirection,horizontalAngles} from "./star-transform";
import {planetariumAt,planetariumPath} from "./model";
import {EMPTY_CATALOGUE} from "../astronomy/sky-engine";
test("GPU orientation matches independent EQJ->EQD->Horizon calculation, geometric",()=>{for(const t of ["2026-12-10T20:00:00Z","2027-06-21T00:00:00Z"]){for(const loc of [{lat:54.35,lon:18.65},{lat:-33.86,lon:151.21}]){const time=new Date(t),basis=horizonBasis(time,loc);for(const s of NAMED_STARS){const a=horizontalAngles(catalogueDirection(s.ra,s.dec,basis));const e=EquatorFromVector(RotateVector(Rotation_EQJ_EQD(time),VectorFromSphere(new Spherical(s.dec,s.ra,1),time)));const b=Horizon(time,new Observer(loc.lat,loc.lon,0),e.ra,e.dec);const da=Math.abs(((a.az-b.azimuth+540)%360)-180);assert(Math.abs(a.alt-b.altitude)<1e-6&&da<1e-6,s.name)}}}});
test("all line anchors exist; stars share IDs with search and path",()=>{for(const f of FIGURES)for(const p of f.paths)for(const id of p)assert(STAR_BY_ID.has(id));const loc={lat:54.35,lon:18.65},path=planetariumPath("sirius","2026-12-10",loc,EMPTY_CATALOGUE);assert.equal(path.length,97);const point=path[30],p=planetariumAt(new Date(point.time),loc,EMPTY_CATALOGUE).objects.find(p=>p.id==="sirius")!;assert(Math.abs(point.alt-p.alt)<1e-9);assert(Math.abs(point.az-p.az)<1e-9)});
