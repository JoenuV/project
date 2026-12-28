// Die Autos aus den 3D-Dateien (src/model.js): was sie ausser der Form noch brauchen. Masse in Metern, vorn ist -z.
// pipes Auspuff [x, y, z, Grösse der Flamme], lamps Rücklichtbahnen, eyes Schein der Scheinwerfer (rechts), pivot/hang/lift Klappscheinwerfer
import * as THREE from 'three';
import { buildModel, X2 } from './model.js';
import { Mesh, add, paint, patch } from './carparts.js';

const V = (x, y, z) => X2.map((s) => new THREE.Vector3(s * x, y, z)), make = (id, C, x) => () => Object.assign(buildModel(id, C), x());
// Scheinwerfer unter einer Klappe: schwarzer Kasten mit Glas, nur zu sehen, wenn die Klappe offen ist
let glas; const lens = () => { if (!glas) { glas = paint(128, 72, (x, w, h) => { x.fillStyle = '#10131b'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#dfe5ee'); g.addColorStop(1, '#aeb7c8'); x.fillStyle = g; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 8); x.fill(); x.strokeStyle = 'rgba(90,100,125,.5)'; x.lineWidth = 2; for (let i = 14; i < w - 10; i += 9) { x.beginPath(); x.moveTo(i, 8); x.lineTo(i, h - 8); x.stroke(); } x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(w / 2, h / 2, 17, 13, 0, 0, 7); x.fill(); }); glas.userData.head = true; } return glas; };
export function box(m, { x, w, h, z, y, d, col }) { // je Klappe: Mitte x, Breite w, Höhe h, Vorderkante z und Oberkante y (geschlossen), Tiefe d
  m.pods.forEach((g, i) => { const s = i ? 1 : -1, o = g.position, M = new Mesh(), cx = s * x, z0 = z - o.z, y1 = y - o.y; M.box(w, h, d, cx, y1 - h / 2, z0 + d / 2, 0x0d0f16); M.box(w + .02, .02, .03, cx, y1 + .004, z0 + .006, col); const k = new THREE.Group(); add(k, M, .008, true); k.add(patch([[[cx + w * .44, y1 - h * .92, z0 - .004], [cx - w * .44, y1 - h * .92, z0 - .004], [cx - w * .44, y1 - h * .1, z0 - .004], [cx + w * .44, y1 - h * .1, z0 - .004]]], lens())); k.userData.lamp = true; g.add(k); (m.lens ??= []).push({ o: g, c: new THREE.Vector3(cx, y1 - h / 2, z0) }); }); m.pop(0); return m;
}
export const buildHachi = make('hachi', { pivot: [.71, -1.72], hang: [-.52, 1.13, 0] }, () => ({ pipes: [[-.47, .235, 2.08, .85]], eyes: [.51, .7, -2.0], lamps: V(.56, .67, 2.03) }));
export const buildKaze = () => box(Object.assign(buildModel('kaze', { pivot: [.72, -1.55], lift: .62 }), { pipes: [[.5, .275, 2.08, 1.15]], eyes: [.6, .74, -1.86], lamps: V(.56, .73, 2.0) }), { x: .605, w: .24, h: .13, z: -1.83, y: .615, d: .2, col: 0xf5bd18 });
export const buildR32 = make('r32', { lack: 1, ink: .012 }, () => ({ pipes: [[-.49, .29, 2.13, 1.15]], eyes: [.56, .6, -2.1], lamps: V(.6, .69, 2.12) }));
export const buildOni = make('oni', { pivot: [.71, -1.63], hang: [-.35, 1.2, 0] }, () => ({ pipes: [[.53, .27, 2.1, .9]], eyes: [.55, .63, -1.98], lamps: V(.55, .64, 2.04) }));
export const buildYuki = make('yuki', {}, () => ({ pipes: [[-.345, .28, 2.13, 1.1]], eyes: [.57, .635, -1.98], lamps: V(.62, .71, 2.1) }));
export const buildKei = make('kei', {}, () => ({ motor: [.85, .1], pipes: [[-.3, .3, 1.7, .8]], eyes: [.54, .83, -1.62], lamps: V(.58, .39, 1.7) }));
export const buildKing = make('king', {}, () => ({ pipes: [[-.4, .24, 1.74, 1.45], [.4, .24, 1.74, 1.45]], eyes: [.55, .67, -1.66], lamps: V(.68, .76, 1.66) }));
