# Dritter Schritt: Höhen auf 72 % und Strassen mit grossem Höhenunterschied auseinander rücken, damit dazwischen ein Hang Platz hat (höchstens etwa 40 Grad). Kurven behalten ihre Form
import numpy as np, sys
q=np.cumsum(np.array([[int(v) for v in p.split(',')] for p in open('akina.txt').read().split(';')]),0)/10.
X=q[:,:2].copy(); y=q[:,2]*.72; n=len(X); E=np.diff(X,axis=0); idx=np.arange(n); far=np.abs(idx[:,None]-idx[None])>16; need=27+np.abs(y[:,None]-y[None])*1.18
def worst(X): G=X[:,None]-X[None]; d=np.hypot(G[...,0],G[...,1]); m=np.where(far,need-d,-1e9); return m.max(),(m>1).sum()//2
print('vorher fehlen',worst(X)); V=np.zeros_like(X)
for it in range(2600):
    G=X[:,None]-X[None]; d=np.hypot(G[...,0],G[...,1])+1e-6; lack=np.where(far,need-d,0); lack[lack<0]=0
    F=((lack/d)[...,None]*G).sum(1)/np.maximum(1,(lack>0).sum(1))[:,None]
    # Schub weich über die Strecke verteilen, damit ganze Schlaufen wandern statt sich zu verbiegen
    k=np.hanning(61); k/=k.sum(); F=np.stack([np.convolve(np.pad(F[:,c],30,'edge'),k,'valid') for c in(0,1)],1); X=X+F*.35
    for _ in range(10): # Form halten: Kanten in Länge und Richtung zurück
        D=np.diff(X,axis=0)-E; X[:-1]+=D*.25; X[1:]-=D*.25
        # Richtung darf sich langsam drehen: Zielkanten folgen ein wenig, aber mit alter Länge
    if it%10==0:
        D=np.diff(X,axis=0); k2=np.hanning(41); k2/=k2.sum(); R=np.arctan2(D[:,1],D[:,0])-np.arctan2(E[:,1],E[:,0]); R=np.arctan2(np.sin(R),np.cos(R)); R=np.convolve(np.pad(R,20,'edge'),k2,'valid')*.5; c,s=np.cos(R),np.sin(R); E=np.stack([E[:,0]*c-E[:,1]*s,E[:,0]*s+E[:,1]*c],1)
    if it%200==0:
        w=worst(X); print(it,w,flush=True)
        if w[0]<4: break
D=np.diff(X,axis=0); a=np.unwrap(np.arctan2(D[:,0],-D[:,1])); L=np.hypot(D[:,0],D[:,1]); kk=np.diff(a)/((L[1:]+L[:-1])/2); print('Schritt',L.min(),L.max(),'min R',1/np.abs(kk).max(),'Länge',L.sum(),'Höhe',y[0]-y[-1],'Gefälle',(np.diff(y)/L).min())
Z=np.c_[X,y]; Z-=Z[0]; i=np.round(Z*10).astype(int); open('akina_neu.txt','w').write(';'.join(','.join(str(v) for v in r) for r in np.diff(i,axis=0,prepend=0)))
from PIL import Image, ImageDraw
im=Image.new('RGB',(1400,1100)); dr=ImageDraw.Draw(im); O=q[:,:2]; o=np.minimum(X.min(0),O.min(0)); s=.82
dr.line([tuple((p-o)*s+10) for p in O],fill=(110,110,110),width=2); dr.line([tuple((p-o)*s+10) for p in X],fill=(255,255,255),width=5); im.save('../n1.png')
