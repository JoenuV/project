import * as THREE from 'three';
import { Mesh, add, label, curve, lerp, patch, basic, paint, poly, base, wheel, merge, INK } from './carparts.js';
// Peel P50: das kleinste Serienauto der Welt. Eine rundliche Kapsel aus Kunststoff, drei Räder, eine Lampe in der Mitte, eine Tür links,
// hinten ein Griff zum Herumheben, weil ein Rückwärtsgang fehlt. Etwa 18 Prozent grösser als in echt, sonst sieht man es kaum
const PAINT = 0xd01c22, TRIM = 0x0c0e15, CHROME = 0xb9c1d2, DULL = 0x8e97ad, ZF = -.46, ZR = .5, RW = .165, ARCH = .2, X2 = [-1, 1];
// Umriss auf jeder Höhe y: vorn, hinten, halbe Breite, Eckenradius
const zf = curve([[.14, -.66], [.22, -.745], [.34, -.8], [.5, -.812], [.6, -.785], [.67, -.72], [.73, -.635], [.9, -.595], [1.1, -.535], [1.24, -.465], [1.32, -.37], [1.37, -.2], [1.385, -.02]]);
const zr = curve([[.14, .5], [.34, .72], [.5, .79], [.66, .805], [.9, .79], [1.1, .745], [1.24, .67], [1.32, .565], [1.37, .38], [1.385, .12]]);
const wid = curve([[.14, .5], [.22, .555], [.34, .583], [.5, .588], [.6, .572], [.67, .54], [.73, .518], [.9, .508], [1.1, .487], [1.24, .453], [1.32, .385], [1.37, .25], [1.385, .06]]);
const rad = curve([[.14, .2], [.5, .24], [.73, .15], [1.1, .16], [1.24, .2], [1.32, .24], [1.37, .22], [1.385, .06]]), BOW = .03;
const corner = (a, w, r) => (a <= w - r ? 0 : r - Math.sqrt(Math.max(0, r * r - (a - w + r) ** 2)));
const frontZ = (x, y) => { const w = wid(y), a = Math.min(Math.abs(x), w); return zf(y) + BOW * (a / w) ** 2 + corner(a, w, rad(y)); }, backZ = (x, y) => { const w = wid(y), a = Math.min(Math.abs(x), w); return zr(y) - BOW * (a / w) ** 2 - corner(a, w, rad(y)); };
const sideX = (z, y) => { const w = wid(y), r = rad(y), a = zf(y) + BOW + r, b = zr(y) - BOW - r, d = z < a ? a - z : z > b ? z - b : 0; return w - r + Math.sqrt(Math.max(0, r * r - Math.min(d, r) ** 2)); };
// Punkt auf der Haut, um off nach aussen versetzt. f(u, y): vorn und hinten u = quer, an der Seite u = Länge
const lift = (f) => (u, y, off = 0) => { const p = f(u, y); if (!off) return p; const e = .004, V = (q) => new THREE.Vector3(...q), n = V(f(u + e, y)).sub(V(f(u - e, y))).cross(V(f(u, y + e)).sub(V(f(u, y - e)))).normalize(); if (n.x * p[0] + n.z * p[2] + n.y * .2 < 0) n.negate(); return V(p).addScaledVector(n, off).toArray(); };
const front = lift((x, y) => [x, y, frontZ(x, y)]), back = lift((x, y) => [x, y, backZ(x, y)]), flank = (s) => lift((z, y) => [s * sideX(z, y), y, z]);
const low = (z) => { const d = z - ZF; return Math.max(z < .12 ? .15 : lerp(.15, .35, Math.min(1, (z - .12) / .5)), Math.abs(d) < ARCH ? RW + Math.sqrt(ARCH * ARCH - d * d) : 0); }; // Unterkante: Radlauf vorn, hinten hochgezogen

