"""Read ESA/Hubble archive large JPEGs named ngcNUMBER_ASSET.jpg; never fit a frame by eye."""
from pathlib import Path
import math,sys,hashlib,json,re,xml.etree.ElementTree as ET
from PIL import Image
ngc={row['id'].lower().replace(' ',''):row for row in json.load(open('public/planetarium/openngc.json'))}
seen={o['asset'] for o in json.load(open('data/planetarium/optical-fields.json'))}
known=set(json.load(open('data/planetarium/plate-hashes.json')))
rows=[]
for file in sorted(Path(sys.argv[1]).glob('ngc*.jpg')):
 try:
  id,asset=file.stem.split('_',1)
  t=ngc[id]
  if any(row["id"]==id for row in rows) or re.search(r"NGC "+id[3:]+r"\b",Path("lib/planetarium/messier.ts").read_text()):continue
  if id in known or asset in seen or t['type'] not in ['G','GPair','PN','Neb','HII','OCl','GCl','Cl+N','SNR','RfN','EmN']:continue
  b=file.read_bytes()
  im=Image.open(file);im.load()
  if len(b)>25000000 or min(im.size)<600:continue
  tree=ET.fromstring(b[b.index(b'<x:xmpmeta'):b.index(b'</x:xmpmeta>')+12])
  attrs={k.split('}')[-1]:v for e in tree.iter() for k,v in e.attrib.items()}
  def pair(k):return [float(p.text) for p in next(e for e in tree.iter() if e.tag.endswith('}Spatial.'+k)).iter() if p.tag.endswith('}li')]
  if attrs['Spatial.CoordsystemProjection']!='TAN' or attrs['Spatial.CoordinateFrame'] not in ('ICRS','FK5') or attrs['Spatial.Equinox'] not in ('J2000','2000','2000.0') or b'Spatial.CDMatrix' in b:continue
  w,h=pair('ReferenceDimension');x,y=pair('ReferencePixel');ra,dec=pair('ReferenceValue');sx,sy=pair('Scale');rot=float(attrs['Spatial.Rotation'])
  if abs(im.width/im.height*h/w-1)>.02 or not(0<=x<=w and 0<=y<=h and sx<0<sy and abs(sx/sy+1)<.0001):continue
  d,q,l,a=map(math.radians,[t['dec'],dec,t['ra']-ra,rot])
  den=math.sin(q)*math.sin(d)+math.cos(q)*math.cos(d)*math.cos(l)
  if den<=0:continue
  e=math.degrees(math.cos(d)*math.sin(l)/den);n=math.degrees((math.cos(q)*math.sin(d)-math.sin(q)*math.cos(d)*math.cos(l))/den)
  u=(x-.5+(e*math.cos(a)+n*math.sin(a))/sx)/w;v=(y-.5+(n*math.cos(a)-e*math.sin(a))/sy)/h
  if not(.03<u<.97 and .03<v<.97):continue
  plate=dict(asset=asset,credit=attrs['Credit'],sha256=hashlib.sha256(b).hexdigest(),w=w,h=h,x=x,y=y,ra=ra,dec=dec,sx=sx,sy=sy,rot=rot)
  if not 0<len(plate['credit'])<=500:continue
  rows.append(dict(id=id,plate=plate,target={k:t[k] for k in ['ra','dec','size','mag']},kind=t['type']))
  seen.add(asset)
 except Exception as exc:print(file.name,str(exc)[:40])
print(len(rows),[o['id'] for o in rows])
Path('data/planetarium/sky-additions.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
