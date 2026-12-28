import * as THREE from 'three';
import { inflateSync } from 'three/addons/libs/fflate.module.js';
import { BAY, FRONT } from './shop.js';
import tofuForm from './cars/tofu.bin';
import tofuBild from './cars/tofu.webp';
// Fujiwara Tofu Shop aus einer 3D-Datei (cars/README.md): links der Laden, rechts das Nachbarhaus, dazwischen die Einfahrt
let raw; export function tofuTex() { const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), im = new Image(); c.width = c.height = 4; t.anisotropy = 8; im.onload = () => { t.dispose(); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); t.needsUpdate = true; }; im.src = tofuBild; return t; }
export function tofu(T, mat) {
  raw ??= inflateSync(tofuForm); const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), v = (o) => raw[o] | raw[o + 1] << 8, w = T.node(T.home / 2), S = Math.sin(w.a), K = Math.cos(w.a), P = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const [a, d, h] = [0, 1, 2].map((k) => (v(4 + (k * n + i) * 2) << 16 >> 16) / 1000), u = BAY + a, D = FRONT + d; P[i * 3] = w.x + S * u + K * D; P[i * 3 + 1] = w.y + h + .02; P[i * 3 + 2] = w.z - K * u + S * D; for (let k = 0; k < 3; k++) C[i * 3 + k] = raw[4 + n * 10 + k * n + i] / 255; U[i * 2] = v(4 + n * 6 + i * 2) / 65535; U[i * 2 + 1] = v(4 + n * 8 + i * 2) / 65535; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeVertexNormals(); g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
}
