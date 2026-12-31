// Automodelle aus echten 3D-Dateien (Quellen und Lizenzen in cars/README.md). tools/cars macht daraus src/cars/cars.bin:
// je Auto die Form und ein Rad, dazu ein Bild der Lampen von vorn und hinten
import * as THREE from 'three';
import { inflateSync } from 'three/addons/libs/fflate.module.js';
import data from './cars/cars.bin';
import hachi from './cars/hachi.webp';
import kaze from './cars/kaze.webp';
import r32 from './cars/r32.webp';
import oni from './cars/oni.webp';
import yuki from './cars/yuki.webp';
import streife from './cars/streife.webp';
import miata from './cars/miata.webp';
import kei from './cars/kei.webp';
import king from './cars/king.webp';
import delo from './cars/delo.webp';
import kaefer from './cars/kaefer.webp';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { coat, paint, basic, poly, INK } from './carparts.js';
import { arcade } from './shader.js';

const PICS = { hachi, kaze, r32, oni, yuki, miata, kei, king, delo, kaefer, streife }, Q = 2000, HW = 1.05; // HW: halbe Breite der Lampenbilder in Metern
export const X2 = [-1, 1], lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// Höhe einer Klappe über (x, z): t sind Dreiecke [9 Zahlen je Stück]. Ausserhalb null
export const hoehe = (t) => (x, z) => { let y = null; for (let i = 0; i < t.length; i += 9) { const ax = t[i], az = t[i + 2], bx = t[i + 3] - ax, bz = t[i + 5] - az, cx = t[i + 6] - ax, cz = t[i + 8] - az, d = bx * cz - cx * bz; if (Math.abs(d) < 1e-9) continue; const px = x - ax, pz = z - az, u = (px * cz - cx * pz) / d, v = (bx * pz - px * bz) / d; if (u < -.001 || v < -.001 || u + v > 1.001) continue; const h = t[i + 1] + (t[i + 4] - t[i + 1]) * u + (t[i + 7] - t[i + 1]) * v; if (y === null || h > y) y = h; } return y; };
let raw, head, base;
function open() { if (raw) return; raw = inflateSync(data); const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true); head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))); base = 4 + n + (4 - n % 4) % 4; }
// Material je Farbe für «Realistic» (uv.x): 0 Lack, 1 Kunststoff, 3 Metall
const DULL = new Set('12141c 10131b 0d0f16 12141d 0a0b11 05060a 0c0d13 07080d 12151e 1d202b 0a0c12 0b0d13 10121a 2b2e39 1b1f2a 2b2f3c 2b2f3a d9822b a3141f a8323c'.split(' ')), STEEL = new Set('8d97ad 8d94a6 b4bbcb b9c0cf c9cedb 99a2b6 c8cfdd c4ccda aab3c4 e6eaf2'.split(' '));
const kindOf = (c, wheel) => (wheel || STEEL.has(c) ? 3 : DULL.has(c) ? 1 : 0);
// Netz aus der Datei: Zahlen liegen als Differenzen da, zuerst alle unteren, dann alle oberen Bytes
function net(h, wheel, matt) {
  const at = base, n = h.n, m = n * 3, P = new Float32Array(m), N = new Float32Array(m), C = new Float32Array(m), I = new Uint16Array(h.t), pal = h.pal.map((c) => new THREE.Color('#' + c));
  for (let k = 0; k < 3; k++) for (let i = 0, s = 0; i < n; i++) { const j = k * n + i, z = raw[at + h.p + j] | raw[at + h.p + m + j] << 8; s += (z >>> 1) ^ -(z & 1); P[i * 3 + k] = s / Q; }
  for (let i = 0; i < n; i++) { let x = (raw[at + h.o + i] << 24 >> 24) / 31, y = (raw[at + h.o + n + i] << 24 >> 24) / 31, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; pal[raw[at + h.k + i]].toArray(C, i * 3); }
  for (let i = 0, hi = 0; i < h.t; i++) { const v = hi - (raw[at + h.i + i] | raw[at + h.i + h.t + i] << 8); I[i] = v; if (v === hi) hi++; }
  const kinds = h.pal.map((c) => (c === matt ? 1 : kindOf(c, wheel))), T = Uint8Array.from({ length: n }, (_, i) => kinds[raw[at + h.k + i]]); return { P, N, C, I, T };
}
// Ein Teil als eigene Geometrie. uv: Bild von vorn oder hinten, bei Scheiben längs und in der Höhe
function piece(s, from, n, uv, move) {
  const p = new Float32Array(n * 9), q = new Float32Array(n * 9), c = new Float32Array(n * 9), u = new Float32Array(n * 6);
  for (let i = 0; i < n * 3; i++) { const v = s.I[from + i]; for (let k = 0; k < 3; k++) { p[i * 3 + k] = s.P[v * 3 + k]; q[i * 3 + k] = s.N[v * 3 + k]; c[i * 3 + k] = s.C[v * 3 + k]; } if (uv) uv(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], u, i * 2); else u[i * 2] = s.T[v]; if (move) for (let k = 0; k < 3; k++) p[i * 3 + k] -= move[k]; }
  const g = new THREE.BufferGeometry(); for (const [k, a, w] of [['position', p, 3], ['normal', q, 3], ['color', c, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, w)); return g;
}
// Genaue Normalen aus der Form: in der Datei stehen sie nur in groben Stufen, auf blankem Stahl sieht man das als Flecken. Jede Fläche zählt nach Grösse und Winkel, so bleiben grosse Bleche eben und nur die Kante rundet. knick: ab diesem Winkel (als Kosinus) bleibt eine Kante hart
export function feinNormalen(g, knick, matt) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, F = p.length / 9, fn = new Float32Array(F * 3), ort = new Map(), w = new Float32Array(F * 3), key = (i) => Math.round(p[i] * 700) + ',' + Math.round(p[i + 1] * 700) + ',' + Math.round(p[i + 2] * 700);
  for (let f = 0; f < F; f++) { const o = f * 9, e = [0, 3, 6].map((a) => { const b = (a + 3) % 9; return [p[o + b] - p[o + a], p[o + b + 1] - p[o + a + 1], p[o + b + 2] - p[o + a + 2]]; }), x = e[0][1] * e[1][2] - e[0][2] * e[1][1], y = e[0][2] * e[1][0] - e[0][0] * e[1][2], z = e[0][0] * e[1][1] - e[0][1] * e[1][0], l = Math.hypot(x, y, z); if (l < 1e-9) continue;
    fn[f * 3] = x / l; fn[f * 3 + 1] = y / l; fn[f * 3 + 2] = z / l; for (let c = 0; c < 3; c++) { const a = e[c], b = e[(c + 2) % 3], q = -(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1); w[f * 3 + c] = l * Math.acos(Math.max(-1, Math.min(1, q))); const k = key(o + c * 3); if (!ort.has(k)) ort.set(k, []); ort.get(k).push(f * 3 + c); } }
  const rund = matt && new THREE.Color('#' + matt), C = g.attributes.color.array, U = g.attributes.uv.array, weich = (i) => rund && U[i * 2] === 1 && Math.abs(C[i * 3] - rund.r) < .002; // der Schlauch bringt seine runden Normalen aus der Datei mit
  for (const l of ort.values()) for (const i of l) { if (weich(i)) continue; const f = Math.floor(i / 3) * 3; let x = 0, y = 0, z = 0; for (const j of l) { const h = Math.floor(j / 3) * 3; if (fn[f] * fn[h] + fn[f + 1] * fn[h + 1] + fn[f + 2] * fn[h + 2] < knick) continue; x += fn[h] * w[j]; y += fn[h + 1] * w[j]; z += fn[h + 2] * w[j]; } const s = Math.hypot(x, y, z); if (s > 1e-12) { const v = x * n[i * 3] + y * n[i * 3 + 1] + z * n[i * 3 + 2] < 0 ? -1 / s : 1 / s; n[i * 3] = x * v; n[i * 3 + 1] = y * v; n[i * 3 + 2] = z * v; } }
}
const join = (l) => { if (l.length < 2) return l[0]; const g = new THREE.BufferGeometry(); for (const k of Object.keys(l[0].attributes)) { const w = l[0].attributes[k].itemSize, a = new Float32Array(l.reduce((s, x) => s + x.attributes[k].array.length, 0)); let o = 0; for (const x of l) { a.set(x.attributes[k].array, o); o += x.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, w)); } return g; };
// Scheiben: dunkel getönt, mit schrägem Lichtstreifen
let pane; const glass = () => (pane ??= paint(256, 128, (x, w, h) => { x.canvas.pane = true; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#34466e'); g.addColorStop(1, '#0f1628'); x.fillStyle = g; x.fillRect(0, 0, w, h); poly(x, 'rgba(160,188,240,.30)', [120, 0], [168, 0], [92, h], [44, h]); poly(x, 'rgba(160,188,240,.17)', [184, 0], [196, 0], [120, h], [108, h]); }));
// Lampenbild: einmal normal und einmal mit Bremslicht (Rot glüht)
function pictures(id) {
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = 4; const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }, dim = make(), hot = make(), im = new Image();
  im.onload = () => { const w = im.width, h = im.height; for (const t of [dim, hot]) { const c = t.image, x = c.getContext('2d', { willReadFrequently: true }); t.dispose(); c.width = w; c.height = h; x.drawImage(im, 0, 0); if (t === hot) { const d = x.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2], k = Math.max(0, Math.min(1, (r - Math.max(g * 1.15, b)) / 60)); if (k > 0) { a[i] = r + (255 - r) * k; a[i + 1] = g + (Math.min(120, r * .42) - g) * k * .7; a[i + 2] = b + (Math.min(96, r * .3) - b) * k * .7; } } x.putImageData(d, 0, 0); } t.needsUpdate = true; } };
  im.src = PICS[id]; return { dim, hot };
}

