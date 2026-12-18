import test from "node:test";
import assert from "node:assert/strict";
import {atlasCardUrl} from "./atlas-link";
test("links to the published card at the production origin",()=>{
 assert.equal(atlasCardUrl({id:"m31",href:"/atlas/galaktyki/m31"},{}),"https://webspacestation.pl/atlas/galaktyki/m31");
 assert.equal(atlasCardUrl({id:"iss"},{iss:"/atlas/obiekty-sztuczne/iss"}),"https://webspacestation.pl/atlas/obiekty-sztuczne/iss");
});
test("no invented route or foreign host when a card is unavailable",()=>{
 for(const href of [undefined,"","/atlas","/atlas/a/../b","https://example.com/atlas/a/b","//evil.test/atlas/a/b","/atlas/a/b?preview=true","/atlas/a/b#fragment"]){
  assert.equal(atlasCardUrl({id:"unknown",href},{}),null);
 }
});

test("legacy v23 catalogue omissions use only the six verified published paths",()=>{
 const cards={iss:"obiekty-sztuczne/iss",slonce:"gwiazdy/slonce",io:"ksiezyce/io",europa:"ksiezyce/europa",ganimedes:"ksiezyce/ganimedes",kallisto:"ksiezyce/kallisto"};
 for(const [id,path] of Object.entries(cards))assert.equal(atlasCardUrl({id},{}),"https://webspacestation.pl/atlas/"+path);
 assert.equal(atlasCardUrl({id:"iss"},{iss:"/atlas/obiekty-sztuczne/iss-updated"}),"https://webspacestation.pl/atlas/obiekty-sztuczne/iss-updated");
 assert.equal(atlasCardUrl({id:"sat-123"},{}),null);
});
