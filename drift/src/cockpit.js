// Cockpits: echte Innenräume aus den 3D-Dateien der Autos, die übrigen von Hand nach dem Vorbild gebaut (tools/cars: innen.mjs, hand.mjs, innenpack.mjs). Hier: auspacken, Instrumente zeichnen, Zeiger und Lenkrad bewegen
import * as THREE from 'three';
import { inflateSync } from 'three/addons/libs/fflate.module.js';
import data from './cars/innen.bin';
import { SEATS, TOP } from './cabin.js';
import { paint, basic } from './carparts.js';
import { carMat } from './shader.js';

let raw, head, base; const open = () => { if (raw) return; raw = inflateSync(data); const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true); head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))); base = 4 + n; };
function netz(h) {
  const n = h.n, m = n * 3, P = new Float32Array(m), N = new Float32Array(m), C = new Float32Array(m), U = new Float32Array(n * 2), I = new Uint16Array(h.t), pal = h.pal.map((c) => [new THREE.Color('#' + c.slice(0, 6)), +c[6]]);
  for (let k = 0; k < 3; k++) for (let i = 0, s = 0; i < n; i++) { const j = k * n + i, z = raw[base + h.p + j] | raw[base + h.p + m + j] << 8; s += (z >>> 1) ^ -(z & 1); P[i * 3 + k] = s / 4000; }
  for (let i = 0; i < n; i++) { let x = (raw[base + h.o + i] << 24 >> 24) / 63, y = (raw[base + h.o + n + i] << 24 >> 24) / 63; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; const [c, art] = pal[raw[base + h.k + i]], a = Math.sqrt(raw[base + h.a + i] / 63); /* Farbe in sRGB, Licht linear */ C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; new THREE.Color(c.r, c.g, c.b).multiplyScalar(art === 4 ? 1 : a).toArray(C, i * 3); U[i * 2] = art; }
  for (let i = 0, hi = 0; i < h.t; i++) { const v = hi - (raw[base + h.i + i] | raw[base + h.i + h.t + i] << 8); I[i] = v; if (v === hi) hi++; }
  const g = new THREE.BufferGeometry(); for (const [k, a, w] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, w)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
// Instrumententafeln. c Mitte, w h Grösse, n Neigung, ry Drehung, rund: runde Scheibe. g: Rundinstrumente [Art, x, y, Radius] in Metern. Farben: bg Tafel, zf Zifferblatt, st Striche, zg Zeiger, rg Ring
const T = (c, w, h, n, g, o = {}) => ({ c, w, h, n, g, bg: '#07080a', zf: '#0a0b0e', st: '#eef0f2', zg: 0xff5a2a, rg: '#2a2d34', ...o });
const TAFEL = {
  hachi: [T([.367, .792, -.5645], .282, .088, -.16, [['fuel', -.112, -.004, .021], ['rev', -.047, 0, .039, 9, 7.6], ['kmh', .047, 0, .039], ['temp', .112, -.004, .021]], { zg: 0xff6a2a })],
  yuki: [T([.313, .786, -.5395], .306, .12, -.29, [['fuel', -.122, .008, .0195], ['temp', -.079, .006, .0195], ['rev', .009, 0, .049, 9, 8], ['kmh', .102, -.012, .0405]], { bg: '#1b1c20', zf: '#eceef0', st: '#15161a', zg: 0xd81f26, rg: '#8a8e96' })],
  kaefer: [T([-.266, .944, -.6055], .076, .076, 0, [['kmh', 0, 0, .037, 160]], { rund: true, bg: '#0b0b0c', st: '#f0ead8', zg: 0xf4efe2, rg: '#c9c4b4' })],
  miata: [T([-.4, .797, -.2825], .285, .08, -.5, [['fuel', -.116, -.006, .021], ['rev', -.050, 0, .036, 8, 7], ['kmh', .050, 0, .036], ['temp', .116, -.006, .021]], { rg: '#b9bdc6', zg: 0xff7a2a })],
  king: [T([0, .926, -.945], .118, .038, -.22, [['digi', 0, 0, .014]], { bg: '#04120c' })],
  oni: [T([.42, .748, -.2165], .33, .142, 0, [['rev', 0, .002, .060, 8, 7], ['kmh', .108, -.004, .044], ['press', -.108, .030, .026], ['temp', -.108, -.032, .026]], { zg: 0xffa03a })],
  r32: [T([.36, .862, -.390], .373, .143, -.24, [['press', -.150, 0, .022], ['rev', -.071, 0, .053, 10, 8], ['kmh', .050, 0, .053], ['fuel', .140, .031, .024], ['temp', .140, -.031, .024]], { zg: 0xff4a2a }), T([.0215, .8732, -.3720], .207, .066, -.12, [['moment', -.069, 0, .028], ['temp', 0, 0, .028], ['boost', .069, 0, .028]], { ry: .16, zg: 0xff4a2a })],
  kaze: [T([.36, .752, -.370], .388, .147, -.26, [['fuel', -.160, -.014, .022], ['press', -.092, -.002, .036], ['rev', 0, .004, .056, 9, 8], ['kmh', .097, -.002, .040], ['temp', .160, -.014, .022]], { zg: 0xffb03a })],
  kei: [T([.32, 1.072, -1.260], .262, .118, -.42, [['fuel', -.092, 0, .026], ['kmh', .012, 0, .050, 200], ['temp', .098, 0, .020]], { bg: '#121417', zg: 0xffffff })],
  delo: [T([-.36, .812, -0.536], .388, .138, -.25, [['press', -.155, .026, .024], ['temp', -.155, -.034, .024], ['kmh', -.062, 0, .054], ['rev', .062, 0, .054, 8, 6.5], ['fuel', .155, .026, .024], ['volt', .155, -.034, .024]], { zg: 0xff4a2a })],
  streife: [T([.35, .905, -.350], .349, .118, -.22, [['fuel', -.142, 0, .026], ['rev', -.058, 0, .047, 8, 7], ['kmh', .058, 0, .047], ['temp', .142, 0, .026]], { zg: 0xff6a2a })],
};
const ENDEN = { fuel: ['E', 'F'], temp: ['C', 'H'], press: ['0', '8'], boost: ['-', '+'], moment: ['0', '50'], volt: ['8', '16'] }, SCHRIFT = '700 ';
const leuchtet = (m, k = 1.5) => { m.color.setScalar(k); return m; }; // beleuchtete Instrumente: Weisses strahlt auch im Schatten
// Winkel in Grad: grosse Uhren von 225 über oben bis -45, kleine nur ein Bogen
const winkel = (art, f) => (ENDEN[art] ? 215 - 250 * f : 225 - 270 * f) * Math.PI / 180;
function blatt(q, mph) {
  const S = Math.min(6400, 1400 / q.w), W = Math.round(q.w * S), H = Math.round(q.h * S);
  return leuchtet(paint(W, H, (x) => {
    x.fillStyle = q.bg; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [art, gx, gy, gr, max, rot] of q.g) { if (art === 'digi') continue; const cx = W / 2 + gx * S, cy = H / 2 - gy * S, r = gr * S; x.fillStyle = q.rg; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); const v = x.createRadialGradient(cx, cy, r * .2, cx, cy, r); v.addColorStop(0, q.zf); v.addColorStop(1, q.zf); x.fillStyle = v; x.beginPath(); x.arc(cx, cy, r * .955, 0, 7); x.fill();
      const klein = !!ENDEN[art], ende = art === 'rev' ? max : mph ? Math.round((max ?? 240) / 240 * 150) : max ?? 240, gr1 = klein ? 4 : art === 'rev' ? max : ende / 20, fein = klein ? 2 : art === 'rev' ? 2 : 2;
      if (rot || art === 'temp') { x.strokeStyle = '#e0222b'; x.lineWidth = r * .07; x.beginPath(); x.arc(cx, cy, r * .90, -winkel(art, rot ? rot / max : .84), -winkel(art, 1)); x.stroke(); }
      for (let i = 0; i <= gr1 * fein; i++) { const f = i / (gr1 * fein), a = winkel(art, f), gross = i % fein === 0, heiss = rot && f * max >= rot - .01; x.strokeStyle = x.fillStyle = heiss ? '#ff3a30' : q.st; x.lineWidth = r * (gross ? .060 : .030); x.beginPath(); for (const e of [.93, gross ? .79 : .85]) x.lineTo(cx + Math.cos(a) * r * e, cy - Math.sin(a) * r * e); x.stroke();
        if (gross && !klein && (art === 'rev' || i / fein % (ende > 180 ? 2 : 1) === 0)) { x.font = SCHRIFT + Math.round(r * (art === 'rev' ? .27 : .20)) + 'px Arial,sans-serif'; x.fillText(String(Math.round(f * ende)), cx + Math.cos(a) * r * .61, cy - Math.sin(a) * r * .61); } }
      x.fillStyle = q.st; if (klein) { x.font = SCHRIFT + Math.round(r * .30) + 'px Arial,sans-serif'; ENDEN[art].forEach((t, k) => { const a = winkel(art, k); x.fillText(t, cx + Math.cos(a) * r * .56, cy - Math.sin(a) * r * .56); }); x.font = SCHRIFT + Math.round(r * .22) + 'px Arial,sans-serif'; x.fillText({ fuel: 'FUEL', temp: 'TEMP', press: 'OIL', boost: 'BOOST', moment: 'FR.TQ', volt: 'VOLT' }[art], cx, cy + r * .52); } else { x.font = SCHRIFT + Math.round(r * .13) + 'px Arial,sans-serif'; x.fillText(art === 'rev' ? 'x1000 r/min' : mph ? 'MPH' : 'km/h', cx, cy + r * .46); } }
  }), q.zf === '#eceef0' ? 1.02 : 1.5);
}

