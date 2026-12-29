# Blätterbüschel 2 x 2 (Eiche, Ahorn, Tanne, Kirschblüte), je 512, und eine Rinde
import numpy as np,os
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
from scipy import ndimage as nd
P='/tmp/claude-0/s/727900583415/scratchpad/ph/'; r=np.random.RandomState(5); K=2; S=512*K
def stuecke(f,ok,minA):
    m=Image.open(f).convert('RGB'); a=np.asarray(m).astype(int); q=ok(a); q=nd.binary_opening(q,iterations=2); l,n=nd.label(q); R=[]
    for i,s in enumerate(nd.find_objects(l),1):
        k=(l[s]==i)
        if k.sum()<minA: continue
        k=nd.binary_erosion(np.pad(k,2),iterations=1)[2:-2,2:-2]; R.append(Image.fromarray(np.dstack([a[s],k*255]).astype('uint8'),'RGBA'))
    return R
E=[p for p in stuecke(P+'island_tree_01/textures/island_tree_01_leaves_diff_1k.jpg',lambda a:a.max(-1)>28,6000)]; print('Eichenblätter',len(E),[p.size for p in E])
A0=np.asarray(Image.open(P+'tree_small_02/textures/tree_small_02_leaves_diff_1k.jpg').convert('RGB'))
def oval(cx,cy,w,h,rot):  # Blatt aus dem Zweigbild ausstechen
    L=max(w,h)+8; b=Image.fromarray(A0[cy-L//2:cy+L//2,cx-L//2:cx+L//2]); m=Image.new('L',b.size,0); ImageDraw.Draw(m).ellipse((b.width/2-w/2,b.height/2-h/2,b.width/2+w/2,b.height/2+h/2),fill=255); m=m.rotate(rot); b.putalpha(m); return b.rotate(-rot,expand=False)
f=2.064; M=[oval(int(x*f),int(y*f),138,78,q) for x,y,q in ((66,181,12),(162,228,0),(172,288,0),(168,400,5),(180,462,8),(76,385,18))]
def buschel(teile,n,lang,ton,seed,hoch=0):
    r=np.random.RandomState(seed); im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); c=S/2
    aeste=[(np.cos(w)*S*.40*q,np.sin(w)*S*.40*q) for w,q in zip(np.linspace(0,6.283,10,endpoint=False)+r.uniform(-.25,.25,10),r.uniform(.72,1,10))]
    for x,y in aeste: d.line((c,c,c+x,c+y),fill=(74,60,42,255),width=5*K)
    for i in range(n):
        t=i/n; x,y=aeste[r.randint(10)]; q=np.sqrt(r.uniform(.02,1))*1.10; px,py=c+x*q+r.normal(0,S*.045),c+y*q+r.normal(0,S*.045); w=np.degrees(np.arctan2(y,x))+r.normal(0,48); b=teile[r.randint(len(teile))]; l=lang*K*r.uniform(.75,1.2); b=b.rotate(90,expand=True) if b.height>b.width else b; b=b.resize((int(l),max(4,int(l*b.height/b.width*r.uniform(.6,1.05))))).rotate(-w+(180 if r.rand()<.0 else 0),expand=True,resample=Image.BICUBIC); a=np.asarray(b).astype(float); k=(.40+.72*t)*r.uniform(.86,1.14); a[...,:3]=np.clip(a[...,:3]*np.array(ton)*k,0,255); b=Image.fromarray(a.astype('uint8'),'RGBA'); im.alpha_composite(b,(int(np.clip(px-b.width/2,0,S-b.width)),int(np.clip(py-b.height/2,0,S-b.height))))
    return im
def tanne(seed):
    r=np.random.RandomState(seed); im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im)
    def nadel(x0,y0,x1,y1,k,n):
        L=np.hypot(x1-x0,y1-y0); u=((x1-x0)/L,(y1-y0)/L); d.line((x0,y0,x1,y1),fill=(70,52,34,255),width=int(2.4*K))
        for i in range(n):
            t=r.rand(); s=r.choice((-1,1)); w=r.uniform(.45,1.05); l=K*r.uniform(13,21)*(1-.35*t); a=np.arctan2(u[1],u[0])+s*w; q=k*r.uniform(.6,1.25); x,y=x0+(x1-x0)*t,y0+(y1-y0)*t; d.line((x,y,x+np.cos(a)*l,y+np.sin(a)*l),fill=(int(58*q),int(84*q),int(40*q),255),width=int(1.9*K))
    for lage in range(2):
        for i in range(26):
            t=i/25*.92+.02; s=1 if i%2 else -1; x=S*.04+S*.92*t; l=S*.46*(1-t)**.62*r.uniform(.8,1.02)+S*.05; w=.95+r.uniform(-.12,.12); nadel(x,S/2,min(S*.98,x+np.cos(w)*l*.9),S/2+s*np.sin(w)*l,(.62,1.05)[lage],int(l/K*.75))
    nadel(S*.02,S/2,S*.98,S/2,1.1,230); return im
