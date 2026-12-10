import test from "node:test";
import assert from "node:assert/strict";
import {EMPTY_CATALOGUE,allowed,fixedHorizon,observer,projectSky,recommendNight,skyAt,nightTimes,objectNightPath} from "./sky-engine";
import {dayMinutes,dayInPoland,midnight} from "./warsaw-time";
import {parseObservingProfile} from "./observing-profile";
const gdansk={lat:54.35,lon:18.65},time=new Date("2026-12-10T20:00:00Z");
test("J2000 north celestial pole is near observer latitude",()=>{const h=fixedHorizon(0,90,time,observer(gdansk));assert(Math.abs(h.altitude-gdansk.lat)<1);assert(h.azimuth<2||h.azimuth>358)});
test("solar positions and illuminated fraction are finite",()=>{const sky=skyAt(time,gdansk,EMPTY_CATALOGUE);assert.equal(sky.objects.length,8);assert(sky.moonFraction>=0&&sky.moonFraction<=1);assert(sky.objects.every(p=>Number.isFinite(p.alt)&&p.alt>=-90&&p.alt<=90&&p.az>=0&&p.az<=360));assert(sky.sunAlt< -18)});
test("map orientation and zenith",()=>{assert.deepEqual(projectSky(90,180),{x:180,y:180});assert(projectSky(0,90).x<180);assert(projectSky(0,0).y<180)});
test("Warsaw time honours DST",()=>{assert.equal(dayMinutes("2026-03-29"),1380);assert.equal(dayMinutes("2026-10-25"),1500);assert.equal(dayInPoland(midnight("2026-12-10")),"2026-12-10")});
test("night recommendations have valid equipment, altitude and time",()=>{const rows=recommendNight("2026-12-10",gdansk,EMPTY_CATALOGUE,"eye",()=>null);assert(rows.length>0);assert(rows.every(r=>allowed(r.object,"eye")&&r.object.alt>=12&&r.cloud===null&&r.time>=midnight("2026-12-10")));const night=nightTimes("2026-12-10",gdansk);assert(night.sunset!==null&&night.astronomicalDusk!==null&&night.astronomicalDusk>night.sunset)});
test("profile requires source and explicitly supports exclusion",()=>{assert.equal(parseObservingProfile({equipment:"off",source:""})?.equipment,"off");assert.throws(()=>parseObservingProfile({equipment:"eye",source:"http://example.org"}));assert.equal(parseObservingProfile({equipment:"binoculars",source:"https://example.org",note:"Dark sky"})?.equipment,"binoculars")});

test("object path matches engine position at identical instant",()=>{const path=objectNightPath("jowisz","2026-12-10",gdansk,EMPTY_CATALOGUE);assert.equal(path.length,97);const point=path[30],p=skyAt(new Date(point.time),gdansk,EMPTY_CATALOGUE).objects.find(p=>p.id==="jowisz")!;assert(Math.abs(point.alt-p.alt)<1e-8);assert(Math.abs(point.az-p.az)<1e-8);assert.deepEqual(objectNightPath("unknown","2026-12-10",gdansk,EMPTY_CATALOGUE),[])});
