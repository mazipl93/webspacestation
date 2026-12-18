#!/usr/bin/env python3
"""Build a bounded offline collection of real DR10 galaxy images.
Images are separate photo cards, not calibrated render-engine overlays.
OpenNGC positions are J2000 degrees. No fabricated or placeholder images.
"""
import hashlib, io, json, math, re, time
from pathlib import Path
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError
class RateLimited(Exception): pass
from PIL import Image, ImageStat

ROOT=Path("public/planetarium")
DEST=ROOT/"survey"
CREDIT="Legacy Surveys / D. Lang (Perimeter Institute)"
POLICY="https://www.legacysurvey.org/acknowledgment/#usage-of-images-from-the-sky-viewer"
LAYER="ls-dr10"
TARGET=300
MAX_ATTEMPTS=400
SIZE=384
ngc=json.loads((ROOT/"openngc.json").read_text())
known={x.lower().replace(" ","").replace("-","") for x in json.loads(Path("data/planetarium/plate-hashes.json").read_text())}
known.update(x["id"].lower().replace("-","") for x in json.loads(Path("data/planetarium/optical-fields.json").read_text()))
known.update(x["id"].lower().replace("-","") for x in json.loads(Path("data/planetarium/sky-additions.json").read_text()))
known.update("ngc"+x for x in re.findall(r"NGC (\d+)\b",Path("lib/planetarium/messier.ts").read_text()))
def latitude(ra,dec):
    a,d=map(math.radians,(ra,dec))
    p,q=map(math.radians,(192.85948,27.12825))
    return math.degrees(math.asin(math.sin(d)*math.sin(q)+math.cos(d)*math.cos(q)*math.cos(a-p)))
def eligible(row):
    id=row["id"].lower().replace(" ","")
    return (re.fullmatch(r"ngc[1-9]\d{0,3}",id) and id not in known and row["type"]=="G"
        and isinstance(row.get("mag"),(float,int)) and row["mag"]<=14
        and isinstance(row.get("size"),(float,int)) and 1<=row["size"]<=12
        and -35<=row["dec"]<=75 and abs(latitude(row["ra"],row["dec"]))>=30)
candidates=sorted(filter(eligible,ngc),key=lambda r:(r["mag"],-r["size"],r["id"]))[:MAX_ATTEMPTS]
DEST.mkdir(parents=True,exist_ok=True)
def acquire(row):
    id=row["id"].lower().replace(" ","")
    scale=round(max(.262,1.6*row["size"]*60/SIZE),4)
    url="https://www.legacysurvey.org/viewer/jpeg-cutout?"+urlencode({"ra":row["ra"],"dec":row["dec"],"layer":LAYER,"pixscale":scale,"size":SIZE})
    try:
        # Keep concurrency and bandwidth bounded; do not retry failed objects.
        time.sleep(1.0)
        with urlopen(Request(url,headers={"User-Agent":"WebSpaceStation/3.0 educational image collection (webspacestation.pl)","Accept":"image/jpeg"}),timeout=15) as response:
            final=urlparse(response.geturl())
            if final.scheme!="https" or not (final.hostname=="legacysurvey.org" or (final.hostname or "").endswith(".legacysurvey.org")): raise ValueError("unexpected source")
            if response.headers.get_content_type()!="image/jpeg": raise ValueError("not JPEG")
            b=response.read(500001)
        if not 2000<len(b)<=500000:raise ValueError("size")
        with Image.open(io.BytesIO(b)) as im:
            if im.format!="JPEG" or im.size!=(SIZE,SIZE):raise ValueError("dimensions")
            im.load()
            g=im.convert("L")
            # Reject blank or severely incomplete data, and require central structure.
            hist=g.histogram()
            if hist[0]+hist[255]>.3*SIZE*SIZE or ImageStat.Stat(g).stddev[0]<7:raise ValueError("insufficient coverage")
            mid=SIZE//2
            core=g.crop((mid-24,mid-24,mid+24,mid+24))
            if ImageStat.Stat(core).mean[0]<ImageStat.Stat(g).mean[0]+3:raise ValueError("no central signal")
        return {"id":id,"name":row["id"],"ra":row["ra"],"dec":row["dec"],"mag":row["mag"],"size":row["size"],"source":url,"pixscale":scale,"width":SIZE,"height":SIZE,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest()},b
    except HTTPError as e:
        if e.code in (429,503): raise RateLimited(str(e))
        print(id,"rejected",str(e)[:100],flush=True)
        return None
    except Exception as e:
        print(id,"rejected",str(e)[:100],flush=True)
        return None

accepted=[]
hashes=set()
# Do not bypass the provider's limit: stop immediately on 429/503.
try:
    for row in candidates:
        if len(accepted)>=TARGET:break
        result=acquire(row)
        if result is None:continue
        entry,b=result
        if entry["sha256"] in hashes:continue
        hashes.add(entry["sha256"])
        (DEST/(entry["id"]+".jpg")).write_bytes(b)
        accepted.append(entry)
        if len(accepted)%10==0:print("Verified",len(accepted),"of",TARGET,flush=True)
except RateLimited as e:
    print("Provider requested slowdown; stopping collection:",e,flush=True)
manifest={"schema":1,"layer":LAYER,"credit":CREDIT,"license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","policy":POLICY,"coordinateSource":"OpenNGC / Mattia Verga, CC BY-SA 4.0; see CREDITS.txt","count":len(accepted),"images":accepted}
(DEST/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,separators=(",",":"))+"\n")
print("Actual survey cards:",len(accepted), "bytes:",sum(x["bytes"] for x in accepted))
if not accepted:raise SystemExit("No validated images")
