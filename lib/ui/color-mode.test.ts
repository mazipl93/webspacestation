import test from "node:test";
import assert from "node:assert/strict";
import {parseColorMode,resolveColorMode} from "./color-mode";
test("system follows device and explicit override wins",()=>{assert.equal(parseColorMode(null),"system");assert.equal(parseColorMode("invalid"),"system");assert.equal(resolveColorMode("system",true),"dark");assert.equal(resolveColorMode("system",false),"light");assert.equal(resolveColorMode("light",true),"light");assert.equal(resolveColorMode("dark",false),"dark")});
