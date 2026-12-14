#!/usr/bin/env python3
"""Collect official ESA/Hubble archive gallery cards, not WCS sky overlays.
Reject ambiguous catalogue names, missing AVM, mismatched coordinates, credits
and duplicates; stop rather than work around a source rate limit.
"""
import hashlib,io,json,math,re,time,xml.etree.ElementTree as ET
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from urllib.parse import urlparse
from bs4 import BeautifulSoup
from PIL import Image

ROOT=Path("public/planetarium")
DEST=ROOT/"hubble-cards"
ARCHIVE="https://esahubble.org/images/archive/category/"
POLICY="https://esahubble.org/public/copyright/"
TARGET=169
MAX_REQUESTS=240
UA="WebSpaceStation/3.0 astronomy education (https://webspacestation.pl)"
ID=re.compile(r"\bNGC[\s-]*0*([1-9]\d{0,3})(?!\d)",re.I)
ASSET=re.compile(r"^/images/([a-zA-Z0-9_-]+)/$")
ngc={r["id"].lower().replace(" ",""):r for r in json.loads((ROOT/"openngc.json").read_text())}
known={r["id"].lower().replace("-","") for r in json.loads(Path("data/planetarium/optical-fields.json").read_text())}
known.update(r["id"] for r in json.loads(Path("data/planetarium/sky-additions.json").read_text()))
known.update(r["id"] for r in json.loads((ROOT/"survey/manifest.json").read_text())["images"])
known.update("ngc"+n for n in re.findall(r"NGC (\d+)\b",Path("lib/planetarium/messier.ts").read_text()))
used_assets={r["asset"] for r in json.loads(Path("data/planetarium/optical-fields.json").read_text())}
used_assets.update(r["plate"]["asset"] for r in json.loads(Path("data/planetarium/sky-additions.json").read_text()))
DEST.mkdir(parents=True,exist_ok=True)
class RateLimited(Exception):pass
def get(url,limit,typ):
    # One request at a time; no retries, IP rotation, mirrors or bypass.
    time.sleep(1.0)
    try:
        with urlopen(Request(url,headers={"User-Agent":UA,"Accept":typ}),timeout=20) as r:
            final=urlparse(r.geturl())
            if final.scheme!="https" or final.hostname not in ("esahubble.org","cdn.esahubble.org","www.esahubble.org"):raise ValueError("unexpected host")
            if r.headers.get_content_type()!=typ:raise ValueError("unexpected content type")
            b=r.read(limit+1)
            if len(b)>limit:raise ValueError("size limit")
            return b
    except HTTPError as e:
        if e.code in (429,503):raise RateLimited("Archive requested slowdown")
        raise
def candidates():
    result=[];seen=set()
    for category,pages in [("galaxies",8),("nebulae",2),("starclusters",2)]:
        for page in range(1,pages+1):
            url=ARCHIVE+category+"/viewall/"+("" if page==1 else f"page/{page}/")
            try:
                soup=BeautifulSoup(get(url,4000000,"text/html"),"html.parser")
            except RateLimited:raise
            except Exception as e:
                print("Index",category,page,str(e)[:100],flush=True);continue
            for a in soup.find_all("a",href=True):
                match=ASSET.fullmatch(urlparse(a["href"]).path)
                if not match:continue
                asset=match[1]
                if asset in used_assets or asset in seen:continue
                title=" ".join([a.get_text(" ",strip=True),a.get("title",""),*(i.get("alt","")+" "+i.get("title","") for i in a.find_all("img"))])
                # The archive itself must identify one and only one NGC object.
                ids=set("ngc"+n for n in ID.findall(title))
                if len(ids)!=1:continue
                id=next(iter(ids));row=ngc.get(id)
                if id in known or not row or row["type"] not in ("G","GPair","PN","Neb","HII","OCl","GCl","Cl+N","SNR","RfN","EmN"):continue
                seen.add(asset);result.append((id,asset,row))
            print("Index",category,page,"candidates",len(result),flush=True)
    return result
