# Akina nach der echten Strasse: Präfekturstrasse 33 am Haruna, vom Pass nach Ikaho. Mittellinie und Laserhöhen: GSI Japan (weg.py). Massstab 1:1, nur Kehren unter RMIN werden aufgeweitet
import json,math,sys
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
w=json.load(open('weg.json')); hoe=json.load(open('hoehe.json')); P=np.array(w['fein']); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; D=4.
START,RMIN,ENG=float(sys.argv[1]),13.6,25.
def neu(Q,d):
    l=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; s=np.arange(0,l[-1],d); return np.c_[np.interp(s,l,Q[:,0]),np.interp(s,l,Q[:,1])],s
s0=np.arange(START,L[-1],D); Q=np.c_[np.interp(s0,L,P[:,0]),np.interp(s0,L,P[:,1])]; Q=nd.gaussian_filter1d(Q,1.1,axis=0,mode='nearest'); O=Q.copy(); n=len(Q)
soll=[(m,2*RMIN*math.sin(m*D/(2*RMIN))) for m in range(2,int(math.pi*RMIN/D)+1)]
for it in range(900):
    # Bögen nie enger als RMIN: Abstand über m Schritte mindestens so gross wie auf dem Kreis
    V=np.zeros_like(Q); C=np.zeros(n)
    for m,d in soll:
        a,b=Q[:-m],Q[m:]; e=b-a; l=np.hypot(*e.T); k=np.clip(d-l,0,None); g=(k/np.maximum(l,1e-6)/2)[:,None]*e; V[:-m]-=g; V[m:]+=g; C[:-m]+=k>0; C[m:]+=k>0
    Q=Q+V/np.maximum(C,1)[:,None]*.8
    # andere Strassenstücke mindestens ENG weg
    if it%3==0:
        for i,j in cKDTree(Q).query_pairs(ENG,output_type='ndarray'):
            if j-i<70/D: continue
            e=Q[j]-Q[i]; l=math.hypot(*e) or 1; g=e/l*(ENG-l)*.25; Q[i]-=g; Q[j]+=g
    for _ in range(4): # Schrittlänge
        for z in (0,1): a,b=Q[z:-1:2],Q[z+1::2]; e=b-a; l=np.hypot(*e.T); g=(((l-D)/l/2)*.9)[:,None]*e; a+=g; b-=g
    Q+=(O-Q)*.010; Q[1:-1]+=(Q[:-2]+Q[2:]-2*Q[1:-1])*.06
ab=np.hypot(*(Q-O).T); print('verschoben: Mittel %.1f m, höchstens %.1f m'%(ab.mean(),ab.max()))
F,sf=neu(Q,8.); hs=np.array(sorted(int(k) for k in hoe)); hv=np.array([hoe[str(k)] for k in hs],float); hv=nd.median_filter(hv,5); hv=nd.gaussian_filter1d(hv,2.6,mode='nearest'); T=cKDTree(Q); idx=T.query(F)[1]; y=np.interp(s0[idx],hs*10.,hv); y=nd.gaussian_filter1d(y,3,mode='nearest')
print('Länge %.0f m, Höhe %.0f bis %.0f m, steilste Stelle %.1f%%'%(8*(len(F)-1),y.max(),y.min(),abs(np.diff(y)).max()/8*100))
# Rund ums Ziel (8622 m) steht ein Parkplatz mit Haus: dort läuft die Strasse fast eben aus
sF=np.arange(len(F))*8.; eben=np.clip((sF-8490)/60,0,1)*np.clip((8760-sF)/60,0,1); y=y[0]+np.r_[0,np.cumsum(np.diff(y)*(1-.9*(eben[1:]+eben[:-1])/2))]
Z=np.round(np.c_[F[:,0]-F[0,0],-(F[:,1]-F[0,1]),y-y[0]]*10).astype(int); r=np.diff(Z,axis=0,prepend=Z[:1]); open('route.txt','w').write(';'.join(','.join(map(str,q)) for q in r.tolist())); np.save('neu.npy',np.c_[F,y]); np.save('alt.npy',O)
