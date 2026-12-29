# Höhenkarte rund um die Strecke (GSI, Kacheln dem5a/dem10b), alle 32 m ein Wert
import math,io,urllib.request,base64,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
N=np.load('neu.npy'); x0,y0=N[0,:2]; lat0,lon0=36.48,138.885; kx=111320*math.cos(math.radians(lat0)); ky=110950; Z=14; n=2**Z; cache={}
def kachel(x,y):
    if (x,y) in cache: return cache[x,y]
    r=None
    for q in ('dem10b_png','dem_png'):
        try: r=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f'https://cyberjapandata.gsi.go.jp/xyz/{q}/{Z}/{x}/{y}.png',headers={'User-Agent':'ref-lookup/1.0'}),timeout=20).read())).convert('RGB')).astype(int); break
        except Exception as e: print(q,x,y,e)
    v=r[...,0]*65536+r[...,1]*256+r[...,2]; h=np.where(v<2**23,v*.01,(v-2**24)*.01); h[v==2**23]=np.nan; cache[x,y]=h; return h
G=32.; RAND=420; gx=np.arange(N[:,0].min()-RAND,N[:,0].max()+RAND,G); gy=np.arange(N[:,1].min()-RAND,N[:,1].max()+RAND+900*0,G)
X,Y=np.meshgrid(gx,gy); lon=X/kx+lon0; lat=Y/ky+lat0; px=(lon+180)/360*n*256; py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n*256
tx0,tx1,ty0,ty1=int(px.min()//256),int(px.max()//256),int(py.min()//256),int(py.max()//256); print('Kacheln',(tx1-tx0+1)*(ty1-ty0+1))
A=np.block([[kachel(x,y) for x in range(tx0,tx1+1)] for y in range(ty0,ty1+1)]); print('Lücken',np.isnan(A).sum()); A=np.where(np.isnan(A),np.nanmean(A),A); A=nd.gaussian_filter(A,1.2)
H=nd.map_coordinates(A,[py-ty0*256-.5,px-tx0*256-.5],order=1); H=H-N[0,2]; print(H.shape,H.min(),H.max())
R=nd.map_coordinates(H,[(N[:,1]-gy[0])/G,(N[:,0]-gx[0])/G],order=1)-(N[:,2]-N[0,2]); print('Karte gegen Strasse: Mittel %.1f, 5%%/95%% %.1f/%.1f'%(R.mean(),*np.percentile(R,[5,95])))
# Zeilen von Nord nach Süd (z wächst nach Süden), Meter mal 2 als Differenz, ein Byte je Wert, sonst Ausreisser gekappt
Q=np.round(H[::-1]).astype(int); d=np.diff(Q,axis=1,prepend=np.zeros((Q.shape[0],1),int)); d[1:,0]=np.diff(Q[:,0]); erste=int(Q[0,0]); d[0,0]=0; print('grösste Stufe',abs(d).max()); assert abs(d).max()<=127
import json
B=base64.b64encode((d+128).astype('uint8').tobytes()).decode(); json.dump({'x':float(gx[0]-x0),'z':float(-(gy[-1]-y0)),'g':G,'w':Q.shape[1],'h':Q.shape[0],'y':erste,'d':B},open('dem.json','w')); print(len(B)//1024,'KB')
im=Image.fromarray(((H[::-1]-H.min())/(H.max()-H.min())*255).astype('uint8')).resize((Q.shape[1]*6,Q.shape[0]*6)); from PIL import ImageDraw; d2=ImageDraw.Draw(im); d2.line([((p[0]-gx[0])/G*6,(gy[-1]-p[1])/G*6) for p in N],fill=255,width=2); im.save('../n1.png')
