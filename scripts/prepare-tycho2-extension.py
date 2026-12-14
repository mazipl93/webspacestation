#!/usr/bin/env python3
"""Build a versioned supplement of real Tycho-2 stars from the BSD-licensed mirror.

No fabricated stars, no Gaia fields, and no inferred stellar distances.
The original HYG catalogue is retained. The crossmatch is deliberately
conservative: omit HIP matches and candidates within 5 arcsec of HYG.
"""
import argparse, csv, gzip, hashlib, heapq, json, math, pathlib, struct
from itertools import product

REVISION="2525d286283d00893f2c5f25403dac3e8f5c51b6"
MIRROR="https://raw.githubusercontent.com/lupinix/astrometry-tycho2/"+REVISION+"/cat/"
PARTS=[
"e408148f3d3b25f56eee658f4606818cf3e657d3","c767cf1276cd112bec966de846f8e6eacb3b0f7d",
"9fc0168260a717c2c5f1976d516fbe805bea308f","489338b558a5c1d3715b8968044df4ce43b379cf",
"fe53591747aefb91ea637d1825aa7ef2200021d0","583af5437d90484f2aed58d6e9a524c7af4e4b69",
"57d50667c64cc4ffb5752605afb148dd0d4658df","538ce2adf8fad1a27053ec281d3d4b205d21645c",
"657182dc6a69ebfec209705eb62f7fbea0272756","70cdfe1c7a781128a65a04d6a0e9ffc0a4ddac8d",
"11afba3d04102d2d5e84fdd1a655a1d936cd4d12","7cfa7b4f124a124393be1919432af6a86debd6ff",
"e30c9935f24f1e2f5694c4a2a9c317fbfd3b5bd2","fefaf9dc1f63b66d4d3994d8827baf257ad2138e",
"bc35e1c570483328802cf03e1967f0a960734e0b","e39f9ec3a3dfdbc5bc91880a9fa11fd805969810",
"2385a88d8c15a6954c27a87ec72363e4a14654a9","6e381636b07d4b9c86bf53dd73b78067ba426f7e",
"fcb8789a463f157f9bc17dd31d8ee06e115a43ae","9059a9a9806980f321f796f4ef8bea675c53e44f"]
HYG_BLOB="ba2dec4eb0f6768914c7fc1051258100214ddf84"
COPYRIGHT_BLOB="81e24abc9fabfe737638fb313a3fb16b9b203cdc"
TARGET=500000
THRESHOLD=2*math.sin(math.radians(5/3600)/2)
NEIGHBORS=list(product((-1,0,1), repeat=3))
def git_digest(b):return hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()
def sha(b):return hashlib.sha256(b).hexdigest()
def encode(x):return (json.dumps(x,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode()
def vector(ra,dec):
    a,d=math.radians(ra),math.radians(dec)
    return math.cos(d)*math.cos(a),math.cos(d)*math.sin(a),math.sin(d)
def cell(v):return tuple(math.floor(x/THRESHOLD) for x in v)
def quantize(x):return round(x*100000)
def build(source,hyg_source,asset_root,target):
    # All source files are explicit and integrity-checked; no downloads in generator.
    copyright=(source/"COPYRIGHT").read_bytes()
    if git_digest(copyright)!=COPYRIGHT_BLOB:raise ValueError("Unexpected license text")
    hyg=hyg_source.read_bytes()
    if git_digest(hyg)!=HYG_BLOB:raise ValueError("Unexpected HYG source")
    grid={};hips=set()
    for r in csv.DictReader(hyg.decode("utf-8-sig").splitlines()):
        if not r["id"] or int(r["id"])==0:continue
        if r["hip"]:hips.add(int(r["hip"]))
        if not r["ra"] or not r["dec"]:continue
        ra,dec=float(r["ra"])*15,float(r["dec"])
        if not math.isfinite(ra+dec) or not 0<=ra<360 or abs(dec)>90:continue
        v=vector(ra,dec);grid.setdefault(cell(v),[]).append(v)
    def overlaps(ra,dec):
        v=vector(ra,dec);x,y,z=cell(v)
        return any(sum((a-b)**2 for a,b in zip(v,p))<=THRESHOLD**2
                   for dx,dy,dz in NEIGHBORS for p in grid.get((x+dx,y+dy,z+dz),()))
    baseline=0
    for name in ("stars-hyg-v41.json","stars-hyg-v41-faint.json","stars-hyg-v41-deep.json"):
        rows=json.loads((asset_root/name).read_text())
        baseline+=len(rows)
    needed=TARGET-baseline
    if not 350000<=needed<=450000:raise ValueError(f"Unexpected HYG baseline {baseline}")
    # Select the brightest eligible rows, deterministic tie break on TYC ID.
    candidates=[];ids=set();total=0;rejected=0;close=0;hip_matches=0
    source_files=[]
    for n,expected in enumerate(PARTS):
        filename=f"tyc2.dat.{n:02}.gz"
        raw=(source/filename).read_bytes()
        if git_digest(raw)!=expected:raise ValueError(f"Unexpected source blob {filename}")
        source_files.append({"name":filename,"gitBlob":expected,"sha256":sha(raw)})
        with gzip.open(source/filename,"rt",encoding="ascii",newline="") as stream:
            for line in stream:
                total+=1
                if len(line.rstrip("\r\n"))!=206 or line[14]!="|":raise ValueError("Unexpected Tycho row width")
                try:
                    t=tuple(int(x) for x in line[:12].split())
                    if len(t)!=3 or t in ids:raise ValueError("Duplicate or invalid source ID")
                    ids.add(t)
                    if line[13]=="X" or not line[15:27].strip() or not line[28:40].strip():
                        rejected+=1;continue
                    ra,dec=float(line[15:27]),float(line[28:40])
                    bt,vt=float(line[110:116]),float(line[123:129])
                    eb,ev=float(line[117:122]),float(line[130:135])
                except ValueError as exc:
                    if "Duplicate" in str(exc):raise
                    rejected+=1;continue
                if not all(map(math.isfinite,(ra,dec,bt,vt,eb,ev))) or not 0<=ra<360 or abs(dec)>90:
                    rejected+=1;continue
                color=bt-vt
                # ESA SP-1200 section 1.3: approximate Johnson transform within calibrated color range.
                if not -.2<color<1.8 or not 0<eb<=.25 or not 0<ev<=.25:
                    rejected+=1;continue
                mag=vt-.09*color
                if not 8<mag<=12:
                    rejected+=1;continue
                hip=line[142:148].strip()
                if hip and int(hip) in hips:
                    hip_matches+=1;continue
                a,d,m,b=quantize(ra),quantize(dec),quantize(mag),quantize(.85*color)
                if not 0<=a<36000000 or not 800000<m<=1200000:
                    rejected+=1;continue
                # One sorted list lets us check only the rows needed after photometric cuts.
                candidates.append((m,t,a,d,b))
        print(filename,"processed",total,"eligible",len(candidates),flush=True)
    if total!=2539913:raise ValueError(f"Incomplete source: {total}")
    candidates.sort()
    selected=[];coords=set()
    for m,t,a,d,b in candidates:
        if (a,d) in coords:continue
        if overlaps(a/100000,d/100000):close+=1;continue
        coords.add((a,d));selected.append((a,d,m,b,t))
        if len(selected)==needed:break
    if len(selected)!=needed:raise ValueError(f"Insufficient eligible stars: {len(selected)} / {needed}")
    if target.exists() and any(target.iterdir()):raise ValueError("Target not empty")
    target.mkdir(parents=True,exist_ok=True)
    # Binary supplement and compact per-RA metadata; retain immutable Tycho identifier.
    binary=bytearray();meta=[{} for _ in range(24)]
    lookup=[{} for _ in range(64)]
    for a,d,m,b,t in selected:
        binary.extend(struct.pack("<iiii",a,d,m,b))
        key=":".join(f"{n/100000:.5f}" for n in (a,d,m))
        tyc="-".join(str(n) for n in t)
        meta[min(23,a//1500000)][key]=tyc
        # FNV-1a on canonical ASCII TYC identifier, compatible with the browser.
        h=2166136261
        for char in tyc:h=((h^ord(char))*16777619)&0xffffffff
        lookup[h&63][tyc]=[a/100000,d/100000,m/100000,b/100000]
    files=[]
    def save(name,data):
        if len(data)>25000000:raise ValueError("Asset size budget")
        (target/name).write_bytes(data)
        files.append({"key":name,"bytes":len(data),"sha256":sha(data)})
    save("rows.bin",binary)
    for i,shard in enumerate(meta):save(f"meta-{i}.json",encode(shard))
    for i,shard in enumerate(lookup):save(f"lookup-{i}.json",encode(shard))
    save("COPYRIGHT.txt",copyright)
    manifest={"schema":1,"catalogue":"Tycho-2","sourceRevision":REVISION,"source":MIRROR,
      "license":"BSD-2-Clause","licenseSource":MIRROR+"COPYRIGHT","sources":source_files,
      "baselineHygCount":baseline,"count":len(selected),"total":TARGET,"epoch":"ICRS/J2000",
      "photometry":"Approximate Johnson V and B-V derived from BT/VT, ESA SP-1200 section 1.3",
      "sourceRows":total,"photometricRejected":rejected,"hipMatches":hip_matches,"nearHygRejected":close,
      "minMag":selected[0][2]/100000,"maxMag":selected[-1][2]/100000,"files":files}
    (target/"manifest.json").write_bytes(encode(manifest))
    print("Verified",baseline,"HYG +",len(selected),"Tycho-2 =",TARGET,"stars; total asset bytes",sum(x["bytes"] for x in files))
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("source",type=pathlib.Path);p.add_argument("hyg",type=pathlib.Path)
    p.add_argument("asset_root",type=pathlib.Path);p.add_argument("target",type=pathlib.Path)
    a=p.parse_args();build(a.source,a.hyg,a.asset_root,a.target)
