import json,numpy as np
src=open('/tmp/claude-0/s/727900583415/scratchpad/conv/rand.py').read().split("    E=defaultdict")[0].split("for id,pod in")[0]
exec(src)
for id,pod in (('hachi',(.36,.665,.55,.9,-2.06,-1.71)),('oni',(.4,.71,.46,.72,-1.99,-1.62))):
    j=json.load(open(S+id+'.json'))['body']; P=np.array(j['pos']); I=np.array(j['idx']).reshape(-1,3); C=j['cls']; key={}; W=[key.setdefault(tuple(round(v*2000) for v in p),len(key)) for p in P.tolist()]; f=list(range(len(key)))
    def F(i):
        while f[i]!=i: f[i]=f[f[i]]; i=f[i]
        return i
    for a,b,c in I: f[F(W[a])]=F(W[b]); f[F(W[b])]=F(W[c])
    r=np.array([F(w) for w in W]); q=np.c_[abs(P[:,0]),P[:,1:]]; bad=set()
    for k in set(r.tolist()):
        m=q[r==k]; lo,hi=m.min(0),m.max(0)
        if lo[0]>pod[0]-.01 and hi[0]<pod[1]+.01 and lo[1]>pod[2]-.01 and hi[1]<pod[3]+.01 and lo[2]>pod[4]-.01 and hi[2]<pod[5]+.01: bad.add(k)
    T=P[np.array([t for t in I if r[t[0]] not in bad])]; A,B,D=T[:,0],T[:,1],T[:,2]; col=[C[t[0]] for t in I if r[t[0]] not in bad]
    def h(x,z):
        d=(B[:,2]-D[:,2])*(A[:,0]-D[:,0])+(D[:,0]-B[:,0])*(A[:,2]-D[:,2]); d=np.where(abs(d)<1e-12,1e-12,d); u=((B[:,2]-D[:,2])*(x-D[:,0])+(D[:,0]-B[:,0])*(z-D[:,2]))/d; v=((D[:,2]-A[:,2])*(x-D[:,0])+(A[:,0]-D[:,0])*(z-D[:,2]))/d; ok=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6); y=np.where(ok,u*A[:,1]+v*B[:,1]+(1-u-v)*D[:,1],-9); k=y.argmax(); return y[k],col[k]
    # Deckel: Raster aus der Haube ringsum. Spalten quer, Zeilen von vorn nach hinten; je Punkt [x, y, z]
    x0,x1,xl,xr,zf,zr,top=dict(hachi=(.378,.654,.368,.667,-2.0,-1.76,'ec'),oni=(.404,.686,.394,.712,-2.0,-1.64,'ee'))[id]
    ok=lambda x,z:(lambda e:e[0]>.5 and e[1][2:4]==top)(h(x,z)); R=[]; Zs=np.arange(zf-.03,zr+.03,.002)
    for u in np.linspace(0,1,6):
        x=x0+(x1-x0)*u; mask=[ok(x,z) for z in Zs]; mid=len(Zs)//2+4; a=mid
        while a>0 and not mask[a]: a-=1
        b=mid
        while b<len(Zs)-1 and not mask[b]: b+=1
        R.append((x,Zs[a] if a>0 else None,Zs[b]))
    print(id,[(round(x,3),None if a is None else round(a,3),round(b,3)) for x,a,b in R])
    if id=='hachi': ff=[(-1.983+.028*k/5) for k in range(6)]; R=[(x,ff[k],b) for k,(x,a,b) in enumerate(R)]
    if id=='oni': R[0]=(R[0][0],-1.970,-1.708); R[5]=(R[5][0],-1.872,-1.668)
    side=lambda x,z:next(v for v in (h(x+d,z)[0] for d in (0,.006,-.004,.012,.018,.024,-.01)) if v>.5)
    G=[]
    for v in np.linspace(0,1,7):
        row=[]
        for k,(x,a,b) in enumerate(R):
            u=k/5; f=lambda z:side(xl,z)*(1-u)+side(xr,z)*u; z=a+.004+(b-.004-a-.004)*v; cf=0 if id=='hachi' else h(x,a-.004)[0]-f(a-.004); cr=h(x,b+.004)[0]-f(b+.004); row.append([round(x,3),round(float(f(z)+(1-v)*cf+v*cr),4),round(float(z),4)])
        G.append(row)
    json.dump(G,open(id+'_deckel.json','w')); print('\n'.join(' '.join(f'{p[1]:.3f}/{p[2]:.3f}' for p in r) for r in G))
