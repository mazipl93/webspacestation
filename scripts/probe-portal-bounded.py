"""Post-deployment bounded read-only probe: cc0bbc5, deployed 08:38 UTC."""
import urllib.request, urllib.error, json, re, time
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
class Meta(HTMLParser):
    def __init__(self):
        super().__init__();self.canonical=[];self.robots=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="link" and "canonical" in a.get("rel","").lower().split():self.canonical.append(a.get("href",""))
        if tag=="meta" and a.get("name","").lower() in ("robots","googlebot"):self.robots.append(a.get("content",""))
BASE="https://webspacestation.pl"
paths=["/","/sitemap.xml",
 "/atlas/galaktyki/m31","/aktualnosci/artemis-3-misja-nasa-ksiezyc-zaloga",
 "/atlas/gwiazdy/slonce","/aktualnosci/nasa-zatopi-iss-point-nemo-kosmiczne-wysypisko-ocean-spokojny",
 "/atlas/planety/wenus","/atlas/egzoplanety/51-pegasi-b",
 "/atlas/ksiezyce/europa","/aktualnosci/falcon-9-rekord-30-lotow",
 "/atlas/gromady/m13","/aktualnosci/jwst-kosmiczna-meduza",
 "/atlas/galaktyki/m82","/atlas/gwiazdy/syriusz"
]
def probe(path):
    start=time.monotonic()
    try:
        req=urllib.request.Request(BASE+path,headers={"User-Agent":"WSS-bounded-diagnostic/1.0"})
        with urllib.request.urlopen(req,timeout=15) as r:
            body=r.read(8*1024*1024)
            errors=[]
            if path=="/sitemap.xml":
                root=ET.fromstring(body)
                locs=[e.text for e in root.findall(".//{*}loc")]
                if len(locs)!=4 or not all(x and x.startswith(BASE+"/sitemaps/") for x in locs):errors.append("sitemap index")
            else:
                meta=Meta();meta.feed(body.decode("utf-8","replace"))
                if len(meta.canonical)!=1 or meta.canonical[0].rstrip("/")!=(BASE+path).rstrip("/"):errors.append("canonical")
                if any("noindex" in x.lower() for x in [r.headers.get("X-Robots-Tag",""),*meta.robots]):errors.append("noindex")
            return dict(path=path,status=r.status,seconds=round(time.monotonic()-start,3),ray=r.headers.get("CF-Ray"),errors=errors)
    except urllib.error.HTTPError as e:
        body=e.read(16384).decode("utf-8","replace")
        # Only known runtime identifiers and page title; do not dump arbitrary HTML.
        title=re.search(r"<title[^>]*>(.*?)</title>",body,re.I|re.S)
        codes=sorted(set(re.findall(r"(?i)(?:error(?:\\s+code)?\\s*[:#]?\\s*)(1[01]\\d{2})",body)))
        text=re.sub(r"<[^>]*>"," ",body)
        markers=[m for m in ["Worker exceeded resource limits","Temporarily unavailable","Cloudflare","Internal Server Error","Service Unavailable"] if m.lower() in text.lower()]
        return dict(path=path,status=e.code,seconds=round(time.monotonic()-start,3),ray=e.headers.get("CF-Ray"),server=e.headers.get("Server"),retry=e.headers.get("Retry-After"),error_codes=codes,markers=markers,title=title.group(1).strip()[:180] if title else None)
    except Exception as e:
        return dict(path=path,status=None,error=type(e).__name__)
for offset in range(0,len(paths),2):
    with ThreadPoolExecutor(max_workers=2) as pool:
        rows=list(pool.map(probe,paths[offset:offset+2]))
    for row in rows: print("BOUNDED",json.dumps(row,ensure_ascii=False),flush=True)
    if any(row["status"]!=200 or row.get("errors") for row in rows):
        print("Stopped after first failed batch",flush=True)
        raise SystemExit(1)
    time.sleep(2)
else: print("All 14 low-rate probes passed HTTP and SEO checks; no failure reproduced",flush=True)