// C: lack (Spiegelung), ink (Dicke der Kontur), pivot je Klappe [y, z] und Winkel hang (offen gebaut, klappt zu) oder lift (geschlossen gebaut, klappt auf)
export function buildModel(id, C = {}) {
  open(); const h = head[id], root = new THREE.Group(), body = new THREE.Group(), pic = pictures(id), crop = h.crop, H = crop.map((c) => c[1] - c[0]), share = H[0] / (H[0] + H[1]); root.add(body);
  const face = (x, y, z, u, i) => { const f = z < 0 ? 0 : 1, v = Math.min(1, Math.max(0, (crop[f][1] - y) / H[f])); u[i] = ((f ? x : -x) + HW) / (2 * HW); u[i + 1] = 1 - (f ? share + v * (1 - share) : v * share); }, shine = (x, y, z, u, i) => { u[i] = Math.abs(x) * .5 + z * .32 + .7; u[i + 1] = (y - .72) / .5; };
  const lamp = (map, kind) => arcade(new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), kind), tail = lamp(pic.dim, 'tail'), plate = lamp(pic.dim, 'lamp'), front = lamp(pic.dim, 'lamp'); front.userData.head = true; front.color.setRGB(1.75, 1.7, 1.55);
  const mats = { g: glass(), t: tail, d: plate, h: front, n: basic(0x7fdcff) }, s = net(h.body, false, C.matt), groups = [body, null, null];
  const pods = C.pivot ? [1, 2].map((k) => { const g = new THREE.Group(); g.position.set(0, ...C.pivot); body.add(g); groups[k] = g; return g; }) : [];
  // Der Schacht unter der Klappe hat in den Dateien eine Spitze, die durch den geschlossenen Deckel sticht: alles unter dem Deckel mindestens 3 cm tief legen
  const deckel = []; if (C.lift) { let o = 0; for (const [k, q, n] of h.body.parts) { if (q && k === 'p') deckel.push(...piece(s, o, n).attributes.position.array); o += n * 3; } } const drauf = hoehe(deckel);
  for (const pod of [0, 1, 2]) for (const kind of ['p', 'g', 't', 'd', 'h', 'n']) {
    let o = 0; const list = []; for (const [k, q, n] of h.body.parts) { if (k === kind && (groups[1] ? q : 0) === pod) list.push(piece(s, o, n, k === 'g' ? shine : 'htd'.includes(k) ? face : null, pod ? [0, ...C.pivot] : null)); o += n * 3; } if (!list.length) continue; const g = join(list); if (!pod && kind === 'p' && deckel.length) { const P = g.attributes.position.array, K = g.attributes.color.array; for (let i = 0; i < P.length; i += 3) if (P[i + 2] < -1.2 && K[i] + K[i + 1] + K[i + 2] < .12) { const y = drauf(P[i], P[i + 2]); if (y !== null && P[i + 1] > y - .03) P[i + 1] = y - .03; } }
    if (kind === 'g') feinNormalen(g, .5);
    if (kind === 'p' && C.fein) feinNormalen(g, C.fein, C.matt);
    if (kind === 'p') coat(groups[pod], g, { t: C.ink ?? .013, lack: C.lack ?? 0, lines: C.lines ?? 34 }); else groups[pod].add(new THREE.Mesh(g, mats[kind]));
  }
  // Räder: alle vier aus einem, links gedreht
  const rad = net(h.wheel, true), wg = piece(rad, 0, h.wheel.t / 3), tg = tyre(...h.tyre, h.R), wheels = h.w.map(([x, y, z]) => { const st = new THREE.Group(), sp = new THREE.Group(), q = new THREE.Group(); st.position.set(x, y, z); st.add(sp); sp.add(q); if (x < 0) q.rotation.y = Math.PI; coat(q, wg, { t: .003, lines: 0 }); coat(q, tg, { t: .008, lines: 0, lack: -.6 }); const cap = new THREE.Mesh(inner, basic(0x0a0c12)); cap.scale.setScalar(h.tyre[2] + .01); cap.position.x = lerp(h.tyre[0], h.tyre[1], .25); cap.rotation.y = -Math.PI / 2; q.add(cap); if (Math.abs(y / h.R - 1) > .03) q.scale.setScalar(y / h.R); (C.air ? body : root).add(st); return { st, sp, front: z < 0 }; });
  const m = { deckel, root, body, pivot: C.pivot, wheels, tails: [tail], R: h.R, plate, pods, brake(on) { tail.map = on ? pic.hot : pic.dim; } };
  if (C.hang) m.pop = (k) => { for (const g of pods) { g.rotation.x = lerp(C.hang[0], C.auf ?? 0, k); /* auf: weiter offen als in der Datei */ g.scale.z = lerp(C.hang[1], 1, k); g.position.y = C.pivot[0] + lerp(C.hang[2], 0, k); } };
  if (C.lift) m.pop = (k) => { for (const g of pods) { g.rotation.x = lerp(0, C.lift, k); g.children.forEach((o) => { if (o.userData.lamp) o.visible = k > .03; }); } };
  return m;
}
const inner = new THREE.CircleGeometry(1, 24);
// Reifen: rund gedreht, a innen, b aussen, r Felgenrand, R aussen. Flanke gewölbt, Lauffläche mit zwei Rillen
function tyre(a, b, r, R) {
  const N = 40, s = (R - r) * .5, L = [[b - .006, r - .012], [b, r + .004], [b + .004, r + s], [b - .004, R - .022], [b - .02, R - .005], [lerp(a, b, .7), R], [lerp(a, b, .68), R - .007], [lerp(a, b, .62), R - .007], [lerp(a, b, .6), R], [lerp(a, b, .4), R], [lerp(a, b, .38), R - .007], [lerp(a, b, .32), R - .007], [lerp(a, b, .3), R], [a + .02, R - .005], [a + .004, R - .022], [a - .004, r + s], [a, r + .004], [a + .006, r - .012]], P = [], C = [], col = [new THREE.Color(0x1b1d25), new THREE.Color(0x14161d), new THREE.Color(0x08090d)], G = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) for (let k = 0; k < L.length - 1; k++) { const p = ([x, q], t) => [x, Math.sin(t) * q, Math.cos(t) * q], u = i / N * 6.28319, v = (i + 1) / N * 6.28319, A = p(L[k], u), B = p(L[k + 1], u), D = p(L[k + 1], v), E = p(L[k], v), c = col[k < 4 || k > 12 ? 0 : k === 6 || k === 10 ? 2 : 1]; for (const q of [A, D, B, A, E, D]) { P.push(...q); C.push(c.r, c.g, c.b); } }
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); G.computeVertexNormals(); return toCreasedNormals(G, .7);
}
export { INK };
