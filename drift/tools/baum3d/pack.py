import pickle,numpy as np,zlib,struct
B=pickle.load(open('baeume.pkl','rb')); r=np.random.RandomState(2); out=[]
for art,name in enumerate(('eiche','ahorn','tanne','zeder')):
    b=B[name]; v,f,c=b['v'].copy(),b['f'],b['c']; nadel=art>1; top=max(z[1]+np.abs(a[1])*1.6+np.abs(q[1])*1.6 for z,a,q,_,_ in c); fuss=v[v[:,1]<v[:,1].min()+.06*top]; m=np.array([fuss[:,0].mean(),0,fuss[:,2].mean()]); v=(v-m)/top; n=np.zeros_like(v); q=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); 
    for k in range(3): np.add.at(n,f[:,k],q)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    Z=np.array([(z-m)/top for z,*_ in c]); mitte=np.array([Z[:,0].mean(),np.quantile(Z[:,1],.42),Z[:,2].mean()]); R=np.quantile(np.linalg.norm((Z-mitte)*[1,.8,1],axis=1),.92)
    P=[v];N=[n];U=[np.zeros((len(v),2))];K=[np.c_[np.full(len(v),.75),np.zeros(len(v)),np.zeros(len(v))]];I=[f];o=len(v); reihe=r.permutation(len(c))
    for lage in (0,1):
        for j,i in enumerate(reihe):
            z,a,q,s,_=c[i]; z=(z-m)/top; a,q,s=a/top,q/top,s/top; rad=(z-mitte)*[1,.0 if nadel else 1,1]; rad=rad/(np.linalg.norm(rad)+1e-9)
            la,lq,ls=(np.linalg.norm(t) for t in (a,q,s)); da,dq,ds=a/la,q/lq,s/ls
            if nadel:
                if da@rad<0: da=-da
                x,y=da*la*2.25,(dq if lage==0 else ds)*max(lq,la*.55)*2.0*(1 if lage==0 else .8)
            else:
                g=max(la,(la+lq+ls)/3*1.05)*2.35; w=r.uniform(0,6.28); x0,y0=(da,dq) if lage==0 else (da*.3+ds,dq); x0=x0/np.linalg.norm(x0); y0=y0-x0*(x0@y0); y0/=np.linalg.norm(y0); x,y=(x0*np.cos(w)+y0*np.sin(w))*g,(-x0*np.sin(w)+y0*np.cos(w))*g*.95
            e=np.array([z-x-y,z+x-y,z+x+y,z-x+y]); nn=(e-mitte)*[1,1.1,1]; nn/=np.linalg.norm(nn,axis=1,keepdims=True); t=np.linalg.norm((e-mitte)*[1,.8,1],axis=1)/R; ao=np.clip(.34+.66*np.clip(t,0,1.1)**1.3,0,1)*(.80+.20*np.clip(e[:,1],0,1))
            rang=(j+.5)/len(c)*.5+.5*lage; P.append(e);N.append(nn);U.append(np.array([[0,0],[1,0],[1,1],[0,1.]]));K.append(np.c_[ao,np.full(4,[1,2,3,3][art]/8),np.full(4,rang)]);I.append(np.array([[0,1,2],[0,2,3]])+o);o+=4
    P,N,U,K,I=(np.concatenate(t) for t in (P,N,U,K,I)); print(name,'V',len(P),'T',len(I),'min',P.min(0).round(2),'max',P.max(0).round(2))
    out.append(struct.pack('<HH',len(P),len(I)*3)+np.round(np.clip(P,-1.6,1.6)*20000).astype('<i2').tobytes()+I.astype('<u2').tobytes()+np.round(N*127).astype('i1').tobytes()+np.round(U*255).astype('u1').tobytes()+np.round(K*255).clip(0,255).astype('u1').tobytes()+b'\0'*((-len(P)*8)%2))
d=b''.join(out); z=zlib.compressobj(9,zlib.DEFLATED,-15); d2=z.compress(d)+z.flush(); open('baum3d.bin','wb').write(d2); print(len(d)//1024,'KB ->',len(d2)//1024,'KB')
