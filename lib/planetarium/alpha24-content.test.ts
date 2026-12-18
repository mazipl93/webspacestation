import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {distinctSurveyCards,parseSurveyCards,surveyCardForObject,withSurveyTargets,SURVEY_CREDIT} from "./survey-cards";
import {displayObjectName} from "./english-objects";
import {fieldNote} from "./field-notes";
import {EMPTY_CATALOGUE} from "../astronomy/sky-engine";
import {planetariumAt} from "./model";
import type {SkyObject} from "../astronomy/sky-types";
const read=(key:string)=>readFileSync("public/planetarium/"+key);
test("all DR10 photo cards are real bundled JPEGs, match OpenNGC coordinates, and merge with calibrated targets without duplicates",()=>{
 const cards=parseSurveyCards(JSON.parse(read("survey/manifest.json").toString("utf8")));
 const ngc=new Map(JSON.parse(read("openngc.json").toString("utf8")).map((r:{id:string;ra:number;dec:number})=>[r.id,r]));
 const prior=new Set<string>([
 ...JSON.parse(readFileSync("data/planetarium/optical-fields.json","utf8")).map((x:{id:string})=>x.id),
 ...JSON.parse(readFileSync("data/planetarium/sky-additions.json","utf8")).map((x:{id:string})=>x.id)
 ]);
 assert.equal(cards.length,181);
 const unique=distinctSurveyCards(cards,[...prior].map(id=>({id})));
 assert.deepEqual(cards.filter(c=>prior.has(c.id)).map(c=>c.id).sort(),["ngc4651","ngc4666","ngc5308"]);
 assert.equal(new Set([...prior,...unique.map(c=>c.id)]).size,prior.size+unique.length);
 assert.equal(prior.size+unique.length,412);
 assert.equal(distinctSurveyCards(cards,[]).length,181);
 assert.equal(SURVEY_CREDIT,"Legacy Surveys / D. Lang (Perimeter Institute)");
 for(const c of cards){
  const row=ngc.get(c.name) as {ra:number;dec:number}|undefined;
  assert.ok(row);assert.equal(c.ra,row.ra);assert.equal(c.dec,row.dec);
  const bytes=read("survey/"+c.id+".jpg");assert.equal(bytes.length,c.bytes);
  assert.equal(bytes.readUInt16BE(0),0xffd8);assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),c.sha256);
 }
 const catalogue=withSurveyTargets(EMPTY_CATALOGUE,cards);assert.equal(catalogue.fixed.length,cards.length);
 const sky=planetariumAt(new Date("2026-12-15T00:00:00Z"),{lat:-33.86,lon:151.21},catalogue);
 const map=new Map(cards.map(c=>[c.id,c]));
 assert.equal(sky.objects.filter(o=>surveyCardForObject(o,map)).length,cards.length);
 for(const o of sky.objects.filter(o=>surveyCardForObject(o,map))){
  assert.match(fieldNote(o,undefined,"pl"),/Galaktyka z katalogu NGC/);
  assert.match(fieldNote(o,undefined,"en"),/A galaxy in the NGC catalogue/);
 }
});
test("survey validation rejects foreign photo sources and duplicated IDs",()=>{
 const m=JSON.parse(read("survey/manifest.json").toString("utf8"));
 assert.throws(()=>parseSurveyCards({...m,count:2,images:[m.images[0],m.images[0]]}));
 assert.throws(()=>parseSurveyCards({...m,count:1,images:[{...m.images[0],source:"https://example.com/image.jpg"}]}));
});
test("English display names preserve astronomical and private IDs",()=>{
 const o:SkyObject={id:"ksiezyc",name:"Księżyc",kind:"solar",alt:0,az:0,equipment:"eye"};
 assert.equal(displayObjectName(o,"pl"),"Księżyc");
 assert.equal(displayObjectName(o,"en"),"Moon");
 assert.match(fieldNote(o,undefined,"en"),/shadow/);
 assert.equal(displayObjectName({...o,id:"m31",name:"Galaktyka Andromedy",messier:31},"en"),"Andromeda Galaxy");
 assert.equal(displayObjectName({...o,id:"user-"+"a".repeat(32),name:"Mój obiekt"},"en"),"Mój obiekt");
});
