# Fotos der Tankstelle zu einem Bild. Wie bei den Häusern: Wände gedämpft, Helles leuchtet nachts; Deckung .88 = Schaufenster (am Tag eher Glas)
import json,numpy as np
from PIL import Image
from scipy import ndimage as nd
J=json.load(open('fotos.json')); out={}
def L(n): return np.asarray(Image.open(f'f/{n}.png').convert('RGBA')).astype(float)/255
WARM=np.array([1,.94,.80])
for q in J:
    n=q['name']
    if n.endswith('_m') or n=='poller': continue
    p=L(n); c=p[...,:3]; a=p[...,3]; hell=np.zeros(a.shape); A=np.ones(a.shape); H,W=a.shape; mn=c.min(-1); yy,xx=np.mgrid[0:H,0:W]; yy=yy/H; xx=xx/W
    if n in('laden','rechts'):
        m=L(n+'_m')[...,0]>.5; m=nd.binary_opening(m,np.ones((3,3))); c[m]=np.clip((.10+1.02*c[m])*WARM,0,.92); hell[m]=1; A[m]=.88
    if n=='laden': t=(mn>.52)&(yy>.18)&(yy<.31)&((xx>.23)&(xx<.37)|(xx>.68)&(xx<.80))
    elif n=='blende': t=(mn>.52)&(yy>.35)&(yy<.85)&(((xx>.35)&(xx<.51))|((xx>.8)&(xx<.9))); s=(c[...,0]>.55)&(c[...,2]<.4)&(yy>.7); c[s]=(1,.80,.34); hell[s]=1
    elif n=='schild': t=(mn>.45)&(yy<.46)&(xx>.09)&(xx<.90)&((yy<.19)&(yy>.02)&(xx<.86)&(xx>.12)|(yy>.26)&(yy<.39)|(yy>.415)); s=(c[...,0]>.5)&(c[...,2]<.4)&(yy<.05); c[s]=(1,.80,.34); hell[s]=1; p2=(yy<.2)&~t&~s; c[p2]*=1.25
    elif n=='automat': t=(mn>.55)&(yy<.05); s=(xx>.06)&(xx<.62)&(yy>.08)&(yy<.68); c[s]=np.clip(.36+.85*c[s],0,1); hell[s]=1
    elif n=='saeule': t=np.zeros(a.shape,bool); s=(xx>.2)&(xx<.69)&(yy>.09)&(yy<.20)&(mn>.35); c[s]=(.72,.95,.80); hell[s]=1; s=(xx>.2)&(xx<.69)&(yy>.09)&(yy<.20)&(mn<=.35); c[s]=(.1,.16,.13); hell[s]=1
    elif n=='decke': t=mn>.85; c[t]=1
    else: t=np.zeros(a.shape,bool)
    hell[t]=1; c[t]=np.clip(c[t]*1.35,0,1)*np.array([1,.97,.90])
    bad=a<.6
    if bad.any(): i=nd.distance_transform_edt(bad,return_distances=False,return_indices=True); c=c[i[0],i[1]]; hell=hell[i[0],i[1]]; A=A[i[0],i[1]]
    w=c*(np.array([.78,.72,.64]) if n=='boden' else .80); m=w.max(-1,keepdims=True); w=w*np.minimum(1,.57/np.maximum(m,1e-3)); k=hell[...,None]>.5; out[n]=(np.concatenate([np.clip(np.where(k,c,w),0,1),A[...,None]],2)*255).astype('uint8')
def flach(c,h=8,w=8): return np.dstack([np.full((h,w),int(v*255),'uint8') for v in (*c,1)])
out['schwarz']=flach((.045,.05,.055)); P=flach((.52,.40,.10),64,12); P[12:20]=P[34:42]=(14,15,17,255); out['streifen']=P; out['rost']=flach((.40,.17,.08),24,8)
S=sorted(out.items(),key=lambda e:-e[1].shape[0]); W=1024; T=np.full((3000,W,4),(20,20,24,255),'uint8'); reg={}; y=0; offen=[]
for n,a in S:
    h,w=a.shape[0]+4,a.shape[1]+4; z=next((s for s in offen if s[0]+w<=W and h<=s[2]),None)
    if not z: z=[0,y,h]; offen.append(z); y+=h
    T[z[1]:z[1]+h,z[0]:z[0]+w]=np.pad(a,((2,2),(2,2),(0,0)),'edge'); reg[n]=[z[0]+2,z[1]+2,w-4,h-4]; z[0]+=w
im=Image.fromarray(T[:y]); im.save('tank.webp',quality=76,method=6,exact=True); json.dump(dict(W=W,H=y,reg=reg),open('regionen.json','w')); import os; print(W,y,os.path.getsize('tank.webp')//1024,'KB'); im.convert('RGB').save('../n1.png')
