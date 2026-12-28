// Die Autos aus den 3D-Dateien (src/model.js): was sie ausser der Form noch brauchen. Masse in Metern, vorn ist -z.
// pipes Auspuff [x, y, z, Grösse der Flamme], lamps Rücklichtbahnen, eyes Schein der Scheinwerfer (rechts), pivot/hang/lift Klappscheinwerfer
import * as THREE from 'three';
import { buildModel, X2 } from './model.js';
import { Mesh, add, paint, patch } from './carparts.js';

const V = (x, y, z) => X2.map((s) => new THREE.Vector3(s * x, y, z)), make = (id, C, x) => () => Object.assign(buildModel(id, C), x());
// Scheinwerfer unter einer Klappe: schwarzer Kasten mit Glas, nur zu sehen, wenn die Klappe offen ist
let glas; const lens = () => { if (!glas) { glas = paint(128, 72, (x, w, h) => { x.fillStyle = '#10131b'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#dfe5ee'); g.addColorStop(1, '#aeb7c8'); x.fillStyle = g; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 8); x.fill(); x.strokeStyle = 'rgba(90,100,125,.5)'; x.lineWidth = 2; for (let i = 14; i < w - 10; i += 9) { x.beginPath(); x.moveTo(i, 8); x.lineTo(i, h - 8); x.stroke(); } x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(w / 2, h / 2, 17, 13, 0, 0, 7); x.fill(); }); glas.userData.head = true; glas.color.setRGB(1.5, 1.46, 1.35); } return glas; };
// je Klappe: Mitte x, Breite w, Vorderkante [z, y] geschlossen, lift Winkel offen. Gebaut in der offenen Stellung: Front senkrecht, Seiten bis unter die Haube
export function box(m, { x, w, z, y, lift, col }) {
  m.pods.forEach((g, i) => { const s = i ? 1 : -1, o = g.position, M = new Mesh(), cx = s * x, dz = z - o.z, dy = y - o.y, c = Math.cos(lift), n = Math.sin(lift), F = [dy * c - dz * n - .008, dz * c + dy * n + .012], low = dy - .05, h = w / 2, T = .02, mid = [cx, (F[0] + low) / 2, F[1] / 2];
    for (const q of [-1, 1]) M.quad([cx + q * h, F[0], F[1]], [cx + q * h, -.01, 0], [cx + q * h, -.12, 0], [cx + q * h, low, F[1]], 0x12151d, mid); // Seiten
    M.quad([cx - h, F[0], F[1]], [cx + h, F[0], F[1]], [cx + h, low, F[1]], [cx - h, low, F[1]], 0x0d0f16, mid); M.quad([cx - h - .006, F[0] + .012, F[1] - .008], [cx + h + .006, F[0] + .012, F[1] - .008], [cx + h + .006, F[0] - T, F[1] - .008], [cx - h - .006, F[0] - T, F[1] - .008], col, mid); // Front, Rand der Klappe
    const k = new THREE.Group(), e = h * .84, a = F[0] - T - .008, b = Math.max(low + .03, a - .115), f = F[1] - .006; add(k, M, .008, true); k.add(patch([[[cx + e, b, f], [cx - e, b, f], [cx - e, a, f], [cx + e, a, f]]], lens())); k.rotation.x = -lift; k.userData.lamp = true; g.add(k); (m.lens ??= []).push({ o: k, c: new THREE.Vector3(cx, (a + b) / 2, f) }); }); m.pop(0); return m;
}
// Geschlossener Deckel, genau der Haube ringsum nachgeformt (tools/cars/deckel.py): x innen und aussen, dann Zeilen von vorn nach hinten mit [Höhe, -z] in mm.
// Die Klappe der 3D-Datei ist gebogen und passt geschlossen nicht in die Haube, darum liegt bei Licht aus dieser Deckel drin
const LID = { hachi: [0.378, 0.654, [[[634,1979],[625,1973],[620,1968],[617,1962],[619,1957],[619,1951]],[[664,1950],[661,1945],[656,1940],[653,1936],[650,1931],[647,1926]],[[683,1921],[680,1917],[677,1913],[674,1909],[670,1905],[667,1900]],[[695,1892],[692,1889],[690,1886],[688,1882],[684,1879],[681,1874]],[[706,1864],[704,1860],[702,1859],[700,1855],[697,1854],[694,1849]],[[717,1835],[716,1832],[714,1831],[713,1829],[709,1828],[706,1824]],[[728,1806],[727,1804],[726,1804],[725,1802],[721,1802],[718,1798]]]], oni: [0.404, 0.686, [[[605,1966],[598,1960],[599,1950],[598,1934],[596,1918],[602,1868]],[[620,1924],[617,1917],[619,1908],[619,1893],[618,1879],[616,1835]],[[635,1881],[634,1875],[635,1865],[634,1853],[632,1839],[630,1803]],[[649,1839],[648,1832],[648,1823],[647,1812],[644,1800],[642,1770]],[[661,1797],[660,1789],[660,1781],[658,1771],[656,1761],[652,1737]],[[673,1754],[672,1747],[670,1738],[668,1731],[665,1721],[663,1705]],[[685,1712],[683,1704],[680,1696],[677,1690],[674,1682],[672,1672]]]] };
function lid(m, id, col) {
  const [x0, x1, G] = LID[id], pop = m.pop, M = new Mesh(), P = (s, r, k) => [s * (x0 + (x1 - x0) * k / 5), G[r][k][0] / 1000, -G[r][k][1] / 1000]; M.noHull = true;
  for (const s of X2) for (let r = 0; r < G.length - 1; r++) for (let k = 0; k < 5; k++) M.quad(P(s, r, k), P(s, r, k + 1), P(s, r + 1, k + 1), P(s, r + 1, k), col, [s * .52, 0, -1.85]);
  for (const s of X2) for (let k = 0; k < 5; k++) { const a = P(s, 0, k), b = P(s, 0, k + 1), low = ([x, y, z]) => [x, y - .05, z - .035]; M.quad(a, b, low(b), low(a), id === 'hachi' ? 0x10131b : col, [s * .52, .5, -1.7]); } // Vorderkante, sonst sieht man unter den Deckel
  const g = m.lid = new THREE.Group(); add(g, M, 0, true, .9); m.body.add(g); m.pop = (k) => { const zu = k < .1; g.visible = zu; for (const q of m.pods) q.visible = !zu; pop(k); }; m.pop(0); return m;
}
const hachi = make('hachi', { pivot: [.71, -1.72], hang: [-.52, 1.13, 0] }, () => ({ pipes: [[-.47, .235, 2.08, .85]], eyes: [.51, .7, -2.0], lamps: V(.56, .67, 2.03) })); export const buildHachi = () => lid(hachi(), 'hachi', 0xeceef4);
export const buildKaze = () => box(Object.assign(buildModel('kaze', { pivot: [.72, -1.55], lift: .5 }), { pipes: [[.5, .275, 2.08, 1.15]], eyes: [.6, .74, -1.86], lamps: V(.56, .73, 2.0) }), { x: .605, w: .235, z: -1.84, y: .61, lift: .5, col: 0xf5bd18 });
export const buildR32 = make('r32', { lack: 1, ink: .012 }, () => ({ pipes: [[-.49, .29, 2.13, 1.15]], eyes: [.56, .6, -2.1], lamps: V(.6, .69, 2.12) }));
const oni = make('oni', { pivot: [.71, -1.63], hang: [-.35, 1.2, 0] }, () => ({ pipes: [[.53, .27, 2.1, .9]], eyes: [.55, .63, -1.98], lamps: V(.55, .64, 2.04) })); export const buildOni = () => lid(oni(), 'oni', 0xeef0f6);
export const buildYuki = make('yuki', {}, () => ({ pipes: [[-.345, .28, 2.13, 1.1]], eyes: [.57, .635, -1.98], lamps: V(.62, .71, 2.1) }));
export const buildKei = make('kei', {}, () => ({ motor: [.85, .1], pipes: [[-.3, .3, 1.68, .8]], eyes: [.5, .8, -1.68], lamps: V(.62, .47, 1.68) }));
// Käfer: Motor und Auspuff hinten
export const buildKaefer = make('kaefer', {}, () => ({ motor: [.9, 1.45], pipes: [[-.15, .31, 1.93, .7], [.15, .31, 1.93, .7]], eyes: [.503, .61, -1.62], lamps: V(.53, .6, 1.72) }));
export const buildKing = make('king', {}, () => ({ pipes: [[-.4, .24, 1.74, 1.45], [.4, .24, 1.74, 1.45]], eyes: [.55, .67, -1.66], lamps: V(.68, .76, 1.66) }));
