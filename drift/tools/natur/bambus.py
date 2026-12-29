# Untere Hälfte von natur/bluete.webp (2048 x 512): zwei Bambusgruppen, Laubdach, Reisreihe, Vogelscheuche. Vierfach gross gemalt und verkleinert
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
K=3; r=np.random.RandomState(12)
def leer(w,h): return Image.new('RGBA',(w*K,h*K),(0,0,0,0))
def farbe(c,k,j=.12): c=np.array(c)*k*(1+r.uniform(-j,j,3)*[1,.6,1]); return tuple(int(v) for v in np.clip(c,0,255))+(255,)
def blatt(D,x,y,a,l,w,c):  # Lanzettblatt mit hellerer Hälfte entlang der Mittelrippe
    ca,sa=np.cos(a),np.sin(a); P=[(0,0),(.18,.75),(.42,1),(.72,.62),(1,0)]; dr=r.uniform(.0,.35)*l
    def p(t,s): xx=t*l; yy=s*w; return ((x+ca*xx-sa*yy)*K,(y+sa*xx+ca*yy+dr*t*t)*K)
    o=[p(t,s) for t,s in P]; u=[p(t,-s) for t,s in P]; D.polygon(o+u[::-1],fill=c); D.polygon(o+[p(1,0),p(0,0)],fill=tuple(int(min(255,v*1.18)) for v in c[:3])+(255,))
