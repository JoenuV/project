# Der Fuji für den Himmel in «Realistic»: ein Relief mit Rinnen, von der Seite betrachtet. R = Licht von links, G = Schnee, B = Dunst in der Tiefe, Deckung = Berg
import numpy as np,os
from PIL import Image
from scipy import ndimage as nd
N=1500; r=np.random.RandomState(7)
x=np.linspace(-1,1,N); X,Z=np.meshgrid(x,x); R=np.hypot(X,Z); A=np.arctan2(Z,X)
def ringrausch(n,seed):  # Rauschen über Winkel und Radius, im Winkel nahtlos
    q=np.random.RandomState(seed).rand(64,n); q=np.concatenate([q,q[:,:1]],1); wob=nd.map_coordinates(np.random.RandomState(seed+50).rand(26,26),[(Z+1)*12,(X+1)*12],order=3)-.5; u=((A/(2*np.pi)+.5+.012*wob)*n)%n; v=np.clip(R*(3+n/40)+.5*wob+.6,0,62); return nd.map_coordinates(q,[v,u],order=3,mode='nearest')
prof=np.clip(1-R,0,1)**2.3
krater=.875
h=np.minimum(prof,krater+.10*(prof-krater))
grat=0
for n,s,k in ((17,1,.50),(41,2,.30),(97,3,.16),(210,4,.08)): grat=grat+k*np.clip(1-np.abs(2*ringrausch(n,s)-1),0,1)**1.6
amp=np.clip(R*5,0,1)*np.clip((1-R)*1.5,0,1)
frei=sum(k*nd.zoom(np.random.RandomState(20+i).rand(m,m),N/m,order=3)[:N,:N] for i,(m,k) in enumerate(((9,.5),(23,.28),(60,.14),(150,.08))))
h=h+.060*amp*(grat-.5)*np.clip(h*3+.25,0,1)+.035*(frei-.5)*np.clip(1.1-R,0,1)*np.clip(R*4,0,1)
h=h+.012*(ringrausch(9,9)-.5)*(R<.12)
hs=1.0
gx=np.gradient(h*hs*.80,x,axis=1); gz=np.gradient(h*hs*.80,x,axis=0); L=np.sqrt(gx**2+gz**2+1); n=np.stack([-gx/L,1/L,-gz/L]); l=np.array([-.62,.50,.60]); l/=np.linalg.norm(l); li=np.clip((n*l[:,None,None]).sum(0),0,1)
# Schnee: hoch oben überall, weiter unten nur in den Rinnen
g2=(grat-nd.gaussian_filter(grat,14)); sn=np.clip((h-.36+.22*(frei-.5)-g2*.50)/.09,0,1)*np.clip(.80+.4*(n[1]-.6)-1.1*np.clip(g2,0,1)*(h<.62),0,1)
W,H=1024,256; T=np.zeros((H,W,4)); top=.93
sx=np.clip(((np.arange(W)+.5)/W*N).astype(int),0,N-1)
hor=np.full(W,H-1.)
im=np.zeros((H,W,3)); al=np.zeros((H,W))
for zi in range(N-1,N//2-120,-1):  # von vorne nach hinten, nur was über dem bisherigen Rand liegt
    y=(H-1)*(1-np.clip(h[zi,sx],0,None)/top); a=np.floor(y).astype(int); b=np.floor(hor).astype(int)
    for c in np.nonzero(a<b)[0]: im[max(0,a[c]):b[c],c]=(li[zi,sx[c]],sn[zi,sx[c]],0); al[max(0,a[c]):b[c],c]=1
    hor=np.minimum(hor,y)
im=nd.gaussian_filter(im,(.7,.7,0)); al=nd.gaussian_filter(al,.6); im[...,2]=np.linspace(0,1,H)[:,None]
Image.fromarray((np.dstack([im,al]).clip(0,1)*255+.5).astype('uint8')).save('fuji.webp',quality=82,method=6,exact=True); print(os.path.getsize('fuji.webp')//1024,'KB')
sky=np.array([.55,.72,.92]); fels=np.array([.16,.19,.26]); schnee=np.array([.95,.97,1.]); c=(fels*(1-im[...,1:2])+schnee*im[...,1:2])*(.45+.85*im[...,:1]); c=c*.78+sky*.22; y=np.linspace(0,1,H)[:,None,None]; c=c*(1-.6*y**3)+sky*.6*y**3
o=c*al[...,None]+sky*(1-al[...,None]); Image.fromarray((o.clip(0,1)*255).astype('uint8')).resize((1536,384)).save('../n1.png')
