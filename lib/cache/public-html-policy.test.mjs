import test from "node:test";
import assert from "node:assert/strict";
import { publicHtmlKey, isOptedInPublicHtml, CACHE_TTL_SECONDS } from "./public-html-policy.mjs";
const base="https://webspacestation.pl";
const req=(path,init={})=>new Request(base+path,{...init,headers:{accept:"text/html",...init.headers}});
const allowed="/atlas/galaktyki/m31";
test("strict anonymous detail allowlist",()=>{
 assert.ok(publicHtmlKey(req(allowed),"v1"));
 assert.ok(publicHtmlKey(req("/aktualnosci/test-artykul"),"v1"));
 for(const path of ["/","/admin","/api/articles","/login","/profil","/atlas","/obserwatorium","/planetarium/a","/starty","/sitemap.xml",allowed+"?x=1",allowed+"/",allowed+"%2fother","/aktualnosci/../admin"]) assert.equal(publicHtmlKey(req(path),"v1"),null,path);
 assert.equal(publicHtmlKey(new Request("https://webspacestation.dawidm948.workers.dev"+allowed,{headers:{accept:"text/html"}}),"v1"),null);
 assert.equal(publicHtmlKey(req(allowed),"../bad"),null);
 assert.notEqual(publicHtmlKey(req(allowed),"v1"),publicHtmlKey(req(allowed),"v2"));
 assert.ok(CACHE_TTL_SECONDS<=60);
});
test("private, conditional, partial, RSC and non-HTML requests bypass",()=>{
 for(const h of ["cookie","authorization","range","rsc","next-router-state-tree","next-router-prefetch","next-router-segment-prefetch","next-url","x-middleware-prefetch","x-nextjs-data","if-none-match","if-modified-since","pragma","cache-control","x-forwarded-host","x-original-url","x-rewrite-url","x-http-method-override"]) assert.equal(publicHtmlKey(req(allowed,{headers:{[h]:"1"}}),"v1"),null,h);
 for(const method of ["POST","HEAD","PUT","DELETE"]) assert.equal(publicHtmlKey(req(allowed,{method}),"v1"),null,method);
 assert.equal(publicHtmlKey(req(allowed,{headers:{accept:"text/x-component"}}),"v1"),null);
});
const response=(init={})=>new Response("<html></html>",{...init,headers:{"content-type":"text/html; charset=utf-8","x-wss-public-html":"1","cache-control":"public, max-age=60",...init.headers}});
test("origin must explicitly opt in; never cache errors, cookies, redirects or variants",()=>{
 assert.equal(isOptedInPublicHtml(response()),true);
 for(const status of [201,301,404,429,500,503]) assert.equal(isOptedInPublicHtml(response({status})),false);
 for(const headers of [{"x-wss-public-html":"0"},{"set-cookie":"session=x"},{"location":"/login"},{"x-robots-tag":"noindex"},{"cache-control":"private"},{"cache-control":"no-store"},{"cache-control":"no-cache"},{"content-type":"text/x-component"},{"vary":"RSC"},{"content-security-policy":"script-src 'nonce-abc'"}]) assert.equal(isOptedInPublicHtml(response({headers})),false,JSON.stringify(headers));
 assert.equal(isOptedInPublicHtml(new Response("<html></html>",{headers:{"content-type":"text/html"}})),false);
});
