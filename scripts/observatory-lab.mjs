// Standalone engine laboratory. No Next.js, Atlas API, database or credentials.
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {createReadStream} from "node:fs";
import {mkdir,copyFile,stat} from "node:fs/promises";
import path from "node:path";
import {sharedUiOptions,copySharedUi} from "./observatory-shared-ui.mjs";
const require=createRequire(import.meta.url);
const {build}=require(require.resolve("esbuild",{paths:[path.dirname(require.resolve("tsx"))]}));
const mobile=process.argv.includes("--mobile"),shell=mobile?"observatory-mobile":"observatory-lab";
const root=path.resolve(mobile?".next/wss-mobile":".next/wss-engine-lab"),assets=path.resolve("public/planetarium");
await mkdir(root,{recursive:true});
await build({entryPoints:[mobile?"tools/observatory-mobile/shared.tsx":"tools/"+shell+"/main.ts"],bundle:true,platform:"browser",format:"esm",target:"es2020",outfile:path.join(root,"main.js"),tsconfig:"tsconfig.json",sourcemap:true,...(mobile?sharedUiOptions(process.cwd()):{}),logLevel:"info"});
if(mobile)await copySharedUi(process.cwd(),root);else await copyFile("tools/"+shell+"/index.html",path.join(root,"index.html"));
if(!process.argv.includes("--build-only")){
 const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".map":"application/json",".json":"application/json",".bin":"application/octet-stream",".webp":"image/webp",".jpg":"image/jpeg",".png":"image/png",".txt":"text/plain; charset=utf-8"};
 const server=createServer(async(req,res)=>{
  try{
   if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405);res.end();return}
   const url=new URL(req.url,"http://localhost"),p=decodeURIComponent(url.pathname);
   const fromAssets=p.startsWith("/planetarium/"),key=fromAssets?p.slice(13):p==="/"?"index.html":p.slice(1);
   if(!key||!key.split("/").every(s=>/^[A-Za-z0-9._-]+$/.test(s)&&s!=="."&&s!=="..")||(!fromAssets&&!["index.html","main.js","main.js.map",...(mobile?["main.css","main.css.map","brand/wss-logo.png"]:[])].includes(key))){res.writeHead(404);res.end();return}
   const file=path.join(fromAssets?assets:root,key),info=await stat(file);
   if(!info.isFile())throw Error("Not a file");
   res.writeHead(200,{"Content-Type":mime[path.extname(file)]??"application/octet-stream","Content-Length":info.size,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
   if(req.method==="HEAD")res.end();else{const stream=createReadStream(file);stream.on("error",()=>res.destroy());stream.pipe(res)}
  }catch(e){console.warn("[WSS Lab] unavailable:",req.url,e instanceof Error?e.message:String(e));if(!res.headersSent)res.writeHead(404);res.end()}
 });
 const port=Number((mobile?process.env.WSS_MOBILE_PORT:process.env.WSS_LAB_PORT)||(mobile?3002:3001));
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error("Invalid WSS_LAB_PORT");
 server.listen(port,"127.0.0.1",()=>console.log((mobile?"WSS Mobile":"WSS Engine Lab")+": http://127.0.0.1:"+port+" (private forwarding only)"));
}
