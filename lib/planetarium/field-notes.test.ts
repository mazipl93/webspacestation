import test from "node:test";
import assert from "node:assert/strict";
import {NAMED_STARS} from "./named-stars";
import {fieldNote} from "./field-notes";
import {planetariumAt,planetariumPath} from "./model";
import {validCatalogue} from "./sky-network";
import baseline from "./sky-baseline.json";
test("Offline Atlas fallback and named HYG targets have usable coordinates and descriptions",()=>{
 const c=baseline.data;
 assert.ok(validCatalogue(c));
 const loc={lat:54.35,lon:18.65},sky=planetariumAt(new Date("2026-12-13T21:00:00Z"),loc,c);
 const stars=NAMED_STARS.filter(s=>s.id.startsWith("hip-"));
 assert.equal(new Set(stars.map(s=>s.id)).size,80);
 for(const star of stars){
  const found=sky.objects.filter(o=>o.id===star.id);
  assert.equal(found.length,1);
  assert.ok(Number.isFinite(found[0].alt)&&Number.isFinite(found[0].az));
  assert.ok(fieldNote(found[0]).includes(star.con));
 }
 assert.ok(planetariumPath(stars[0].id,"2026-12-13",loc,c).length>2);
 assert.equal(sky.objects.find(o=>o.id==="merkury")?.href,"/atlas/planety/merkury");
});

test("published descriptions replace fallbacks even when the object ID is unchanged",()=>{
 const object={id:"m31",name:"Andromeda",kind:"deep" as const,equipment:"binoculars" as const,alt:0,az:0,messier:31,href:"/atlas/galaktyki/m31"};
 assert.equal(fieldNote({...object,note:"Pierwszy zweryfikowany opis."}),"Pierwszy zweryfikowany opis.");
 assert.equal(fieldNote({...object,note:"Nowa treść po aktualizacji katalogu."}),"Nowa treść po aktualizacji katalogu.");
 assert.notEqual(fieldNote({...object,href:undefined,note:"Wewnętrzny tekst techniczny"}),"Wewnętrzny tekst techniczny");
});

test("English notes preserve updated server text and use an explicit English translation when supplied",()=>{
 const object={id:"m31",name:"Andromeda",kind:"deep" as const,equipment:"binoculars" as const,alt:0,az:0,messier:31,href:"/atlas/galaktyki/m31",note:"Nowy opis redakcji."};
 assert.match(fieldNote(object,undefined,"en"),/Original Atlas description \(Polish\): Nowy opis redakcji/);
 assert.equal(fieldNote({...object,noteEn:"New editorial description."},undefined,"en"),"New editorial description.");
 assert.equal(fieldNote({...object,noteEn:"New editorial description."}),"Nowy opis redakcji.");
});
test("All ten bundled Atlas descriptions have an English translation without stale source text",()=>{
 const data=baseline.data;
 assert.ok(validCatalogue(data));
 const sky=planetariumAt(new Date("2026-12-15T00:00:00Z"),{lat:-33.86,lon:151.21},data);
 for(const entry of baseline.data.fixed){
  const found=sky.objects.find(o=>o.id===entry.slug);
  assert.ok(found,entry.slug);
  const note=fieldNote(found,undefined,"en");
  assert.ok(note,entry.slug);
  assert.ok(!note.includes("Original Atlas description"),entry.slug);
  assert.notEqual(note,entry.note);
 }
});

test("NGC 595 legacy technical wording is removed while a later CMS edit is preserved",()=>{
 const o={id:"ngc595",name:"NGC 595",kind:"deep" as const,equipment:"telescope" as const,alt:0,az:0,href:"/atlas/mglawice/ngc595",note:"W ramieniu Galaktyki Trójkąta (M33) młode gwiazdy rozświetlają obłok wodoru. Mgławica zajmuje niespełna dwie minuty łuku. Wybierz „Zbliż”, żeby zobaczyć szczegóły na mapie, lub „Zdjęcie”, żeby otworzyć kadr Hubble’a."};
 assert.ok(!fieldNote(o).includes("Wybierz"));assert.match(fieldNote(o,undefined,"en"),/hydrogen cloud/);
 assert.equal(fieldNote({...o,note:"Nowa treść po zmianie w Atlasie."}),"Nowa treść po zmianie w Atlasie.");
});
test("Known NGC catalogue types produce bilingual notes without invented properties",()=>{
 const o={id:"ngc265",name:"NGC 265 · Gromada otwarta",kind:"deep" as const,equipment:"telescope" as const,alt:0,az:0,angularSize:"3.5"};
 assert.match(fieldNote(o),/Gromada otwarta/);assert.match(fieldNote(o,undefined,"en"),/Open cluster/);
 assert.match(fieldNote(o,undefined,"en"),/3.5′/);
 assert.equal(fieldNote({...o,name:"NGC 265"}),"");
});

test("All 110 Messier targets have useful Polish and English descriptions",()=>{
 const c=baseline.data;assert.ok(validCatalogue(c));
 const sky=planetariumAt(new Date("2026-12-15T00:00:00Z"),{lat:54.35,lon:18.65},c);
 const seen=new Set<number>();
 for(const o of sky.objects){if(!o.messier)continue;seen.add(o.messier);
  const pl=fieldNote(o),en=fieldNote(o,undefined,"en");
  assert.ok(pl.length>20,"M"+o.messier+" PL");
  assert.ok(en.length>20,"M"+o.messier+" EN");
  assert.notEqual(pl,en);assert.ok(!en.includes("Original Atlas description"),"M"+o.messier);
 }
 assert.equal(seen.size,110);
});
