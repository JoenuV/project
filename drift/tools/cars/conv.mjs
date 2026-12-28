import {load} from './glb.mjs';import {CFG} from './cfg.mjs';import {cull,dirs} from './cull.mjs';import {MeshoptSimplifier as MS} from 'meshoptimizer';import {writeFileSync} from 'node:fs';
await MS.ready;MS.useExperimentalFeatures=true;
const id=process.argv[2],C=CFG[id],{j,out,image}=load(`../glb/${id}.glb`),t0=Date.now();
const b=[[1e9,-1e9],[1e9,-1e9],[1e9,-1e9]];for(const o of out)for(let i=0;i<o.P.length;i++){const k=i%3;b[k][0]=Math.min(b[k][0],o.P[i]);b[k][1]=Math.max(b[k][1],o.P[i])}
const s=C.L/(b[2][1]-b[2][0]),cx=(b[0][0]+b[0][1])/2,cz=(b[2][0]+b[2][1])/2,sg=C.flip?1:-1,s4=4/C.L;
const srgb=(v)=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
// 1. Alles einsammeln, je Dreieck eine Klasse
const names=[],key=(c)=>{let i=names.indexOf(c);if(i<0){i=names.length;names.push(c)}return i};const PP=[],NN=[],K=[];
for(const o of out){const M=j.materials[o.mat],f=M.pbrMetallicRoughness?.baseColorFactor||[1,1,1,1],im=o.tex!==null?image(o.tex):null;const n=o.P.length/3,P=new Float64Array(n*3);for(let i=0;i<n;i++){P[i*3]=(o.P[i*3]-cx)*s*sg;P[i*3+1]=(o.P[i*3+1]-b[1][0])*s;P[i*3+2]=(o.P[i*3+2]-cz)*s*sg}
 for(let t=0;t<o.I.length;t+=3){const q=[o.I[t],o.I[t+1],o.I[t+2]],c=[0,1,2].map(k=>(P[q[0]*3+k]+P[q[1]*3+k]+P[q[2]*3+k])/3);let rgb=f.slice(0,3).map(srgb);if(im){let u=(o.uv[q[0]*2]+o.uv[q[1]*2]+o.uv[q[2]*2])/3,v=(o.uv[q[0]*2+1]+o.uv[q[1]*2+1]+o.uv[q[2]*2+1])/3;if(o.xf){u=u*(o.xf.scale?.[0]??1)+(o.xf.offset?.[0]??0);v=v*(o.xf.scale?.[1]??1)+(o.xf.offset?.[1]??0)}u-=Math.floor(u);v-=Math.floor(v);const e=(Math.min(im.height-1,v*im.height|0)*im.width+Math.min(im.width-1,u*im.width|0))*4;rgb=[0,1,2].map(k=>im.data[e+k]/255*rgb[k])}
  let k=C.cls(o.mat,c,rgb);if(k==='x')continue;if(k==='q'){const Q=['12151e','2b2f3c','59627a','99a3b8','c8cfdd','a8323c','2c56b8','d9822b'];let bq=0,be=9;Q.forEach((h,i)=>{const e=[0,2,4].reduce((a,p,x)=>a+(parseInt(h.slice(p,p+2),16)/255-Math.min(1,rgb[x]))**2,0);if(e<be){be=e;bq=i}});k='p:'+Q[bq]}
  if(k==='d'||k==='t'||k==='h'){const A=[0,1,2].map(e=>P[q[1]*3+e]-P[q[0]*3+e]),B=[0,1,2].map(e=>P[q[2]*3+e]-P[q[0]*3+e]),g=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],l=Math.hypot(...g)||1;if(k==='d'&&Math.abs(g[0])/l>.86||Math.abs(c[2])<1.2)k=c[2]>0?'p:a3141f':'p:d9822b'}
  K.push(key(k));for(const i of q){PP.push(P[i*3],P[i*3+1],P[i*3+2]);if(o.N)NN.push(o.N[i*3]*sg,o.N[i*3+1],o.N[i*3+2]*sg);else NN.push(0,0,0)}}}
