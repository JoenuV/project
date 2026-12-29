import sys,glob
from PIL import Image
import numpy as np
P='/tmp/claude-0/s/727900583415/scratchpad/perf/'
for f in sorted(glob.glob(P+sys.argv[2]+'_*.png')):
    g=f.replace('/'+sys.argv[2]+'_','/'+sys.argv[1]+'_')
    try: a=np.asarray(Image.open(g).convert('RGB')).astype(int)
    except Exception: continue
    b=np.asarray(Image.open(f).convert('RGB')).astype(int); d=abs(a-b).max(-1); print(f.split('/')[-1],'mittel %.3f max %d Anteil>8: %.2f%%'%(d.mean(),d.max(),(d>8).mean()*100))