const screen = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#3a5078', '#10172a'); x.fillStyle = '#0a0d16'; x.beginPath(); x.roundRect(176, 78, 160, 200, 34); x.fill(); x.beginPath(); x.ellipse(256, 236, 74, 40, 0, 0, 7); x.lineWidth = 10; x.strokeStyle = '#05070c'; x.stroke(); poly(x, 'rgba(176,204,250,.42)', [0, 0], [250, 0], [110, 256], [0, 256]); poly(x, 'rgba(176,204,250,.2)', [300, 0], [330, 0], [190, 256], [160, 256]); });
const pane = (sx) => paint(320, 200, (x, w, h) => { base(x, w, h, '#30436c', '#0e1424'); x.fillStyle = '#0a0d16'; x.beginPath(); x.roundRect(sx, 46, 96, 180, 26); x.fill(); poly(x, 'rgba(176,204,250,.32)', [130, 0], [206, 0], [96, 200], [20, 200]); poly(x, 'rgba(176,204,250,.18)', [226, 0], [240, 0], [130, 200], [116, 200]); });
const tailTex = (on) => paint(96, 96, (x) => { x.fillStyle = '#c9d0de'; x.fillRect(0, 0, 96, 96); x.fillStyle = on ? '#ff3030' : '#b81d26'; x.beginPath(); x.arc(48, 48, 38, 0, 7); x.fill(); x.fillStyle = on ? '#ffd0b0' : '#e0605a'; x.beginPath(); x.arc(42, 40, on ? 20 : 11, 0, 7); x.fill(); });