let n=K.length;const P=Float64Array.from(PP),N=Float64Array.from(NN);console.log(id,'Dreiecke',n,names.join(' '),(Date.now()-t0)+'ms');
const isW=names.map(k=>k[0]==='w');
// 2. Räder: Mitte und Radius je Rad
const wc=[];for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const q=[[9,-9],[9,-9],[9,-9]];for(let t=0;t<n;t++)if(isW[K[t]]&&Math.sign(P[t*9])===sx&&Math.sign(P[t*9+2])===sz)for(let k=0;k<9;k++){q[k%3][0]=Math.min(q[k%3][0],P[t*9+k]);q[k%3][1]=Math.max(q[k%3][1],P[t*9+k])}wc.push({x:(q[0][0]+q[0][1])/2,y:(q[1][0]+q[1][1])/2,z:(q[2][0]+q[2][1])/2,W:q[0][1]-q[0][0],R:(q[1][1]-q[1][0])/2})}
console.log(' Räder',wc.map(w=>Object.values(w).map(v=>v.toFixed(3)).join('/')).join('  '));
// 3. Sichtbarkeit
const V=dirs(),glass=names.map(k=>k==='g');let views=V.map(d=>[d,null]);if(C.open){const sk=new Uint8Array(n);for(let t=0;t<n;t++)sk[t]=glass[K[t]]?1:0;views=[...views,...V.map(d=>[d,sk])]}
const {front,back}=cull(P,null,n,views,1100,C.L);const vis=new Uint8Array(n);let nv=0;
const vk=(i)=>Math.round(P[i]*2000)+','+Math.round(P[i+1]*2000)+','+Math.round(P[i+2]*2000),near=new Set();for(let t=0;t<n;t++)if(front[t]+back[t]>1)for(let k=0;k<3;k++)near.add(vk(t*9+k*3));for(let t=0;t<n;t++){let c=front[t]+back[t]>1?3:0;if(!c)for(let k=0;k<3;k++)if(near.has(vk(t*9+k*3)))c++;vis[t]=c>=3?1:0;nv+=vis[t]}
console.log(' sichtbar',nv,(Date.now()-t0)+'ms');
// 4. Je Gruppe verschweissen und vereinfachen
const pic=names.map(k=>'htdn'.includes(k));
function make(sel,target,err,org=[0,0,0],lock=false,wn=.22,flags=['Prune']){const map=new Map(),pos=[],nor=[],cls=[],idx=[];
 for(let t=0;t<n;t++){if(!sel(t))continue;const o=t*9;let flip=back[t]>front[t];const a=[P[o+3]-P[o],P[o+4]-P[o+1],P[o+5]-P[o+2]],c=[P[o+6]-P[o],P[o+7]-P[o+1],P[o+8]-P[o+2]];let g=[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];const l=Math.hypot(...g);if(l<1e-12)continue;if(glass[K[t]]){const cy=(P[o+1]+P[o+4]+P[o+7])/3-.75;flip=g[0]*(P[o]+P[o+3]+P[o+6])/3*1.6+g[1]*Math.max(.05,cy)+g[2]*(P[o+2]+P[o+5]+P[o+8])/3*.5<0}g=g.map(v=>v/l*(flip?-1:1));
  const tri=[];for(const k of flip?[0,2,1]:[0,1,2]){let m=[N[o+k*3],N[o+k*3+1],N[o+k*3+2]],h=Math.hypot(...m);if(h<.1)m=g;else m=m.map(v=>v/h);const d=m[0]*g[0]+m[1]*g[1]+m[2]*g[2];if(d<0)m=m.map(v=>-v);if(Math.abs(d)<.35)m=g;const p=[P[o+k*3]-org[0],P[o+k*3+1]-org[1],P[o+k*3+2]-org[2]];const q=p.map(v=>Math.round(v*4000)).join()+'|'+m.map(v=>Math.round(v*12)).join()+'|'+K[t];let i=map.get(q);if(i===undefined){i=pos.length/3;map.set(q,i);pos.push(...p);nor.push(...m);cls.push(K[t])}tri.push(i)}
  if(tri[0]!==tri[1]&&tri[1]!==tri[2]&&tri[0]!==tri[2])idx.push(...tri)}
 const Pf=Float32Array.from(pos),Nf=Float32Array.from(nor),I=Uint32Array.from(idx);let r=[I,0];if(idx.length/3>target){r=MS.simplifyWithAttributes(I,Pf,3,Nf,3,[wn,wn,wn],lock?Uint8Array.from(cls.map(k=>pic[k]?1:0)):null,target*3,err,flags);}
 const used=new Map(),oi=[];for(const i of r[0]){let k=used.get(i);if(k===undefined){k=used.size;used.set(i,k)}oi.push(k)}const op=new Array(used.size),on=new Array(used.size),oc=new Array(used.size);for(const [i,k] of used){op[k]=[Pf[i*3],Pf[i*3+1],Pf[i*3+2]];on[k]=[Nf[i*3],Nf[i*3+1],Nf[i*3+2]];oc[k]=cls[i]}
 console.log('  Netz',idx.length/3,'→',oi.length/3,'Ecken',op.length,'Fehler',(r[1]).toFixed(4));return{pos:op,nor:on,cls:oc.map(k=>names[k]),idx:oi}}
