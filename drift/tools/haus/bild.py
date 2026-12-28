# Aus den Fotos ein gemeinsames Bild für alle Häuser. Wände bleiben unter .58 Helligkeit (dunkel bei Nacht), was heller ist, leuchtet im Spiel (cityMat)
import json,random,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy import ndimage as nd
R=random.Random(4); F={}; JP='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
def lade(n,ppm,h): # -> Farbe 0..1, Deckung; ppm und Höhe in Metern für Rechtecke [x0,x1,y0,y1] in Metern, y von unten
    a=np.asarray(Image.open(f'fotos/{n}.png').convert('RGBA')).astype(float)/255; return dict(c=a[...,:3].copy(),a=a[...,3],s=ppm,n=n,L=np.zeros(a.shape[:2]))
def box(f,q): H,W=f['a'].shape; s=f['s']; return max(0,round(q[0]*s)),min(W,round(q[1]*s)),max(0,round(H-q[3]*s)),min(H,round(H-q[2]*s))
def lum(c): return c@np.array([.3,.59,.11])
putz=np.asarray(Image.open('fotos/putz2.png').convert('RGB')).astype(float)/255; putz=putz[12:-12,12:-12]
def grob(h,w,x=0): t=np.tile(np.concatenate([putz,putz[:,::-1]],1),(h//putz.shape[0]+2,w//(putz.shape[1]*2)+2,1)); return t[x:x+h,x:x+w]
WARM=[(1,.90,.62),(1,.84,.54),(1,.95,.82),(1,.78,.46)]
def hell(f,q,an=.5,cols=1,farbe=None,vorhang=True): # Fenster: beleuchtet oder dunkles Glas mit Spiegelung; Rahmen und Gitter des Fotos bleiben sichtbar
    x0,x1,y0,y1=box(f,q); c=f['c'][y0:y1,x0:x1]; 
    if c.size==0: return
    l=lum(c); ref=np.percentile(l,85)+.04; d=np.clip(l/ref,0,1.1)[...,None]
    if R.random()<an:
        k=np.array(farbe or R.choice(WARM)); h,w=l.shape; g=np.linspace(1.0,.88,h)[:,None,None]*np.ones((h,w,1)); v=np.ones((h,w,3))*k
        if vorhang and w>14: e=int(w*(.12+.12*R.random())); v[:,:e]*=(.72,.62,.55); v[:,-e:]*=(.72,.62,.55)
        if not vorhang and w>60: # grosse Scheiben: Sprossen, unten Möbel im Gegenlicht
            v*=np.array([.97,.92,.80])
            for i in range(1,round(w/34)): e=int(w*i/round(w/34)); v[:,e-1:e+2]=(.20,.19,.18)
            e=int(h*.27); v[e-1:e+2]=(.20,.19,.18); x=4
            while x<w-8: b=R.randint(7,20); t=int(h*R.uniform(.62,.86)); v[t:,x:x+b]*=(.62,.50,.40); x+=b+R.randint(2,16)
        c[:]=np.clip(v*g*(.62+.42*d),0,1); f['L'][y0:y1,x0:x1]=2
def glas(f,m,q,an=.35): # Flächen ohne Bild: jedes zusammenhängende Stück wird eine Scheibe
    x0,x1,y0,y1=box(f,q); s=np.zeros_like(m); s[y0:y1,x0:x1]=m[y0:y1,x0:x1]; s=nd.binary_opening(s,np.ones((9,9))); lb,n=nd.label(s)
    for i,o in enumerate(nd.find_objects(lb)):
        h,w=o[0].stop-o[0].start,o[1].stop-o[1].start; t=lb[o]==i+1; yy,xx=np.mgrid[0:h,0:w]; z=f['c'][o]; sh=lum(z)[...,None]/.88; k=max(1,round(w/34)); at=(xx*k//w)
        for p in range(k):
            tt=t&(at==p); lit=R.random()<an; u=(xx*k/w)%1
            if lit: col=np.array(R.choice(WARM))*(1-.10*yy[...,None]/h); cu=(u<.2)|(u>.8); col=np.where(cu[...,None],col*(.74,.64,.56),col); f['L'][o][tt]=2
            else: b=((xx+yy*.55)/46%1); col=np.array([.13,.18,.25])+np.array([.10,.13,.16])*((b>.55)&(b<.8))[...,None]+.07*(1-yy[...,None]/h); 
            z[tt]=np.clip(col*np.clip(sh,.6,1.05),0,1)[tt]
        rahmen=t&((nd.distance_transform_edt(np.pad(t,1))[1:-1,1:-1]<2.2)|np.isin((xx*k%w)//k,[0])); z[rahmen]=(.36,.38,.41); f['L'][o][rahmen]=0
    return s
def verputz(f,m,ton=(.86,.83,.76)): # restliche weisse Flächen: Verputz mit Flecken
    H,W=m.shape; g=grob(H,W,5); g=lum(g); g=(g/g.mean())[...,None]; q=np.array(ton)*g*(lum(f['c'])[...,None]/.88); f['c'][m]=np.clip(q,0,1)[m]
def text(s,w,h,bg,fg,font=JP,leucht=True):
    im=Image.new('RGB',(w*3,h*3),bg); d=ImageDraw.Draw(im); z=h*3*.74
    while True:
        ft=ImageFont.truetype(font,int(z)); b=d.textbbox((0,0),s,font=ft)
        if b[2]-b[0]<w*3*.9: break
        z*=.93
    d.text((w*1.5-(b[0]+b[2])/2,h*1.5-(b[1]+b[3])/2),s,font=ft,fill=fg,stroke_width=int(z*.035),stroke_fill=fg); d.rectangle([3,3,w*3-4,h*3-4],outline=fg,width=4)
    return np.asarray(im.resize((w,h),3).convert('RGB')).astype(float)/255
def schild(f,q,s,bg,fg): x0,x1,y0,y1=box(f,q); f['c'][y0:y1,x0:x1]=text(s,x1-x0,y1-y0,bg,fg); f['L'][y0:y1,x0:x1]=1; f['a'][y0:y1,x0:x1]=1
def crop(f,q): x0,x1,y0,y1=box(f,q); return f['c'][y0:y1,x0:x1].copy(),f['L'][y0:y1,x0:x1].copy()
def setz(f,q,src): # Ausschnitt eines anderen Fotos hineinsetzen
    x0,x1,y0,y1=box(f,q); h,w=y1-y0,x1-x0; c,L=src; f['c'][y0:y1,x0:x1]=np.asarray(Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).resize((w,h),3)).astype(float)/255; f['L'][y0:y1,x0:x1]=np.asarray(Image.fromarray((L*100).astype('uint8')).resize((w,h),0))/100.; f['a'][y0:y1,x0:x1]=1
def ladenfront(w,h,art): # beleuchtetes Schaufenster: Regale, Ware, Tür
    im=Image.new('RGB',(w*2,h*2),(255,238,196)); d=ImageDraw.Draw(im); W,H=w*2,h*2; bunt=[(214,84,70),(88,132,196),(236,190,84),(112,160,104),(240,232,214),(196,120,150),(150,96,60)]
    d.rectangle([0,0,W,H*.10],fill=(255,250,232))
    for j in range(3):
        y=H*(.36+.2*j); d.rectangle([0,y,W,y+4],fill=(150,132,108)); x=4
        while x<W: b=R.randint(8,17); e=R.randint(int(H*.07),int(H*.13)); d.rectangle([x,y-e,x+b,y],fill=R.choice(bunt)); x+=b+R.randint(1,6)
    if art==1: # Lokal: Vorhang und Laternen
        d.rectangle([0,H*.34,W,H],fill=(236,186,120)); d.rectangle([0,H*.7,W,H],fill=(120,74,46))
        for i in range(6): d.rectangle([W*i/6+2,0,W*(i+1)/6-3,H*.3],fill=(38,58,112) if R.random()<2 else 0)
        for i in range(3): x=W*(i+.5)/3; d.ellipse([x-15,H*.32,x+15,H*.5],fill=(255,150,70))
    for x in [0,W*.32,W*.64,W-5]: d.rectangle([x,0,x+5,H],fill=(58,60,66))
    d.rectangle([0,H*.22,W,H*.22+4],fill=(58,60,66)); d.rectangle([0,H-10,W,H],fill=(66,66,70)); d.rectangle([W*.67,H*.24,W*.69,H*.96],fill=(58,60,66)); d.rectangle([W*.92,H*.5,W*.935,H*.64],fill=(120,120,124))
    c=np.asarray(im.filter(ImageFilter.GaussianBlur(1.1)).resize((w,h),3)).astype(float)/255; c*=.93+.1*np.random.RandomState(w+art).rand(h,w,1); return np.clip(c,0,1),np.ones((h,w))*1.5

laden=lade('laden_v',52,8.04); ls=lade('laden_s',52,8.04)
gelb=lade('gelb',40,11.25); shutter=crop(gelb,[.55,4.35,.1,2.95]); rollo=crop(laden,[.35,3.7,.1,2.4])
for y in (4.33,6.5):
    for x in (.45,2.12): hell(laden,[x,x+1.36,y,y+.98],.5); 
    for x in (.45,2.12): hell(ls,[x,x+1.36,y,y+.98],.4)
for x in (.45,2.12): hell(ls,[x,x+1.36,2.0,2.98],.5)
schild(laden,[.05,3.99,2.8,3.65],'みどり商店','#f3e6c4','#1f6b4a')
apart=lade('apart_v',52,10.66); aps=lade('apart_s',36,10.4); aph=lade('apart_h',36,10.4)
for y in (2.73,4.75,6.75,8.75): hell(apart,[1.2,3.38,y,y+1.2],.5)
x0,x1,y0,y1=box(apart,[.27,2.72,1.72,2.55]); apart['c'][y0:y1,x0:x1]=np.clip(apart['c'][y0:y1,x0:x1]*1.35,0,1); apart['L'][y0:y1,x0:x1]=1 # たばこ leuchtet
hv,hr,hl=[lade(n,p,15.6) for n,p in (('haus_v',34),('haus_r',32),('haus_l',32))]
hell(hv,[2.8,7.25,10.9,13.35],1,vorhang=False); hell(hv,[2.8,7.25,5.6,8.1],0); hell(hv,[.75,2.85,1.25,4.0],1); hell(hv,[6.6,9.2,1.25,4.0],1,vorhang=False)
hell(hl,[1.0,3.05,11.0,13.6],1,vorhang=False); hell(hl,[3.65,5.95,6.15,8.25],1); hell(hl,[1.35,5.3,.85,3.95],1,vorhang=False)
bv,br,bl,bh=lade('bin_v',44,10.26),lade('bin_r',28,10.26),lade('bin_l',28,10.26),lade('bin_h',24,10.26)
for i in range(7): hell(bv,[2.65+i*2.06,2.65+i*2.06+1.95,5.05,6.45],.55,vorhang=False)
hell(bv,[1.5,7.55,.2,3.0],1,farbe=(1,.93,.72),vorhang=False); hell(bv,[13.75,17.1,1.0,3.0],1,vorhang=False)
for q in ([.68,7.55,6.45,8.8],[1.0,2.55,5.0,6.4],[7.6,9.05,2.2,2.95]):
    x0,x1,y0,y1=box(bv,q); bv['c'][y0:y1,x0:x1]=np.clip(bv['c'][y0:y1,x0:x1]*1.12,0,1); bv['L'][y0:y1,x0:x1]=1
for f,q in ((bl,[6.75,12.25,6.45,8.8]),(bl,[13.55,16.2,4.2,6.1]),(br,[1.3,4.05,4.2,6.1])):
    x0,x1,y0,y1=box(f,q); f['c'][y0:y1,x0:x1]=np.clip(f['c'][y0:y1,x0:x1]*1.12,0,1); f['L'][y0:y1,x0:x1]=1
hell(bl,[6.8,11.9,.2,3.0],1,vorhang=False); hell(bl,[6.8,11.9,4.9,6.4],0); hell(br,[5.7,10.85,4.9,6.4],1,vorhang=False); hell(br,[5.7,10.85,.8,3.0],1,vorhang=False)
su,ma=lade('surya',46,5.6),lade('makmur',46,5.6)
hell(su,[.72,1.85,3.45,4.8],1); hell(su,[3.95,5.1,3.45,4.8],0); hell(su,[.35,1.55,.55,1.95],1); hell(su,[4.5,5.7,.55,1.95],1); hell(ma,[1.0,2.2,3.5,4.75],0); hell(ma,[4.45,5.75,3.5,4.75],1)
for f,q in ((su,[.05,6.1,2.25,3.35]),(ma,[.05,6.8,2.3,3.1])): x0,x1,y0,y1=box(f,q); f['c'][y0:y1,x0:x1]=np.clip(f['c'][y0:y1,x0:x1]*1.18,0,1); f['L'][y0:y1,x0:x1]=1
for x in (.42,4.75): setz(ma,[x,x+1.7,.08,2.0],ladenfront(150,170,int(x>1)))
# Häuserzeile
re=lade('reihe',40,15.4); rm=np.asarray(Image.open('fotos/reihe_m.png').convert('L'))>128; g=glas(re,rm,[0,31.9,3.95,14.4],.36); verputz(re,rm&~g)
NAMEN=[('ラーメン','#c4262e','#fff2d0'),('AKINA TYRES','#f3f0e6','#b3202a'),('カラオケ','#20306e','#ffe07a'),('酒 タバコ','#f0e2ba','#26405e'),('喫茶 峠','#5a3422','#ffe2a6'),('自転車','#1c7a55','#fff6da'),('すし','#f4efe2','#1d3a7a'),('GAME 24H','#141a30','#7df0ff')]
for k in range(8):
    x=-.62+4.04*k+.1; a,b=max(.1,x+.42),min(31.75,x+3.86); n=NAMEN[k]; schild(re,[a-.1,b+.1,2.86,3.5],*n)
    w,h=round((b-a)*40),round(2.55*40); setz(re,[a,b,.22,2.72],shutter if k in(1,) else rollo if k==5 else ladenfront(w,h,1 if k in(0,4,6) else 0))
zi=lade('ziegel',40,14.5); zm=np.asarray(Image.open('fotos/ziegel_m.png').convert('L'))>128; g=glas(zi,zm,[.8,2.4,4.5,11],.5)|glas(zi,zm,[3.0,7.85,4.6,10.6],.5); verputz(zi,zm&~g); hell(zi,[3.6,4.4,12.1,13.0],1); setz(zi,[3.35,5.4,.25,2.6],shutter); setz(zi,[5.65,7.5,.25,2.5],(crop(apart,[2.95,4.0,.05,2.2])))
br2=lade('braun',40,15.4); mm=np.asarray(Image.open('fotos/braun_m.png').convert('L'))>128; g=glas(br2,mm,[.8,2.3,3.2,14.5],.5)|glas(br2,mm,[2.75,7.45,4.45,14.2],.42); verputz(br2,mm&~g,(.80,.76,.72)); setz(br2,[3.0,5.45,.2,2.5],ladenfront(98,92,0)); schild(br2,[2.85,7.35,2.62,3.3],'整体 HAIR','#f3efe6','#23395e')
hell(gelb,[1.05,3.85,8.35,9.95],1); hell(gelb,[5.05,7.85,8.35,9.95],0); hell(gelb,[4.65,8.35,4.75,6.4],1,vorhang=False); hell(gelb,[1.7,2.95,4.75,6.4],0); hell(gelb,[4.95,8.45,.75,2.75],1,vorhang=False)
gr=lade('gruen',40,7.6); gm=np.asarray(Image.open('fotos/gruen_m.png').convert('L'))>128; g=glas(gr,gm,[.1,8.2,3.9,5.6],.7); verputz(gr,gm&~g)
for k,(a,b,n) in enumerate(((.15,4.0,('うどん','#26406e','#fff0cc')),(4.35,8.15,('NIGHT MART','#1f9d6b','#fffbe6')))): schild(gr,[a,b,2.9,3.6],*n); w=round((b-a)*40); setz(gr,[a,b,.1,2.7],ladenfront(w,104,1-k))
cr=lade('creme',36,11.2)
for q in ([2.7,4.35,8.15,9.6],[5.95-1.3+.6,5.95,0,0],[2.3,3.5,4.95,6.4],[7.2,8.4,4.95,6.4],[2.35,4.05,1.6,3.05]): 
    if q[3]: hell(cr,q,.6)
hell(cr,[8.4,10.1,8.15,9.6],1); hell(cr,[12.2,13.4,4.95,6.4],1)
# Einfamilienhäuser aus denselben Wänden
def leer(w,h,n): H,W=round(h*40),round(w*40); return dict(c=grob(H,W,3).copy(),a=np.ones((H,W)),s=40,n=n,L=np.zeros((H,W)))
tuer=crop(apart,[2.95,4.0,.05,2.2]); fen=crop(gelb,[4.65,8.35,4.75,6.4])
h1=leer(9,5.8,'heim1'); setz(h1,[0,9,0,3],crop(cr,[1.2,10.2,4.35,7.35])); setz(h1,[0,9,3,5.8],crop(cr,[1.6,10.6,7.75,10.0])); setz(h1,[4.0,5.05,.05,2.25],tuer)
h2=leer(8.95,5.9,'heim2'); setz(h2,[0,8.95,2.95,5.9],crop(gelb,[0,8.95,7.45,10.35])); setz(h2,[.6,3.2,1.0,2.4],crop(gelb,[1.05,3.85,8.35,9.95])); setz(h2,[4.6,8.3,.1,2.5],crop(gelb,[4.75,8.6,.45,2.95])); setz(h2,[3.35,4.3,.05,2.2],tuer)
h3=leer(8.95,5.9,'heim3'); setz(h3,[0,8.95,0,2.95],crop(gelb,[0,8.95,3.75,7.0])); setz(h3,[1.2,2.25,.05,2.3],tuer); setz(h3,[.9,3.1,3.7,5.0],(fen[0],fen[1]*0)); hell(h3,[.9,3.1,3.7,5.0],0); setz(h3,[5.4,7.6,3.7,5.0],crop(laden,[.4,1.9,6.45,7.55]))
seite=leer(7.5,5.8,'heim_s'); setz(seite,[0,7.5,0,5.8],crop(dict(cr),[5.6,12.4,4.3,8.2]))
rest=[lade(n,p,0) for n,p in (('haus_o',10),('bin_o',12),('putz',30),('putz2',30),('torii',10),('dach_rot',20),('dach_gruen',20),('dach_grau',20),('kachel',18))]
ALL=[laden,ls,apart,aps,aph,hv,hr,hl,bv,br,bl,bh,su,ma,re,zi,br2,gelb,gr,cr,h1,h2,h3,seite]+rest
# Helligkeit: Wände gedämpft, Leuchtendes bleibt. Löcher neben den Häusern mit der nächsten Farbe füllen
out={}
for f in ALL:
    if f['n']=='dach_grau': f['c']*=.68
    c,L=f['c'],f['L'][...,None]; bad=f['a']<.6
    if bad.any(): i=nd.distance_transform_edt(bad,return_distances=False,return_indices=True); c=c[i[0],i[1]]; L=L[i[0],i[1]]
    w=c*.66; A=np.where(L>1.8,.75,np.where(L>1.2,.88,1.)); m=w.max(-1,keepdims=True); w=w*np.minimum(1,.57/np.maximum(m,1e-3)); out[f['n']]=(np.concatenate([np.clip(np.where(L>.5,c,w),0,1),A],2)*255).astype('uint8')
# Packen in 2048 Breite, zwei Pixel Rand
P=sorted(out.items(),key=lambda e:-e[1].shape[0]); W=2048; reg={}; x=y=h=0; T=np.full((4096,W,4),(20,20,24,255),'uint8'); offen=[]
for n,a in P:
    H0,W0=a.shape[0]+4,a.shape[1]+4; platz=None
    for s in offen: # in Regale einsetzen, wo es passt
        if s[0]+W0<=W and H0<=s[2]: platz=s; break
    if not platz: platz=[0,y,H0]; offen.append(platz); y+=H0
    px,py=platz[0],platz[1]; T[py:py+H0,px:px+W0]=np.pad(a,((2,2),(2,2),(0,0)),'edge'); reg[n]=[px+2,py+2,W0-4,H0-4]; platz[0]+=W0
T=T[:y]; print('Bild',W,y); im=Image.fromarray(T); im.save('haus.png'); im.save('haus.webp',quality=70,method=6,exact=True); json.dump(dict(W=W,H=y,reg=reg),open('regionen.json','w')); import os; print(os.path.getsize('haus.webp')//1024,'KB')
im.convert('RGB').resize((1400,int(1400*y/W))).save('../n1.png')
