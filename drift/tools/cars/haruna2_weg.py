import json,math,heapq,urllib.request,concurrent.futures as F,os
fe=json.load(open('rdcl.json')); lat0,lon0=36.48,138.885; kx=111320*math.cos(math.radians(lat0)); ky=110950
G={}; key=lambda c:(round(c[0],7),round(c[1],7)); xy=lambda c:((c[0]-lon0)*kx,(c[1]-lat0)*ky)
def kante(a,b):
    if a==b: return
    d=math.dist(xy(a),xy(b)); G.setdefault(a,{})[b]=d; G.setdefault(b,{})[a]=d
for f in fe:
    if f['properties']['rdCtg']!='都道府県道': continue
    g=f['geometry']
    for l in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
        k=[key(c) for c in l]
        for a,b in zip(k,k[1:]): kante(a,b)
# Kachelränder: Enden verbinden, die fast aufeinanderliegen
E=[n for n in G if len(G[n])==1]
for i,a in enumerate(E):
    for b in E[i+1:]:
        if math.dist(xy(a),xy(b))<3: kante(a,b)
near=lambda x,y:min(G,key=lambda n:math.dist(xy(n),(x,y)))
def pfad(a,b):
    D={a:0};V={};Q=[(0,a)]
    while Q:
        d,n=heapq.heappop(Q)
        if n==b: break
        if d>D[n]: continue
        for m,w in G[n].items():
            if d+w<D.get(m,1e18): D[m]=d+w;V[m]=n;heapq.heappush(Q,(d+w,m))
    r=[b]
    while r[-1]!=a: r.append(V[r[-1]])
    return r[::-1]
p=pfad(near(-300,-1060),near(3410,2215)); P=[xy(c) for c in p]; L=[0]
for a,b in zip(P,P[1:]): L.append(L[-1]+math.dist(a,b))
print(len(P),'Punkte',round(L[-1]),'m')
N=int(L[-1]//10)+1; pts=[]; j=0
for i in range(N):
    s=i*10
    while L[j+1]<s: j+=1
    t=(s-L[j])/(L[j+1]-L[j]); pts.append(tuple(P[j][k]+(P[j+1][k]-P[j][k])*t for k in (0,1)))
def h(q):
    lon,lat=q[0]/kx+lon0,q[1]/ky+lat0; u=f'https://cyberjapandata2.gsi.go.jp/general/dem/scripts/getelevation.php?lon={lon:.7f}&lat={lat:.7f}&outtype=JSON'
    for _ in range(3):
        try: r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ref-lookup/1.0'}),timeout=15)); return r['elevation'],r['hsrc'][:2]
        except Exception: pass
    return None,None
alt=json.load(open('hoehe.json')) if os.path.exists('hoehe.json') else {}
offen=[i for i in range(N) if str(i) not in alt]
with F.ThreadPoolExecutor(6) as ex:
    for i,r in zip(offen,ex.map(lambda i:h(pts[i]),offen)): 
        if r[0] not in (None,'-----'): alt[str(i)]=r[0]
json.dump(alt,open('hoehe.json','w')); json.dump({'fein':P,'pts':pts},open('weg.json','w')); print(N,'Höhen',len(alt))
H=[alt.get(str(i)) for i in range(N)]
for i in range(0,N,25): print(i*10,'m:',H[i],end=' | ')
print('\nEnde',H[-1],'Hoch',max(x for x in H if x is not None))
