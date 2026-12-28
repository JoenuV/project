import * as THREE from 'three';
import { Mesh, add, patch, basic, paint, poly, merge, INK } from './carparts.js';
import { buildModel, X2, range, lerp } from './model.js';
import { box } from './fleet.js';
// Miata: die Form kommt aus der 3D-Datei, hier stehen Fahrer und Verdeck
const RED = 0xcf2420, CLOTH = 0x232733, SUIT = 0x2c56b8;
// Scheibenrahmen: t 0 unten bis 3 oben, u quer. Türkante und Deckel hinten: Höhe des Blechs an der Stelle z
const roof = (t, u, off = 0) => { const k = t / 3, a = Math.abs(u); return [lerp(.7, .56, k) * u, lerp(.815, 1.17 - .035 * u * u, k) + off, lerp(-.73 + .22 * a * a, -.15 + .07 * a * a, k)]; };
const dz = (z, x, off = 0) => [x * .775, (z < .5 ? .8 : z < 1.2 ? lerp(.8, .87, (z - .5) / .7) : .87) + off, z];
// Der Fahrer: junger Mann mit dunklem, in der Mitte geteiltem Haar und weissem T-Shirt. x 0 ist seine Mitte, vorn ist -z
function fahrer() {
  const SKIN = 0xd9a47c, SHADE = 0xb27a56, HAIR = 0x2b201a, LIGHT = 0x382a21, SHIRT = 0xc6ccd6, M = new Mesh(), g = new THREE.Group(), Y = 1.05, Z = .49;
  // Kopf: Ringe [Höhe, halbe Breite, vorn, hinten], S liefert einen Punkt darauf (t 0 = Nase, off = Abstand von der Haut)
  const K = [[-.128, .018, .074, -.030], [-.112, .036, .088, -.004], [-.085, .053, .095, .030], [-.050, .066, .097, .066], [-.010, .074, .096, .088], [.030, .078, .096, .098], [.070, .076, .090, .098], [.105, .062, .070, .080], [.128, .034, .036, .044], [.136, .002, .002, .002]];
  const ring = (y) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < y) i++; const u = Math.min(1, Math.max(0, (y - K[i][0]) / (K[i + 1][0] - K[i][0]))); return [1, 2, 3].map((k) => lerp(K[i][k], K[i + 1][k], u)); };
  const S = (t, y, off = 0) => { const [w, f, b] = ring(y), c = Math.cos(t), s = Math.sin(t), n = c > 0 ? f : b; return [s * (w + off) * (1 - .10 * Math.max(0, c) * Math.abs(s)), Y + y, Z - c * (n + off)]; };
  const O = [0, Y, Z], N = 22; for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < N; j++) { const a = j / N * 6.28319, b = (j + 1) / N * 6.28319; M.quad(S(a, K[i][0]), S(b, K[i][0]), S(b, K[i + 1][0]), S(a, K[i + 1][0]), SKIN, O); }
  // Nase, Ohren
  { const a = S(0, .012, .002), b = S(0, -.040, .020), l = S(-.17, -.044, .002), r = S(.17, -.044, .002), u = S(0, -.054, .003); M.tri(a, b, l, SKIN, O); M.tri(a, b, r, SKIN, O); M.tri(b, l, u, SHADE, O); M.tri(b, r, u, SHADE, O); }
  for (const k of X2) M.box(.014, .048, .028, k * .080, Y - .014, Z + .008, SKIN, .8);
  // Gesicht: flache Formen dicht auf der Haut, p in [Winkel, Höhe]
  M.noHull = true; const form = (P, col, off) => { const c = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length), C = S(c[0], c[1], off); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; M.tri(C, S(p[0], p[1], off), S(q[0], q[1], off), col, O); }); };
  for (const k of X2) { const E = (l) => l.map(([a, b]) => [a * k, b]); form(E([[.20, .010], [.30, .019], [.47, .019], [.58, .010], [.50, -.004], [.28, -.005]]), 0xf1f0ec, .0022); form(E([[.31, .018], [.45, .018], [.47, .006], [.42, -.004], [.34, -.004], [.29, .006]]), 0x4a4a30, .0032); form(E([[.35, .013], [.41, .013], [.41, .002], [.35, .002]]), 0x0c0c0c, .0040); form(E([[.42, .015], [.45, .015], [.45, .011], [.42, .011]]), 0xffffff, .0048);
    form(E([[.17, .010], [.30, .023], [.48, .023], [.63, .011], [.48, .018], [.30, .018]]), 0x17110e, .0044); form(E([[.13, .036], [.32, .049], [.62, .043], [.66, .037], [.34, .039], [.14, .027]]), 0x1d1512, .0030); }
  form([[-.20, -.078], [0, -.075], [.20, -.078], [.10, -.084], [-.10, -.084]], 0x8a4f42, .0020); form([[-.10, -.089], [.10, -.089], [0, -.095]], SHADE, .0018); M.noHull = false;
  // Haar: Kappe mit Volumen, hinten bis in den Nacken, an den Schläfen kürzer
  const saum = (t) => { const a = Math.abs(t > Math.PI ? t - 6.28319 : t); return a < .95 ? .074 : a < 1.35 ? lerp(.074, .004, (a - .95) / .4) : a < 1.75 ? .020 : a < 2.2 ? lerp(.020, -.066, (a - 1.75) / .45) : -.074; }, dick = (y) => .015 + .013 * Math.max(0, y / .136); const H = 34, R = 7;
  const h = (j, i) => { const t = j / H * 6.28319, y0 = saum(t), y = lerp(y0, .136, (i / R) ** .85), p = S(t, y, dick(y) * (i ? 1 : .55) + (j % 2 && i < 5 ? .0035 : 0)); if (y > .07) p[1] += .020 * (y - .07) / .066; return p; }; for (let j = 0; j < H; j++) for (let i = 0; i < R; i++) M.quad(h(j, i), h(j + 1, i), h(j + 1, i + 1), h(j, i + 1), HAIR, O);
  // Strähnen: vom Scheitel nach beiden Seiten in die Stirn, spitz auslaufend [Winkel oben, Breite, Winkel Spitze, Höhe Spitze]
  for (const [a, w, b, y] of [[.06, .20, .16, .030], [.20, .22, .40, .014], [.40, .24, .66, .006], [.62, .24, .90, -.012], [.86, .24, 1.10, -.040], [-.06, .20, -.20, .036], [-.20, .22, -.44, .018], [-.40, .24, -.70, .008], [-.62, .24, -.94, -.014], [-.86, .24, -1.12, -.042]]) { const n = 5, P = (s, e) => { const u = s / n, t = lerp(a, b, u ** 1.3) + e * w * .5 * (1 - u) ** .7, v = lerp(.112, y, u); return S(t, v, .019 + .012 * Math.sin(u * 3.1) - .008 * u); }; for (let s = 0; s < n; s++) M.quad(P(s, -1), P(s, 1), P(s + 1, 1), P(s + 1, -1), Math.abs(a) > .3 && s > 1 && s < 4 ? LIGHT : HAIR, O); }
  // Hals, T-Shirt mit rundem Kragen, kurze Ärmel, Arme zum Lenkrad
  const tube = (P, col, n = 16) => { for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const f = (p, t) => { const q = Math.abs(Math.cos(t)) ** .75 * Math.sign(Math.cos(t)); return [p[0] + q * p[3], p[1], p[2] + Math.sin(t) * p[4]]; }, a = j / n * 6.28319, b = (j + 1) / n * 6.28319; M.quad(f(P[i], a), f(P[i], b), f(P[i + 1], b), f(P[i + 1], a), col, [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, (P[i][2] + P[i + 1][2]) / 2]); } };
  tube([[0, .84, .515, .058, .056], [0, .90, .512, .049, .050], [0, .965, .502, .047, .050]], SKIN, 14);
  tube([[0, .46, .42, .150, .100], [0, .58, .44, .160, .105], [0, .70, .47, .178, .108], [0, .79, .495, .190, .100], [0, .835, .505, .150, .084], [0, .862, .510, .085, .070], [0, .874, .511, .066, .063]], SHIRT, 18);
  const arm = (P, col) => { for (let s = 0; s < P.length - 1; s++) { const [p, q] = [P[s], P[s + 1]], n = 10, d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), u = new THREE.Vector3(0, 1, .01).cross(d).normalize(), v = d.clone().cross(u), f = (c, t) => [0, 1, 2].map((k) => c[k] + (u.getComponent(k) * Math.cos(t) + v.getComponent(k) * Math.sin(t)) * c[3]); for (let j = 0; j < n; j++) M.quad(f(p, j / n * 6.28319), f(p, (j + 1) / n * 6.28319), f(q, (j + 1) / n * 6.28319), f(q, j / n * 6.28319), col, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]); } };
  for (const k of X2) { arm([[k * .165, .800, .492, .066], [k * .205, .745, .425, .068], [k * .222, .705, .372, .066]], SHIRT); arm([[k * .214, .725, .392, .046], [k * .232, .690, .270, .042], [k * .205, .760, .110, .034], [k * .172, .835, -.030, .025], [k * .166, .852, -.060, .034], [k * .160, .866, -.095, .036], [k * .156, .872, -.125, .016]], SKIN); } // Fäuste am Lenkrad
  add(g, M, .006, false, .7, -.6); merge(g); return g;
}
export function buildMiata() {
  const m = box(buildModel('miata', { pivot: [.735, -1.44], lift: .52 }), { x: .515, w: .235, z: -1.755, y: .625, lift: .52, col: RED }), { body } = m, ink = basic(INK);
  const crew = fahrer();
  crew.position.set(-.36, -.06, .1); // links, dort ist im 3D-Modell das Lenkrad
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
