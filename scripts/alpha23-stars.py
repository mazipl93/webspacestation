"""Generate named targets from the same HYG v41 release as the renderer. CC BY-SA 4.0."""
import csv,json,re,hashlib,sys,pathlib,math
P=pathlib.Path
raw=P(sys.argv[1]).read_bytes()
assert hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()=="ba2dec4eb0f6768914c7fc1051258100214ddf84"
con=dict(re.findall(r'"id":"([^"]+)","name":"([^"]+)"',P('lib/planetarium/constellations.ts').read_text()))
old=json.loads(re.sub(r"//[^\n]*","",P("lib/planetarium/named-stars.ts").read_text().split("NamedStar[]=")[1].split("...extras,")[0].split("];")[0]).strip().rstrip(",")+"]")
new=[]
for s in csv.DictReader(raw.decode().splitlines()):
 if not s['proper'] or not s['mag'] or float(s['mag'])>12 or not s['con']:continue
 ra,dec,mag=float(s['ra'])*15,float(s['dec']),float(s['mag'])
 if any(math.hypot((ra-o['ra'])*math.cos(math.radians(dec)),dec-o['dec'])<.025 and abs(o['mag']-mag)<.15 for o in old):continue
 name={'71683':'Alfa Centauri A','71681':'Alfa Centauri B','70890':'Proxima Centauri'}.get(s['hip'],s['proper'])
 alias=' '.join(filter(None,[s['proper'],s['bf'],s['gl'],('HIP '+s['hip']) if s['hip'] else '',('HD '+s['hd']) if s['hd'] else '',{'71683':'Alpha Centauri A α Centauri A','71681':'Alpha Centauri B α Centauri B','70890':'Alfa Centauri C Alpha Centauri C Proksyma'}.get(s['hip'])]))
 item=dict(id='hyg-'+s['id'],name=name,alias=alias,ra=round(ra,6),dec=dec,mag=mag,con=con.get(s['con'],s['con']),spectrum=s['spect'])
 if 0<float(s['dist'] or 0)<100000:item['pc']=float(s['dist'])
 new.append(item)
print(len(old),len(new),[o['name'] for o in new if 'Centauri' in o['name']])
P('data/planetarium/hyg-names.json').write_text(json.dumps(sorted(new,key=lambda o:o['mag']),ensure_ascii=False,indent=1)+'\n')
