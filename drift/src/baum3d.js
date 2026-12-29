import * as THREE from 'three';
import { inflateSync } from 'three/addons/libs/fflate.module.js';
import form from './natur/baum3d.bin';
import { baumMat } from './shader.js';
// Echte 3D-Bäume für «Realistic» und «2000s»: Stamm und Äste aus gescannten Bäumen (Poly Haven, CC0), das Laub als Büschel. Gebacken mit tools/baum3d.
// Nah steht der 3D-Baum, ab U.uNah blendet er in ein Bild vom gleichen Baum über. Alle Bäume einer Art im Abschnitt sind ein einziger Zeichenaufruf
let arten = null;
function open() {
  if (arten) return arten; arten = []; const raw = inflateSync(form), b = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length); let o = 0;
  const at = (T, n) => { const a = new T(b, o, n); o += a.byteLength; return a; };
  for (let k = 0; k < 4; k++) { const [v, n] = at(Uint16Array, 2), karten = [96, 88, 104, 96][k], P = at(Int16Array, v * 3), I = at(Uint16Array, n), N = at(Int8Array, v * 3), uv = at(Uint8Array, v * 2), K = at(Uint8Array, v * 3); arten.push({ halb: n - karten * 6, ganz: n, position: new THREE.BufferAttribute(Float32Array.from(P, (q) => q / 20000), 3), index: new THREE.BufferAttribute(I, 1), normal: new THREE.BufferAttribute(N, 3, true), uv: new THREE.BufferAttribute(uv, 2, true), k: new THREE.BufferAttribute(K, 3, true) }); }
  return arten;
}
// Welcher 3D-Baum zu welchem Bild gehört: Nadelbaum 0, 1, Laubbaum 4, 6 im Bild natur/baum.webp
export const BILD = [4, 6, 0, 1];
let stoff = null; export const baumStoff = () => (stoff ??= baumMat());
// l: [Art, x, y, z, Höhe, Breite, Drehung, Helligkeit, Kirsche, Hälfte des Abschnitts]. Jede Hälfte ist eine Gruppe für sich, so fällt früher weg, was weit weg ist
export function pflanzen(l) {
  const G = new THREE.Group(), A = open(); for (let j = 0; j < 8; j++) { const k = j >> 1, q = l.filter((t) => t[0] === k && t[9] === (j & 1)); if (!q.length) continue; const g = new THREE.InstancedBufferGeometry(), a = A[k]; for (const n of ['position', 'normal', 'uv', 'k']) g.setAttribute(n, a[n]); g.setIndex(a.index);
    const P = new Float32Array(q.length * 4), Q = new Float32Array(q.length * 4); q.forEach(([, x, y, z, h, w, r, t, kirsche], i) => { P.set([x, y, z, h], i * 4); Q.set([Math.cos(r), Math.sin(r), w, kirsche ? -t : t], i * 4); }); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(Q, 4)); g.instanceCount = q.length;
    const s = new THREE.Box3(); for (const t of q) s.expandByPoint(new THREE.Vector3(t[1], t[2] + t[4] / 2, t[3])); g.boundingSphere = s.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 8; const m = new THREE.Mesh(g, baumStoff()); m.userData.voll = [a.halb, a.ganz]; m.matrixAutoUpdate = false; m.renderOrder = 40; G.add(m); }
  return G;
}
