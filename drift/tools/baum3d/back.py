# Aus gescannten Bäumen (Poly Haven, CC0) leichte 3D-Bäume: Holz vereinfacht, Laub zu Büscheln zusammengefasst
import json,sys,subprocess,numpy as np
from scipy.cluster.vq import kmeans2
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
P='/tmp/claude-0/s/727900583415/scratchpad/ph/'; T={5123:np.uint16,5125:np.uint32,5126:np.float32,5121:np.uint8}
def lade(d,mesh,wahl):
    g=json.load(open(f'{P}{d}/{d}.gltf')); B=np.memmap(f'{P}{d}/{d}.bin',mode='r',dtype='u1')
    def acc(i,n): a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t=T[a['componentType']]; return np.frombuffer(B[o:o+a['count']*n*np.dtype(t).itemsize].tobytes(),t).reshape(-1,n)
    r=[]
    for p in g['meshes'][mesh]['primitives']:
        if wahl(g['materials'][p['material']]['name']): r.append((acc(p['attributes']['POSITION'],3).astype(float),acc(p['indices'],1).ravel().astype(np.int64).reshape(-1,3)))
    v=np.concatenate([a for a,_ in r]); o=np.cumsum([0]+[len(a) for a,_ in r]); return v,np.concatenate([i+k for (_,i),k in zip(r,o)])
def holz(name,v,f,ziel,rmin):
    q,inv=np.unique(np.round(v,4),axis=0,return_inverse=True); f=inv.ravel()[f]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    n=len(q); _,l=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(n,n)),directed=False); a,b,c=q[f[:,0]],q[f[:,1]],q[f[:,2]]; A=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2; V=np.einsum('ij,ij->i',a,np.cross(b,c))/6; lf=l[f[:,0]]; m=lf.max()+1; Ar=np.bincount(lf,A,m); Vo=np.abs(np.bincount(lf,V,m)); rad=2*Vo/np.maximum(Ar,1e-9); ok=(rad>rmin)&(Ar>Ar.max()*.004); print(name,'Teile',m,'behalten',ok.sum(),'Dreiecke',ok[lf].sum())
    f=f[ok[lf]]; u,i2=np.unique(f,return_inverse=True); q=q[u]; f=i2.reshape(-1,3); q.astype('f4').tofile(name+'.p'); f.astype('u4').tofile(name+'.i'); json.dump({'v':len(q),'t':len(f)},open(name+'.json','w')); print(subprocess.run(['node','simpl.mjs',name,str(ziel)],capture_output=True,text=True).stdout.strip()); o=np.fromfile(name+'.o','u4').reshape(-1,3); u,i2=np.unique(o,return_inverse=True); return q[u],i2.reshape(-1,3)
def laub(v,f,K,seed):
    r=np.random.RandomState(seed); s=r.choice(len(f),60000,replace=False); a,b,c=(v[f[s,k]] for k in range(3)); m=(a+b+c)/3; w=np.linalg.norm(np.cross(b-a,c-a),axis=1); m=m[r.choice(len(m),26000,p=w/w.sum())]; ce,la=kmeans2(m,K,minit='++',seed=seed,iter=25); R=[]
    for k in range(K):
        q=m[la==k]
        if len(q)<12: continue
        z=q.mean(0); e,E=np.linalg.eigh(np.cov((q-z).T)); s=np.sqrt(np.maximum(e,1e-8)); R.append((z,E[:,2]*s[2],E[:,1]*s[1],E[:,0]*s[0],len(q)))
    return R
B={}
for name,d,mesh,h,l,ziel,rmin,K in (('eiche','island_tree_01',0,lambda n:not n.endswith('leaves'),lambda n:n.endswith('leaves'),300,.012,96),('ahorn','tree_small_02',0,lambda n:not n.endswith('leaves'),lambda n:n.endswith('leaves'),260,.010,88),('tanne','fir_tree_01',0,lambda n:'twig' not in n and 'dead' not in n,lambda n:'twig' in n,170,.02,104),('zeder','fir_tree_01',1,lambda n:'twig' not in n and 'dead' not in n,lambda n:'twig' in n,170,.02,96)):
    v,f=holz(name,*lade(d,mesh,h),ziel,rmin); c=laub(*lade(d,mesh,l),K,3); B[name]=dict(v=v,f=f,c=c); top=max(z[1]+np.abs(a[1])+np.abs(b[1]) for z,a,b,_,_ in c); print(name,'Holz V',len(v),'T',len(f),'Büschel',len(c),'Höhe',round(top,2))
import pickle; pickle.dump(B,open('baeume.pkl','wb'))
