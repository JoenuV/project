import * as THREE from 'three';
import { Mesh, add, patch, basic, paint, poly, merge, INK } from './carparts.js';
import { buildModel, X2, range, lerp } from './model.js';
import { box } from './fleet.js';
// Miata: die Form kommt aus der 3D-Datei, hier stehen Fahrer und Verdeck
const RED = 0xcf2420, CLOTH = 0x232733, SUIT = 0x2c56b8;
// Scheibenrahmen: t 0 unten bis 3 oben, u quer. Türkante und Deckel hinten: Höhe des Blechs an der Stelle z
const roof = (t, u, off = 0) => { const k = t / 3, a = Math.abs(u); return [lerp(.7, .56, k) * u, lerp(.815, 1.17 - .035 * u * u, k) + off, lerp(-.73 + .22 * a * a, -.15 + .07 * a * a, k)]; };
const dz = (z, x, off = 0) => [x * .775, (z < .5 ? .8 : z < 1.2 ? lerp(.8, .87, (z - .5) / .7) : .87) + off, z];
export function buildMiata() {
  const m = box(buildModel('miata', { pivot: [.735, -1.44], lift: .52 }), { x: .515, w: .235, z: -1.755, y: .625, lift: .52, col: RED }), { body } = m, ink = basic(INK);
  const tube = (m, P, col, n = 12) => { for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const f = (p, t) => [p[0] + Math.cos(t) * p[3], p[1], p[2] + Math.sin(t) * (p[4] ?? p[3])], a = (j / n) * 6.2832, b = ((j + 1) / n) * 6.2832; m.quad(f(P[i], a), f(P[i], b), f(P[i + 1], b), f(P[i + 1], a), col, [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, (P[i][2] + P[i + 1][2]) / 2]); } };
  const fig = new Mesh(), crew = new THREE.Group();
  { const x = .33; tube(fig, [[x, .5, .42, .16, .1], [x, .66, .46, .185, .11], [x, .8, .5, .2, .105], [x, .87, .51, .13, .08], [x, .9, .51, .065, .06], [x, .95, .505, .06, .06]], SUIT, 14);
    const H = [x, 1.045, .49], HN = 14, HJ = 9, h = (i, j, k = 1) => { const a = (i / HN) * 6.2832, b = (j / HJ) * Math.PI; return [H[0] + Math.cos(a) * Math.sin(b) * .118 * k, H[1] + Math.cos(b) * .128 * k, H[2] + Math.sin(a) * Math.sin(b) * .138 * k]; }; for (let i = 0; i < HN; i++) for (let j = 0; j < HJ; j++) fig.quad(h(i, j), h(i + 1, j), h(i + 1, j + 1), h(i, j + 1), 0xeef0f6, H);
    const v = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const p = (a, b) => { const t = Math.PI * 1.5 + (a / 10 - .5) * 2.5, q = 1.3 + b * .17; return [H[0] + Math.cos(t) * Math.sin(q) * .121, H[1] + Math.cos(q) * .131, H[2] + Math.sin(t) * Math.sin(q) * .141]; }; v.push([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]); } crew.add(patch(v, basic(0x141a2a)));
    const s = []; for (let j = 1; j < 9; j++) { const p = (w, b) => { const q = (b / 10) * Math.PI - .55; return [H[0] + w * .026, H[1] + Math.cos(q) * .132, H[2] + Math.sin(q) * .142]; }; s.push([p(-1, j), p(1, j), p(1, j + 1), p(-1, j + 1)]); } crew.add(patch(s, basic(RED)));
    for (const k of X2) { const a = [x + k * .19, .8, .47], e = [x + k * .235, .68, .24], g = [x + k * .14, .8, -.0], arm = (p, q, r0, r1) => { const N = 8, f = (c, t, r) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2]]; for (let j = 0; j < N; j++) { const t = (j / N) * 6.2832, u = ((j + 1) / N) * 6.2832; fig.quad(f(p, t, r0), f(p, u, r0), f(q, u, r1), f(q, t, r1), SUIT, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]); } }; arm(a, e, .062, .05); arm(e, g, .05, .04); fig.box(.07, .07, .07, ...g, 0x14161e); } }
  add(crew, fig, .009, false, .6); merge(crew);
  crew.position.set(-.69, -.06, .1); // links, dort ist im 3D-Modell das Lenkrad
  // Verdeck als Daumenkino: Bild 0 = offen, letztes Bild = am Scheibenrahmen eingerastet, die Seitenscheiben fahren am Schluss hoch
  const C = [[1.12, .87, .67], [.98, .98, .645], [.84, 1.085, .62], [.68, 1.155, .6], [.46, 1.195, .588], [.2, 1.205, .58], [.0, 1.195, .575]], N = 26, US = range(-1, 1, 12), dark = paint(256, 128, (x, w, h) => { x.canvas.pane = true; x.fillStyle = '#1c2844'; x.fillRect(0, 0, w, h); poly(x, 'rgba(160,188,240,.34)', [40, 0], [92, 0], [40, 128], [0, 128], [0, 90]); poly(x, 'rgba(160,188,240,.2)', [112, 0], [124, 0], [72, 128], [58, 128]); }), side = dark, tops = [];
  const front3 = (u, off) => { const p = roof(3, u, off); return [p[0], p[1], p[2] - .012]; };
  const shut = (i, u) => { if (i === 7) return front3(u * 1.03, .034); const [z, y, w] = C[i], a = Math.abs(u); return [w * u, y - .05 * u * u - .03 * a ** 6, z - .05 * u * u * (i / 7)]; };
  const at = (k, i, u, off = 0) => { const c = shut(i, u), f = [.64 * u, .872 + .006 * i, .84 + .17 * (i % 2 ? .1 : .9)], t = i / 7, m = [c[0], c[1] + .72 * t, c[2] * .4 + .62], g = (1 - k) ** 2, h = 2 * k * (1 - k), e = k * k; return [0, 1, 2].map((n) => f[n] * g + m[n] * h + c[n] * e + (n === 1 ? off * .75 : n === 2 ? off * .65 : 0)); };
  for (let n = 1; n < N; n++) {
    const k = n / (N - 1), g = new THREE.Group(), m = new Mesh(), o = [0, .7, .45]; for (let i = 0; i < 7; i++) for (let j = 0; j < 12; j++) m.quad(at(k, i, US[j]), at(k, i, US[j + 1]), at(k, i + 1, US[j + 1]), at(k, i + 1, US[j]), CLOTH, o);
    const foot = (i, x) => { const p = dz(lerp(1.05, .5, i / 4), x * .9, .004); return p; }; for (const x of X2) for (let i = 0; i < 4; i++) m.quad(at(k, i, x), at(k, i + 1, x), foot(i + 1, x), foot(i, x), CLOTH, [0, .9, .4]);
    add(g, m, .01, false, .75);
    const V = [.45, 1, 2, 2.75], P = (q, u, off) => { const i = Math.min(6, Math.floor(q)), a = at(k, i, u, off), b = at(k, i + 1, u, off); return a.map((v, e) => lerp(v, b[e], q - i)); }, win = (grow, off, mat) => { const q = [], uv = [], ws = range(-.66 - grow, .66 + grow, 8), vs = [V[0] - grow, V[1], V[2], V[3] + grow]; for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { q.push([P(vs[i], ws[j], off), P(vs[i], ws[j + 1], off), P(vs[i + 1], ws[j + 1], off), P(vs[i + 1], ws[j], off)]); uv.push([[j / 8, i / 3], [(j + 1) / 8, i / 3], [(j + 1) / 8, (i + 1) / 3], [j / 8, (i + 1) / 3]]); } g.add(patch(q, mat, uv)); }; win(.05, .006, ink); win(0, .011, dark); // Heckscheibe im Stoff
    const s = Math.max(0, (k - .6) / .4); if (s > 0) for (const x of X2) { // Seitenscheibe: unten Türkante, oben Scheibenrahmen und Dachkante
      const top = [...range(.5, 3, 6).map((t) => { const p = roof(t, x * .99, 0); return [p[0], p[1], p[2] + .012]; }), ...[6, 5, 4].map((i) => { const p = shut(i, x); return [p[0] * .985, p[1] + .012, p[2]]; })], bot = top.map((p) => { const b = dz(p[2], x * .9, .002); return [b[0], b[1], p[2]]; }), up = top.map((p, i) => p.map((v, e) => lerp(bot[i][e], v, s))), q = [], uv = [], e = []; for (let i = 0; i < top.length - 1; i++) { q.push([bot[i], bot[i + 1], up[i + 1], up[i]]); const a = i / 8, b = (i + 1) / 8; uv.push([[a, 0], [b, 0], [b, 1], [a, 1]]); e.push([up[i], up[i + 1], [up[i + 1][0], up[i + 1][1] - .012, up[i + 1][2]], [up[i][0], up[i][1] - .012, up[i][2]]]); }
      g.add(patch(q, side, uv), patch(e, ink)); }
    merge(g); g.visible = false; body.add(g); tops.push(g); }
  body.add(crew); let shown = 0; let seated = true; const seat = (v) => { seated = v; crew.visible = v && shown < N - 1; }, top = (k) => { const n = Math.round(k * k * (3 - 2 * k) * (N - 1)); if (n === shown) return; if (shown) tops[shown - 1].visible = false; if (n) tops[n - 1].visible = true; crew.visible = seated && n < N - 1; shown = n; };

  return Object.assign(m, { pipes: [[.5, .25, 1.95, .95]], eyes: [.52, .74, -1.72], lamps: X2.map((x) => new THREE.Vector3(x * .57, .62, 1.9)), top, seat });
}
