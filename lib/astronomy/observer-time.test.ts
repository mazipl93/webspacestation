import test from "node:test";
import assert from "node:assert/strict";
import {observerClock,observerDay,observerInstant,observerDayBounds,observationNightBounds,validObserverZone} from "./observer-time";
test("observation time belongs to the selected place, not the device",()=>{
 const t=Date.parse("2026-12-14T20:00:00Z");
 assert.equal(observerClock(t,"Europe/Warsaw"),"21:00:00");
 assert.equal(observerClock(t,"America/New_York"),"15:00:00");
 assert.equal(observerClock(t,"Asia/Kathmandu"),"01:45:00");
 assert.equal(observerDay(t,"Asia/Kathmandu"),"2026-12-15");
 assert.equal(observerClock(t,"Australia/Sydney"),"07:00:00");
 assert.equal(observerInstant("2026-12-15","01:45","Asia/Kathmandu"),t);
});
test("spring DST gap and repeated autumn hour",()=>{
 assert.equal(observerInstant("2026-03-08","02:30","America/New_York"),null);
 assert.equal(observerInstant("2026-11-01","01:30","America/New_York"),Date.parse("2026-11-01T05:30:00Z"));
 const spring=observerDayBounds("2026-03-08","America/New_York")!;
 const autumn=observerDayBounds("2026-11-01","America/New_York")!;
 assert.equal(spring.end-spring.start,23*3600000);
 assert.equal(autumn.end-autumn.start,25*3600000);
});
test("southern hemisphere and non-hour DST",()=>{
 const b=observerDayBounds("2026-10-04","Australia/Lord_Howe")!;
 assert.equal(b.end-b.start,23.5*3600000);
 const night=observationNightBounds("2026-10-03","Australia/Sydney")!;
 assert.equal(night.end-night.start,23*3600000);
 assert.equal(observerClock(night.start,"Australia/Sydney"),"12:00:00");
 assert.equal(observerClock(night.end,"Australia/Sydney"),"12:00:00");
});
test("skipped civil day and midnight gap",()=>{
 assert.equal(observerDayBounds("2011-12-30","Pacific/Apia"),null);
 const b=observerDayBounds("2018-11-04","America/Sao_Paulo")!;
 assert.equal(observerClock(b.start,"America/Sao_Paulo"),"01:00:00");
 assert.equal(b.end-b.start,23*3600000);
});
test("reject invalid input instead of silently shifting the date",()=>{
 assert.equal(validObserverZone("Invalid/Zone"),false);
 assert.equal(observerInstant("2026-02-30","12:00","UTC"),null);
 assert.equal(observerInstant("2026-12-14","24:00","UTC"),null);
 assert.equal(observerInstant("2026-12-14","12:00","Invalid/Zone"),null);
});
