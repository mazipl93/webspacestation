// Creates an isolated Capacitor Android debug workspace. Never uses production secrets or Codespaces URL.
import {createRequire} from "node:module";
import {spawnSync} from "node:child_process";
import {readFile,writeFile,copyFile,mkdir,rm,rename,stat,access} from "node:fs/promises";
import {createHash} from "node:crypto";
import {sharedUiOptions,copySharedUi} from "./observatory-shared-ui.mjs";
import {writeRuntimeNotices} from "./observatory-runtime-notices.mjs";
import path from "node:path";
const require=createRequire(import.meta.url),repo=process.cwd(),template=path.join(repo,"tools/observatory-native"),workspace=path.join(template,"workspace-cap9");
const unsigned=process.argv.includes("--unsigned-apk"),apk=process.argv.includes("--apk")||unsigned,packOnly=process.argv.includes("--pack-only");
if((unsigned&&process.argv.includes("--apk"))||(apk&&packOnly))throw Error("Choose exactly one build mode");
if(Number(process.versions.node.split(".")[0])<(packOnly?22:24))throw Error(packOnly?"Node.js 22+ is required":"Capacitor 9 requires Node.js 24+");
const exists=async p=>{try{await access(p);return true}catch{return false}};
const win=process.platform==="win32",npm=win?"npm.cmd":"npm";
function run(cmd,args,cwd=repo){const result=spawnSync(cmd,args,{cwd,stdio:"inherit",shell:win&&cmd.endsWith(".cmd")||win&&cmd.endsWith(".bat")});if(result.error)throw result.error;if(result.status!==0)throw Error(cmd+" exited "+result.status)}
function javaCheck(){const r=spawnSync("java",["-version"],{encoding:"utf8"});if(r.status!==0)throw Error("JDK unavailable; use Android Studio's JDK or set JAVA_HOME/PATH");console.log(r.stderr||r.stdout)}
if(apk){
  javaCheck();
  const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT;
  const hasPlatform=sdk&&(await exists(path.join(sdk,"platforms/android-37.0/android.jar"))
    ||await exists(path.join(sdk,"platforms/android-37/android.jar")));
  if(!hasPlatform)throw Error("Android SDK platform 37 is required. Install platforms;android-37.0 with sdkmanager or Android Studio, set ANDROID_HOME and accept SDK licenses. Run observatory:android first to prepare project.");
}
await mkdir(workspace,{recursive:true});
const packageFile=path.join(workspace,"package.json");
const desired=await readFile(path.join(template,"package.template.json"),"utf8");
let current="";try{current=await readFile(packageFile,"utf8")}catch{}
if(current!==desired)await writeFile(packageFile,desired);
await copyFile(path.join(template,"capacitor.config.json"),path.join(workspace,"capacitor.config.json"));
console.log("[WSS Android] Prepare verified local asset release");
run(process.execPath,["scripts/prepare-star-pages.mjs"]);
run(process.execPath,["scripts/observatory-library.mjs","--strict","--stage","--compact"]);
const release=JSON.parse(await readFile(path.join(repo,"public/planetarium/release.json"),"utf8"));
if(!/^v1-[a-f0-9]{24}$/.test(release.release))throw Error("Invalid release path");
const staged=path.join(repo,".next/wss-releases",release.release);
run(process.execPath,["scripts/verify-observatory-release.mjs",staged]);
const target=path.join(workspace,"www"),temp=path.join(workspace,"www.tmp");
await rm(temp,{recursive:true,force:true});await mkdir(temp,{recursive:true});
for(const f of release.files){if(!f.key.split("/").every(p=>/^[A-Za-z0-9._-]+$/.test(p)&&p!=="."&&p!==".."))throw Error("Invalid asset key");const dest=path.join(temp,"planetarium",f.key);await mkdir(path.dirname(dest),{recursive:true});await copyFile(path.join(staged,f.key),dest)}
await copyFile(path.join(staged,"release.json"),path.join(temp,"planetarium/release.json"));
const {build}=require(require.resolve("esbuild",{paths:[path.dirname(require.resolve("tsx"))]}));
if(!packOnly){
 // Lock dependencies in the isolated workspace; root lockfile stays untouched.
 if(current===desired&&await exists(path.join(workspace,"package-lock.json")))run(npm,["ci","--no-audit","--no-fund"],workspace);else run(npm,["install","--no-audit","--no-fund"],workspace);
}
const bundle=await build({metafile:true,entryPoints:[path.join(repo,packOnly?"tools/observatory-mobile/shared.tsx":"tools/observatory-native/entry.mjs")],bundle:true,platform:"browser",format:"esm",target:"es2020",outfile:path.join(temp,"main.js"),tsconfig:path.join(repo,"tsconfig.json"),nodePaths:[path.join(workspace,"node_modules")],...sharedUiOptions(repo),logLevel:"info"});
await writeRuntimeNotices(bundle.metafile,repo,temp);
await copySharedUi(repo,temp);
run(process.execPath,["scripts/check-observatory-parity.mjs",path.join(temp,"planetarium")]);
await rm(target,{recursive:true,force:true});await rename(temp,target);
console.log("[WSS Android] Local assets:",release.files.length,"files,",Math.round(release.totalBytes/1048576),"MiB,",release.release);
if(packOnly){console.log("Web package prepared; no Android runtime or APK built:",target);process.exit(0)}
const cap=path.join(workspace,"node_modules/@capacitor/cli/bin/capacitor");
const android=path.join(workspace,"android");
// Never migrate or delete the previous Capacitor 8 workspace in place.
if(await exists(android)){const vars=await readFile(path.join(android,"variables.gradle"),"utf8");if(!/\bminSdkVersion\s*=\s*26\b/.test(vars)||!/\bcompileSdkVersion\s*=\s*37\b/.test(vars))throw Error("Unexpected native SDK configuration; inspect this separate workspace before rebuilding")};
if(!await exists(android))run(process.execPath,[cap,"add","android"],workspace);
const vars=await readFile(path.join(android,"variables.gradle"),"utf8");
if(!/\bminSdkVersion\s*=\s*26\b/.test(vars)||!/\bcompileSdkVersion\s*=\s*37\b/.test(vars))throw Error("Generated project does not match Capacitor 9 SDK requirements");
const gradle=path.join(android,"app/build.gradle");let gradleText=await readFile(gradle,"utf8");if(!/\bversionCode\s+\d+/.test(gradleText)||!/\bversionName\s+["'][^"']+["']/.test(gradleText))throw Error("Unexpected Android version format");gradleText=gradleText.replace(/\bversionCode\s+\d+/,"versionCode 23").replace(/\bversionName\s+["'][^"']+["']/,'versionName "3.0-alpha.30"');await writeFile(gradle,gradleText);
const javaDir=path.join(android,"app/src/main/java/pl/webspacestation/observatory");
await copyFile(path.join(template,"SkyAim.java"),path.join(javaDir,"SkyAim.java"));
await copyFile(path.join(template,"WssTelescope.java"),path.join(javaDir,"WssTelescope.java"));
const activity=path.join(javaDir,"MainActivity.java");
const source=await readFile(activity,"utf8");
if(!source.includes("registerPlugin(SkyAim.class)")){
  if(!source.includes("super.onCreate(savedInstanceState);"))throw Error("Unexpected activity");
  await writeFile(activity,source.replace("super.onCreate(savedInstanceState);","registerPlugin(SkyAim.class);\n        registerPlugin(WssTelescope.class);\n        super.onCreate(savedInstanceState);"));
}
const activityNow=await readFile(activity,"utf8");if(!activityNow.includes("registerPlugin(WssTelescope.class);"))await writeFile(activity,activityNow.replace("registerPlugin(SkyAim.class);","registerPlugin(SkyAim.class);\n        registerPlugin(WssTelescope.class);"));
const resources = path.join(android, "app/src/main/res");
const branding = path.join(template, "branding");
await copyFile(path.join(branding, "observatory.xml"), path.join(resources, "drawable/observatory.xml"));
for (const name of ["ic_launcher", "ic_launcher_round"]) {
  await copyFile(path.join(branding, "launcher.xml"), path.join(resources, "mipmap-anydpi-v26", name + ".xml"));
}
await writeFile(path.join(resources, "values/ic_launcher_background.xml"),
  '<resources><color name="ic_launcher_background">#091324</color></resources>');
