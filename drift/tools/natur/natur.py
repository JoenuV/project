# Echte Bäume, Blüten und Oberflächen (Poly Haven, CC0) als kleine Bilder für «Realistic»
import numpy as np,os
from PIL import Image
from scipy import ndimage as nd
R=np.random.RandomState(3)
def lade(n):
    c=np.asarray(Image.open(f'aus/{n}_c.png').convert('RGBA')).astype(np.float32)/255; m=np.asarray(Image.open(f'aus/{n}_n.png').convert('RGBA')).astype(np.float32)/255; return c,m[...,:3]
def klein(c,m,z,w=None): # verkleinern mit richtiger Deckung
    w=w or z; a=c[...,3:]; q=np.concatenate([c[...,:3]*a,m*a,a],2); H,W=a.shape[:2]; out=np.stack([np.asarray(Image.fromarray(q[...,k]).resize((w,z),Image.BOX if H>=z*2 else Image.BILINEAR)) for k in range(7)],2); A=np.clip(out[...,6:],1e-4,1); return np.concatenate([np.clip(out[...,:6]/A,0,1)*(out[...,6:]>.004),out[...,6:]],2)
def voll(q): # Farbe und Normale über den Rand hinaus fortsetzen, sonst gibt es helle Säume
    i=nd.distance_transform_edt(q[...,6]<.25,return_distances=False,return_indices=True); r=q.copy(); r[...,:6]=q[i[0],i[1],:6]; return r
def decke(q,b=1.7): r=voll(q); r[...,6]=np.clip(q[...,6]*b,0,1); return r
def kopie(ziel,q,x,y,z,spiegel=False,tief=0): # Bild q in Grösse z an (x, y unten Mitte) darüberlegen
    c=np.concatenate([q[...,:3],q[...,6:]],2); m=q[...,3:6]; k=klein(c,m,z)
    if spiegel: k=k[:,::-1].copy(); k[...,3]=1-k[...,3]
    if tief: v=np.linspace(1,0,z)[:,None,None]; g=1-tief+tief*np.clip(v*1.5-.12,0,1.15); k=k.copy(); k[...,:3]*=g; k[...,5:6]=np.clip(k[...,5:6]*0+g,0,1) # jeder Zweig unten dunkel, oben hell
    H,W=ziel.shape[:2]; x0,y0=int(x-z/2),int(y-z)
    for (a0,a1,b0,b1) in [(max(0,y0),min(H,y0+z),max(0,x0),min(W,x0+z))]:
        if a1<=a0 or b1<=b0: return
        s=k[a0-y0:a1-y0,b0-x0:b1-x0]; t=ziel[a0:a1,b0:b1]; A=s[...,6:]; o=A+t[...,6:]*(1-A); t[...,:6]=np.where(o>1e-3,(s[...,:6]*A+t[...,:6]*t[...,6:]*(1-A))/np.maximum(o,1e-3),t[...,:6]); t[...,6:]=o
def dichte(q): # Verdeckung in der Krone: innen und unten dunkler
    a=q[...,6]; d=nd.gaussian_filter((a>.4).astype(np.float32),26); h=np.linspace(1,0,a.shape[0])[:,None]; q[...,5]=np.clip(1.12-.62*d*(1.15-.5*h)-.35*(q[...,5]-.35),.22,1); return q
