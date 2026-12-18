#!/usr/bin/env python3
"""Index source-provided Latin-script city aliases without duplicating coordinates."""
import collections
import json
import pathlib
import re
import sys
import zipfile
import runpy
shared=runpy.run_path(str(pathlib.Path(__file__).with_name("prepare-observer-cities.py")))
normalize,bucket,digest,encode,clean_name=(shared[x] for x in ("normalize","bucket","digest","encode","clean_name"))

def build(archive, root):
    manifest=json.loads((root/"manifest.json").read_text(encoding="utf-8"))
    if digest(archive.read_bytes())!=manifest["sourceSha256"]:
        raise ValueError("GeoNames archive changed; regenerate a complete matching snapshot")
    groups=collections.defaultdict(list)
    count=0
    with zipfile.ZipFile(archive) as z, z.open("cities1000.txt") as f:
        for raw in f:
            p=raw.decode("utf-8").rstrip("\r\n").split("\t")
            identifier,name,ascii_name=p[:3]
            if p[6]!="P" or not identifier.isdigit():
                continue
            primary={normalize(name),normalize(ascii_name)}
            seen=set()
            for alias in p[3].split(","):
                if not clean_name(alias,80) or (len(alias)<=4 and alias.isupper()):
                    continue
                q=normalize(alias)
                # Source names and source ASCII transliterations are indexed separately.
                # This secondary index focuses on Latin spelling variants (including Polish/English).
                if q in primary or q in seen or not re.fullmatch(r"[a-z0-9][a-z0-9 .'-]{1,79}",q) or not any(c.isalpha() for c in q):
                    continue
                seen.add(q)
                groups[bucket(q)].append([alias,int(identifier),bucket(name)+".json",int(p[14] or 0)])
                count+=1
    target=root/"aliases"
    if target.exists() and any(target.iterdir()):
        raise ValueError("Generate a separate immutable alias snapshot")
    target.mkdir(parents=True,exist_ok=True)
    shards=[]
    for key,rows in sorted(groups.items()):
        rows.sort(key=lambda r:(normalize(r[0]),r[1]))
        data=encode(rows)
        if len(data)>2000000:
            raise ValueError("Alias shard too large: "+key)
        filename=key+".json"
        (target/filename).write_bytes(data)
        shards.append({"key":filename,"count":len(rows),"bytes":len(data),"sha256":digest(data)})
    total=sum(x["bytes"] for x in shards)
    if count<10000 or total>30000000:
        raise ValueError(f"Alias index outside resource budget: {count} aliases, {total} bytes")
    (target/"manifest.json").write_bytes(encode({"schema":1,"sourceSha256":manifest["sourceSha256"],"count":count,"bytes":total,"shards":shards}))
    print(f"Generated {count} source-provided aliases, {len(shards)} shards, {total} bytes")

if __name__=="__main__":
    build(pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]))
