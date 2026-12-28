import sys,numpy as np,colorsys
from PIL import Image
def m(f,box=None):
    a=np.asarray(Image.open(f).convert('RGB').resize((640,360),3)).astype(float)/255; l=a@np.array([.2126,.7152,.0722]); mx=a.max(-1); mn=a.min(-1); s=(mx-mn)/np.maximum(mx,.02)
    r=a[250:350,60:200].reshape(-1,3); r2=a[250:350,440:580].reshape(-1,3); road=np.concatenate([r,r2]); rl=road@np.array([.2126,.7152,.0722])
    g=(a[...,1]>a[...,0]*1.03)&(a[...,1]>a[...,2]*1.15)&(l>.08); G=a[g]; sky=a[8:70].reshape(-1,3)
    gx=np.abs(np.diff(l,axis=1)).mean(); 
    return dict(p5=np.percentile(l,5),med=np.median(l),p95=np.percentile(l,95),sat=s.mean(),strasse=np.median(rl),strRB=np.median(road[:,0])-np.median(road[:,2]),gruenHell=np.median(G@np.array([.2126,.7152,.0722])) if len(G)>300 else np.nan,gruenSat=np.median(((G.max(-1)-G.min(-1))/G.max(-1))) if len(G)>300 else np.nan,himmel=np.median(sky@np.array([.2126,.7152,.0722])),kanten=gx*100)
def zeig(t,L):
    R=[m(f) for f in L]; print(t.ljust(9),' '.join(f'{k} {np.nanmean([r[k] for r in R]):.2f}' for k in R[0]))
if __name__=='__main__':
    G='gta/yt/'; zeig('GTA',[G+x+'.jpg' for x in ('7WlrxoKiyJI-2','LyAzTMOMX2Y-1','LyAzTMOMX2Y-2','SzqxC2w8ock-3','ectLs_OnjWI-1','NuuGDSumo8Y-2')])
    zeig('wir',[f'serie/{n}.png' for n in (1,5,13,17,21,27)])
    for n in (1,5,13,17,21,27): zeig(' '+str(n),[f'serie/{n}.png'])