def avm(b):
    begin=b.find(b"<x:xmpmeta");end=b.find(b"</x:xmpmeta>",begin)
    if begin<0 or end<0:raise ValueError("missing AVM")
    tree=ET.fromstring(b[begin:end+len(b"</x:xmpmeta>")])
    attrs={k.split("}")[-1]:v for e in tree.iter() for k,v in e.attrib.items()}
    for e in tree.iter():
        key=e.tag.split("}")[-1]
        if e.text and e.text.strip():attrs.setdefault(key,e.text.strip())
    def pair(k):
        a=next(e for e in tree.iter() if e.tag.endswith("}Spatial."+k))
        return [float(p.text) for p in a.iter() if p.tag.endswith("}li")]
    if attrs.get("Spatial.CoordsystemProjection")!="TAN" or attrs.get("Spatial.CoordinateFrame") not in ("ICRS","FK5") or attrs.get("Spatial.Equinox") not in ("J2000","2000","2000.0") or b"Spatial.CDMatrix" in b:raise ValueError("unsupported AVM")
    w,h=pair("ReferenceDimension");x,y=pair("ReferencePixel");ra,dec=pair("ReferenceValue");sx,sy=pair("Scale");rot=float(attrs["Spatial.Rotation"])
    credit=attrs.get("Credit","").strip()
    if not credit or len(credit)>500 or not 0<=ra<360 or abs(dec)>90 or not(0<x<=w and 0<y<=h and sx<0<sy and abs(sx/sy+1)<.0001):raise ValueError("invalid AVM")
    return dict(w=w,h=h,x=x,y=y,ra=ra,dec=dec,sx=sx,sy=sy,rot=rot,credit=credit)
def target_inside(a,row):
    d,q,l,r=map(math.radians,[row["dec"],a["dec"],row["ra"]-a["ra"],a["rot"]])
    den=math.sin(q)*math.sin(d)+math.cos(q)*math.cos(d)*math.cos(l)
    if den<=0:return False
    e=math.degrees(math.cos(d)*math.sin(l)/den);n=math.degrees((math.cos(q)*math.sin(d)-math.sin(q)*math.cos(d)*math.cos(l))/den)
    u=(a["x"]-.5+(e*math.cos(r)+n*math.sin(r))/a["sx"])/a["w"]
    v=(a["y"]-.5+(n*math.cos(r)-e*math.sin(r))/a["sy"])/a["h"]
    return .05<u<.95 and .05<v<.95
def acquire(id,asset,row):
    # Official screen version only; no bulk original TIFF downloads.
    url=f"https://cdn.esahubble.org/archives/images/screen/{asset}.jpg"
    b=get(url,3000000,"image/jpeg")
    a=avm(b)
    if not target_inside(a,row):raise ValueError("target outside verified AVM footprint")
    with Image.open(io.BytesIO(b)) as im:
        if im.format!="JPEG" or min(im.size)<200 or max(im.size)>4096:raise ValueError("image dimensions")
        im.load()
        if abs(im.width/im.height*a["h"]/a["w"]-1)>.02:raise ValueError("AVM aspect mismatch")
        width,height=im.size
    return {"id":id,"name":row["id"],"ra":row["ra"],"dec":row["dec"],"mag":row["mag"],"size":row["size"],"kind":row["type"],"asset":asset,"source":f"https://esahubble.org/images/{asset}/","download":url,"credit":a["credit"],"license":"CC BY 4.0","avm":a,"width":width,"height":height,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest()},b
accepted=[];hashes=set()
try:
    items=candidates()
    for id,asset,row in items[:MAX_REQUESTS]:
        if id in known or asset in used_assets:continue
        if len(accepted)>=TARGET:break
        try:
            entry,b=acquire(id,asset,row)
            if entry["sha256"] in hashes:continue
            (DEST/(id+".jpg")).write_bytes(b)
            accepted.append(entry);known.add(id);used_assets.add(asset);hashes.add(entry["sha256"])
            if len(accepted)%10==0:print("Verified",len(accepted),"of",TARGET,flush=True)
        except RateLimited:raise
        except Exception as e:print(id,asset,"rejected",str(e)[:100],flush=True)
except RateLimited as e:print(str(e),"; stopping collection",flush=True)
manifest={"schema":1,"source":"ESA/Hubble public image archive","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","policy":POLICY,"coordinateSource":"OpenNGC / Mattia Verga, CC BY-SA 4.0","count":len(accepted),"images":accepted}
(DEST/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,separators=(",",":"))+"\n")
print("Actual Hubble cards:",len(accepted),"bytes:",sum(x["bytes"] for x in accepted))
if not accepted:raise SystemExit("No validated images")
