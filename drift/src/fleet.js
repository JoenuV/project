// Die Autos aus den 3D-Dateien (src/model.js): was sie ausser der Form noch brauchen. Masse in Metern, vorn ist -z.
// pipes Auspuff [x, y, z, Grösse der Flamme], lamps Rücklichtbahnen, eyes Schein der Scheinwerfer (rechts), pivot/hang/lift Klappscheinwerfer
import * as THREE from 'three';
import { buildModel, X2 } from './model.js';
import { Mesh, add, basic, paint, patch } from './carparts.js';

const V = (x, y, z) => X2.map((s) => new THREE.Vector3(s * x, y, z)), make = (id, C, x) => () => Object.assign(buildModel(id, C), x());
// Scheinwerfer unter einer Klappe: schwarzer Kasten mit Glas, nur zu sehen, wenn die Klappe offen ist
let glas; const lens = () => { if (!glas) { glas = paint(128, 72, (x, w, h) => { x.fillStyle = '#10131b'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#dfe5ee'); g.addColorStop(1, '#aeb7c8'); x.fillStyle = g; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 8); x.fill(); x.strokeStyle = 'rgba(90,100,125,.5)'; x.lineWidth = 2; for (let i = 14; i < w - 10; i += 9) { x.beginPath(); x.moveTo(i, 8); x.lineTo(i, h - 8); x.stroke(); } x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(w / 2, h / 2, 17, 13, 0, 0, 7); x.fill(); }); glas.userData.head = true; } return glas; };
// je Klappe: Mitte x, Breite w, Vorderkante [z, y] geschlossen, lift Winkel offen. Gebaut in der offenen Stellung: Front senkrecht, Seiten bis unter die Haube
export function box(m, { x, w, z, y, lift, col }) {
  m.pods.forEach((g, i) => { const s = i ? 1 : -1, o = g.position, M = new Mesh(), cx = s * x, dz = z - o.z, dy = y - o.y, c = Math.cos(lift), n = Math.sin(lift), F = [dy * c - dz * n - .008, dz * c + dy * n + .012], low = dy - .05, h = w / 2, T = .02, mid = [cx, (F[0] + low) / 2, F[1] / 2];
    for (const q of [-1, 1]) M.quad([cx + q * h, F[0], F[1]], [cx + q * h, -.01, 0], [cx + q * h, -.12, 0], [cx + q * h, low, F[1]], 0x12151d, mid); // Seiten
    M.quad([cx - h, F[0], F[1]], [cx + h, F[0], F[1]], [cx + h, low, F[1]], [cx - h, low, F[1]], 0x0d0f16, mid); M.quad([cx - h - .006, F[0] + .012, F[1] - .008], [cx + h + .006, F[0] + .012, F[1] - .008], [cx + h + .006, F[0] - T, F[1] - .008], [cx - h - .006, F[0] - T, F[1] - .008], col, mid); // Front, Rand der Klappe
    const k = new THREE.Group(), e = h * .84, a = F[0] - T - .008, b = Math.max(low + .03, a - .115), f = F[1] - .006; add(k, M, .008, true); k.add(patch([[[cx + e, b, f], [cx - e, b, f], [cx - e, a, f], [cx + e, a, f]]], lens())); k.rotation.x = -lift; k.userData.lamp = true; g.add(k); (m.lens ??= []).push({ o: k, c: new THREE.Vector3(cx, (a + b) / 2, f) }); }); m.pop(0); return m;
}
export const buildHachi = make('hachi', { pivot: [.71, -1.72], hang: [-.52, 1.13, 0] }, () => ({ pipes: [[-.47, .235, 2.08, .85]], eyes: [.51, .7, -2.0], lamps: V(.56, .67, 2.03) }));
export const buildKaze = () => box(Object.assign(buildModel('kaze', { pivot: [.72, -1.55], lift: .5 }), { pipes: [[.5, .275, 2.08, 1.15]], eyes: [.6, .74, -1.86], lamps: V(.56, .73, 2.0) }), { x: .605, w: .235, z: -1.84, y: .61, lift: .5, col: 0xf5bd18 });
export const buildR32 = make('r32', { lack: 1, ink: .012 }, () => ({ pipes: [[-.49, .29, 2.13, 1.15]], eyes: [.56, .6, -2.1], lamps: V(.6, .69, 2.12) }));
export const buildOni = make('oni', { pivot: [.71, -1.63], hang: [-.35, 1.2, 0] }, () => ({ pipes: [[.53, .27, 2.1, .9]], eyes: [.55, .63, -1.98], lamps: V(.55, .64, 2.04) }));
export const buildYuki = make('yuki', {}, () => ({ pipes: [[-.345, .28, 2.13, 1.1]], eyes: [.57, .635, -1.98], lamps: V(.62, .71, 2.1) }));
// Stahlfelgen mit zehn runden Löchern
export const buildKei = () => { const m = Object.assign(buildModel('kei'), { motor: [.85, .1], pipes: [[-.3, .3, 1.7, .8]], eyes: [.54, .83, -1.62], lamps: V(.58, .39, 1.7) }), rim = m.wheels[0].sp.children[0].children[0].geometry.attributes.position; let x = 0; for (let i = 0; i < rim.count; i++) { const r = Math.hypot(rim.getY(i), rim.getZ(i)); if (r > .09 && r < .135) x = Math.max(x, rim.getX(i)); }
  const hole = patch(Array.from({ length: 60 }, (_, i) => { const a = Math.floor(i / 6) * .62832, b = (i % 6) * 1.0472, p = (k, r) => [x + .012, Math.sin(a) * .112 + Math.sin(b + k * .5236) * r, Math.cos(a) * .112 + Math.cos(b + k * .5236) * r]; return [p(0, 0), p(0, .017), p(1, .017), p(2, .017)]; }), basic(0x14161e)); for (const w of m.wheels) w.sp.children[0].add(hole.clone()); return m; };
export const buildKing = make('king', {}, () => ({ pipes: [[-.4, .24, 1.74, 1.45], [.4, .24, 1.74, 1.45]], eyes: [.55, .67, -1.66], lamps: V(.68, .76, 1.66) }));
