import * as THREE from 'three';
import { STEP, HALF_W, rng } from './track.js';
import { ZONE } from './biome.js';
// Wilder Westen, das Jahr 1885 beim Zeitsprung des DeLorean: Wüste und rote Schlucht
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const text = (l, w = 512, h = 192) => { const C = document.createElement('canvas'); C.width = w; C.height = h; const x = C.getContext('2d'), t = new THREE.CanvasTexture(C), draw = () => { const r = rng(l.length * 71); x.fillStyle = '#6b4a30'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = ['rgba(40,22,14,.5)', 'rgba(150,100,60,.4)', 'rgba(20,12,10,.4)'][i % 3]; x.fillRect(r() * w, r() * h, 6 + r() * 60, 2 + r() * 12); } x.strokeStyle = '#1a100c'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#f0dfb4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '84px Nightpass,Impact,sans-serif'; l.split('|').forEach((s, i, a) => x.fillText(s, w / 2, h / 2 + (i - (a.length - 1) / 2) * 82, w - 50)); t.needsUpdate = true; }; draw(); document.fonts?.load('84px Nightpass', l).then(draw, () => {}); return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); };
let old; const westSign = () => (old ??= text('GOLD MINE|2 MILES'));

// Bausteine: alles in Metern neben der Strasse, d = quer, h = hoch, u = längs ab Knoten i
function kit({ T, solid, ground, town, pt, r }) {
  const at = (i, d, h, u = 0) => { const n = T.node(i), o = pt(n, d, h); return [o[0] + Math.sin(n.a) * u, o[1], o[2] - Math.cos(n.a) * u]; }, dim = (c, k) => c.map((v) => v * k);
  // Quader mit Drehung: yaw um die Hochachse, roll seitlich, pitch nach vorn; top: oben schmaler
  const brick = (i, [d, h, u], [w, H, l], col, { yaw = 0, roll = 0, pitch = 0, top = 1, B = solid } = {}) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch), P = (a, b, c) => { const k = b > 0 ? top : 1, x = a * w / 2 * k, y = b * H / 2, z = c * l / 2 * k, x1 = x * cr - y * sr, y1 = x * sr + y * cr, y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp; return at(i, d + x1 * cy + z2 * sy, h + y2, u + z2 * cy - x1 * sy); };
    for (const q of [[[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[1, -1, 1], [-1, -1, 1], [-1, 1, 1], [1, 1, 1]], [[-1, -1, 1], [-1, -1, -1], [-1, 1, -1], [-1, 1, 1]], [[1, -1, -1], [1, -1, 1], [1, 1, 1], [1, 1, -1]], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]]) B.quad(...q.map((e) => P(...e)), undefined, col); return P; };
  // Rohr durch eine Punktfolge [d, h, u]
  const bent = (i, L, r0, r1, col, N = 5) => { const Q = L.map((p) => new THREE.Vector3(...at(i, ...p))), R = Q.map((p, k) => { const t = Q[Math.min(Q.length - 1, k + 1)].clone().sub(Q[Math.max(0, k - 1)]).normalize(), a = new THREE.Vector3(.31, .17, .93).cross(t).normalize(), b = a.clone().cross(t), R0 = r0 + (r1 - r0) * k / (Q.length - 1); return Array.from({ length: N }, (_, j) => { const f = j / N * 6.2832; return p.clone().addScaledVector(a, Math.cos(f) * R0).addScaledVector(b, Math.sin(f) * R0).toArray(); }); }); for (let k = 0; k < R.length - 1; k++) for (let j = 0; j < N; j++) solid.quad(R[k][j], R[k + 1][j], R[k + 1][(j + 1) % N], R[k][(j + 1) % N], undefined, col); };
  // Haufen Schutt oder Sand: unregelmässiger Hügel
  const heap = (i, d, h, R, H, col, B = solid, N = 7) => { const c = at(i, d + (r() - .5) * R * .4, h + H, (r() - .5) * R * .4), e = Array.from({ length: N }, (_, k) => { const a = k / N * 6.2832, q = R * (.75 + r() * .4); return at(i, d + Math.cos(a) * q, h - .2, Math.sin(a) * q); }), m = e.map((p) => p.map((v, k) => v * .45 + c[k] * .55 + (k === 1 ? H * .1 * (r() + .2) : (r() - .5) * R * .16))); for (let k = 0; k < N; k++) { const n = (k + 1) % N, v = .8 + r() * .4; B.quad(e[k], e[n], m[n], m[k], undefined, dim(col, v)); B.quad(m[k], m[n], c, c, undefined, dim(col, v * 1.08)); } };
  // Düne: langer Rücken mit scharfem Kamm
  const dune = (i, d, h, L, w, H, yaw) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), P = (a, x, y) => at(i, d + x * cy + a * sy, h + y, a * cy - x * sy), n = 9; for (let k = 0; k < n; k++) { const f = (t) => Math.sin(t / n * Math.PI) ** .8, a = (k / n - .5) * L, b = ((k + 1) / n - .5) * L, s0 = Math.sin(k * .9) * w * .12, s1 = Math.sin((k + 1) * .9) * w * .12; ground.quad(P(a, -w * (.25 + .75 * f(k)), -.3), P(b, -w * (.25 + .75 * f(k + 1)), -.3), P(b, s1, H * f(k + 1)), P(a, s0, H * f(k)), undefined, [1.1, 1.1, 1.1]); ground.quad(P(a, s0, H * f(k)), P(b, s1, H * f(k + 1)), P(b, w * .5 * (.25 + .75 * f(k + 1)), -.3), P(a, w * .5 * (.25 + .75 * f(k)), -.3), undefined, [.72, .66, .66]); } };
  // Kaktus
  const cactus = (i, d, h, u) => { const H = 2.6 + r() * 2, G = [.2, .34, .17], g = Math.sign(d); d = g * Math.max(Math.abs(d), HALF_W + 2.1); bent(i, [[d, h - .3, u], [d, h + H * .5, u], [d + .05, h + H, u]], .26, .2, G, 7); for (const [s, k, l] of [[1, .4, .9], [-1, .55, .7]]) if (r() < .85) bent(i, [[d, h + H * k, u], [d + s * .7, h + H * k + .1, u], [d + s * .78, h + H * k + l + r() * .5, u]], .15, .12, G, 6); };
  const husk = (i, d, h, u) => { if (h < 3) cactus(i, d, h, u); };
  return { at, brick, bent, heap, dune, husk, dim };
}

