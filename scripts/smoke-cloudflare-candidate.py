import urllib.request, urllib.error, urllib.parse, xml.etree.ElementTree as ET, json, re, sys
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
technical="https://webspacestation.dawidm948.workers.dev"
canonical="https://webspacestation.pl"
base=sys.argv[1].rstrip("/") if len(sys.argv)==2 else technical
if len(sys.argv)>2 or base not in (technical,canonical):
    sys.exit(f"Usage: {sys.argv[0]} [{technical}|{canonical}]")
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
class Scripts(HTMLParser):
    def __init__(self): super().__init__(); self.paths=[]
    def handle_starttag(self,tag,attrs):
        src=dict(attrs).get("src","")
        if tag=="script" and src.startswith("/_next/static/") and src.endswith(".js"): self.paths.append(src)
def request(path):
    try:
        with opener.open(urllib.request.Request(base+path,headers={"User-Agent":"WSS-release-smoke/1.0"}),timeout=25) as r:
            return r.status,r.headers,r.read(12*1024*1024)
    except urllib.error.HTTPError as e: return e.code,e.headers,e.read(4096)
def check(path,expected=200):
    status,h,b=request(path)
    print(path,status,flush=True)
    assert status==expected,(path,status,expected)
    return h,b
seen=set()
def page(path):
    h,b=check(path)
    assert "text/html" in h.get("Content-Type",""),path
    noindex="noindex" in h.get("X-Robots-Tag","").lower()
    assert noindex==(base==technical or path=="/obserwatorium"),("unexpected indexing header",base,path)
    parser=Scripts();parser.feed(b.decode("utf-8","replace"))
    assert parser.paths,("missing scripts",path)
    paths=list(dict.fromkeys(src for src in parser.paths if src not in seen))
    with ThreadPoolExecutor(max_workers=4) as pool:
        for src,(sh,sb) in zip(paths,pool.map(check,paths)):
            assert ("javascript" in sh.get("Content-Type","") or "application/octet-stream" in sh.get("Content-Type","")) and sb,src
    seen.update(paths)
def xml(path,minimum):
    h,b=check(path)
    assert "xml" in h.get("Content-Type",""),path
    root=ET.fromstring(b)
    locs=[e.text for e in root.findall(".//{*}loc")]
    assert len(locs)>=minimum,(path,len(locs))
    invalid=[x for x in locs if not x or not (x==canonical or x.startswith(canonical+"/")) or "/test-produkcji" in x]
    assert not invalid,(path,"noncanonical or test URL",invalid[:5])
    print("XML entries:",len(locs),flush=True)
    return locs
for path in ["/","/aktualnosci","/atlas","/obserwatorium","/apk"]: page(path)
index=xml("/sitemap.xml",4)
articles=xml("/sitemaps/articles.xml",1)
atlas=xml("/sitemaps/atlas.xml",1)
xml("/sitemaps/pages.xml",1)
xml("/sitemaps/news.xml",0)
for loc in [articles[0],atlas[0]]:page(urllib.parse.urlsplit(loc).path)
for old,new in [("/planetarium","/obserwatorium"),("/aplikacja","/apk")]:
    h,b=check(old,308)
    assert urllib.parse.urlsplit(h.get("Location","")).path==new,(old,h.get("Location"))
h,b=check("/api/atlas/sky-catalogue?v=23&page=0")
data=json.loads(b);assert isinstance(data.get("fixed"),list) and len(data["fixed"])>0
assert h.get("Access-Control-Allow-Origin")=="*"
s,h,b=request("/admin");assert s in (302,303,307,308) and "/login" in h.get("Location",""),s
check("/api/auth/cms-check",401)
print("Public smoke passed; authenticated browser, upload, mobile and domain/TLS still require verification.")
