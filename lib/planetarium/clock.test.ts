import test from "node:test";import assert from "node:assert/strict";import {advanceSimulation,MIN_SIM_TIME,MAX_SIM_TIME} from "./clock";
test("simulation depends on elapsed time, not refresh rate",()=>{const t=Date.UTC(2026,11,10);for(const n of [30,60,120]){let now=t;for(let i=0;i<n;i++)now=advanceSimulation(now,1000/n,600);assert(Math.abs(now-t-600000)<.1)}assert.equal(advanceSimulation(t,1000,-600),t-600000)});
test("clock bounds and negative elapsed time",()=>{assert.equal(advanceSimulation(MIN_SIM_TIME,1000,-600),MIN_SIM_TIME);assert.equal(advanceSimulation(MAX_SIM_TIME,1000,600),MAX_SIM_TIME);assert.equal(advanceSimulation(0,0,1),0);assert.equal(advanceSimulation(0,-100,1),0)});

import {localTimeAt,localClockSeconds,localDaySeconds,midnight} from "../astronomy/warsaw-time";
test("seconds preserved and invalid clocks rejected",()=>{const t=localTimeAt("2026-12-11","07:07:42");assert.notEqual(t,null);assert.equal(localClockSeconds(t!),"07:07:42");assert.equal(localTimeAt("2026-12-11","07:07"),localTimeAt("2026-12-11","07:07:00"));assert.equal(localTimeAt("2026-12-11","24:00:00"),null);assert.equal(localTimeAt("2026-12-11","07:07:60"),null);assert.equal(localTimeAt("2026-02-30","07:07:00"),null)});
test("local timeline covers DST days without skipping actual seconds",()=>{assert.equal(localDaySeconds("2026-03-29"),23*3600);assert.equal(localDaySeconds("2026-10-25"),25*3600);assert.equal(localTimeAt("2026-03-29","02:30:15"),null);const t=localTimeAt("2026-10-25","02:30:15")!;assert.equal(localClockSeconds(t),"02:30:15");assert.equal(localClockSeconds(t+3600000),"02:30:15");assert.equal(localClockSeconds(midnight("2026-10-25")+ (25*3600-1)*1000),"23:59:59")});

import {simulationClock} from "./clock";
test("device time survives sleep and reset even at the same speed",()=>{
 const now=Date.UTC(2026,11,19), c=simulationClock(now);
 assert.equal(c.read(now+75000),now+75000);
 c.seek(now-86400000,now+75000);
 assert.equal(c.read(now+76000),now-86400000+1000);
 c.reset(now+76000);assert.equal(c.read(now+80000),now+80000)
});
test("seek preserves speed or pause and reactivation cannot drop elapsed time",()=>{
 const now=Date.UTC(2026,11,19);
 for(const rate of [0,1,60,600,-600]){
  const c=simulationClock(now); c.speed(rate,now);
  c.seek(now,now+500);assert.equal(c.read(now+75500),now+75000*rate);
  const frozen=c.speed(0,now+75600);assert.equal(frozen,now+75100*rate);
  assert.equal(c.read(now+99999),frozen);c.speed(rate,now+100000);
  assert.equal(c.read(now+100100),frozen+100*rate)
 }
});
