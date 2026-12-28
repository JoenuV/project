# Himmel ohne Klötzchen: Helligkeit scharf in Graustufen, Farbe klein und weich darunter (real.js setzt beides wieder zusammen). Aufruf: himmel.py ordner ziel
import numpy as np,sys,os,re
from PIL import Image
from scipy import ndimage as nd
import runpy
GAIN=3 # so viel kräftiger sind die Wolken gespeichert
def packen(q,ziel):
    H,W,_=q.shape; g=lambda a,s:nd.gaussian_filter(a,s,mode=('nearest','wrap')); m=q.max(-1); b=np.stack([g(m,6)*g(q[...,k],28)/g(m,28) for k in range(3)],-1)[4::8,4::8]; h,w,_=b.shape # Farbe sehr weich
    b=np.round(b*255)/255; up=lambda b:np.stack([nd.map_coordinates(np.pad(b[...,k],((0,0),(1,2)),'wrap'),np.meshgrid(((np.arange(H)-4)/8).clip(0,h-1.001),(np.arange(W)-4)/8+1,indexing='ij'),order=1) for k in range(3)],-1)
    o=np.zeros((H+2*h,W,3)); o[H:]=b.mean(); Y=m; big=np.stack([nd.zoom(b[...,k],2,order=1) for k in range(3)],-1)
    for k in range(3): o[H:,k*2*w:(k+1)*2*w]=big[...,k][...,None] # Rot, Grün, Blau nebeneinander in Grau, doppelt gross
    _=(0)
    # erst den Verlauf speichern, dann die Wolken gegen das, was davon wirklich ankommt: so gleichen sie dessen Fehler aus
    for n in range(2):
        o[:H]=((Y-up(b).max(-1))*GAIN+.5).clip(0,1)[...,None]; Image.fromarray((o*255+.5).clip(0,255).astype('uint8')).save(ziel,quality=96,method=6,use_sharp_yuv=True); r=np.asarray(Image.open(ziel).convert('RGB')).astype(float)/255; b=np.stack([r[H:,k*2*w:(k+1)*2*w,1].reshape(h,2,w,2).mean((1,3)) for k in range(3)],-1)
    B=up(b); y=B.max(-1)+(nd.gaussian_filter(r[:H,:,1],.7,mode=('nearest','wrap'))-.5)/GAIN; print(ziel,os.path.getsize(ziel)//1024,'KB Fehler',abs(y-Y).mean().round(4),'abgeschnitten',((o[:H]<=0)|(o[:H]>=1)).mean().round(4)); return y,Y
if __name__=='__main__':
    t=open('neu/env.py').read(); a=re.search(r"^\s*im\.save\(k\+'\.webp'.*$",t,re.M).group(0); 
    for p,raus in (('env.py',['abend','nacht','grau']),('neu/env.py',['tag'])):
        t=open(p).read(); m=re.search(r"^( *)im\.save\(k\+'\.webp'[^;\n]*",t,re.M); t=t.replace(m.group(0),m.group(1)+"FERTIG(k,q)"); g={'__name__':'x','FERTIG':lambda k,q:Q.__setitem__(k,q)}; Q={}
        os.chdir(os.path.dirname(os.path.abspath(p))); sys.path.insert(0,os.getcwd())
        try: exec(compile(t,p,'exec'),g)
        except Exception as e: print('Ende nach',list(Q),type(e).__name__,str(e)[:80])
        os.chdir('/tmp/claude-0/s/727900583415/scratchpad/hdr'); os.makedirs('pack',exist_ok=True)
        for k in raus:
            if k in Q: packen(Q[k][:576],f'pack/{k}.webp')
