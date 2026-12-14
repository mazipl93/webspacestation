"""Local-only release manifest prototype. No runtime or CMS integration."""
import hashlib,json,os,re,shutil,tempfile
from pathlib import Path
ROUTE=re.compile(r"/(?:aktualnosci/[a-z0-9]+(?:-[a-z0-9]+)*|atlas/[a-z0-9]+(?:-[a-z0-9]+)*/[a-z0-9]+(?:-[a-z0-9]+)*)\Z")
VERSION=re.compile(r"[a-z0-9-]{1,48}\Z")
def digest(b):return hashlib.sha256(b).hexdigest()
def release_manifest(root,version,pages):
    """Build a complete new immutable snapshot; absent routes are removed."""
    if not VERSION.fullmatch(version):raise ValueError("version")
    root=Path(root);root.mkdir(parents=True,exist_ok=True)
    releases=root/"releases";releases.mkdir(exist_ok=True)
    target=releases/version
    if target.exists():raise ValueError("release already exists")
    stage=Path(tempfile.mkdtemp(prefix=".stage-",dir=releases))
    try:
        routes={}
        for path,revision,body in pages:
            if not ROUTE.fullmatch(path) or len(path)>300 or path in routes:raise ValueError("invalid route")
            if not isinstance(revision,str) or not revision or len(revision)>128:raise ValueError("revision")
            if not isinstance(body,bytes) or not body or len(body)>2*1024*1024:raise ValueError("HTML size")
            key=digest(body)+".html"
            (stage/key).write_bytes(body)
            routes[path]={"revision":revision,"file":key,"sha256":digest(body)}
        (stage/"manifest.json").write_text(json.dumps({"version":version,"routes":routes},sort_keys=True),encoding="utf-8")
        stage.rename(target)
    finally:
        if stage.exists():shutil.rmtree(stage)
    return target
def activate(root,version):
    """Atomic pointer replacement, after validating every immutable payload."""
    if not VERSION.fullmatch(version):raise ValueError("version")
    root=Path(root);release=root/"releases"/version
    m=json.loads((release/"manifest.json").read_text())
    if m["version"]!=version:raise ValueError("manifest version")
    for route,row in m["routes"].items():
        if not ROUTE.fullmatch(route) or not re.fullmatch(r"[a-f0-9]{64}\.html",row["file"]):raise ValueError("manifest path")
        if digest((release/row["file"]).read_bytes())!=row["sha256"]:raise ValueError("hash mismatch")
    fd,tmp=tempfile.mkstemp(prefix=".current-",dir=root)
    try:
        with os.fdopen(fd,"w") as f:f.write(version)
        os.replace(tmp,root/"current")
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
def lookup(root,path):
    root=Path(root);version=(root/"current").read_text()
    if not VERSION.fullmatch(version):raise ValueError("pointer")
    r=root/"releases"/version
    m=json.loads((r/"manifest.json").read_text())
    row=m["routes"].get(path)
    if row is None:return None
    if not re.fullmatch(r"[a-f0-9]{64}\.html",row["file"]):raise ValueError("payload path")
    data=(r/row["file"]).read_bytes()
    if digest(data)!=row["sha256"]:raise ValueError("payload corrupted")
    return data
