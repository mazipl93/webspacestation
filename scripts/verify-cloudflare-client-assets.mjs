import { readFileSync, existsSync, mkdirSync, copyFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createHash } from "node:crypto";

// Check the files referenced by this exact Next build before Wrangler uploads them.
const manifest = JSON.parse(readFileSync(".next/app-build-manifest.json", "utf8"));
const pages = manifest.pages ?? {};
const media = pages["/admin/media/page"];
if (!Array.isArray(media) || !media.some(p => p.startsWith("static/") && p.endsWith(".js"))) {
  throw new Error("Missing /admin/media/page JavaScript in app build manifest");
}
const entries = new Set(Object.values(pages).flat());
let checked=0, restored=0;
const hash = path => createHash("sha256").update(readFileSync(path)).digest("hex");
for (const path of entries) {
  if (typeof path !== "string" || !path.startsWith("static/") || !/\.(js|css)$/.test(path)) continue;
  if (path.split("/").some(part => part === ".." || part === "." || !part) || path.includes("\\")) throw new Error("Invalid manifest path");
  const source = resolve(".next", path);
  const target = resolve(".open-next/assets/_next", path);
  if (!existsSync(source)) throw new Error("Next manifest references missing file: " + path);
  if (!existsSync(target)) {
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source,target);
    restored++;
    console.log("Restored missing manifest asset:", path);
  }
  if (hash(source) !== hash(target)) throw new Error("Asset differs from Next build: " + path);
  checked++;
}
console.log("CMS media assets:", media.join(", "));
console.log("Verified", checked, "manifest assets; restored", restored);
