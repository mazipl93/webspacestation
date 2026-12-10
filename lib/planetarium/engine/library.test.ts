import test from "node:test";import assert from "node:assert/strict";import {parseLibrary} from "./library";import {OPTICAL_FIELDS} from "../optical-geometry";
const field={...OPTICAL_FIELDS[0],sha256:"a".repeat(64),calibration:"avm",tiled:true};const lib={schema:1,revision:"b".repeat(64),fields:[field]};
test("library accepts a versioned external field",()=>{assert.equal(parseLibrary(lib)?.fields[0].id,field.id)});
test("library rejects duplicate, unsafe or unlicensed records",()=>{for(const bad of [{...lib,fields:[field,field]},{...lib,fields:[{...field,id:"../x"}]},{...lib,fields:[{...field,license:"unknown"}]},{...lib,fields:[{...field,ra:360}]},{...lib,fields:[{...field,source:"javascript:alert(1)"}]},{...lib,schema:2}])assert.equal(parseLibrary(bad),null)});
