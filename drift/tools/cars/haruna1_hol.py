import math,json,urllib.request,concurrent.futures as F,collections
Z=16
def t(lon,lat): n=2**Z; return int((lon+180)/360*n),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
x0,y0=t(138.855,36.505); x1,y1=t(138.945,36.455)
def hol(q):
    x,y=q; u=f'https://cyberjapandata.gsi.go.jp/xyz/experimental_rdcl/{Z}/{x}/{y}.geojson'
    try: return q,json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ref-lookup/1.0'}),timeout=20))
    except Exception as e: return q,None
with F.ThreadPoolExecutor(6) as ex: R=dict(ex.map(hol,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]))
fe=[f for r in R.values() if r for f in r['features']]; print(len(R),sum(r is not None for r in R.values()),len(fe)); json.dump(fe,open('rdcl.json','w'))
print(json.dumps(fe[0],ensure_ascii=False)[:900]); print(collections.Counter((f['properties'].get('rdCtg'),f['properties'].get('rnkWidth')) for f in fe).most_common(20))
