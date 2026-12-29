import { MeshoptSimplifier as S } from 'meshoptimizer'; import fs from 'fs'; await S.ready;
const [f,ziel]=process.argv.slice(2),n=JSON.parse(fs.readFileSync(f+'.json')),P=new Float32Array(fs.readFileSync(f+'.p').buffer.slice(0)),I=new Uint32Array(fs.readFileSync(f+'.i').buffer.slice(0));
const p=new Float32Array(n.v*3);p.set(P.subarray(0,n.v*3));const i=new Uint32Array(n.t*3);i.set(I.subarray(0,n.t*3));const [o,err]=S.simplify(i,p,3,+ziel*3,.25,[]);fs.writeFileSync(f+'.o',Buffer.from(new Uint32Array(o).buffer));console.log(f,n.t,'->',o.length/3,'Fehler',err.toFixed(4));
