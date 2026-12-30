# schlauch.py: Verlauf und Querschnitt der beiden Schläuche am DeLorean aus dem Original (punkte.bin aus conv.mjs mit PUNKTE=1), Ergebnis schlauch.json: je Ring Mitte, halbe Breite, halbe Dicke
import numpy as np, json, os
D=os.path.dirname(os.path.abspath(__file__)); P=np.fromfile(D+'/punkte.bin',np.float32).reshape(-1,3); rng=np.random.default_rng(1); out=[]
W0=np.array([(.64,.33,1.985),(.80,.335,1.945),(.86,.38,1.89),(.85,.57,1.74),(.83,.77,1.575),(.81,.81,1.42),(.81,.82,1.2),(.81,.82,.95),(.80,.86,.80),(.78,.98,.745),(.70,1.12,.735),(.60,1.21,.735),(.42,1.225,.735),(.20,1.23,.735)])
def fein(W,ds=.02):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(W,axis=0),axis=1))]; t=np.arange(0,s[-1],ds); return np.stack([np.interp(t,s,W[:,k]) for k in range(3)],1)
for g in (1,-1):
    Q=P*[g,1,1]; Q=Q[Q[:,0]>.15]; Q=Q[rng.permutation(len(Q))[:260000]]; W=fein(W0)
    for it,R in enumerate((.10,.075,.065,.065)):
        d=np.full(len(Q),9.); n=np.zeros(len(Q),int)
        for i,c in enumerate(W):
            e=np.linalg.norm(Q-c,axis=1); m=e<d; d[m]=e[m]; n[m]=i
        ok=d<R; C=W.copy()
        for i in range(len(W)):
            q=Q[ok&(abs(n-i)<=1)]
            if len(q)>25: C[i]=(np.percentile(q,4,axis=0)+np.percentile(q,96,axis=0))/2
        k=np.array([1,2,3,2,1])/9; E=np.vstack([C[:1]]*2+[C]+[C[-1:]]*2); W=fein(np.stack([np.convolve(E[:,a],k,'valid') for a in range(3)],1),.024)
    T=np.gradient(W,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; ringe=[]; d=np.full(len(Q),9.); n=np.zeros(len(Q),int)
    for i,c in enumerate(W):
        e=np.linalg.norm(Q-c,axis=1); m=e<d; d[m]=e[m]; n[m]=i
    A=[];B=[];N=[]
    for i,c in enumerate(W):
        q=Q[(d<.065)&(abs(n-i)<=2)]-c; q=q-np.outer(q@T[i],T[i]); w,v=np.linalg.eigh(np.cov(q.T)); b=v[:,2]; b=b-T[i]*(b@T[i]); b/=np.linalg.norm(b); a=np.cross(T[i],b); 
        if N and b@N[-1]<0: b=-b; a=-a
        N.append(b); A.append(np.percentile(abs(q@b),96)); B.append(np.percentile(abs(q@a),96))
    sm=lambda x:np.convolve(np.r_[[x[0]]*3,x,[x[-1]]*3],np.ones(7)/7,'valid'); A=sm(np.array(A));B=sm(np.array(B)); N=np.stack([sm(np.array(N)[:,k]) for k in range(3)],1); print(g,len(W),'Ringe, halbe Breite',A.min().round(3),A.max().round(3),'Dicke',B.min().round(3),B.max().round(3),'Enden',W[0].round(2),W[-1].round(2))
    for i,c in enumerate(W):
        b=N[i]-T[i]*(N[i]@T[i]); b/=np.linalg.norm(b); a=np.cross(T[i],b); f=np.array([g,1,1]); ringe.append([(c*f).round(4).tolist(),(b*A[i]*f).round(4).tolist(),(a*B[i]*f).round(4).tolist()])
    out.append(ringe)
json.dump(out,open(D+'/schlauch.json','w'))
