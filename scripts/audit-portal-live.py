"""Read-only live portal checks; no credentials, no writes, no app changes."""
import urllib.request, urllib.error, urllib.parse, xml.etree.ElementTree as ET, sys
from html.parser import HTMLParser
BASE="https://webspacestation.pl"
TECH="https://webspacestation.dawidm948.workers.dev"
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
class Metadata(HTMLParser):
    def __init__(self):
        super().__init__();self.canon=[];self.robots=[];self.assets=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="link" and "canonical" in a.get("rel","").lower().split(): self.canon.append(a.get("href"))
        if tag=="meta" and a.get("name","").lower() in ("robots","googlebot"): self.robots.append(a.get("content",""))
        u=a.get("src","") if tag=="script" else a.get("href","") if tag=="link" else ""
        if u.startswith("/_next/static/") and (u.endswith(".js") or u.endswith(".css")):self.assets.append(u)
failures=[]
def test(name, fn):
    try:fn();print("PASS",name,flush=True)
    except Exception as e:failures.append(name);print("FAIL",name,repr(e),flush=True)
def fetch(url):
    q=urllib.request.Request(url,headers={"User-Agent":"WSS-production-audit/1.0"})
    try:
        with opener.open(q,timeout=18) as r:return r.status,r.headers,r.read(8*1024*1024)
    except urllib.error.HTTPError as e:return e.code,e.headers,e.read(8192)
def page(path,index=True,base=BASE):
    s,h,b=fetch(base+path)
    print("HTTP",s,"server",h.get("Server"),"robots",h.get("X-Robots-Tag"),flush=True)
    assert s==200,(path,s)
    assert "text/html" in h.get("Content-Type","")
    p=Metadata();p.feed(b.decode("utf-8","replace"))
    print("canonical",p.canon,"meta robots",p.robots,flush=True)
    if index:
        assert not any("noindex" in x.lower() for x in [h.get("X-Robots-Tag",""),*p.robots]),"unexpected noindex"
        expected=(BASE+path).rstrip("/")
        assert len(p.canon)==1 and (p.canon[0] or "").rstrip("/")==expected,("canonical",p.canon,expected)
    else:
        assert any("noindex" in x.lower() for x in [h.get("X-Robots-Tag",""),*p.robots]),"missing noindex"
    return p
def redirect(src,dest):
    s,h,_=fetch(src)
    actual=urllib.parse.urljoin(src,h.get("Location",""))
    assert s in (301,308) and actual==dest,(s,actual,dest)
def robots():
    s,h,b=fetch(BASE+"/robots.txt")
    assert s==200 and "text/plain" in h.get("Content-Type","")
    body=b.decode()
    assert "Sitemap: "+BASE+"/sitemap.xml" in body,body[:500]
    assert not any(x.strip().lower()=="disallow: /" for x in body.splitlines())
def sitemap(path,minimum=1):
    s,h,b=fetch(BASE+path);assert s==200,(path,s)
    root=ET.fromstring(b)
    locs=[e.text for e in root.findall(".//{*}loc")]
    assert len(locs)>=minimum,(path,len(locs))
    assert len(set(locs))==len(locs),"duplicate URLs"
    invalid=[x for x in locs if not x or not (x==BASE or x.startswith(BASE+"/")) or "/test-produkcji" in x]
    assert not invalid,("invalid URLs",invalid[:10])
    print(path,len(locs),"URLs",flush=True)
    return locs
def sitemaps():
    a=sitemap("/sitemap.xml",4)
    expected={BASE+"/sitemaps/"+x+".xml" for x in ("articles","atlas","pages","news")}
    assert set(a)==expected,a
def sample(path):
    a=sitemap(path)
    page(urllib.parse.urlsplit(a[0]).path)
def assets():
    p=page("/")
    for ext in (".js",".css"):
        u=next((x for x in p.assets if x.endswith(ext)),None);assert u,ext
        s,h,b=fetch(BASE+u);assert s==200 and b,(u,s)
        assert "text/html" not in h.get("Content-Type",""),u
        print(u,h.get("Cache-Control"),flush=True)
def admin():
    s,h,_=fetch(BASE+"/admin")
    assert s in (302,303,307,308) and "/login" in h.get("Location",""),(s,h.get("Location"))
for path in ("/","/aktualnosci","/atlas","/apk"):
    test("public "+path,lambda path=path:page(path))
test("observatory noindex",lambda:page("/obserwatorium",False))
test("technical host noindex",lambda:page("/",False,TECH))
test("robots.txt",robots)
test("sitemap index",sitemaps)
for typ in ("articles","atlas"):
    test("sitemap and sample "+typ,lambda typ=typ:sample("/sitemaps/"+typ+".xml"))
test("pages sitemap",lambda:sitemap("/sitemaps/pages.xml"))
test("news sitemap",lambda:sitemap("/sitemaps/news.xml",0))
test("www path+query",lambda:redirect("https://www.webspacestation.pl/atlas?audit=1",BASE+"/atlas?audit=1"))
test("HTTP to HTTPS",lambda:redirect("http://webspacestation.pl/atlas?audit=1",BASE+"/atlas?audit=1"))
test("legacy /planetarium",lambda:redirect(BASE+"/planetarium",BASE+"/obserwatorium"))
test("legacy /aplikacja",lambda:redirect(BASE+"/aplikacja",BASE+"/apk"))
test("homepage assets",assets)
test("anonymous admin gate",admin)
print("Failed checks:",failures,flush=True)
sys.exit(bool(failures))
