import urllib.request,urllib.error,time,re,json
hosts=["https://webspacestation.pl","https://webspacestation.dawidm948.workers.dev"]
paths=["/atlas/galaktyki/m31","/atlas/gwiazdy/slonce","/atlas/planety/wenus","/aktualnosci/artemis-3-misja-nasa-ksiezyc-zaloga","/aktualnosci/nasa-zatopi-iss-point-nemo-kosmiczne-wysypisko-ocean-spokojny","/atlas/egzoplanety/51-pegasi-b"]
for host in hosts:
 for p in paths:
  t=time.monotonic()
  try:
   with urllib.request.urlopen(urllib.request.Request(host+p,headers={"User-Agent":"WSS-single-probe/1.0"}),timeout=15) as r:
    print("PROBE",host+p,r.status,round(time.monotonic()-t,2),r.headers.get("CF-Ray"),flush=True)
  except urllib.error.HTTPError as e:
   b=e.read(16384).decode("utf-8","replace")
   title=re.search(r"<title[^>]*>(.*?)</title>",b,re.S|re.I)
   message=re.sub(r"<[^>]*>"," ",b[:5000])
   message=re.sub(r"\s+"," ",message).strip()
   print("PROBE",host+p,e.code,round(time.monotonic()-t,2),json.dumps({k:e.headers.get(k) for k in ["Server","CF-Ray","Retry-After","CF-Cache-Status","Content-Type","X-OpenNext"]}),"title",title.group(1) if title else "", "body",message[:650],flush=True)
  except Exception as e: print("PROBE",host+p,repr(e),flush=True)
  time.sleep(1.0)
