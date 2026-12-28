import numpy as np,sys
from PIL import Image
def read(f):
    b=open(f,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); h,w=[int(v) for v in b[i:j].split()[1::2]]; p=j+1; o=np.zeros((h,w,4),np.uint8); a=np.frombuffer(b,np.uint8)
    for y in range(h):
        p+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(a[p]); p+=1
                if n>128: o[y,x:x+n-128,c]=a[p]; p+=1; x+=n-128
                else: o[y,x:x+n,c]=a[p:p+n]; p+=n; x+=n
    e=o[...,3].astype(float); return (o[...,:3]*np.where(e>0,2.0**(e-136),0)[...,None]).astype(np.float32)
if __name__=='__main__':
    import glob
    L=[f for f in sorted(glob.glob('*.hdr')) if open(f,'rb').read(2)==b'#?']; W=Image.new('RGB',(1536,266*((len(L)+2)//3)))
    from PIL import ImageDraw
    for k,f in enumerate(L):
        a=read(f); np.save(f[:-4]+'.npy',a); l=a.mean(2); m=np.percentile(l,60); q=a/(m*3+1e-9); q=q/(1+q); im=Image.fromarray((np.clip(q,0,1)**(1/2.2)*255).astype('uint8')).resize((512,256)); W.paste(im,(512*(k%3),266*(k//3))); y,x=np.unravel_index(l.argmax(),l.shape); print(f,a.shape,'max',l.max(),'median',np.median(l),'Sonne Höhe',90-y/a.shape[0]*180); ImageDraw.Draw(W).text((512*(k%3)+5,266*(k//3)+5),f,fill=(255,60,60))
    W.save('../n1.png')