export class Cabin {
  constructor(model, id) {
    open(); const h = head[id], S = SEATS[id], G = this.g = new THREE.Group(), stoff = carMat(-1); [this.yb, this.zb] = S.cut; this.model = model; this.on = false; G.visible = false; this.parts = null;
    G.add(new THREE.Mesh(netz(h.body), stoff)); this.lagen = []; this.tafeln = TAFEL[id].map((q) => { const o = new THREE.Group(); o.position.set(...q.c); o.rotation.set(q.n, q.ry ?? 0, 0, 'YXZ'); G.add(o); const B = q.rund ? new THREE.CircleGeometry(q.w / 2, 36) : new THREE.PlaneGeometry(q.w, q.h), alle = [null, null], t = { o, B, alle, q }; for (const [art, x, y, r, max] of q.g) { if (art === 'digi') { this.digi = { o, q, art, x, y, r }; continue; } const n = new THREE.Group(), l = r * .80, z = new THREE.Mesh(new THREE.PlaneGeometry(l * 1.18, r * .055), basic(q.zg)), nabe = new THREE.Mesh(new THREE.CircleGeometry(r * .13, 18), basic(0x101115)); z.position.set(l * .41, 0, 0); nabe.position.z = .0006; n.add(z, nabe); n.position.set(x, y, .0022); o.add(n); this.lagen.push({ art, n, max: max ?? 240 }); } return t; });
    const W = this.wheel = new THREE.Group(), A = new THREE.Vector3(...h.n); W.add(new THREE.Mesh(netz(h.wheel), stoff)); W.position.set(...h.w); this.achse = A; G.add(W);
    if (id === 'miata') { const T = this.roof = new THREE.Group(), [yr, zr] = S.roof, w = S.w; const p = [], c = [], P = (u, v) => { const x = -w + .06 + u * 2 * (w - .06); return [x, yr + .04 - .10 * (x / w) ** 2 - .10 * v * v, zr + v * 1.2]; }; for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) { const a = P(i / 10, j / 6), b = P((i + 1) / 10, j / 6), d = P((i + 1) / 10, (j + 1) / 6), e = P(i / 10, (j + 1) / 6); for (const q of [a, b, d, a, d, e]) { p.push(...q); c.push(.13, .135, .155); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2).fill(2), 2)); g.computeVertexNormals(); T.add(new THREE.Mesh(g, stoff)); G.add(T); } // Verdeck
    if (id === 'delo') { this.clock = null; this.time = new THREE.Mesh(new THREE.PlaneGeometry(.244, .140), basic(0)); this.time.position.set(0, .862, -.5975); G.add(this.time); }
    model.body.add(G);
  }
  // Von innen sieht man vom eigenen Auto nur, was vor der Scheibe liegt: Haube, Kotflügel, Klappscheinwerfer
  strip() {
    const B = this.model.body, inv = B.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = new THREE.Vector3(); this.parts = [];
    for (const o of B.children) { if (o === this.g) continue;
      if (!o.geometry) { const c = new THREE.Box3().setFromObject(o).getCenter(v).applyMatrix4(inv); this.parts.push({ o, hide: !(c.z < this.zb) }); continue; }
      o.updateMatrix(); M.copy(o.matrix); const g = o.geometry, p = g.attributes.position, n = o.isLineSegments ? 2 : 3, ix = g.index, N = ix ? ix.count : p.count, l = []; for (let i = 0; i < N; i += n) { let far = -9, near = 9, hi = 0; const a = []; for (let j = 0; j < n; j++) { const k = ix ? ix.getX(i + j) : i + j; a.push(k); v.fromBufferAttribute(p, k).applyMatrix4(M); far = Math.max(far, v.z); near = Math.min(near, v.z); hi = Math.max(hi, v.y); } if (far <= this.zb + .02 || (near < this.zb && far < this.zb + .3 && hi < this.yb + .1)) l.push(...a); } // auch das letzte Stück Haube bis unter die Scheibe
      const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(l); this.parts.push({ o, full: g, front: f, hide: !l.length }); }
  }
  show(on) {
    if (on === this.on) return; if (!this.parts) this.strip(); this.on = on; this.g.visible = on;
    for (const q of this.parts) { if (q.full) { q.o.geometry = on ? q.front : q.full; if (q.hide) q.o.visible = !on; } else if (q.hide) { if (on) { q.was = q.o.visible; q.o.visible = false; } else q.o.visible = q.was; } }
  }
  // turn: Winkel des Lenkrads, v: Tempo in m/s, rev: Drehzahl 0..1, shut: Verdeck offen 0..1 zu, year: Zeituhr des DeLorean
  update(dt, turn, v, rev, mph, shut, year) {
    for (const q of this.parts ?? []) if (this.on && !q.full && q.hide) q.o.visible = false; // Fahrer und Verdeck von aussen
    this.dreh = (this.dreh ?? 0) + (-turn - (this.dreh ?? 0)) * (1 - Math.exp(-dt * 14)); this.wheel.quaternion.setFromAxisAngle(this.achse, this.dreh); if (this.roof) this.roof.visible = shut > .6;
    const e = mph ? 1 : 0; if (this.einheit !== e) { this.einheit = e; for (const t of this.tafeln) { t.alle[e] ??= t.o.add(new THREE.Mesh(t.B, blatt(t.q, mph))).children.at(-1); t.alle.forEach((o, i) => { if (o) o.visible = i === e; }); } }
    this.ruhe = (this.ruhe ?? rev) + (rev - (this.ruhe ?? rev)) * (1 - Math.exp(-dt * 6)); const wert = { rev: rev * .92, fuel: .72, temp: .46, press: .3 + .42 * this.ruhe, boost: .18 + .72 * this.ruhe, moment: .12 + .3 * Math.abs(turn) / 3, volt: .66 };
    for (const { art, n, max } of this.lagen) n.rotation.z = winkel(art, Math.min(1.02, Math.max(0, art === 'kmh' ? v / TOP[mph] * 240 / max : wert[art])));
    if (this.digi) { const k = Math.round(v * (mph ? 2.23694 : 3.6)); if (k !== this.zahl) { this.zahl = k; const { o, q } = this.digi; if (!this.anzeige) { const c = document.createElement('canvas'); c.width = 196; c.height = 64; this.bild = c; this.anzeige = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), leuchtet(paint(196, 64, () => {}))); this.anzeige.material.map = new THREE.CanvasTexture(c); this.anzeige.position.z = .001; o.add(this.anzeige); } const x = this.bild.getContext('2d'); x.fillStyle = q.bg; x.fillRect(0, 0, 196, 64); x.fillStyle = '#6dffb0'; x.font = '800 54px "Courier New",monospace'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(String(k), 128, 35); x.font = '700 18px Arial,sans-serif'; x.textAlign = 'left'; x.fillText(mph ? 'mph' : 'km/h', 136, 46); this.anzeige.material.map.needsUpdate = true; } }
    if (this.time && year !== this.clock) { this.clock = year; this.time.material = leuchtet(paint(512, 294, (x, w, h) => { x.fillStyle = '#0a0b0e'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; [['OCT 21 2015 07:28', '#ff5a3c', 'DESTINATION TIME'], ['NOV 05 ' + year + ' 06:00', '#5cf07a', 'PRESENT TIME'], ['OCT 26 1985 01:21', '#ffc23c', 'LAST TIME DEPARTED']].forEach(([t, c, u], i) => { const y = 10 + i * 95; x.fillStyle = '#1a1c21'; x.fillRect(14, y, w - 28, 86); x.fillStyle = '#050506'; x.fillRect(26, y + 8, w - 52, 48); x.fillStyle = c; x.font = '800 40px "Courier New",monospace'; x.fillText(t, w / 2, y + 34, w - 64); x.fillStyle = '#d8dade'; x.font = '700 16px Arial,sans-serif'; x.fillText(u, w / 2, y + 71); }); })); }
  }
}