const styles = path.join(resources, "values/styles.xml");
const launchTheme = (await readFile(styles, "utf8")).replace(
  '<item name="android:background">@drawable/splash</item>',
  `<item name="windowSplashScreenBackground">@color/ic_launcher_background</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/observatory</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>`
);
await writeFile(styles, launchTheme);
const mf=path.join(android,"app/src/main/AndroidManifest.xml");
let xml=await readFile(mf,"utf8");
for(const permission of ["android.permission.VIBRATE","android.permission.ACCESS_NETWORK_STATE","android.permission.ACCESS_COARSE_LOCATION","android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_LOCAL_NETWORK"]){if(!xml.includes('android:name="'+permission+'"'))xml=xml.replace("</manifest>",'    <uses-permission android:name="'+permission+'" />\n</manifest>')}
if(!xml.includes('android:scheme="wssobservatory"')){
 if(!xml.includes("</activity>"))throw Error("MainActivity missing");
 xml=xml.replace("</activity>",`<intent-filter>
 <action android:name="android.intent.action.VIEW"/>
 <category android:name="android.intent.category.DEFAULT"/>
 <category android:name="android.intent.category.BROWSABLE"/>
 <data android:scheme="wssobservatory" android:host="sky"/>
 </intent-filter></activity>`);
}
await writeFile(mf,xml);
run(process.execPath,[cap,"sync","android"],workspace);
console.log("[WSS Android] Project:",android);
if(apk){run(win?path.join(android,"gradlew.bat"):path.join(android,"gradlew"),[unsigned?"assembleRelease":"assembleDebug"],android);const file=path.join(android,unsigned?"app/build/outputs/apk/release/app-release-unsigned.apk":"app/build/outputs/apk/debug/app-debug.apk");const info=await stat(file);const digest=createHash("sha256").update(await readFile(file)).digest("hex");console.log(unsigned?"[WSS Android] UNSIGNED candidate (not a release):":"[WSS Android] DEBUG APK (not a compatible update):",file,"bytes:",info.size,"SHA256:",digest)}
else console.log("Prepared native project. Use npm run observatory:android:apk with Android SDK 37/JDK configured, or open the Android project in Android Studio.");
