# Strand für «Realistic»: palme.webp (zwei grüne Wedel, ein trockener, Rinde) und sand.webp/sandn.webp. Fotos: Poly Haven palm_tree_bark, coast_sand_02, aerial_beach_01 (CC0)
import numpy as np,os
from PIL import Image,ImageDraw,ImageFilter
K=3; W=1024
def wedel(H,seed,trocken=False):
    r=np.random.RandomState(seed); w,h=W*K,H*K; c=Image.new('RGB',(w,h),(70,92,34) if not trocken else (120,92,56)); a=Image.new('L',(w,h),0); dc=ImageDraw.Draw(c); da=ImageDraw.Draw(a); m=h/2; n=74
    B=[]
    for i in range(n):
        for s in (-1,1):
            u=(i+.5+r.uniform(-.3,.3))/n; x=w*(.075+.90*u); L=m*.97*min(1,.30+u*3.2)*(1-max(0,u-.62)**1.5*2.9)*r.uniform(.86,1.04); L=max(L,m*.18); w0=np.radians(62-34*u+r.uniform(-6,6)); 
            if trocken and r.rand()<.28: L*=r.uniform(.3,.7)
            B.append((r.rand(),x,s,L,w0,u))
    for _,x,s,L,w0,u in sorted(B):
        N=9; P=[(x,m)]; an=w0; 
        for k in range(N): an-=np.radians(r.uniform(1.0,3.6)); st=L/np.sin(w0)/N*.93; P.append((P[-1][0]+np.cos(an)*st,P[-1][1]+s*np.sin(an)*st))
        P=np.array(P); P[:,1]=np.clip(P[:,1],2,h-3); b=K*r.uniform(3.0,4.3)*(1.25 if not trocken else .8); t=np.linspace(0,1,N+1); br=b*np.minimum(1,.45+t*4)*(1-t**2.6)+.4; d=np.gradient(P,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-6; q=np.stack([-d[:,1],d[:,0]],1)
        v=r.uniform(.72,1.18); g=np.array([74,104,34]) if not trocken else np.array([146,112,68]); g=g*v+(np.array([26,14,-4])*max(0,r.normal(.0,.6)) if not trocken else 0)
        for side,f in ((1,1.10),(-1,.84)):
            for k in range(N):
                poly=[tuple(P[k]),tuple(P[k+1]),tuple(P[k+1]+q[k+1]*br[k+1]*side),tuple(P[k]+q[k]*br[k]*side)]; tt=(k+.5)/N; col=g*f*(1.02-.10*tt)+np.array([34,20,4])*(tt**5); dc.polygon(poly,fill=tuple(int(max(0,min(255,z))) for z in col)); da.polygon(poly,fill=255)
        dc.line([tuple(p) for p in P[:-1]],fill=tuple(int(min(255,z)) for z in g*1.35+10),width=max(1,K//2))
    for k in range(200):
        u0,u1=k/200,(k+1)/200; b=K*(8.5*(1-u0)**.8+1.4); col=(150,150,84) if not trocken else (164,132,86); dc.rectangle([w*u0*.985,m-b,w*u1*.985+2,m+b],fill=tuple(int(z*.78) for z in col)); dc.rectangle([w*u0*.985,m-b*.45,w*u1*.985+2,m+b*.30],fill=col); da.rectangle([w*u0*.985,m-b,w*u1*.985+2,m+b],fill=255)
    c=np.asarray(c.resize((W,H),Image.LANCZOS)).astype(float); a=np.asarray(a.resize((W,H),Image.LANCZOS)).astype(float)
    n0=np.asarray(Image.fromarray((r.rand(H//8,W//8)*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(float)/255; c*=(.86+.28*n0)[...,None]; return np.dstack([c.clip(0,255),a]).astype('uint8')
R=np.asarray(Image.open('tex/palm_tree_bark_Diffuse.jpg').convert('RGB').resize((224,1024),Image.LANCZOS)).astype(float); R=np.rot90(R).copy(); R=R*np.array([.82,.76,.68]); T=np.zeros((1024,1024,4),'uint8'); T[0:320]=wedel(320,3); T[320:640]=wedel(320,8); T[640:800]=wedel(160,5,True); T[800:]=np.dstack([R.clip(0,255),np.full((224,1024),255)]).astype('uint8')
Image.fromarray(T).save('palme.webp',quality=78,method=6,exact=False)
s=640; A=np.asarray(Image.open('tex/coast_sand_02_Diffuse.jpg').convert('RGB').resize((s,s),Image.LANCZOS)).astype(float); low=np.asarray(Image.fromarray(A.astype('uint8')).filter(ImageFilter.GaussianBlur(60))).astype(float); A=(A-low*.6+A.mean((0,1))*.6); Image.fromarray(A.clip(0,255).astype('uint8')).save('sand.webp',quality=76,method=6)
n1=np.asarray(Image.open('tex/coast_sand_02_nor_gl.jpg').convert('RGB').resize((s,s),Image.LANCZOS)).astype(float); n2=np.asarray(Image.open('tex/aerial_beach_01_nor_gl.jpg').convert('RGB').resize((s,s),Image.LANCZOS)).astype(float); ro=np.asarray(Image.open('tex/coast_sand_02_Rough.jpg').convert('L').resize((s,s))).astype(float)
N=(n1[...,:2]-127.5)*.8+(n2[...,:2]-127.5)*.8+127.5; Image.fromarray(np.dstack([N,ro]).clip(0,255).astype('uint8')).save('sandn.webp',quality=80,method=6)
print({f:os.path.getsize(f)//1024 for f in ('palme.webp','sand.webp','sandn.webp')})
