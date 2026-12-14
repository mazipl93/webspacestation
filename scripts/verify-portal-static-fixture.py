"""Offline validation of Next static HTML; no network, upload or live DB."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit,unquote
import sys,json
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.canonical=[];self.robots=[];self.description=[];self.h1=0;self.assets=set();self.jsonld=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="h1":self.h1+=1
        if tag=="link" and "canonical" in a.get("rel","").lower().split():self.canonical.append(a.get("href"))
        if tag=="meta" and a.get("name","").lower() in ("robots","googlebot"):self.robots.append(a.get("content",""))
        if tag=="meta" and a.get("name","").lower()=="description":self.description.append(a.get("content",""))
        if tag=="script" and a.get("type")=="application/ld+json":self.jsonld+=1
        for key in ("src","href"):
            v=a.get(key,"")
            if v.startswith("/_next/static/"):self.assets.add(unquote(urlsplit(v).path).lstrip("/"))
def verify(root,path,marker,article=False):
    f=root/(path.lstrip("/")+".html")
    if not f.is_file():f=root/path.lstrip("/")/"index.html"
    raw=f.read_text(encoding="utf-8");p=Page();p.feed(raw)
    assert p.canonical==["https://webspacestation.pl"+path],p.canonical
    assert not any("noindex" in r.lower() for r in p.robots),p.robots
    assert p.h1==1 and p.description and all(p.description), (p.h1,p.description)
    assert marker in raw and "<title>" in raw,marker
    assert p.jsonld>= (2 if article else 1),p.jsonld
    assert p.assets and all((root/a).is_file() for a in p.assets),[a for a in p.assets if not (root/a).is_file()]
    print("STATIC_OK",json.dumps({"path":path,"bytes":f.stat().st_size,"assets":len(p.assets),"jsonld":p.jsonld}))
if __name__=="__main__":
    root=Path(sys.argv[1] if len(sys.argv)>1 else "out")
    verify(root,"/aktualnosci/wss-offline-fixture","WSS_OFFLINE_ARTICLE_BODY",True)
    verify(root,"/atlas/mglawice/wss-offline-fixture","WSS_OFFLINE_ATLAS_BODY")
