import * as THREE from 'three';
import { inflateSync } from 'three/addons/libs/fflate.module.js';
// Häuser aus echten 3D-Dateien (cars/README.md, Umwandler tools/haus). Formen: a entlang der Strasse, d nach hinten, h hoch; ein Bild für alle, was hell ist, leuchtet nachts
// die Dateien reicht housefile.js herein, so laufen die Tests ohne sie: Häuser (haus) und Tankstelle (tank)
const SETS = { haus: {}, tank: {} }, setOf = (n) => (n.startsWith('tank') ? 'tank' : 'haus');
export const load = (f, b, set = 'haus') => { Object.assign(SETS[set], { form: f, bild: b, raw: null }); };
function open(set) { const o = SETS[set]; if (o.raw) return o; o.raw = inflateSync(o.form); const v = new DataView(o.raw.buffer, o.raw.byteOffset), l = v.getUint32(4, true); o.num = v.getUint32(0, true); o.kopf = JSON.parse(new TextDecoder().decode(o.raw.subarray(8, 8 + l))); o.at = 8 + l; return o; }
export function houseTex(set = 'haus', src) { const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), im = new Image(); c.width = c.height = 4; c.getContext('2d').fillRect(0, 0, 4, 4); t.anisotropy = 8; im.onload = () => { t.dispose(); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); t.needsUpdate = true; }; im.src = src ?? SETS[set].bild; return t; }
export const boden = () => open('tank').kopf.boden; // Asphalt der Tankstelle im Bild [x, y, Breite, Höhe], 0..1
// Breite, wie weit etwas vorsteht, Tiefe, Höhe
export const size = (n) => { const { kopf } = open(setOf(n)); const [, , w, f, d, h] = kopf[n]; return { w, f, d, h }; };
// Stellt ein Haus in den Puffer B. o: Mitte der Vorderseite am Boden, (x, z): Richtung nach rechts, von der Strasse aus gesehen; k: Massstab, col: Farbton
export function put(B, n, o, x, z, k = 1, col = [1, 1, 1], ky = k, tilt = 0) { // tilt: so viel steigt der Boden je Meter in Richtung (x, z)
  const { raw, kopf, at, num } = open(setOf(n)), [from, len] = kopf[n], q = (n === 'torii' ? 1 / 20000 : 1 / 1000), i16 = (i) => ((raw[at + i * 2] | raw[at + i * 2 + 1] << 8) << 16 >> 16) * q, U = at + num * 6, C = at + num * 10, u16 = (i) => (raw[U + i * 2] | raw[U + i * 2 + 1] << 8) / 65535, s = B.p.length / 3;
  for (let i = from; i < from + len; i++) { const a = i16(i) * k, d = i16(num + i) * k, c = raw[C + i] / 200; B.p.push(o[0] + x * a + z * d, o[1] + i16(num * 2 + i) * ky + a * tilt, o[2] + z * a - x * d); B.u.push(u16(i), u16(num + i)); B.c.push(col[0] * c, col[1] * c, col[2] * c); B.i.push(s + i - from); }
}
// Haus an der Strasse: zwischen Knoten i und j, g = Seite, D = Abstand der Vorderseite von der Mitte. Gerade Häuser in Kurven rücken so weit zurück, dass keine Ecke auf das Trottoir ragt
export function place(B, T, n, i, j, g, D, k = 1, col, ky) {
  const e = (q, d) => { const c = T.node(q); return [c.x + Math.cos(c.a) * d * g, c.y, c.z + Math.sin(c.a) * d * g]; }, a = e(i, D), b = e(j, D), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, x = (b[0] - a[0]) / l * -g, z = (b[2] - a[2]) / l * -g, m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]), (a[2] + b[2]) / 2], f = size(n).f * k; let back = 0;
  for (let q = i; q <= j; q++) { const p = e(q, D); back = Math.max(back, (p[0] - m[0]) * z - (p[2] - m[2]) * x); } // z, -x zeigt vom Haus aus nach hinten
  back += Math.max(0, -f - 1.2); put(B, n, [m[0] + z * back, m[1] + .1, m[2] - x * back], x, z, k, col, ky); return { m: [m[0] + z * back, m[1], m[2] - x * back], x, z };
}
