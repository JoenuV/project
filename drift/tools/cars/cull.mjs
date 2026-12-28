// Welche Dreiecke sieht man von aussen? Kleiner Rasterer mit Tiefenpuffer. see[t] = Bildpunkte von vorn minus von hinten
export function cull(P,T,n,views,res,L){ // P: 9 Zahlen je Dreieck
 const front=new Uint32Array(n),back=new Uint32Array(n),Z=new Float32Array(res*res),I=new Int32Array(res*res),s=res/(L*1.08);
 for(const [d,skip] of views){const [dx,dy,dz]=d,up=Math.abs(dy)>.99?[0,0,1]:[0,1,0];let rx=up[1]*dz-up[2]*dy,ry=up[2]*dx-up[0]*dz,rz=up[0]*dy-up[1]*dx,l=Math.hypot(rx,ry,rz);rx/=l;ry/=l;rz/=l;const ux=dy*rz-dz*ry,uy=dz*rx-dx*rz,uz=dx*ry-dy*rx;Z.fill(-1e9);I.fill(-1);
  for(let t=0;t<n;t++){if(skip&&skip[t])continue;const o=t*9;const X=[0,0,0],Y=[0,0,0],D=[0,0,0];for(let k=0;k<3;k++){const x=P[o+k*3],y=P[o+k*3+1]-.6,z=P[o+k*3+2];X[k]=(x*rx+y*ry+z*rz)*s+res/2;Y[k]=(x*ux+y*uy+z*uz)*s+res/2;D[k]=x*dx+y*dy+z*dz}
   const A=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]);const x0=Math.max(0,Math.ceil(Math.min(...X)-.5)),x1=Math.min(res-1,Math.floor(Math.max(...X)-.5)),y0=Math.max(0,Math.ceil(Math.min(...Y)-.5)),y1=Math.min(res-1,Math.floor(Math.max(...Y)-.5));if(Math.abs(A)<1e-9)continue;
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=x+.5,b=y+.5,w0=((X[1]-a)*(Y[2]-b)-(X[2]-a)*(Y[1]-b))/A,w1=((X[2]-a)*(Y[0]-b)-(X[0]-a)*(Y[2]-b))/A,w2=1-w0-w1;if(w0<0||w1<0||w2<0)continue;const q=w0*D[0]+w1*D[1]+w2*D[2],i=y*res+x;if(q>Z[i]){Z[i]=q;I[i]=A>0?t*2:t*2+1}}}
  for(let i=0;i<I.length;i++){const v=I[i];if(v<0)continue;if(v&1)back[v>>1]++;else front[v>>1]++}}
 return{front,back}}
export const dirs=()=>{const l=[];for(const [e,n,o] of [[-6,14,.1],[8,20,0],[24,20,.16],[45,16,0],[68,8,.2]])for(let i=0;i<n;i++){const a=(i/n)*6.28319+o,r=e*Math.PI/180;l.push([Math.sin(a)*Math.cos(r),Math.sin(r),Math.cos(a)*Math.cos(r)])}l.push([0,1,0]);return l};