def kirsche(seed):
    r=np.random.RandomState(seed); im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); c=S/2; T=[(np.cos(w)*S*.42,np.sin(w)*S*.42) for w in np.linspace(0,6.283,9,endpoint=False)+.2]
    for x,y in T: d.line((c,c,c+x,c+y),fill=(70,48,44,255),width=5*K)
    for i in range(430):
        t=i/430; x,y=T[r.randint(9)]; q=np.sqrt(r.uniform(.01,1)); px,py=c+x*q+r.normal(0,S*.05),c+y*q+r.normal(0,S*.05); R=K*r.uniform(10,15.5); k=.58+.44*t; o=r.uniform(0,6); f=np.array([246,190,210])*(1-(h:=r.rand())*.0)+np.array([4,26,20])*h; fl=r.uniform(.55,1)
        for p in range(5): a=o+p*1.2566; X,Y=px+np.cos(a)*R*.62,py+np.sin(a)*R*.62*fl; e=np.clip(f*k*r.uniform(.92,1.05),0,255).astype(int); d.ellipse((X-R*.55,Y-R*.5*fl,X+R*.55,Y+R*.5*fl),fill=(*e,255))
        d.ellipse((px-R*.2,py-R*.2,px+R*.2,py+R*.2),fill=(int(190*k),int(70*k),int(105*k),255))
    return im
def klein(im,w):
    a=np.asarray(im).astype(float); al=a[...,3:]/255; p=np.dstack([a[...,:3]*al,al]).reshape(w,K,w,K,4).mean((1,3)); al=p[...,3:]; c=p[...,:3]/np.maximum(al,1e-4); i=nd.distance_transform_edt(al[...,0]<.4,return_distances=False,return_indices=True); c=c[i[0],i[1]]; return np.dstack([c,al[...,0]*255])
Z=[klein(buschel(E,330,58,(.94,1.0,.80),1),512),klein(buschel(M,300,60,(1.02,1.0,.86),2),512),klein(tanne(3),512),klein(kirsche(4),512)]
B=np.concatenate([np.concatenate(Z[:2],1),np.concatenate(Z[2:],1)]).clip(0,255).astype('uint8'); Image.fromarray(B,'RGBA').save('laub.webp',quality=78,method=6,alpha_quality=80,exact=True)
R=Image.open(P+'tree_small_02/textures/tree_small_02_branch_diff_1k.jpg').convert('RGB').resize((512,512)); R.save('rinde.webp',quality=70,method=6); print('laub',os.path.getsize('laub.webp')//1024,'KB rinde',os.path.getsize('rinde.webp')//1024,'KB')
b=Image.new('RGB',(1024,1024),(120,150,190)); m=Image.fromarray(B,'RGBA'); b.paste(m.convert('RGB'),mask=m.split()[3]); b.save('../n1.png')
