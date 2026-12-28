# Mittellinie und Höhe der Strasse aus dem Akina-Modell: günstigster Weg durch die Mitte des Asphalts, dann glatt und in Schritten von 2 m
import json, heapq, math, numpy as np
from PIL import Image, ImageDraw
J=json.load(open('ak.json')); R=3; X0,Z0=40,-660; W,H=820*R,760*R
im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); ys=[]
for T in J[:3]:
    for t in T:
        c=[int(v) for v in t['c'].split(',')]
        if max(c)>8: continue
        d.polygon([((p[0]-X0)*R,(p[2]-Z0)*R) for p in t['p']],fill=255); ys+=t['p']
m=np.asarray(im)>0
from collections import deque
# Abstand zum Rand (Chamfer)
D=np.where(m,1e6,0).astype(float)
for s in (1,-1):
    A=D[::s,::s]
    for y in range(1,H):
        r=np.minimum(A[y],np.minimum(A[y-1]+1,np.minimum(np.r_[1e6,A[y-1][:-1]]+1.414,np.r_[A[y-1][1:],1e6]+1.414)))
        r=np.minimum.accumulate(r-np.arange(W))+np.arange(W); A[y]=r
D=np.minimum(D,2.3*R)
def find(px): return int(px[0]/2*R+(60-X0)*R),int(px[1]/2*R+(-640-Z0)*R)
S,E=find((834,60)),find((52,890)); print('Start',m[S[1],S[0]],'Ende',m[E[1],E[0]])
cost=np.where(m,1+18*((2.3*R-D)/(2.3*R))**2,6000.); dist=np.full((H,W),1e18); prev=np.full((H,W),-1,int); q=[(0,S[1]*W+S[0])]; dist[S[1],S[0]]=0
while q:
    c,i=heapq.heappop(q); y,x=divmod(i,W)
    if (x,y)==E: break
    if c>dist[y,x]: continue
    for dy in(-1,0,1):
        for dx in(-1,0,1):
            a,b=y+dy,x+dx
            if (dx or dy) and 0<=a<H and 0<=b<W:
                n=c+cost[a,b]*math.hypot(dx,dy)
                if n<dist[a,b]: dist[a,b]=n; prev[a,b]=i; heapq.heappush(q,(n,a*W+b))
P=[]; i=E[1]*W+E[0]
while i>=0: y,x=divmod(i,W); P.append((x/R+X0,y/R+Z0)); i=prev[y,x]
P=np.array(P[::-1]); ys=np.array(ys)
def resample(P,st): s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; q=np.arange(0,s[-1],st); return np.stack([np.interp(q,s,P[:,k]) for k in range(P.shape[1])],1)
def smooth(a,sig): r=int(sig*3); k=np.exp(-.5*(np.arange(-r,r+1)/sig)**2); k/=k.sum(); return np.convolve(np.r_[np.full(r,a[0]),a,np.full(r,a[-1])],k,'valid')
P=resample(P,1.); P=np.stack([smooth(P[:,0],3.),smooth(P[:,1],3.)],1); P=resample(P,1.)
h=np.array([ys[np.argsort((ys[:,0]-x)**2+(ys[:,2]-z)**2)[:4],1].mean() for x,z in P])
print('Länge',len(P),'Höhe Anfang/Ende',h[0],h[-1],h.min(),h.max())
np.save('akline.npy',np.c_[P,h])
