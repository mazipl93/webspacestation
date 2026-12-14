import test from "node:test";
import assert from "node:assert/strict";
import { articleMayHaveLaunch, optionalArticleData } from "./optional-data";

test("only categories accepted by the launch matcher load ops data", () => {
  for (const c of ["misje","iss","technologie"]) assert.equal(articleMayHaveLaunch(c), true);
  for (const c of ["astronomia","nauka","ziemia-z-kosmosu","ai",""]) assert.equal(articleMayHaveLaunch(c), false);
});
test("optional read preserves success and isolates failures", async () => {
  assert.equal(await optionalArticleData("ok", async () => 7, 0), 7);
  assert.deepEqual(await optionalArticleData<number[]>("test", async () => {throw Error("unavailable")}, []), []);
  assert.equal(await optionalArticleData<string | null>("test", () => {throw Error("sync failure")}, null), null);
});