const main=names.map(k=>k==='p:aab3c4'||k==='p:12151e'),paint=names.map(k=>k[0]==='p');
const join=(l)=>{const o={pos:[],nor:[],cls:[],idx:[]};for(const m of l){const b=o.pos.length;o.pos.push(...m.pos);o.nor.push(...m.nor);o.cls.push(...m.cls);for(const i of m.idx)o.idx.push(i+b)}return o};
const sel=(f)=>(t)=>vis[t]&&!isW[K[t]]&&f(K[t]);
const lod=()=>join([...(id==='delo'?[make(sel(k=>main[k]),4200,.014),make(sel(k=>paint[k]&&!main[k]),5200,.12)]:[make(sel(k=>paint[k]),C.tris??6600,.02)]),make(sel(k=>glass[k]),420,.006,[0,0,0],false,.2),make(sel(k=>pic[k]),900,.01)]);
const body=lod();
const w=wc[1],isT=names.map(k=>k==='w:14161e'); // vorne rechts (+x aussen); der Reifen entsteht im Spiel (rund), aus der Datei kommt nur die Felge
const at=(t)=>Math.sign(P[t*9])===1&&Math.hypot(P[t*9+1]-w.y,P[t*9+2]-w.z)<w.R*1.05,tx=[9,-9];let rr=0;for(let t=0;t<n;t++)if(isW[K[t]]&&at(t))for(let k=0;k<3;k++){const x=P[t*9+k*3]-w.x,r=Math.hypot(P[t*9+k*3+1]-w.y,P[t*9+k*3+2]-w.z);if(isT[K[t]]){if(r>w.R*.85){tx[0]=Math.min(tx[0],x);tx[1]=Math.max(tx[1],x)}}else rr=Math.max(rr,r)}
const wheel=make(t=>isW[K[t]]&&!isT[K[t]]&&front[t]+back[t]>0&&at(t)&&P[t*9]-w.x>-.06&&(id!=='delo'||[0,3,6].every(k=>Math.hypot(P[t*9+k+1]-w.y,P[t*9+k+2]-w.z)<.222)),C.rim??1500,.03,[w.x,w.y,w.z],false,.15,[]);console.log(' Reifen',tx.map(v=>v.toFixed(3)).join('..'),'R',w.R.toFixed(3),'Felge',rr.toFixed(3));
writeFileSync(`${id}.json`,JSON.stringify({id,s,cx,cz,by:b[1][0],sg,wc,body,wheel,tyre:[tx[0],tx[1],rr]}));console.log(' fertig',(Date.now()-t0)+'ms');
