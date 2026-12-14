#!/usr/bin/env python3
"""Build a versioned offline city catalogue from official GeoNames dumps.

Input files are explicit; no network access occurs in this generator. All
coordinates and time zones are source values, never derived from device data.
"""
import argparse
import collections
import hashlib
import json
import pathlib
import unicodedata
import zipfile
import math
from zoneinfo import available_timezones

SOURCE = "https://download.geonames.org/export/dump/cities1000.zip"
REGIONS = "https://download.geonames.org/export/dump/admin1CodesASCII.txt"
LICENSE = "https://creativecommons.org/licenses/by/4.0/"
ZONES = available_timezones()
SPECIAL = str.maketrans({"ł": "l", "ø": "o", "đ": "d", "ß": "ss", "æ": "ae", "œ": "oe"})

def normalize(value):
    decomposed = unicodedata.normalize("NFKD", value.lower().translate(SPECIAL))
    return " ".join("".join(c for c in decomposed if not unicodedata.category(c).startswith("M")).split())

def bucket(value):
    h = 2166136261
    for ch in normalize(value)[:2]:
        h = ((h ^ ord(ch)) * 16777619) & 0xffffffff
    return f"{h & 255:02x}"

def digest(data):
    return hashlib.sha256(data).hexdigest()

def encode(data):
    return (json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n").encode("utf-8")

def clean_name(value, maximum=180):
    return bool(value) and len(value)<=maximum and all(c.isprintable() for c in value) and any(c.isalpha() for c in value)

def build(archive, regions, target):
    region_bytes = regions.read_bytes()
    admin = {}
    for line in region_bytes.decode("utf-8").splitlines():
        p = line.split("\t")
        if len(p)>=2 and clean_name(p[1]):
            admin[p[0]]=p[1]
    if len(admin)<1000:
        raise ValueError("Incomplete GeoNames region data")
    archive_bytes = archive.read_bytes()
    if not 1000000 <= len(archive_bytes) <= 50000000:
        raise ValueError("Unexpected city archive size")
    groups=collections.defaultdict(list)
    countries=collections.Counter()
    ids=set()
    rejected=0
    latest=""
    with zipfile.ZipFile(archive) as z:
        info=z.getinfo("cities1000.txt")
        if not 10000000 <= info.file_size <= 200000000:
            raise ValueError("Unexpected city table size")
        with z.open(info) as rows:
            for raw in rows:
                p=raw.decode("utf-8").rstrip("\r\n").split("\t")
                if len(p)!=19:
                    raise ValueError("Malformed GeoNames row")
                identifier,name,ascii_name=p[:3]
                if not identifier.isdigit() or identifier in ids:
                    raise ValueError("Missing or repeated GeoNames ID")
                lat,lon=float(p[4]),float(p[5])
                country,zone=p[8],p[17]
                if (p[6]!="P" or not math.isfinite(lat) or not math.isfinite(lon) or abs(lat)>90 or abs(lon)>180
                    or len(country)!=2 or not country.isascii() or not country.isalpha() or zone not in ZONES
                    or not clean_name(name)):
                    rejected+=1
                    continue
                ascii_name=ascii_name if clean_name(ascii_name) else name
                region=admin.get(country+"."+p[10],p[10])
                if not clean_name(region):
                    region=""
                population=int(p[14] or 0)
                if population<0:
                    raise ValueError("Invalid population")
                # Index both original and source-provided ASCII names; preserve exact coordinates.
                keys={bucket(name),bucket(ascii_name)}
                row=[int(identifier),name,ascii_name,country,region,lat,lon,zone,population]
                for key in keys:
                    groups[key].append(row)
                ids.add(identifier)
                countries[country]+=1
                latest=max(latest,p[18])
    if len(ids)<100000 or len(countries)<150 or countries["PL"]<1000 or rejected>500:
        raise ValueError(f"Incomplete or invalid city dataset: {len(ids)} cities, {len(countries)} countries, {rejected} rejected")
    if target.exists() and any(target.iterdir()):
        raise ValueError("Target must be empty; generate a new immutable snapshot")
    target.mkdir(parents=True,exist_ok=True)
    shards=[]
    for key,rows in sorted(groups.items()):
        rows.sort(key=lambda r:r[0])
        data=encode(rows)
        if len(data)>2000000:
            raise ValueError(f"Shard exceeds size budget: {key}")
        name=key+".json"
        (target/name).write_bytes(data)
        shards.append({"key":name,"count":len(rows),"bytes":len(data),"sha256":digest(data)})
    total=sum(x["bytes"] for x in shards)
    if total>35000000:
        raise ValueError("City dataset exceeds 35 MB uncompressed budget")
    manifest={"schema":1,"source":SOURCE,"sourceSha256":digest(archive_bytes),
      "regionsSource":REGIONS,"regionsSha256":digest(region_bytes),
      "credit":"GeoNames geographical database (modified: selected fields, search shards)",
      "license":LICENSE,"count":len(ids),"countryCounts":dict(sorted(countries.items())),
      "rejected":rejected,"latestModification":latest,"bytes":total,"shards":shards}
    (target/"manifest.json").write_bytes(encode(manifest))
    (target/"CREDITS.txt").write_text(
        "GeoNames geographical database — https://www.geonames.org/\n"
        "CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/\n"
        "Modified: selected fields, country/region labels and search shards. Source SHA-256: "+manifest["sourceSha256"]+"\n",
        encoding="utf-8")
    print(json.dumps({k:v for k,v in manifest.items() if k not in ("shards","countryCounts")},ensure_ascii=False))
    print("Poland:",countries["PL"],"countries:",len(countries),"shards:",len(shards))

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("archive",type=pathlib.Path)
    p.add_argument("regions",type=pathlib.Path)
    p.add_argument("target",type=pathlib.Path)
    a=p.parse_args()
    build(a.archive,a.regions,a.target)