GR=[(98,126,48),(78,108,40),(62,92,36),(118,138,58),(88,118,52),(146,146,72)]; GP=[.27,.27,.2,.13,.1,.03]
def spross(D,x,y,s,hell):  # Zweiglein mit hängenden Blättern
    a=r.uniform(-2.6,-.5); L=s*r.uniform(1.2,2.2); x1,y1=x+np.cos(a)*L,y+np.sin(a)*L*.6; D.line([(x*K,y*K),(x1*K,y1*K)],fill=farbe((86,92,44),hell),width=max(1,K//2))
    for i in range(r.randint(4,8)): t=r.uniform(.3,1); q=r.uniform(.2,2.95); blatt(D,x+(x1-x)*t,y+(y1-y)*t,q,s*r.uniform(.8,1.45),s*.115+.35,farbe(GR[r.choice(6,p=GP)],hell*r.uniform(.8,1.15)))
def halm(im,x0,l,rad,hell,gelb):  # runder Halm: Licht von links oben, Knoten mit hellem Reif darunter
    W,H=im.size; a=np.asarray(im).astype(float); y=np.arange(H)/K; f=(520-y)/518; cx=x0+l*f*f; R=rad*(1-.45*f); xs=np.arange(W)/K; n=(xs[None]-cx[:,None])/R[:,None]; m=np.clip((1-np.abs(n))*R[:,None]*1.2+.3,0,1)*(np.abs(n)<1.1)
    base=np.array([112,134,56])*(1-gelb)+np.array([158,152,80])*gelb; sh=.42+.62*np.sqrt(np.clip(1-n*n,0,1))*(.72-.42*n)+.10*np.exp(-((n+.35)/.16)**2); col=base[None,None]*sh[...,None]*hell
    k=520-r.uniform(5,30); st=r.uniform(26,34)
    while k>0:
        d=(y-k)[:,None]; col*=1-.55*np.exp(-(d/.7)**2)[...,None]; col=col*(1+.40*np.exp(-((d+1.5)/.9)**2)[...,None])+np.array([24,26,20])*hell*np.exp(-np.clip(d-1,0,None)/3.5)[...,None]*(d>.6)[...,None]; bul=np.exp(-(d/1.1)**2)*.8; m=np.maximum(m,np.clip((1+bul/R[:,None]*1.2-np.abs(n))*R[:,None],0,1)*(bul>.2)); k-=st; st*=r.uniform(.99,1.06)
    fl=nd.gaussian_filter(np.random.RandomState(int(x0*9)).rand(H,W),(18,2)); fl=(fl-fl.mean())/fl.std(); col*=(1+.07*fl)[...,None]
    o=np.dstack([col*m[...,None]+a[...,:3]*(1-m[...,None]),np.maximum(a[...,3],m*255)]); return Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA')
def gruppe(seed):
    global r; r=np.random.RandomState(seed); im=leer(512,512)
    for schicht,(n,hell,rad) in enumerate(((15,.42,2.6),(12,.66,3.4),(10,1.0,4.4))):
        X=np.linspace(14,498,n)+r.uniform(-11,11,n)
        for x in X:
            if 246<x<266: x+=14
            im=halm(im,x,r.uniform(-26,26),rad*r.uniform(.8,1.2),hell*r.uniform(.88,1.08),r.uniform(0,.5))
        D=ImageDraw.Draw(im); N=(300,300,250)[schicht]
        Y=np.sort(r.rand(N)**1.55*(390,340,300)[schicht])
        for y in Y[::-1]: spross(D,r.uniform(3,509),y+6,r.uniform(8,12.5),hell*(.72+.4*(1-y/390)))
    return im
def laub(seed):
    global r; r=np.random.RandomState(seed); im=leer(512,512); D=ImageDraw.Draw(im)
    for i in range(9): a=r.uniform(0,6.28); D.line([(256*K,250*K),((256+np.cos(a)*190)*K,(235+np.sin(a)*140)*K)],fill=farbe((84,92,46),.7),width=K*2)
    for i in range(980): t=r.uniform(0,6.28); q=np.sqrt(r.rand()); y=218+np.sin(t)*q*170; spross(D,256+np.cos(t)*q*215,y,r.uniform(9,14),(.45+.6*i/980)*(1.08-.35*(y/400)))
    return im
def reis(seed):
    global r; r=np.random.RandomState(seed); im=leer(512,128); D=ImageDraw.Draw(im)
    for s in range(3):
        for i in range(17):
            x=8+i*30.5+r.uniform(-5,5)
            for j in range(20): a=-1.57+r.normal(0,.26); l=r.uniform(55,112)*(.8+.1*s); blatt(D,x+r.uniform(-4,4),127,a,l,r.uniform(1.0,1.7),farbe([(104,132,44),(128,146,58),(84,116,38),(150,152,74)][r.choice(4,p=[.36,.28,.26,.1])],.62+.19*s))
    return im
def scheuche(seed):
    global r; r=np.random.RandomState(seed); im=leer(256,512); D=ImageDraw.Draw(im); P=lambda *q:[(x*K,y*K) for x,y in q]
    D.line(P((128,170),(128,512)),fill=(92,74,52,255),width=9*K); D.line(P((14,228),(242,222)),fill=(98,80,56,255),width=7*K)
    def stroh(x,y,a,n,l):
        for i in range(n): q=a+r.normal(0,.28); L=l*r.uniform(.6,1.1); D.line(P((x+r.uniform(-5,5),y+r.uniform(-5,5)),(x+np.cos(q)*L,y+np.sin(q)*L)),fill=farbe((176,150,88),r.uniform(.6,1.1)),width=max(1,int(K*.8)))
    stroh(34,228,3.0,60,34); stroh(222,223,.15,60,34); stroh(128,392,1.57,160,46)
    D.polygon(P((30,204),(96,190),(160,190),(228,200),(230,250),(176,254),(182,330),(186,398),(150,392),(122,402),(96,392),(70,400),(76,330),(80,256),(28,256)),fill=(70,86,112,255))
    for i in range(26): x=r.uniform(72,182); D.line(P((x,r.uniform(200,270)),(x+r.uniform(-14,14),r.uniform(290,392))),fill=farbe((70,86,112),r.uniform(.72,1.16)),width=int(K*r.uniform(1,4)))
    D.line(P((128,192),(127,396)),fill=(44,54,74,255),width=2*K); D.polygon(P((112,190),(144,190),(130,216)),fill=(150,132,96,255))
    D.ellipse(P((94,112),(162,196)),fill=(168,148,110,255)); stroh(128,190,1.57,40,16)
    D.line(P((106,190),(150,189)),fill=(110,88,54,255),width=3*K)
    D.polygon(P((40,136),(84,104),(118,66),(138,66),(172,104),(216,134),(170,148),(128,152),(84,148)),fill=(178,150,92,255))
    for i in range(150): a=r.uniform(-1,1); D.line(P((128+a*8,66),(128+a*88,137+9*(1-a*a)*r.uniform(.6,1.6))),fill=farbe((178,150,92),r.uniform(.66,1.12)),width=max(1,int(K*r.uniform(.4,1.2))))
    D.line(P((86,112),(128,120),(170,111)),fill=(96,50,42,255),width=5*K)
    a=np.asarray(im).astype(float); H,W=a.shape[:2]; f=nd.gaussian_filter(np.random.RandomState(1).rand(H,W),K*1.6); f=(f-f.mean())/f.std(); g=np.linspace(1.12,.72,W)[None]*(1+.09*f); y=np.arange(H)[:,None]/K; x=np.arange(W)[None]/K; g=g*(1-.5*np.exp(-((y-154)/12)**2)*(y>146)); a[...,:3]*=g[...,None]; return Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA')
def klein(im,w,h):  # Farbe unter die Ränder ziehen, damit nichts hell oder dunkel säumt
    a=np.asarray(im).astype(float); al=a[...,3:]/255; p=np.dstack([a[...,:3]*al,al]); q=np.stack([np.asarray(Image.fromarray(p[...,i].astype('float32')).resize((w,h),Image.BOX)) for i in range(4)],-1); al=q[...,3:]; c=q[...,:3]/np.maximum(al,1e-4); i=nd.distance_transform_edt(al[...,0]<.35,return_distances=False,return_indices=True); c=c[i[0],i[1]]; return np.dstack([c,al[...,0]*255])
T=np.zeros((512,2048,4))
T[:,0:512]=klein(gruppe(3),512,512); T[:,512:1024]=klein(gruppe(8),512,512); T[:,1024:1536]=klein(laub(5),512,512); T[0:128,1536:2048]=klein(reis(6),512,128); T[128:512,1536:1792]=klein(scheuche(7),256,384)
Image.fromarray(T.clip(0,255).astype('uint8'),'RGBA').save('unten.png')
A=np.asarray(Image.open(sys.argv[1]).convert('RGBA'))[:512]; Z=np.concatenate([A,T.clip(0,255).astype('uint8')]); Image.fromarray(Z,'RGBA').save('bluete.webp',quality=80,method=6,alpha_quality=70,exact=True); print(os.path.getsize('bluete.webp')//1024,'KB')
b=Image.new('RGB',(2048,512),(120,150,180)); m=Image.open('unten.png'); b.paste(m.convert('RGB'),mask=m.split()[3]); b.save('../n1.png')
