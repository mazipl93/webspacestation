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
