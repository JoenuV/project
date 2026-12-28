# HDRI aufbereiten: hellste Stelle suchen (Sonne, Mond), auf die Richtung im Spiel drehen, Sonne herausnehmen und als gerichtetes Licht merken, Rest als Logarithmus in WebP
import numpy as np, json, math
from rd import read
from PIL import Image
AT=math.atan2(.441,.897) # Richtung der Sonne im Spiel: x .441, z -.897
SRC={'tag':('kloofendal_48d_partly_cloudy_puresky',40),'grau':('kloofendal_overcast_puresky',6),'abend':('qwantani_dusk_2_puresky',6),'nacht':('qwantani_moon_noon_puresky',14),'neon':('shanghai_bund',30)}
meta={}
for k,(f,T) in SRC.items():
    a=read(f+'_2k.hdr'); H,W=a.shape[:2]; l=a@np.array([.2126,.7152,.0722]); th=(np.arange(H)+.5)/H*np.pi; dw=(np.sin(th)*(np.pi/H)*(2*np.pi/W))[:,None]
    up=l.copy(); up[int(H*.5):]=0; hot=np.maximum(up-np.percentile(up[:H//2],97),0)**2*dw if k!='neon' else np.maximum(up-T,0)*dw
    y,x=np.unravel_index((hot).argmax(),l.shape); u=x/W; shift=int(round((AT/(2*np.pi)+.5-u)*W)); a=np.roll(a,shift,1); l=np.roll(l,shift,1); el=90-(y+.5)/H*180
    med=float((l[:H//2]*dw[:H//2]).sum()/dw[:H//2].sum()/W); c=med*T; over=np.maximum(l-c,0)/np.maximum(l,1e-9); E=(a*over[...,None]*dw[...,None])[:H//2].sum((0,1)); b=a*(1-over[...,None])
    az=AT; d=[math.sin(az)*math.cos(math.radians(el)),math.sin(math.radians(el)),-math.cos(az)*math.cos(math.radians(el))]
    s=1/med; M=float(b.max()*s); q=np.log2(1+b*s*4)/np.log2(1+M*4); im=Image.fromarray((q*255+.5).clip(0,255).astype('uint8'))
    if k=='neon': im=im.resize((1024,512),Image.LANCZOS)
    else: im=im.crop((0,0,2048,576)) # bis knapp unter den Horizont, darunter setzt das Spiel den Boden ein
    im.save(k+'.webp',quality=90,method=6); import os
    amb=(b*s*dw[...,None])[:H//2].sum((0,1))/np.pi; meta[k]={'dir':[round(v,4) for v in d],'sun':[round(float(v*s),4) for v in E],'max':round(M,3)}
    print(k,os.path.getsize(k+'.webp')>>10,'KB Höhe',round(el,1),'Sonne',meta[k]['sun'],'Himmel',amb.round(2),'max',round(M,1),'median',med)
json.dump(meta,open('env.json','w'))
W=Image.new('RGB',(2048,1500)); y=0
for k in SRC: i=Image.open(k+'.webp').resize((1024,288 if k!='neon' else 512)); W.paste(i,(1024*(list(SRC).index(k)%2),y)); y+=(300 if list(SRC).index(k)%2 else 0)
W.crop((0,0,2048,1120)).save('../n1.png')
