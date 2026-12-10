import test from "node:test";
import assert from "node:assert/strict";
import {parseColorMode,resolveColorMode} from "./color-mode";
test("system follows device and explicit override wins",()=>{assert.equal(parseColorMode(null),"system");assert.equal(parseColorMode("invalid"),"system");assert.equal(resolveColorMode("system",true),"dark");assert.equal(resolveColorMode("system",false),"light");assert.equal(resolveColorMode("light",true),"light");assert.equal(resolveColorMode("dark",false),"dark")});

import {runInNewContext} from "node:vm";
import {COLOR_MODE_BOOTSTRAP} from "./color-mode";
test("explicit light overrides a dark browser before hydration",()=>{const root={dataset:{} as Record<string,string>,style:{} as Record<string,string>};runInNewContext(COLOR_MODE_BOOTSTRAP,{document:{documentElement:root},localStorage:{getItem:()=>"light"},matchMedia:()=>({matches:true})});assert.equal(root.dataset.colorMode,"light");assert.equal(root.style.colorScheme,"only light")});
test("system fallback survives blocked storage",()=>{const root={dataset:{} as Record<string,string>,style:{} as Record<string,string>};runInNewContext(COLOR_MODE_BOOTSTRAP,{document:{documentElement:root},localStorage:{getItem:()=>{throw Error("blocked")}},matchMedia:()=>({matches:true})});assert.equal(root.dataset.colorMode,"dark");assert.equal(root.style.colorScheme,"only dark")});
