import test from "node:test";
import assert from "node:assert/strict";
import { decodeArticleData, nonEmptyPublicData, publicCacheKey } from "./public-data-codec";

test("article cache restores Prisma dates without modifying article content", () => {
  const stamp = "2026-12-13T12:00:00.000Z";
  const data = decodeArticleData<{items: {publishedAt: Date; title: string; updatedAt: null}[]}>(JSON.stringify({items:[{publishedAt: stamp,title: stamp,updatedAt: null}]}));
  assert.equal(data.items[0].publishedAt.toISOString(), stamp);
  assert.equal(data.items[0].title, stamp);
  assert.equal(data.items[0].updatedAt, null);
});
test("empty, missing and error fallback collections are not stored", () => {
  for (const value of [null, undefined, [], {items:[]}, {cards:[]}]) assert.equal(nonEmptyPublicData(value), false);
  assert.equal(nonEmptyPublicData([{slug:"m31"}]), true);
  assert.equal(nonEmptyPublicData({items:[{slug:"m31"}]}), true);
});
test("cache keys have unambiguous bounded serialization", () => {
  assert.notEqual(publicCacheKey(["ab","c"]), publicCacheKey(["a","bc"]));
  assert.equal(publicCacheKey(["x".repeat(201)]), null);
  assert.equal(publicCacheKey([]), null);
  assert.match(publicCacheKey(["article","m31"])!, /^https:\/\/webspacestation\.pl\/__wss_data_cache\/v1\//);
});