Z=512; full={n:np.concatenate([c[...,:3],m,c[...,3:]],2) for n in ('tanne1','tanne2','tanne3','fir1','laub1','laub2','schirm2','strauch2','laub3','laub4','gras1') for c,m in [lade(n)]}
full['s2']=klein(np.concatenate([full['strauch2'][...,:3],full['strauch2'][...,6:]],2),full['strauch2'][...,3:6],512); full['g1']=klein(np.concatenate([full['gras1'][...,:3],full['gras1'][...,6:]],2),full['gras1'][...,3:6],1024)
def zelle(n,z=Z): q=full[n]; return klein(np.concatenate([q[...,:3],q[...,6:]],2),q[...,3:6],z)
for n in ('laub3','laub4','laub1'): # nur die Kronen, der Stamm fällt weg
    q=full[n]; H=q.shape[0]; ys,xs=np.where(q[...,6]>.5); y0,y1=ys.min(),ys.max(); m=int(y0+(y1-y0)*(.62 if n!='laub1' else .58)); w=max(m-y0,1); cx=int(np.median(xs[(ys<m)])); s=max(w,int((xs[ys<m].max()-xs[ys<m].min())/1.05)); f=np.zeros((s,s,7),np.float32); a0=max(0,cx-s//2); a1=min(H,a0+s); sub=q[y0:m,a0:a1]; f[s-w:s,:a1-a0]=sub; f[...,6]*=np.clip((s-np.arange(s))/ (s*.10),0,1)[:,None]>np.random.RandomState(1).rand(s,s)**1.5; full['k'+n]=klein(np.concatenate([f[...,:3],f[...,6:]],2),f[...,3:6],640)
def busch(arten,n,g0,g1,seed,hoch):
    r=np.random.RandomState(seed); t=np.zeros((Z*2,Z*2,7),np.float32); L=[(r.uniform(.16,.84),r.uniform(0,1)**.8,r.uniform(g0,g1),r.randint(2),arten[r.randint(len(arten))]) for _ in range(n)]; L.sort(key=lambda e:-e[1])
    for x,h,g,s,a in L: top=hoch*(1-(2*abs(x-.5))**2.4)*(.75+.25*np.sin(x*17+seed)**2); q=full[a].copy(); q[...,:3]=np.clip(q[...,:3]*(.80+.30*(1-h)+.14*r.rand())*(np.array([1.75,1.95,1.9]) if a[0]=='k' else np.array([.80,.88,.72])),0,1); kopie(t,q,x*Z*2,Z*2-h*top*Z*2*.80+30,int(g*Z*2),bool(s),.62)
    return klein(np.concatenate([t[...,:3],t[...,6:]],2),t[...,3:6],Z)
b1=busch(['klaub3','klaub4'],46,.26,.42,1,.72); b2=busch(['klaub1','klaub4','s2'],64,.18,.32,5,.60)
b1[...,:3]*=np.array([.92,1.04,.86]); b2[...,:3]*=np.array([.84,1.0,.84])
T=[zelle('tanne1'),zelle('tanne2'),zelle('fir1'),b1,zelle('laub1'),zelle('laub2'),zelle('schirm2'),b2]
for k in (4,5): g=np.clip((T[k][...,1:2]-T[k][...,2:3])/np.maximum(T[k][...,:3].max(-1,keepdims=True),.02)*3.2-.75,0,1); T[k][...,:3]*=1-g+g*np.array([.86,1.02,.88])
for k in (0,1): # die hohen Tannen sind fast einfarbig: Zweige aus der Richtung der Nadeln schattieren
    q=T[k]; g=np.clip((q[...,1:2]-q[...,2:3])/np.maximum(q[...,:3].max(-1,keepdims=True),.02)*4-.6,0,1); l=np.clip(.55+1.05*(q[...,4:5]-.5)+.35*(q[...,3:4]-.5),.18,1.1); q[...,:3]*=1-g+g*l*np.array([.60,.74,.66])
A=np.zeros((1024,2048,7),np.float32)
for i,q in enumerate(T): A[i//4*512:i//4*512+512,i%4*512:i%4*512+512]=decke(dichte(q))
F=lambda a:(np.clip(a,0,1)*255+.5).astype('uint8')
Image.fromarray(F(A[...,[0,1,2,6]])).save('baum.webp',quality=78,method=6,alpha_quality=80); Image.fromarray(F(A[...,3:6])).resize((1024,512),Image.BOX).save('baumn.webp',quality=80,method=6)
# Kirschblüten: Laub in Blüten umfärben, Holz bleibt
def bluete(q,seed):
    c=q[...,:3]; g=np.clip((c[...,1]-c[...,2])/np.maximum(c.max(-1),.02)*3.2-.75,0,1)[...,None]; l=(c@np.array([.3,.6,.1]))[...,None]; l=l/max(1e-3,np.percentile(l[q[...,6]>.5],80)); n=nd.gaussian_filter(np.random.RandomState(seed).rand(Z,Z),9); n=((n-n.min())/(n.max()-n.min()))[...,None]
    p=np.clip(.50+.62*l,0,1.12)*(np.array([.98,.76,.84])*(1-n)+np.array([.97,.86,.89])*n); q[...,:3]=c*(1-g)+p*g*.92; return q
B=np.zeros((512,2048,7),np.float32)
for i,n in enumerate(('laub1','laub2')): B[:,i*512:i*512+512]=decke(dichte(bluete(zelle(n),i)),2.2)
B[:,1024:1536]=decke(dichte(b2.copy()))
g=np.zeros((160*3,512*3,7),np.float32); r=np.random.RandomState(8)
for x in sorted(r.uniform(-20,1556,46),key=lambda v:r.rand()): kopie(g,full['g1'],x,480+r.uniform(60,110),int(r.uniform(300,520)),bool(r.randint(2)))
g[...,:3]=np.clip(g[...,:3]*np.array([1.5,1.75,1.0])+.02,0,1); B[0:160,1536:]=decke(klein(np.concatenate([g[...,:3],g[...,6:]],2),g[...,3:6],160,512))
# Strassenrand: trockenes hohes Gras, Halme und Löwenzahn (schwarze Ecken sind fehlende Deckung)
wild={}
for n in ('dg1','dg2','dg3','dg4','dg5','lw1','lw2'):
    c,m=lade(n); c=c.copy(); c[...,3]*=c[...,:3].max(-1)>.075; wild[n]=klein(c,m,900)
def streifen(h,arten,n,g0,g1,seed,farbe):
    r=np.random.RandomState(seed); g=np.zeros((h*3,512*3,7),np.float32)
    for q in sorted(range(n),key=lambda v:r.rand()):
        a=arten[r.randint(len(arten))]; q=(full['g1'] if a=='g1' else wild[a]).copy(); f=np.array(farbe)*(.75+.5*r.rand()); q[...,:3]=np.clip(q[...,:3]*(f if a[0]!='l' else 1.1),0,1); kopie(g,q,r.uniform(-20,1556),h*3+r.uniform(6,34),int(r.uniform(g0,g1)*h*3),bool(r.randint(2)),.45)
    return decke(klein(np.concatenate([g[...,:3],g[...,6:]],2),g[...,3:6],h,512),2.0)
B[160:360,1536:]=streifen(200,['dg1','dg2','dg3','dg4','dg5','dg5'],95,.55,1.02,4,(1.15,1.05,.85)); B[360:510,1536:]=streifen(150,['g1','g1','dg3','dg4','lw1','lw2'],80,.45,.95,6,(1.2,1.3,.85))
Image.fromarray(F(B[...,[0,1,2,6]])).save('bluete.webp',quality=78,method=6,alpha_quality=80)
# Oberflächen: Farbe und (Normale x, y, Rauheit)
for z,a,s in (('strasse','asphalt_02',768),('gras','leafy_grass',640),('fels','rock_face_03',640),('mauer','japanese_stone_wall',640)):
    L=lambda m:np.asarray(Image.open(f'tex/{a}_{m}.jpg').convert('RGB').resize((s,s),3)).astype(np.float32)/255
    d,n,ro,ao=L('Diffuse'),L('nor_gl'),L('Rough')[...,:1],L('AO')[...,:1]; d=d*(.45+.55*ao)
    if z=='fels': l=d@np.array([.3,.59,.11]); d=d*.35+(l[...,None]*np.array([1.02,.99,.93]))*.65; d*=1.18
    Image.fromarray(F(d)).save(z+'.webp',quality=72,method=6); Image.fromarray(F(np.concatenate([n[...,:2],ro],2))).save(z+'n.webp',quality=74,method=6); print(z,(d.mean((0,1))).round(3),'rau',ro.mean().round(2))
import glob
print({f:os.path.getsize(f)//1024 for f in ('baum.webp','baumn.webp','bluete.webp','strasse.webp','strassen.webp','gras.webp','grasn.webp','fels.webp','felsn.webp','mauer.webp','mauern.webp')}, sum(os.path.getsize(f) for f in glob.glob('*.webp'))//1024,'KB')
W=Image.new('RGB',(2048,1540),(150,170,200)); m=Image.open('baum.webp'); W.paste(m,(0,0),m); m=Image.open('bluete.webp'); W.paste(m,(0,1026),m); W.save('../n1.png')
