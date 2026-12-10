"""Create local ICRS mesh from publisher AVM or independently solved FITS WCS.
Run in project root. Optional --solve requires solve-field and local indexes.
No astronomical photo is uploaded to an external solving service.
"""
import argparse, hashlib, json, pathlib, subprocess, tempfile, urllib.request
import numpy as np
from astropy.wcs import WCS
from astropy.io import fits
from astropy.wcs.utils import pixel_to_skycoord
from astropy.coordinates import SkyCoord
import astropy.units as units
from pyavm import AVM
from PIL import Image

def calibrate(field,source,out,solve):
    with Image.open(source) as image:
        nx,ny=image.size
    method="avm"
    if solve:
        with tempfile.TemporaryDirectory() as work:
            wcsfile=str(pathlib.Path(work)/"plate.wcs")
            width=float(field["width"])
            subprocess.run(["solve-field","--overwrite","--no-plots","--dir",work,
                "--wcs",wcsfile,"--ra",str(field["ra"]),"--dec",str(field["dec"]),
                "--radius","2","--scale-units","degwidth","--scale-low",str(width*.6),
                "--scale-high",str(width*1.5),"--cpulimit","90",str(source.resolve())],
                check=True,timeout=150)
            if not pathlib.Path(wcsfile).is_file():
                raise ValueError("No solved WCS; check local index files")
            wcs=WCS(fits.getheader(wcsfile)).celestial
        rx,ry=nx,ny
        method="plate-solved"
    else:
        avm=AVM.from_image(str(source))
        dims=avm.Spatial.ReferenceDimension
        if dims is None or len(dims)!=2 or min(dims)<=0:
            raise ValueError("Missing AVM reference dimensions")
        rx,ry=map(float,dims)
        if abs((rx/ry)/(nx/ny)-1)>.02:
            raise ValueError("AVM reference aspect ratio differs from source image")
        if avm.Spatial.ReferencePixel is None or avm.Spatial.ReferenceValue is None:
            raise ValueError("Missing AVM reference pixel/value")
        if avm.Spatial.CDMatrix is None and (avm.Spatial.Scale is None or avm.Spatial.Rotation is None):
            raise ValueError("Incomplete AVM spatial transform")
        wcs=avm.to_wcs(use_full_header=False).celestial
    steps=12
    t=np.linspace(0,1,steps+1)
    x,y=np.meshgrid(t*rx-.5,t*ry-.5)
    sky=pixel_to_skycoord(x,y,wcs,origin=0,mode="all").icrs
    lon,lat=sky.ra.deg,sky.dec.deg
    if not np.all(np.isfinite(lon)) or not np.all(np.isfinite(lat)):
        raise ValueError("Invalid WCS mesh")
    center=SkyCoord(field["ra"]*units.deg,field["dec"]*units.deg,frame="icrs")
    offset=center.separation(sky[steps//2,steps//2]).deg
    if offset>max(field["width"],field["height"])*.65:
        raise ValueError("WCS centre inconsistent with publisher pointing")
    span=sky[steps//2,0].separation(sky[steps//2,-1]).deg
    vertical=sky[0,steps//2].separation(sky[-1,steps//2]).deg
    if not .65 < span/field["width"] < 1.35 or not .65 < vertical/field["height"] < 1.35:
        raise ValueError("WCS angular size inconsistent with published field")
    directions=np.stack([np.cos(np.deg2rad(lat))*np.cos(np.deg2rad(lon)),
        np.cos(np.deg2rad(lat))*np.sin(np.deg2rad(lon)),np.sin(np.deg2rad(lat))],axis=-1)
    result={"asset":field["asset"],"method":method,"steps":steps,
        "directions":directions.reshape(-1,3).round(12).tolist(),
        "sha256":hashlib.sha256(source.read_bytes()).hexdigest(),
        "centerOffsetArcmin":round(float(offset)*60,5),
        "widthArcmin":round(float(span)*60,5),"heightArcmin":round(float(vertical)*60,5)}
    temp=out.with_suffix(".tmp")
    temp.write_text(json.dumps(result,separators=(",",":")),encoding="utf-8")
    temp.replace(out)
    print("[WSS WCS]",field["id"],method,"centre difference",result["centerOffsetArcmin"],"arcmin")
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--solve",action="store_true")
    parser.add_argument("--only",nargs="+")
    args=parser.parse_args()
    fields=json.loads(pathlib.Path("data/planetarium/optical-fields.json").read_text())
    cache=pathlib.Path(".next/wss-optical-originals")
    cache.mkdir(parents=True,exist_ok=True)
    total=ok=0
    for field in fields:
        if args.only and field["id"] not in args.only: continue
        total+=1
        dest=pathlib.Path("public/planetarium/optical")/field["id"]
        try:
            receipt=json.loads((dest/"source.json").read_text())
            if receipt["asset"]!=field["asset"] or receipt["download"]!=field["download"]:
                raise ValueError("Prepare current WebP assets first")
            source=cache/(field["asset"]+".jpg")
            if not source.exists() or hashlib.sha256(source.read_bytes()).hexdigest()!=receipt["sha256"]:
                with urllib.request.urlopen(field["download"],timeout=90) as response:
                    data=response.read(25000001)
                if len(data)>25000000 or hashlib.sha256(data).hexdigest()!=receipt["sha256"]:
                    raise ValueError("Source differs from generated textures")
                source.write_bytes(data)
            calibrate(field,source,dest/"wcs.json",args.solve)
            ok+=1
        except Exception as error:
            print("[WSS WCS]",field["id"],"NOT calibrated:",error)
    print("[WSS WCS]",ok,"/",total,"calibrated from requested method")
    if ok!=total: raise SystemExit(1)
if __name__=="__main__":
    main()
