import release from "../observatory-version.json" with {type:"json"};
// Run locally with the owner's existing WSS signing key. Never send or store a password.
// Usage: node scripts/sign-observatory-candidate.mjs unsigned.apk /private/key.jks alias output.apk
import {spawnSync} from "node:child_process";
import {existsSync,mkdtempSync,renameSync,rmSync,statSync} from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
const expected="7afe94ea4a753afcf55f218f57ecdc237d812a6fb05966da225b6ff954052b00";
const [input,key,alias,output]=process.argv.slice(2);
if(!input||!key||!alias||!output||process.argv.length!==6)throw Error("Provide unsigned APK, existing private keystore path, key alias and new output path.");
if(!existsSync(input)||!existsSync(key)||existsSync(output)||path.resolve(input)===path.resolve(output))throw Error("Missing input/key, or output already exists.");
const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT;
if(!sdk)throw Error("Set ANDROID_HOME to the installed Android SDK.");
const bin=path.join(sdk,"build-tools","37.0.0"),win=process.platform==="win32";
function call(name,args,interactive=false){
 const jar=path.join(bin,"lib","apksigner.jar");
 const executable=name==="apksigner"?"java":path.join(bin,name+(win?".exe":""));
 if(!existsSync(name==="apksigner"?jar:executable))throw Error("Missing SDK build tool "+name);
 const r=spawnSync(executable,name==="apksigner"?["-jar",jar,...args]:args,{encoding:"utf8",stdio:interactive?"inherit":"pipe",shell:false});
 if(r.error)throw r.error;
 if(r.status!==0)throw Error(name+" failed");
 return r.stdout??"";
}
function metadata(file){
 const badging=call("aapt",["dump","badging",file]);
 if(!badging.startsWith(`package: name='pl.webspacestation.observatory' versionCode='${release.code}' versionName='${release.name}'`)||!/^sdkVersion:'26'/m.test(badging))throw Error("Unexpected package ID, version or minimum SDK");
}
metadata(input);
const dir=mkdtempSync(path.join(path.dirname(path.resolve(output)),".wss-sign-"));
try{
 const aligned=path.join(dir,"aligned.apk"),signed=path.join(dir,"signed.apk");
 call("zipalign",["-P","16","-f","4",path.resolve(input),aligned]);
 // apksigner prompts for the keystore/key password. No password passed in arguments.
 call("apksigner",["sign","--ks",path.resolve(key),"--ks-key-alias",alias,"--out",signed,aligned],true);
 const report=call("apksigner",["verify","--verbose","--print-certs",signed]);
 const certs=[...report.matchAll(/Signer #\d+ certificate SHA-256 digest:\s*([a-fA-F0-9]{64})/g)].map(m=>m[1].toLowerCase());
 if(certs.length!==1||certs[0]!==expected)throw Error("Signing certificate DOES NOT match ALPHA.23. Output discarded.");
 metadata(signed);
 call("zipalign",["-c","-P","16","4",signed]);
 // Move only after exact signer and package verification.
 renameSync(signed,path.resolve(output));
 console.log("Verified compatible certificate:",expected);
 console.log("APK bytes:",statSync(output).size);
 console.log("APK SHA-256:",createHash("sha256").update(readFileSync(output)).digest("hex"));
 console.log("Local candidate only. No release was uploaded.");
}finally{rmSync(dir,{recursive:true,force:true})}
