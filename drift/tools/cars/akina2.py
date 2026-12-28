# Linie verfeinern: überall in die Mitte des Asphalts rücken, glätten, auf 1.5-fache Grösse und 2-m-Schritte bringen
import numpy as np, json, math
exec(open('akina.py').read().split("# Abstand zum Rand")[0])
L=np.load('akline.npy'); P=L[:,:2].copy()
ys=np.array(ys)
def smooth(a,sig): r=int(sig*3); k=np.exp(-.5*(np.arange(-r,r+1)/sig)**2); k/=k.sum(); return np.convolve(np.r_[2*a[0]-a[r:0:-1],a,2*a[-1]-a[-2:-r-2:-1]],k,'valid')
def resample(P,st): s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; q=np.arange(0,s[-1],st); return np.stack([np.interp(q,s,P[:,k]) for k in range(P.shape[1])],1)
P=np.stack([smooth(P[:,k],3) for k in(0,1)],1)
for it in range(4):
    P=resample(P,1.); T=np.gradient(smooth(P[:,0],2)),np.gradient(smooth(P[:,1],2)); l=np.hypot(*T); nx,nz=-T[1]/l,T[0]/l; off=np.full(len(P),np.nan)
    for i,(x,z) in enumerate(P):
        e=[]
        for g in(1,-1):
            t=0
            while t<5:
                a,b=int((x+nx[i]*g*t-X0)*R),int((z+nz[i]*g*t-Z0)*R)
                if not(0<=a<W and 0<=b<H) or not m[b,a]: break
                t+=.15
            e.append(t)
        if 3<e[0]+e[1]<6.6: off[i]=(e[0]-e[1])/2
    ok=~np.isnan(off); off=np.interp(np.arange(len(P)),np.where(ok)[0],off[ok]); off=smooth(off,2); P[:,0]+=nx*off; P[:,1]+=nz*off; P=np.stack([smooth(P[:,k],2.2) for k in(0,1)],1)
P=resample(P,1.); h=np.array([np.median(ys[((ys[:,0]-x)**2+(ys[:,2]-z)**2).argsort()[:6],1]) for x,z in P])
# Ausreisser: Brücken und Nachbarstrassen
from numpy.lib.stride_tricks import sliding_window_view as sw
h=np.median(sw(np.pad(h,20,'edge'),41),1); h=smooth(h,14)
SC=1.5; h=np.maximum.accumulate(h); Q=np.c_[P*SC,h*SC][::-1]; Q=resample(Q,4.); O=Q[:,:2].copy(); X=O.copy(); n=len(X); idx=np.arange(n)
for it in range(700): # enge Bögen weiten, Nachbarstrassen auseinander schieben, sonst am Original bleiben
    d1=np.gradient(X,axis=0); l=np.hypot(*d1.T); a=np.unwrap(np.arctan2(d1[:,0],-d1[:,1])); k=np.gradient(a)/l; w=np.clip((np.abs(k)-1/14.5)*60,0,.5); w=np.convolve(w,[.25,.5,.25],'same'); lap=np.zeros_like(X); lap[2:-2]=(X[:-4]+X[4:]+2*X[1:-3]+2*X[3:-1])/6-X[2:-2]; F=lap*w[:,None]*1.2
    G=X[:,None]-X[None]; dd=np.hypot(G[...,0],G[...,1])+1e-6; near=(np.abs(idx[:,None]-idx[None])>14)&(dd<27); F+=((27-dd)*near/dd)[...,None].__mul__(G).sum(1)*.02
    X+=F+.01*(O-X); X[1:-1]+=.04*(X[:-2]+X[2:]-2*X[1:-1])
print('verschoben max',np.hypot(*(X-O).T).max())
z=smooth(Q[:,2],9); Q=resample(np.c_[X,z],8.); print('Punkte',len(Q))
def cat(Q,m=4): # Catmull-Rom wie im Spiel
    R=[]; 
    for i in range(len(Q)-1):
        a,b,c,d=Q[max(0,i-1)],Q[i],Q[i+1],Q[min(len(Q)-1,i+2)]
        for j in range(m): t=j/m; R.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(R)
C=resample(cat(np.round(Q*10)/10),2.); a=np.unwrap(np.arctan2(np.gradient(C[:,0]),-np.gradient(C[:,1]))); a=smooth(a,1.5); k=np.gradient(a)/2; g=np.gradient(C[:,2])/2
D=[]
for i in range(0,len(C),3): j=np.r_[np.arange(0,max(0,i-28)),np.arange(min(len(C),i+28),len(C))]; D.append(np.hypot(*(C[j,:2]-C[i,:2]).T).min())
D=np.array(D); print('Länge',len(C)*2,'min R',1/np.abs(k).max(),'Meter R<13',2*(np.abs(k)>1/13).sum(),'Gefälle',g.min(),g.max(),'engster Abstand',D.min(),(D<22).sum(),'Drehung',a[-1]-a[0],'Höhe',C[0,2]-C[-1,2])
Q-=Q[0]; json.dump(np.round(Q*10).astype(int).tolist(),open('akina.json','w'))
q=np.round(Q*10).astype(int); s=';'.join(','.join(str(v) for v in r) for r in np.diff(q,axis=0,prepend=0)); print(len(s))
open('akina.txt','w').write(s)
from PIL import Image, ImageDraw
im=Image.new('RGB',(1200,1100)); d=ImageDraw.Draw(im); o=C[:,:2].min(0); d.line([tuple((p-o)*.95+10) for p in C[:,:2]],fill=(255,255,255),width=6)
for i in range(0,len(C),500): d.text(tuple((C[i,:2]-o)*.95+16),str(i*2),fill=(255,220,0))
im.save('../n1.png')
