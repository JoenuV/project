# Rückleuchten des AE86: im 3D-Modell fast rosa, hier kräftig rot und orange wie echtes Glas. Nur die untere Bildhälfte (hinten), Chrom und Schild bleiben
import sys,numpy as np
from PIL import Image
f=sys.argv[1]; m=Image.open(f); a=np.asarray(m.convert('RGB')).astype(float); H,W=a.shape[:2]; y,x=np.mgrid[0:H,0:W]; r,g,b=a[...,0],a[...,1],a[...,2]
box=(y>H*.66)&(y<H*.94)&(((x>W*.15)&(x<W*.36))|((x>W*.64)&(x<W*.85))); s=(r-np.minimum(g,b))/np.maximum(r,1); k=np.clip((s-.10)/.14,0,1)*box; aussen=((x<W*.20)|(x>W*.80)).astype(float)
l=np.clip(a.max(-1)*1.45+18,0,255); rot=np.stack([l,l*.13,l*.11],-1); ora=np.stack([l,l*.42,l*.07],-1); z=rot*(1-aussen[...,None])+ora*aussen[...,None]; a=a*(1-k[...,None])+z*k[...,None]
Image.fromarray(a.clip(0,255).astype('uint8')).save(f,quality=92,method=6)
