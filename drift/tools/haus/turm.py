# Vier Fassaden für Hochhäuser, je 12 x 24 m, nahtlos: Glasbüro, Betonraster, Wohnhaus mit Balkonen, Fensterbänder. Deckung .88 = Fenster (am Tag Glas, nachts manche hell), wie bei haus.webp
import numpy as np,os
from PIL import Image,ImageFilter
from scipy import ndimage as nd
W,H=512,1024; M=W/12; r=np.random.RandomState(4)
def rausch(s,seed,sx=1,sy=1): q=np.random.RandomState(seed).rand(H,W); n=nd.gaussian_filter(q,(s*sy,s*sx),mode='wrap'); n-=n.min(); return n/n.max()
fein=rausch(1.1,1); fleck=rausch(26,2); lauf=rausch(2.2,3,1,14)
def neu(c): a=np.zeros((H,W,3)); a[:]=c; return a*(.86+.16*fein+.16*fleck)[...,None]*(1-.16*(lauf>.62)*(lauf-.62)*4)[...,None],np.ones((H,W))
def px(v): return int(round(v*M))
himmel=(rausch(40,9,1.6,1)*.6+rausch(12,10,2,1)*.4)
def glas(a,A,x0,x1,y0,y1,licht,vor=0,seed=0):
    x0,x1,y0,y1=[px(v) for v in (x0,x1,y0,y1)]; h=y1-y0; w=x1-x0
    if h<3 or w<3: return
    g=np.linspace(0,1,h)[:,None]; s=himmel[y0%H:y0%H+h,x0:x1] if y0%H+h<=H else himmel[:h,x0:x1]; b=np.array([.085,.105,.125])*(1-.45*g[...,None])+np.array([.17,.205,.24])*(s[...,None]**2.2)*(1-.3*g[...,None])
    if licht:
        q=np.random.RandomState(seed); f=np.array([[1,.86,.62],[.95,.95,.92],[1,.80,.52]][q.randint(3)]); k=.62+.30*np.exp(-((g-.12)/.35)**2); b=np.repeat((f*k[...,None]),w,1)*(1-.12*q.rand())
        if q.rand()<.55: c=int(w*q.uniform(.2,.5)); side=q.rand()<.5; seg=slice(0,c) if side else slice(w-c,w); falten=.80+.12*np.sin(np.arange(c)/2.2); b[:,seg]=np.array([.78,.70,.56])*falten[None,:,None]*k[...,None]
        if q.rand()<.6: t=int(h*q.uniform(.55,.8)); b[t:,int(w*.15):int(w*.85)]*=.45
    a[y0:y1,x0:x1]=b; A[y0:y1,x0:x1]=.88
    a[y0:y0+max(1,px(.10)),x0:x1]*=.45; a[y0:y1,x0:x0+max(1,px(.05))]*=.6
def feld(a,x0,x1,y0,y1,c,k=1): x0,x1,y0,y1=[px(v) for v in (x0,x1,y0,y1)]; a[max(0,y0):y1,max(0,x0):x1]=np.array(c)*(.88+.2*fein[max(0,y0):y1,max(0,x0):x1,None])*k
def dunkel(a,x0,x1,y0,y1,k): x0,x1,y0,y1=[px(v) for v in (x0,x1,y0,y1)]; a[max(0,y0):y1,max(0,x0):x1]*=k
B=[]
# 1 Glasbüro: 7 Geschosse zu 3.43 m, Felder zu 1.5 m
a,A=neu([.30,.33,.35]); F=24/7
for j in range(7):
    voll=r.rand()<.35
    for i in range(8): glas(a,A,i*1.5+.05,i*1.5+1.45,j*F+.95,j*F+F-.05,r.rand()<(.8 if voll else .16),0,j*40+i)
    feld(a,0,12,j*F,j*F+.9,[.24,.27,.30]); dunkel(a,0,12,j*F+.86,j*F+1.02,.6)
    for i in range(8): feld(a,i*1.5-.05,i*1.5+.05,j*F,j*F+F,[.46,.48,.50])
B.append((a,A))
# 2 Betonraster: 7 Geschosse, tiefe Fenster zu 2.4 m
a,A=neu([.56,.54,.50])
for j in range(7):
    for i in range(5):
        x=i*2.4+.35; y=j*F+.55; dunkel(a,x-.08,x+1.78,y-.1,y+2.2,.72); glas(a,A,x,x+.82,y,y+2.0,r.rand()<.26,0,500+j*9+i); glas(a,A,x+.88,x+1.7,y,y+2.0,r.rand()<.26,0,700+j*9+i); feld(a,x-.05,x+1.75,y+2.0,y+2.1,[.66,.64,.60]); 
        if r.rand()<.3: feld(a,x+.1,x+.85,y+2.18,y+2.72,[.62,.63,.62]); dunkel(a,x+.18,x+.62,y+2.26,y+2.66,.45)
    feld(a,0,12,j*F-.04,j*F+.10,[.44,.43,.40])
B.append((a,A))
# 3 Wohnhaus: 8 Geschosse zu 3 m, Balkone über die ganze Breite
a,A=neu([.52,.41,.33])
for j in range(8):
    y=j*3.; feld(a,0,12,y,y+.22,[.62,.60,.56]); dunkel(a,0,12,y+.22,y+1.95,.42)
    for i in range(4): 
        for k in (0,1): glas(a,A,i*3+.35+k*1.12,i*3+1.42+k*1.12,y+.35,y+1.95,r.rand()<.34,0,900+j*20+i*2+k)
        feld(a,i*3-.07,i*3+.07,y+.22,y+3,[.50,.48,.45])
        if r.rand()<.35: q=r.uniform(.3,1.6); feld(a,i*3+q,i*3+q+.5,y+1.35,y+1.95,[[.55,.56,.58],[.40,.46,.55],[.60,.55,.45]][r.randint(3)])
    feld(a,0,12,y+1.92,y+3,[.60,.57,.52]); 
    if j%2: 
        for i in range(48): feld(a,i*.25+.02,i*.25+.17,y+1.98,y+2.9,[.36,.35,.33])
    dunkel(a,0,12,y+2.88,y+3,.7)
B.append((a,A))
# 4 Fensterbänder in Metall
a,A=neu([.42,.43,.44])
for j in range(7):
    voll=r.rand()<.3
    for i in range(10): glas(a,A,i*1.2+.03,i*1.2+1.17,j*F+1.45,j*F+F-.18,r.rand()<(.75 if voll else .14),0,2000+j*30+i)
    for i in range(6): dunkel(a,i*2-.025,i*2+.025,j*F,j*F+1.4,.6)
    dunkel(a,0,12,j*F+1.38,j*F+1.55,.6)
B.append((a,A))
T=np.concatenate([np.dstack([a.clip(0,1)*(1 if 0 else .95),A]) for a,A in B],1); im=Image.fromarray((T*255+.5).clip(0,255).astype('uint8')); im.save('turm.webp',quality=80,method=6,exact=True); print(im.size,os.path.getsize('turm.webp')//1024,'KB'); im.convert('RGB').save('../n1.png')
