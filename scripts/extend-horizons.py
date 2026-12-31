"""Generate compact JPL Horizons, LT+S ICRF vectors. Serial queries only."""
import urllib.parse as u,subprocess,sys,json,struct
from pathlib import Path
cache=Path(sys.argv[1])
def query(id,step):
 p=dict(format='json',COMMAND=str(id),CENTER='500@399',MAKE_EPHEM='YES',EPHEM_TYPE='VECTORS',START_TIME='2026-12-01',STOP_TIME='2028-01-02',STEP_SIZE=str(step)+' m',VEC_TABLE='2',OUT_UNITS='AU-D',CSV_FORMAT='YES',REF_PLANE='FRAME',VEC_CORR='LT+S',OBJ_DATA='NO')
 url='https://ssd.jpl.nasa.gov/api/horizons.api?format=json&'+u.urlencode({k:"'"+v+"'" for k,v in p.items() if k!='format'},quote_via=u.quote)
 subprocess.run(['curl','-fsSL','--retry','3','--max-time','120',url,'-o',str(cache/('j%d.json'%id))],check=True)
out=bytearray()
for i in [401,402,*range(601,607),608,*range(701,706),801,901]:
 step={401:20,402:60,601:45,602:60,603:60,705:60}.get(i,90)
 file=cache/('j%d.json'%i)
 if not file.exists():query(i,step)
 raw=json.loads(file.read_text())['result']
 assert f'({i})' in raw.split('Center body')[0] and 'Earth (399)' in raw and 'LT+S CORRECTED' in raw and 'ICRF' in raw and 'AU-D' in raw
 rows=raw.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()
 assert len(rows)==397*1440//step+1
 out.extend(struct.pack('<2d',step,len(rows)))
 for n,row in enumerate(rows):
  values=row.split(',')
  assert abs(float(values[0])-(2461375.5+step*n/1440))<1e-8
  out.extend(struct.pack('<6d',*map(float,values[2:8])))
Path('public/observatory-moons/2026-27.bin').write_bytes(out)
