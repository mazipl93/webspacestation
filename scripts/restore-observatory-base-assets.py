#!/usr/bin/env python3
"""Reuse unchanged, integrity-checked compact assets from the pinned ALPHA.23 APK.
No private key, app code, personal data or executable from the APK is copied.
"""
import argparse,hashlib,json,re,zipfile
from pathlib import Path
APK_SHA="88fa9a9f1b7f4de04f2736fac65628fe04d464172af5e2bd41d04ffe4221df90"
PREFIX="assets/public/planetarium/"
def sha(b):return hashlib.sha256(b).hexdigest()
def safe(key):
    return isinstance(key,str) and all(re.fullmatch(r"[A-Za-z0-9._-]+",p) and p not in (".","..") for p in key.split("/"))
def restore(apk,root,receipt):
    if apk.stat().st_size!=40368607 or sha(apk.read_bytes())!=APK_SHA:raise ValueError("Not the pinned original ALPHA.23 APK")
    with zipfile.ZipFile(apk) as z:
        names=z.namelist()
        if len(set(names))!=len(names):raise ValueError("Duplicate APK entry")
        raw=z.read(PREFIX+"release.json")
        manifest=json.loads(raw)
        files=manifest["files"];release=manifest["release"]
        payload={k:v for k,v in manifest.items() if k!="release"}
        encoded=json.dumps(payload,ensure_ascii=False,separators=(",",":")).encode()
        if manifest["schema"]!=1 or release!="v1-"+sha(encoded)[:24] or len(files)>50000:raise ValueError("Original asset manifest invalid")
        total=0;seen=set();verified={}
        for entry in files:
            key=entry["key"];size=entry["bytes"];digest=entry["sha256"]
            if not safe(key) or key in seen or not isinstance(size,int) or not 0<size<=25000000 or not re.fullmatch(r"[a-f0-9]{64}",digest):raise ValueError("Invalid asset entry")
            seen.add(key);info=z.getinfo(PREFIX+key)
            if info.file_size!=size:raise ValueError("Original asset size mismatch "+key)
            data=z.read(info)
            if sha(data)!=digest:raise ValueError("Original asset digest mismatch "+key)
            total+=size
            # Reuse immutable visual assets only. New catalogue, licence text,
            # source code, native binaries and application preferences stay untouched.
            if not key.startswith(("optical/","sky/","textures/")) or key=="optical/library.json":continue
            dest=root/key
            if dest.exists():
                if dest.read_bytes()!=data:
                    print("Kept newer checkout asset:",key)
                    continue
            else:
                dest.parent.mkdir(parents=True,exist_ok=True)
                dest.write_bytes(data)
            verified[key]=digest
        if total!=manifest["totalBytes"]:raise ValueError("Original total mismatch")
    if "sky/nasa-band-6k.webp" not in verified:raise ValueError("Verified compact Milky Way band unavailable")
    receipt.parent.mkdir(parents=True,exist_ok=True)
    receipt.write_text(json.dumps({"apkSha256":APK_SHA,"originalRelease":release,"files":verified},indent=2)+"\n")
    print("Verified original",release,len(files),"files;",len(verified),"unchanged visual assets restored")
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("apk",type=Path);p.add_argument("root",type=Path);p.add_argument("receipt",type=Path)
    a=p.parse_args();restore(a.apk,a.root,a.receipt)