const STEEL = [.24, .16, .13], ROCK = [[.52, .25, .14], [.62, .33, .18], [.42, .19, .12], [.56, .3, .17]], BONE = [.86, .78, .62];
const noise = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

const Z = {
  // Dünen, Gerippe, Kakteen
  wueste({ r, i0, n, W, gy, mid, any }, K) {
    const { brick, bent, heap, dune, husk } = K; for (let j = 0; j < 7; j++) { const i = any(), g = j % 2 ? -1 : 1, d = g * (W + 18 + r() * 34); dune(i, d, gy(i, g * (W + 27)) * Math.min(1, Math.abs(d) / 32) - .3, 26 + r() * 26, 7 + r() * 7, 3 + r() * 5, (r() - .5) * 1.2 + (g > 0 ? 0 : Math.PI)); }
    for (let j = 0; j < 3; j++) { const i = any(), g = r() < .5 ? -1 : 1, d = g * (W + 2.4 + r() * 5); r() < .55 ? husk(i, d, gy(i, d) - .45, 0, r() * 6, { roll: (r() - .5) * .7, pitch: (r() - .5) * .5 }) : heap(i, d, gy(i, d) - .2, 1 + r() * 1.4, .8 + r(), ROCK[(r() * 4) | 0], undefined, 6); }
    if (mid) for (let k = 0; k < 8; k++) for (const g of [-1, 1]) { const H = 7.2 - Math.abs(k - 3) * .55, w = W + 1.5; bent(i0 + 3 + k * 3, [[g * w, -.4, 0], [g * (w + .9), H * .4, .2], [g * (w + .2), H * .78, .4], [g * (w - 2.4), H, .6], [g * (w - 4.4), H * 1.03, .7]], .34, .09, BONE, 6); } // unter den Rippen durch
    else if (r() < .6) { const i = any(), g = r() < .5 ? -1 : 1, d = g * (W + 4), y = gy(i, d); bent(i, [[d, y - .3, 0], [d + .2, y + 2, .1], [d - .3, y + 3.6, .3], [d - 1.5, y + 5, .2]], .22, .05, [.2, .13, .1]); bent(i, [[d + .1, y + 2.4, .1], [d + 1.3, y + 3.6, .4], [d + 1.8, y + 4.8, .2]], .12, .03, [.2, .13, .1]); bent(i, [[d - .2, y + 3.3, .2], [d - .1, y + 4.6, -.6], [d + .5, y + 5.4, -1]], .1, .03, [.2, .13, .1]); }
    if (r() < .5) { const i = any(), g = r() < .5 ? -1 : 1, d = g * (W + 3.6), y = gy(i, d); bent(i, [[d, y - .3, 0], [d, y + 6.5, 0]], .12, .1, STEEL); for (const [h, w] of [[1.8, .5], [3.2, 2.1], [4.6, 4]]) husk(i, d, y + h - .6, 0, w, { roll: .08 }); brick(i, [d, y + 6.4, 0], [.1, 1.1, 1.7], [.5, .12, .08], { yaw: .4 }); } // Totem aus Wracks
  },
  // Rote Schlucht: Felswände in Schichten, ab und zu ein Felsbogen über der Strasse
  schlucht({ r, i0, n, W, S0, solid, T, first, pt }, K) {
    const { heap, husk, brick, bent } = K, z0 = Math.floor(S0 / ZONE) * ZONE, LAY = [[0, 0], [2.6, .5], [3, 1.7], [8.5, 2.3], [9.2, 4.4], [16.5, 5.2], [17.4, 8.2], [26, 9.6], [27, 24]];
    for (const g of [-1, 1]) { const D = (i, k) => W + 1.5 + LAY[k][1] + (noise(i, g * 7 + 3) * .9 + noise(Math.floor(i / 3), g * 3 + k) * 1.7 + 1.3 * Math.sin(i * .21 + g)) * (k > 1 ? 1 : .55), Hh = (i, k) => { const s = i * STEP - z0, f = ss(-6, 46, s) * ss(-6, 46, ZONE - s); return LAY[k][0] * (.12 + .88 * f) * (.86 + .28 * noise(Math.floor(i / 5), 9 + g)) - .3; };
      for (let i = i0; i < i0 + n; i++) for (let k = 0; k < LAY.length - 1; k++) { const c = ROCK[(k * 3 + Math.floor(noise(Math.floor(i / 2), k) * 2)) % 4], v = k % 2 ? .82 : 1.05 - noise(i, k * 5) * .22, a = T.node(i), b = T.node(i + 1); solid.quad(pt(a, g * D(i, k), Hh(i, k)), pt(b, g * D(i + 1, k), Hh(i + 1, k)), pt(b, g * D(i + 1, k + 1), Hh(i + 1, k + 1)), pt(a, g * D(i, k + 1), Hh(i, k + 1)), undefined, c.map((q) => q * v)); } }
    for (let j = 0; j < 7; j++) { const g = j % 2 ? -1 : 1; heap(i0 + ((r() * n) | 0), g * (W + 1.1 + r() * .5), 0, .5 + r() * .7, .4 + r() * .8, ROCK[(r() * 4) | 0], undefined, 5); }
    const far = S0 - z0 >= 120 && S0 - z0 < ZONE - 120; if (far && r() < .5) { const i = i0 + 14; for (let k = 0; k < 9; k++) { const d = (k - 4) * 3.1, y = 11.5 - (d * d) * .035 + r(); brick(i, [d, y, (r() - .5) * 1.5], [3.9, 3 + r() * 1.4, 7 + r() * 3], ROCK[k % 4], { roll: -d * .035, yaw: (r() - .5) * .3 }); } } // Felsbogen
    else if (far && r() < .7) { const i = i0 + 14, L = (z, h) => [-1, -.6, -.2, .2, .6, 1].map((t) => [t * (W + 4), h - 1.6 * (1 - t * t), z]); for (const z of [-.7, .7]) { bent(i, L(z, 9.6), .05, .05, [.12, .08, .06], 3); bent(i, L(z, 10.7), .04, .04, [.12, .08, .06], 3); } for (let k = -10; k <= 10; k++) { const t = k / 10; if (r() < .82) brick(i, [t * (W + 4), 9.6 - 1.6 * (1 - t * t), 0], [.42, .07, 1.7], [.3, .19, .12], { roll: t * .3 }); } husk(i, -1.5, 8.35, 0, 1.4, {}); } // Hängebrücke der Räuber
    if (first === false && r() < .5) husk(i0 + ((r() * n) | 0), W + .9, 0, 0, .3, { roll: .9 });
  },
};
// Ein Abschnitt Wilder Westen
export function buildWest(bio, o, G) {
  const K = kit(o), { first, i0, W, T } = o, { at, bent } = K; Z[bio](o, K);
  if (first) { const i = i0 + 6, d = -W - 2.7, B = new o.Buf(), P = (x, h, u) => at(i, d + x, h, u); for (const x of [-1.3, 1.3]) bent(i, [[d + x, -.3, .1], [d + x, 3.5, .1]], .08, .07, STEEL, 4); B.quad(P(-1.75, 1.7, 0), P(1.75, 1.95, 0), P(1.75, 3.4, 0), P(-1.75, 3.15, 0)); G.add(B.mesh(westSign())); }
  // Boden bis zum Horizont
  for (let i = i0; i < i0 + o.n; i += 5) for (const g of [-1, 1]) { const y = (j) => o.gy(Math.min(j, i0 + o.n), g * (W + 28)), a = T.node(i), b = T.node(i + 5); o.ground.quad(o.pt(a, g * (W + 28), y(i)), o.pt(b, g * (W + 28), y(i + 5)), o.pt(b, g * 105, y(i + 5) - .2), o.pt(a, g * 105, y(i) - .2)); o.ground.quad(o.pt(a, g * 105, y(i) - .2), o.pt(b, g * 105, y(i + 5) - .2), o.pt(b, g * 270, y(i + 5) + 3), o.pt(a, g * 270, y(i) + 3)); }
}