export function buildPeel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const m = new Mesh(), gloss = basic(TRIM), chrome = basic(CHROME);
  // Haut: gleiche Einteilung auf jeder Höhe, vorn Mitte rund herum bis hinten Mitte, beide Seiten gespiegelt
  const Y = [.15, .2, .26, .34, .42, .5, .56, .61, .655, .69, .73, .8, .9, 1, 1.1, 1.18, 1.24, 1.285, 1.32, 1.35, 1.37, 1.38, 1.385], N = 38;
  const at = (i, y) => { const w = wid(y), r = rad(y), a = zf(y), b = zr(y); if (i <= 5) { const x = (w - r) * i / 5; return [x, frontZ(x, y)]; } if (i <= 13) { const t = (i - 5) / 8 * Math.PI / 2, z0 = a + BOW * ((w - r) / w) ** 2; return [w - r + r * Math.sin(t), z0 + r * (1 - Math.cos(t))]; }
    if (i < 25) return [w, lerp(a + BOW * ((w - r) / w) ** 2 + r, b - BOW * ((w - r) / w) ** 2 - r, (i - 13) / 12)]; if (i <= 33) { const t = (i - 25) / 8 * Math.PI / 2, z0 = b - BOW * ((w - r) / w) ** 2; return [w - r + r * Math.cos(t), z0 - r * (1 - Math.sin(t))]; } const x = (w - r) * (N - i) / 5; return [x, backZ(x, y)]; };
  const P = (s, i, y) => { let p = at(i, y), l = low(p[1]); if (y < l) { p = at(i, l); y = Math.max(l, low(p[1])); } return [s * p[0], y, p[1]]; };
  for (const s of X2) { for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < N; i++) m.quad(P(s, i, Y[j]), P(s, i + 1, Y[j]), P(s, i + 1, Y[j + 1]), P(s, i, Y[j + 1]), PAINT, [0, Math.min(.95, Math.max(.45, Y[j] - .05)), 0]); for (let i = 0; i < N; i++) m.tri(P(s, i, 1.385), P(s, i + 1, 1.385), [0, 1.386, .05], PAINT, [0, 1, 0]); }
  add(body, m, .015, false, .6);
  // Dunkler Boden, damit man durch die Radläufe nicht ins Leere sieht
  const k = basic(0x05070c), F = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]];
  body.add(patch([F(-.4, .4, .2, .2, -.7, .26), F(-.4, .4, .2, .4, .26, .27), F(-.5, .5, .4, .4, .27, .74), ...X2.flatMap((s) => [[[s * .4, .2, -.72], [s * .4, .2, .26], [s * .4, .6, .26], [s * .4, .6, -.72]], [[s * .4, .4, -.72], [s * .56, .4, -.72], [s * .56, .4, -.2], [s * .4, .4, -.2]]])], k));

  // Scheiben mit Gummi: Reihen über die Haut gelegt, Ecken gerundet
  const glass = (f, u0, u1, y0, y1, r, mat, off, flip = false) => { const q = [], uv = [], J = 12, I = 10, H = y1 - y0, row = (t) => { const y = y0 + H * t, e = Math.min(t, 1 - t) * H, c = e < r ? r - Math.sqrt(Math.max(0, r * r - (r - e) ** 2)) : 0; return [y, u0 + c, u1 - c]; }, tt = (j) => .5 - .5 * Math.cos(Math.PI * j / J); for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) { const c = (a, b) => { const t = tt(j + b), [y, l, h] = row(t), u = lerp(l, h, (i + a) / I), U = (u - u0) / (u1 - u0); return [f(u, y, off), [flip ? 1 - U : U, t]]; }, l = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)]; q.push(l.map((e) => e[0])); uv.push(l.map((e) => e[1])); } body.add(patch(q, mat, uv)); };
  const L = flank(-1), RR = flank(1);
  glass(front, -.41, .41, .775, 1.215, .09, gloss, .007); glass(front, -.385, .385, .8, 1.19, .07, screen(), .014, true);
  glass(back, -.3, .3, .85, 1.17, .08, gloss, .007); glass(back, -.275, .275, .875, 1.145, .06, pane(112), .014);
  for (const [f, s] of [[L, -1], [RR, 1]]) { glass(f, -.375, .345, .795, 1.195, .09, gloss, .007); glass(f, -.35, .32, .82, 1.17, .07, pane(150), .014, s > 0); }

  // Fugen und Leisten: Striche auf der Haut
  const lines = [], shine = [], stripe = (f, Q, w, out = lines, off = .006) => { const p = [Q[0]]; for (let i = 1; i < Q.length; i++) { const n = Math.ceil(Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) / .05); for (let j = 1; j <= n; j++) p.push([lerp(Q[i - 1][0], Q[i][0], j / n), lerp(Q[i - 1][1], Q[i][1], j / n)]); } for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2, e = w * .3 / l, g = (q, d) => f(q[0] + d * nx, q[1] + d * ny, off), A = [a[0] - (b[0] - a[0]) * e, a[1] - (b[1] - a[1]) * e], B = [b[0] + (b[0] - a[0]) * e, b[1] + (b[1] - a[1]) * e]; out.push([g(A, -1), g(B, -1), g(B, 1), g(A, 1)]); } };
  stripe(L, [[-.41, .7], [-.43, .5], [-.36, .4], [-.24, .3], [-.2, .24], [.36, .27], [.42, .36], [.42, 1.2], [.36, 1.25], [-.36, 1.25], [-.42, 1.19], [-.41, .7]], .009); // die einzige Tür
  stripe(L, [[.27, .7], [.36, .7]], .026, shine, .014); stripe(L, [[-.425, .62], [-.425, .56]], .03, lines, .01); stripe(L, [[-.425, 1.1], [-.425, 1.04]], .03, lines, .01); // Griff und Scharniere
  for (let i = 0; i < 5; i++) stripe(RR, [[.06 + i * .055, .36], [.085 + i * .055, .5]], .016); stripe(RR, [[.0, .32], [.4, .34], [.4, .54], [.0, .54], [.0, .32]], .007); // Klappe des Motors, rechts neben dem Fahrer
  for (const f of [L, RR]) stripe(f, [[-.44, 1.262], [.6, 1.262]], .011); stripe(front, [[-.42, 1.262], [.42, 1.262]], .011); stripe(back, [[-.42, 1.262], [.42, 1.262]], .011); // Regenrinne
  stripe(back, [[-.4, .43], [.4, .43]], .008); stripe(front, [[-.35, .25], [.35, .25]], .008);
  stripe(front, [[.02, 1.2], [-.17, .9]], .014, lines, .024); stripe(front, [[-.045, 1.1], [-.235, .82]], .022, lines, .026); // ein Wischer, oben angeschlagen

  // Lampen: runde Töpfe auf der Haut
  const pot = (g, f, x, y, r, d, rim, face, tex) => { const [cx, cy, cz] = f(x, y), s = Math.sign(cz), M = 24, c = (t, q, e) => [cx + Math.cos(t) * q, cy + Math.sin(t) * q, cz + s * e]; for (let i = 0; i < M; i++) { const a = i / M * 6.28319, b = (i + 1) / M * 6.28319, o = [cx, cy, cz]; g.quad(c(a, r, -.05), c(b, r, -.05), c(b, r, d), c(a, r, d), rim, o); g.quad(c(a, r, d), c(b, r, d), c(b, r * .84, d + .012), c(a, r * .84, d + .012), rim, o); }
    const q = [], uv = []; for (let i = 0; i < M; i++) { const a = i / M * 6.28319, b = (i + 1) / M * 6.28319, D = (t, e) => c(t, r * .85 * e, d + .012 + (1 - e * e) * r * .22), U = (t, e) => [.5 + Math.cos(t) * e * .5, .5 + Math.sin(t) * e * .5]; for (const [e, h] of [[.02, .5], [.5, 1]]) { q.push([D(a, e), D(b, e), D(b, h), D(a, h)]); uv.push([U(a, e), U(b, e), U(b, h), U(a, h)]); } } body.add(patch(q, face, tex ? uv : undefined)); };
  const head = paint(256, 256, (x) => { x.fillStyle = '#e9eefa'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 56, 0, 7); x.fill(); x.fillStyle = 'rgba(70,84,118,.35)'; for (let i = 20; i < 256; i += 27) x.fillRect(i, 0, 5, 256); }); head.userData.head = true;
  const fit = new Mesh(); pot(fit, front, 0, .52, .118, .045, CHROME, head, true); const dim = tailTex(false), hot = tailTex(true), tail = dim.clone(); for (const x of X2) { pot(fit, back, x * .37, .6, .05, .022, CHROME, tail, true); pot(fit, front, x * .4, .6, .03, .02, DULL, basic(0xe2701c)); }
  // Griff hinten: daran hebt man das Auto herum
  { const p = (x, d) => { const q = back(x, .755, d); return [q[0], q[1], q[2]]; }, rod = (a, b, w) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), t = B.clone().sub(A).normalize(), u = new THREE.Vector3(0, 1, 0), v = t.clone().cross(u).normalize(), o = A.clone().add(B).multiplyScalar(.5).toArray(), c = (q, i) => q.clone().addScaledVector(u, Math.cos(i * 1.0472) * w).addScaledVector(v, Math.sin(i * 1.0472) * w).toArray(); for (let i = 0; i < 6; i++) fit.quad(c(A, i), c(B, i), c(B, i + 1), c(A, i + 1), CHROME, o); }; rod(p(-.13, .055), p(.13, .055), .014); for (const x of X2) rod(p(x * .13, -.01), p(x * .13, .06), .014); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28319, b = (i + 1) / 10 * 6.28319, c = (t, r, z) => [.2 + Math.cos(t) * r, .21 + Math.sin(t) * r, z]; fit.quad(c(a, .026, .3), c(b, .026, .3), c(b, .03, .8), c(a, .03, .8), DULL, [.2, .21, .5]); } // dünner Auspuff
  add(body, fit, .009, false, .7); body.add(patch([[[.18, .19, .799], [.22, .19, .799], [.22, .23, .799], [.18, .23, .799]]], k));
  body.add(patch(lines, basic(INK)), patch(shine, chrome));

  const put = (q, p, turn = 0) => { q.position.set(...p); q.rotation.y = turn; body.add(q); }, z1 = (x, y, e) => { const p = front(x, y, 0); return [x, y, p[2] - e]; };
  put(label('峠 P50', .3, .075, '#1d3a2c', '#eceadb', 'bold 60px sans-serif'), z1(0, .335, .016), Math.PI); put(label('Peel', .27, .09, '#f0f2f8', null, 'italic 900 70px Georgia,serif'), z1(0, .69, .02), Math.PI);
  put(label('峠 P50', .27, .135, '#1d3a2c', '#eceadb', 'bold 74px sans-serif'), [0, .54, back(0, .54)[2] + .014]); put(label('P50', .2, .076, '#f0f2f8', null, 'italic 900 90px Georgia,serif'), [.26, .755, back(.26, .755)[2] + .012]);
  merge(body);

  // Zwei Räder vorn, eines hinten in der Mitte. Rauch und Spuren rechnen mit zwei Hinterrädern: das zweite ist dasselbe noch einmal
  const wheels = [], rim = { R: RW, W: .05, n: 5, b: .03, face: 0xe4e8f2, edge: 0x5a6072, lip: 0xc9cfdc, hub: CHROME }; for (const [x, z] of [[-.485, ZF], [.485, ZF], [0, ZR]]) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x, RW, z); st.add(sp); for (const s of x ? [Math.sign(x)] : X2) add(sp, wheel(s, rim), .007, false, .5); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  wheels.push({ st: wheels[2].st, sp: new THREE.Group(), front: false });
  return { root, body, wheels, R: RW, solo: true, near: { back: -1.5, up: -.62, far: -1 }, lean: 1.9, tails: [tail], eyes: [0, .52, -.8], pipes: [[.2, .21, .8, .55]], lamps: X2.map((x) => new THREE.Vector3(x * .37, .6, .8)), brake(on) { tail.map = on ? hot.map : dim.map; } };
}
