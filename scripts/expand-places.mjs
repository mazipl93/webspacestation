import {readFileSync as read, writeFileSync as write,appendFileSync} from "node:fs"
import {execFileSync} from "node:child_process"
import {createHash} from "node:crypto"
const special={"ł":"l","ø":"o","đ":"d","ß":"ss","æ":"ae","œ":"oe"};
export function normalizeCity(s){
 return s.toLowerCase().replace(/[łøđßæœ]/g,x=>special[x]).normalize("NFKD").replace(/\p{M}/gu,"").trim().replace(/\s+/g," ");
}
export function cityBucket(value){
 let h=2166136261;
 for(const c of Array.from(normalizeCity(value)).slice(0,2))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;
 return (h&255).toString(16).padStart(2,"0")+".json";
}
const root="public/planetarium/locations/",json=k=>JSON.parse(read(root+k)),sha=x=>createHash("sha256").update(x).digest("hex")
const m=json("manifest.json"),a=json("aliases/manifest.json"),ids=new Set(),rows=new Map()
for(const {key} of m.shards){const list=json(key);rows.set(key,list);for(const r of list)ids.add(r[0])}
const sources={original:m.sourceSha256}
const regions=new Map(read('/tmp/admin1CodesASCII.txt','utf8').trim().split('\n').map(l=>l.split('\t').slice(0,2)))
for(const file of ['PL','cities500']){
 const zip='/tmp/'+file+'.zip'
 sources[file]=sha(read(zip))
 for(const line of execFileSync('unzip',['-p',zip,file+'.txt'],{encoding:'utf8',maxBuffer:180000000}).split('\n')){
  const [id,n,ascii,,lat,lon,cls,code,country,,reg,,,,pop,,,zone]=line.split('\t')
  if(cls!=='P'||['PPLH','PPLQ','PPLW','PPLX'].includes(code)||ids.has(+id)||!n||!ascii||!zone||!country||!Number.isSafeInteger(+pop))continue
  const row=[+id,n,ascii,country,regions.get(country+'.'+reg)||'',+lat,+lon,zone,+pop]
  for(const key of new Set([cityBucket(n),cityBucket(ascii)])){if(!rows.has(key))rows.set(key,[]);rows.get(key).push(row)}
  ids.add(+id);m.countryCounts[country]=(m.countryCounts[country]||0)+1
 }
}
m.shards=[]
for(const [key,list] of rows){
 const data=JSON.stringify(list),bytes=Buffer.byteLength(data)
 if(bytes>2000000)throw Error(key+' '+bytes)
 write(root+key,data)
 m.shards.push({key,count:list.length,bytes,sha256:sha(data)})
}
m.count=ids.size
m.sources=sources
a.sourceSha256=m.sourceSha256=sha(JSON.stringify(sources))
write(root+'manifest.json',JSON.stringify(m))
write(root+'aliases/manifest.json',JSON.stringify(a))
appendFileSync(root+'CREDITS.txt','Additional populated places from GeoNames cities500.zip and PL.zip, CC BY 4.0, filtered and indexed. Hashes in manifest.json.\n')
console.log(m.count,m.countryCounts.PL)
