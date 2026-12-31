import * as THREE from 'three';
import { STEP, HALF_W, PINS, rng } from './track.js';
import { wildMat, roadMat, wallMat, solidMat, groundMat, kronenMat, spriteMat, cityMat, riceMat, fenceMat, sandMat, aeroMat, beachMat, seaMat, shoreMat, gemalt, echtNur, palmMat } from './shader.js';
import { cityTex, buildCity } from './city.js';
import { shopTex, buildShop } from './shop.js';
import { tofuTex, tofu } from './tofu.js';
import { houseTex, place } from './houses.js';
import { turm as turmBild } from './housefile.js';
import { suburbTex, buildSuburb, buildTank, wegweiser } from './suburb.js';
import { buildHill } from './hill.js';
import { wald } from './wald.js';
import { pflanzen, BILD, baumStoff } from './baum3d.js';
import { GATE } from './physics.js';
import { ZONE, WEST, TANKS } from './biome.js';
import { buildWest } from './west.js';
import { floraTex, cellUv, crown } from './flora.js';
import { leafy, cedar, inkless } from './retro.js';
import { beachTex, buildBeach, SEA } from './beach.js';
import { buildKueste } from './kueste.js';
import { buildSky, skyMats } from './sky.js';

const SEG = 30; // Knoten je Abschnitt
const RIM = [34, 46, 56, 72, 100]; // Meter ab der Strassenmitte: Rand des Geländes, Reisfeld und Waldstreifen, dann der Abhang
export const BACK = 330; // Sichtweite nach hinten, wenn die Kamera das Auto von vorn zeigt

// Bäume und Schilder werden als Tuschezeichnung in einen Atlas gemalt.
function atlas(soft = false) { // soft: Tanne, Laubbaum und Busch ohne Tusche für den 2000er-Look
  const C = document.createElement('canvas'); C.width = 2048; C.height = 512; const x = C.getContext('2d'), r = rng(7);
  if (soft) { cedar(x, r, 0, 0, [9, 15, 9], [64, 78, 42]); leafy(x, r, 512, 0, false, [12, 18, 8], [82, 92, 40]); leafy(x, r, 1024, 0, true, [13, 18, 8], [86, 92, 44]); }
  else for (let k = 0; k < 3; k++) crown(x, r, k * 512, 0, k === 2, ['#2f5548', '#1f3f38', '#13292b', '#0a171c', '#04090d']);
  for (const s of [0, 1]) { // Kurvenpfeile
    const ox = 1536 + s * 256; x.fillStyle = '#07090f'; x.fillRect(ox, 0, 256, 512); x.fillStyle = '#eebf28'; x.fillRect(ox + 20, 20, 216, 472); x.fillStyle = '#07090f';
    x.save(); x.translate(ox + 128, 256); if (!s) x.scale(-1, 1); x.beginPath(); for (const p of [[-80, -190], [0, -190], [85, 0], [0, 190], [-80, 190], [5, 0]]) x.lineTo(...p); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(C); t.anisotropy = 4; return t;
}

const GANZ = [0, 0, 1, 0, 1, 1, 0, 1], WEISS = [1, 1, 1];
// Wie computeVertexNormals von three, aber direkt auf den Zahlen: rund viermal schneller, damit neue Strassenstücke nicht haken
function normalen(g) {
  const p = g.attributes.position.array, I = g.index.array, n = new Float32Array(p.length);
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = p[b], y = p[b + 1], z = p[b + 2], cx = p[c] - x, cy = p[c + 1] - y, cz = p[c + 2] - z, ax = p[a] - x, ay = p[a + 1] - y, az = p[a + 2] - z, nx = cy * az - cz * ay, ny = cz * ax - cx * az, nz = cx * ay - cy * ax; n[a] += nx; n[a + 1] += ny; n[a + 2] += nz; n[b] += nx; n[b + 1] += ny; n[b + 2] += nz; n[c] += nx; n[c + 1] += ny; n[c + 2] += nz; }
  for (let i = 0; i < n.length; i += 3) { const l = 1 / (Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1); n[i] *= l; n[i + 1] *= l; n[i + 2] *= l; } g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
}
class Buf {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; this.b = null; }
  quad(a, b, c, d, uv = GANZ, col = WEISS) {
    const n = this.p.length / 3, r = col[0], g = col[1], l = col[2]; this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); this.u.push(uv[0], uv[1], uv[2], uv[3], uv[4], uv[5], uv[6], uv[7]); this.c.push(r, g, l, r, g, l, r, g, l, r, g, l);
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  // Jedes Netz bekommt seinen eigenen Nullpunkt (o). In Weltkoordinaten rundet die Grafikkarte weit weg vom Start auf Millimeter bis Zentimeter, dann stechen übereinanderliegende Flächen durcheinander. Tafeln (side) rechnen selbst mit Weltkoordinaten
  mesh(mat) {
    const o = this.b || !this.p.length ? null : [0, 1, 2].map((k) => Math.round(this.p[k])); if (o) for (let i = 0; i < this.p.length; i += 3) { this.p[i] -= o[0]; this.p[i + 1] -= o[1]; this.p[i + 2] -= o[2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); if (this.b) { while (this.b.length < this.p.length / 3 * 2) this.b.push(0); g.setAttribute('side', new THREE.Float32BufferAttribute(this.b, 2)); }
    g.setIndex(this.i); normalen(g); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); if (o) { m.position.set(...o); m.updateMatrix(); } m.matrixAutoUpdate = false; if (mat.userData.leaf) m.renderOrder = 50; return m; // steht still. Blätter nach allem Festen: was hinter einer Mauer steht, wird so gar nicht erst berechnet
  }
}

// Ein Streckenabschnitt steht still: seine Lage wird einmal gerechnet, nicht in jedem Bild für jedes Teil
export const ruht = (g) => { let n = -1; g.updateMatrixWorld = function (force) { if (!force && n === this.children.length) return; n = this.children.length; Object.getPrototypeOf(this).updateMatrixWorld.call(this, force); }; };
export class World {
  constructor(scene) {
    this.scene = scene; this.chunks = new Map();
    this.m = { road: roadMat(), wall: wallMat(), solid: solidMat(), ground: groundMat(), sprite: spriteMat(...this.wald, 1), rice: riceMat(), fence: fenceMat(), sand: sandMat() };
    this.gateMat = [['+ TIME', '#e0222b'], ['CITY', '#1c7a55'], ['FINISH', '#07090f']].map(([s, c]) => new THREE.MeshBasicMaterial({ map: gateTex(s, c), side: THREE.DoubleSide }));
  }
  reset(track, s = 0) { this.voll = null; if (this.fertig) { this.drop(this.fertig[1]); this.fertig = null; } for (const g of this.chunks.values()) this.drop(g); this.chunks.clear(); this.track = track; if (this.hill) { this.drop(this.hill); this.hill = null; } if (track.hill) { const T = new Map(); track.hill((...q) => { const k = Math.floor(q[0][0] / 384) + ',' + Math.floor(q[0][2] / 384); if (!T.has(k)) T.set(k, new Buf()); T.get(k).quad(...q); }); this.hill = new THREE.Group(); for (const b of T.values()) this.hill.add(b.mesh(this.m.krone ??= kronenMat())); this.scene.add(this.hill); } /* in Kacheln, gezeichnet wird nur, was im Bild ist */ this.paint(); this.update(s, 99, BACK); this.warmUp(); }
  // Gemalte Bilder [Tusche, 2000er], nur einmal gemalt und geteilt
  get wald() { let s; return this.waldBild ??= [atlas(), () => (s ??= atlas(true))]; }
  get blumen() { let s; return this.blumenBild ??= [floraTex(), () => (s ??= floraTex(true))]; }
  // Material der Häuser aus 3D-Dateien
  get houses() { return this.m.haus ??= cityMat(houseTex(), 2); }
  get tank() { return this.m.tank ??= cityMat(houseTex('tank'), 2); }
  drop(g) { this.scene.remove(g); g.traverse((o) => o.geometry?.dispose()); }
  update(s, budget = 1, back = 25, sofort = budget > 1) { // back: so weit bleibt die Strasse hinter dem Auto stehen
    const L = SEG * STEP, a = Math.max(-Math.ceil(BACK / L), Math.floor((s - back) / L)), b = Math.floor((s + 330) / L), hier = Math.floor(s / L);
    // Beim Fahren: ein Stück in diesem Bild bauen, im nächsten auf die Grafikkarte. Ist alles da, gibt es nichts zu tun
    const rein = (k, g) => { this.chunks.set(k, g); this.scene.add(g); }; if (this.fertig) { const [k, g] = this.fertig; this.fertig = null; if (!this.chunks.has(k)) { rein(k, g); if (budget <= 1) return; } else this.drop(g); }
    if (!this.warm && this.voll && a === this.voll[0] && b === this.voll[1] && hier === this.voll[2]) return;
    this.track.ensure((b + 2) * L + 280); if (this.warm && --this.warm.n < 0) { this.drop(this.warm); this.warm = null; }
    const more = this.track.near?.(hier) ?? [], all = [...Array.from({ length: b - a + 1 }, (_, i) => a + i), ...more.filter((k) => k < a || k > b)]; // Akina: auch die Strasse gleich nebenan
    for (const [k, g] of this.chunks) if ((k < a || k > b) && !more.includes(k)) { this.drop(g); this.chunks.delete(k); }
    for (const k of all) if (budget > 0 && !this.chunks.has(k)) { const g = this.build(k); ruht(g); if (budget === 1 && !sofort) { this.fertig = [k, g]; return; } rein(k, g); budget--; }
    this.voll = all.every((k) => this.chunks.has(k)) ? [a, b, hier] : null;
  }
  sunny() { if (!this.m.aero) { const t = beachTex(); this.m.aero = gemalt(aeroMat(t, () => inkless(t, [11, 42, 60]))); this.m.glanz = gemalt(solidMat()); this.m.stein = echtNur(solidMat()); this.m.palm = palmMat(); this.m.haus2 = echtNur(cityMat(this.houses.uniforms.tMap.value, 2)); } this.m.beach ??= beachMat(); this.m.sea ??= seaMat(); this.m.shore ??= shoreMat(); }
  // Alle Materialien und Bilder schon beim Start auf die Grafikkarte laden, sonst ruckelt es beim Wechsel der Landschaft
  warmUp() {
    const w0 = this.warmed ??= {}, key = String(this.track.day), sea = this.track.places.includes('strand'); if (!this.track.mixed) { if (this.track.fly || w0.eins) return; w0.eins = true; this.m.flora ??= spriteMat(...this.blumen, 2); if (TANKS.includes(this.track.zone(0))) { this.m.town ??= cityMat(suburbTex()); this.tank; } return this.vor(); } if (w0[key] && (w0.sea || !sea)) return; w0[key] = true; if (sea) { w0.sea = true; this.sunny(); } this.m.flora ??= spriteMat(...this.blumen, 2); this.m.city ??= cityMat(cityTex(), 1); this.m.town ??= cityMat(suburbTex()); this.houses; this.tank; this.m.turm ??= cityMat(houseTex('haus', turmBild), 2); this.vor();
  }
  // Jedes Material einmal unsichtbar klein zeichnen
  vor() {
    if (this.warm) this.drop(this.warm); const w = this.warm = new THREE.Group(); w.n = 4;
    for (const m of Object.values(this.m)) { const b = new Buf(); b.quad([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]); const q = b.mesh(m); q.frustumCulled = false; w.add(q); } this.scene.add(w);
  }
  // Der Lauf ist vorbei: hinter dem letzten gebauten Abschnitt führt die Strasse in die Stadt
  goHome(s) { this.voll = null; if (this.fertig) { this.drop(this.fertig[1]); this.fertig = null; } this.track.goHome((Math.max(...this.chunks.keys()) + 1) * SEG * STEP, s); this.paint(); }
  paint() { this.houses; if (this.track.zone(0) === 'berg') this.m.town ??= cityMat(suburbTex()); if (this.track.city) this.m.city ??= cityMat(cityTex(), 1); if (this.track.home) { this.m.shop ??= cityMat(shopTex()); this.m.tofu ??= cityMat(tofuTex()); } }
  build(k) {
    const T = this.track, r = rng(k * 7919 + 13), i0 = k * SEG, W = HALF_W, S0 = i0 * STEP, own = T.biome(S0), pinned = !T.fly && T.tight(k), bio = pinned && !PINS[own] && !WEST[own] && own !== 'stadt' ? 'berg' : own /* nach einem Zeitsprung mitten in einer Haarnadel */, scene = bio === own ? T.scene(k) : null, tank = scene === 'tank';
    const road = new Buf(), wall = new Buf(), ground = new Buf(), solid = new Buf(), spr = new Buf(), flora = new Buf(), rice = new Buf(), fence = new Buf(), town = new Buf(), haus = new Buf(), zapf = new Buf();
    const pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d];
    let crossed = false; const baeume = [], baumbild = new Buf(), kirschbild = new Buf();
    const board = (i, d, h, w, ht, uv, tw, col, B = spr) => { // Bild quer zur Fahrbahn, h über der Strasse
      if (Math.abs(d) > W + 1.4) { const R = T.room(i, d).d; if (R < (T.wide ?? 40) && (Math.abs(d) > R - .5 || 2 * R - Math.abs(d) - w / 2 < W + 1)) return; if (pinned && h < 6 && ht > 1.8 && (B === spr || B === flora) && !crossed) { crossed = true; board(i, d, h, w, ht, uv, tw + 1.57, col, B); crossed = false; } } // kein Baum auf der Strasse gegenüber. Bei Haarnadeln steht jeder Baum über Kreuz, dort sieht man ihn von allen Seiten
      // Grosse Bäume neben der Strasse stehen nah als 3D-Baum da. Das Bild (Zwilling) übernimmt weiter weg
      const nadel = B === spr && uv.length === 2 && uv[0] < .249 && uv[1] < .26, laub = B === spr && uv.length === 2 && !nadel && Math.max(...uv) < .501, kirsche = B === flora && ht > 5 && uv.length === 8 && Math.max(uv[0], uv[2]) < .501 && Math.max(uv[1], uv[5]) > .51; let zwei = null;
      if (ht > 5 && Math.abs(d) < W + 17 && (nadel || laub || kirsche)) { const q = T.node(i), o = pt(q, d, h), z = Math.abs(Math.sin(o[0] * 12.9 + o[2] * 78.2) * 43758.5) % 1, art = kirsche ? 0 : nadel ? (z < .5 ? 2 : 3) : z < .6 ? 0 : 1; zwei = kirsche ? 0 : 2 * (BILD[art] + 1); if (!crossed) baeume.push([art, o[0], o[1], o[2], ht, Math.min(1.3, Math.max(.75, w / ht)), z * 6.28 + tw, Math.min(1.25, col?.[1] ?? 1), kirsche, i - i0 < SEG / 2 ? 0 : 1]); B = kirsche ? kirschbild : baumbild; }
      const n = T.node(i), a = n.a + tw, cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2, o = pt(n, d, h); if (uv.length === 2) uv = [uv[0], 0, uv[1], 0, uv[1], 1, uv[0], 1]; if (zwei) uv = uv.map((q, k) => (k & 1 ? q * .996 + .002 + zwei : q));
      B.quad([o[0] - cx, o[1], o[2] - cz], [o[0] + cx, o[1], o[2] + cz], [o[0] + cx, o[1] + ht, o[2] + cz], [o[0] - cx, o[1] + ht, o[2] - cz], uv, col); B.b ??= []; while (B.b.length < (B.p.length / 3 - 4) * 2) B.b.push(0); B.b.push(...(B === town ? [0, 0, 0, 0, 0, 0, 0, 0] : [-cx, -cz, cx, cz, cx, cz, -cx, -cz])); /* Schilder stehen fest auf ihren Pfosten */ // side: halbe Breite, damit sich das Bild im Fotomodus zur Kamera drehen kann
    };
    const any = () => i0 + ((r() * SEG) | 0), tint = (a = .8, b = .5) => { const v = a + r() * b; return [v, v, v * (.9 + r() * .2)]; };
    const cell = (c) => (r() < .5 ? [c / 4 + .002, (c + 1) / 4 - .002] : [(c + 1) / 4 - .002, c / 4 + .002]), pic = (n) => cellUv(n, r() < .5);
    const tube = (i, d, h0, h1, R0, col, R1 = R0, N = 6, off = 0, M = solid) => { const n = T.node(i), f = Math.sin(n.a), g = -Math.cos(n.a); for (let j = 0; j < N; j++) { const a = j / N * 6.2832, b = (j + 1) / N * 6.2832, P = (t, h, R) => { const o = pt(n, d + Math.cos(t) * R, h), z = Math.sin(t) * R + off; return [o[0] + f * z, o[1], o[2] + g * z]; }; M.quad(P(a, h0, R0), P(b, h0, R0), P(b, h1, R1), P(a, h1, R1), undefined, col.map((c) => c * (.72 + .38 * Math.sin(a + 2.4)))); } };
    const beam = (i, d0, d1, h0, h1, H, t, col, off = 0, M = solid) => { const n = T.node(i), f = Math.sin(n.a), g = -Math.cos(n.a), P = (d, h, z) => { const o = pt(n, d, h); return [o[0] + f * (z + off), o[1], o[2] + g * (z + off)]; }, dk = col.map((c) => c * .5), lt = col.map((c) => Math.min(1, c * 1.15)); for (const z of [-t, t]) M.quad(P(d0, h0, z), P(d1, h1, z), P(d1, h1 + H, z), P(d0, h0 + H, z), undefined, col); M.quad(P(d0, h0, -t), P(d1, h1, -t), P(d1, h1, t), P(d0, h0, t), undefined, dk); M.quad(P(d0, h0 + H, -t), P(d1, h1 + H, -t), P(d1, h1 + H, t), P(d0, h0 + H, t), undefined, lt); };
    if (T.fly) { this.m.city ??= cityMat(cityTex(), 1); this.air ??= skyMats(spriteMat); }
    if (bio === 'himmel') { const G = new THREE.Group(); buildSky(T, i0, SEG, G, Buf, this.m, this.air); return G; }
    if (bio === 'stadt') {
      this.m.city ??= cityMat(cityTex(), 1); const city = new Buf(), haus = new Buf(), turm = new Buf(), G = new THREE.Group(); if (!T.fly) { this.rim(T, i0, pt, ground, () => -.3, undefined, [-1, 1]); for (let i = i0; i < i0 + SEG; i += 2) for (const g of [-1, 1]) solid.quad(pt(T.node(i), g * 7, -.28), pt(T.node(i), g * RIM[0], -.3), pt(T.node(i + 2), g * RIM[0], -.3), pt(T.node(i + 2), g * 7, -.28), undefined, [.17, .19, .25]); G.add(ground.mesh(this.m.ground)); } const shop = S0 === T.home; buildCity(T, i0, SEG, { pt, road, solid, city, haus, zapf, tube, turm }, shop, tank); if (turm.i.length) G.add(turm.mesh(this.m.turm ??= cityMat(houseTex('haus', turmBild), 2))); if (zapf.i.length) G.add(zapf.mesh(this.tank)); if (T.scene?.(k + 1) === 'tank') { wegweiser({ i0, board, beam, tube, town }, -W - 2.6, .6); G.add(town.mesh(this.m.town ??= cityMat(suburbTex()))); } if (haus.i.length) G.add(haus.mesh(this.houses));
      if (shop) { const own = new Buf(); buildShop(T, { solid, city: own }); G.add(own.mesh(this.m.shop), tofu(T, this.m.tofu)); }
      G.add(road.mesh(this.m.road), solid.mesh(this.m.solid), city.mesh(this.m.city)); this.gate(G, i0, pt); if (T.fly) buildSky(T, i0, SEG, G, Buf, this.m, this.air); return G;
    }
    const dry = !!WEST[bio], sun = bio === 'strand', aero = new Buf(), sand = new Buf(), shore = new Buf(), sea = new Buf(), glanz = new Buf(), stein = new Buf(), palm = new Buf(), haus2 = new Buf(); if (sun) this.sunny(); // dry: Wilder Westen
    // Gelände: Querschnitt je Knoten, an den Grenzen gehen die Landschaften ineinander über
    const prof = Array.from({ length: SEG + 1 }, (_, i) => T.profile(i === SEG ? S0 + SEG * STEP - .01 : S0 + i * STEP)), lerp = (a, b, t) => a + (b - a) * t;
    const gy = (i, d) => { const p = prof[i - i0], a = Math.abs(d) - W; return d > 0 ? (a < 8 ? lerp(p.w, p.r1, Math.max(0, a - .8) / 7.2) : lerp(p.r1, p.r2, (a - 8) / 20)) : a < 9 ? lerp(-.1, p.l1, Math.max(0, a - 1.2) / 7.8) : lerp(p.l1, p.l2, (a - 9) / 19); };
    // In engen Kurven endet das Gelände dort, wo das der Strasse gegenüber beginnt (room), und trifft es auf halber Höhe
    const far = (i, d) => { const R = T.room(i, d); return R.d < 40 && Math.abs(d) > R.d ? Math.sign(d) * R.d : d; }, hy = (i, d) => { const R = T.room(i, d), h = gy(i, d); if (R.d > (T.wide ?? 40)) return h; const e = d > 0 ? W + .8 : W + 1.2, u = Math.min(1, Math.max(0, Math.abs(d) - e) / Math.max(1, R.d - e)); return h + R.dy / 2 * u * u; }; // an der Mauer beginnt es genau auf ihrer Höhe, sonst klafft dort ein Loch
    const PETAL = bio === 'sakura' ? [2, 1, 1] : undefined, EARTH = { berg: T.akina ? [.42, .42, .36] /* Waldboden */ : undefined, sakura: [1.9, 1.05, 1.7], bambus: [1.15, 1.3, .8], reis: [1.1, 1.35, .9], vorort: [1.1, 1.35, .9] }[bio];
    const blue = dry ? [.33, .19, .13] : [.36, .42, .56], hi = dry ? [.52, .33, .22] : [.55, .62, .76], ink = [.02, .025, .05];
    for (let i = i0; i < i0 + SEG; i++) {
      const p = T.node(i), q = T.node(i + 1), s = i * STEP, e = s + STEP, A = prof[i - i0], B = prof[i - i0 + 1];
      const slope = (M, d0, d1) => { const a0 = far(i, d0), a1 = far(i, d1), b0 = far(i + 1, d0), b1 = far(i + 1, d1); if (a0 === a1 && b0 === b1) return; M.quad(pt(p, a0, hy(i, a0)), pt(p, a1, hy(i, a1)), pt(q, b1, hy(i + 1, b1)), pt(q, b0, hy(i + 1, b0)), undefined, EARTH); };
      const strip = (M, d0, h0, d1, h1, uv, col) => M.quad(pt(p, d0, h0), pt(p, d1, h1), pt(q, d1, h1), pt(q, d0, h0), uv, col);
      strip(road, -W, 0, W, 0, [-W, s, W, s, W, e, -W, e], !T.city && Math.abs(s + 1 - T.finish) < 2.1 ? [1, 2, 2] : bio === 'vorort' || (scene && scene !== 'schrein' && !tank && i > i0 + 1 && i < i0 + SEG - 2) ? [1, 1, 2] : dry ? [T.biome(S0 - 1) === 'reis' ? 1 - (i - i0) / SEG : 0, 1, 1] : PETAL); // Lichtkreise der Laternen
      if (A.w > .12 || B.w > .12) { const c = 2.6 - A.w, f = 2.6 - B.w; wall.quad(pt(p, W, 0), pt(p, W + .25, A.w), pt(q, W + .25, B.w), pt(q, W, 0), [c, s, 2.6, s, 2.6, e, f, e]); wall.quad(pt(p, W + .25, A.w), pt(p, W + .8, A.w + .02), pt(q, W + .8, B.w + .02), pt(q, W + .25, B.w), [2.6, s, 2.7, s, 2.7, e, 2.6, e]); }
      if (bio === 'reis') for (const g of [-1, 1]) { const o = g * W; strip(ground, o, 0, o + g * 1.4, -.55, undefined, EARTH); strip(rice, o + g * 1.4, -.55, o + g * 40, -.6, [o + g * 1.4, s, o + g * 40, s, o + g * 40, e, o + g * 1.4, e]); }
      else { if (A.w <= .12) strip(ground, W, 0, W + .8, 0, undefined, EARTH); slope(ground, W + .8, W + 8); slope(ground, W + 8, W + 28); if (!sun) strip(ground, -W, 0, -W - 1.2, -.1, undefined, EARTH); if (!sun) { slope(ground, -W - 1.2, -W - 9); slope(ground, -W - 9, -W - 28); } }
      if (!dry && !T.fly && i % 2 === 0) this.rim(T, i, pt, ground, (j, g) => (bio === 'reis' ? -.6 : gy(j, g * RIM[0])), EARTH, (sun ? [1] : [-1, 1]).filter((g) => T.room(i, g).d > (T.wide ?? 40) && T.room(i + 2, g).d > (T.wide ?? 40)), 2);
      if (T.wide && i % 2 === 0) this.ridge(T, i, pt, ground, (j, d) => hy(j, d));
      // Leitplanke, im Bambuswald stattdessen beidseits ein Zaun
      for (const f of [-1, 1]) {
        if (tank && f < 0 && (T.bay(s) || T.bay(e - .01))) continue; if (bio === 'bambus') { const o = f * (W + (f > 0 && Math.max(A.w, B.w) > .12 ? -.03 : .04)); strip(fence, o, -.05, o + f * .04, 1.5, [0, s, 1.5, s, 1.5, e, 0, e]); continue; }
        if (bio === 'vorort' || sun || (f > 0 && Math.max(A.w, B.w) > .5) || (dry && ((i * 7919 + f * 31 + k * 13) >>> 2) % 9 === 0) || ((scene === 'rast' || scene === 'ziel') && f < 0 && (T.bay(s) || T.bay(e - .01))) || (scene === 'ziel' && f > 0 && Math.abs(i - i0 - 11.5) < 4) || (scene === 'hof' && f < 0 && i > i0 + 2 && i < i0 + 27) || (scene === 'schrein' && f > 0 && Math.abs(i - i0 - 14.5) < 2)) continue;
        const g = f * (W + .1), n = (a, h0, b, h1, c) => strip(solid, g - f * a, h0, g - f * b, h1, undefined, c); n(0, .42, 0, .46, ink); n(.02, .46, .1, .56, blue); n(.1, .56, .02, .64, hi); n(.02, .64, .1, .74, blue); n(.1, .74, 0, .84, hi); n(0, .84, 0, .89, ink);
        if (i % 2 === 0) { const a = pt(p, g + f * .08, -.3), c = pt(p, g + f * .08, .8), u = [Math.sin(p.a) * .16, 0, -Math.cos(p.a) * .16], add = (v) => [v[0] + u[0], v[1], v[2] + u[2]]; solid.quad(a, add(a), add(c), c, undefined, dry ? [.27, .16, .12] : [.25, .29, .4]); }
      }
    }
    const first = S0 >= 0 && S0 % ZONE === 0, mid = S0 >= 0 && S0 % ZONE === ZONE / 2;
    if (sun && !T.fly) { if (T.biome(S0 - 1) !== 'strand' && S0 > 0) this.coast(T, i0, -1, pt, ground, SEA); if (T.biome(S0 + SEG * STEP + 1) !== 'strand') this.coast(T, i0 + SEG, 1, pt, ground, SEA); }
    const wild = new Buf(), q = rng(k * 5003 + 7); // Gras am Rand, eigener Würfel, damit in den anderen Looks alles bleibt, wie es ist
    if (['berg', 'sakura', 'reis'].includes(bio)) for (let j = 0; j < 84; j++) { const g = j % 2 ? 1 : -1, i = i0 + ((q() * SEG) | 0), z = .55 + q() * .75, w = z * (2.1 + q()), hoch = Math.max(prof[i - i0].w, 0) > .12, d = g * (W + (g > 0 && hoch ? .95 : .30) + w / 2 + q() * q() * (bio === 'reis' ? .6 : 4.5)), dry = q() < .62, a = dry ? 160 : q() < .5 ? 360 : 0, b = dry ? 360 : a ? 510 : 160; if (scene && scene !== 'galerie' && i > i0 + 2 && i < i0 + SEG - 2 && (g < 0) === (scene === 'hof' || scene === 'rast' || scene === 'ziel' || tank)) continue; board(i, d, (bio === 'reis' ? -.3 : Math.abs(d) > W + 1.2 && T.wide ? hy(i, d) : gy(i, d)) - .07, w, z, [.7505, 1 - (b - 2) / 512, .9995, 1 - (b - 2) / 512, .9995, 1 - (a + 2) / 512, .7505, 1 - (a + 2) / 512], g * -.25 + (q() - .5) * .5, Array(3).fill(.72 + q() * .4), wild); }
    const G = new THREE.Group(), ctx = { T, r, i0, W, S0, gy: T.wide ? (i, d) => (Math.abs(d) > W + 1 ? hy(i, d) : gy(i, d)) : gy, board, any, tint, cell, pic, tube, beam, spr, flora, solid, town, haus, zapf, pt, first, mid, prof, scene, n: SEG, aero, sand, shore, sea, glanz, echt: { palm, haus: haus2, stein, wild } }; if (dry) buildWest(bio, { ...ctx, ground, Buf }, G); else if (bio === 'vorort' || !TANKS.includes(bio)) this[bio](ctx); else {
      const next = T.scene(k + 1) === 'tank', weg = (i, d, w = 0) => (tank && d < -3 && d > -W - 28 && i > i0 + 1 && i < i0 + SEG - 1) || (next && d < 0 && d + w / 2 > -W - 5.2 && i > i0 + 5 && i < i0 + 15); // Platz für die Tankstelle und davor für ihren Wegweiser
      this[bio]({ ...ctx, board: (i, d, h, w, ...a) => weg(i, d, w) || board(i, d, h, w, ...a), tube: (i, d, ...a) => weg(i, d) || tube(i, d, ...a) });
      const plant = { berg: (i, d) => { const z = 6 + r() * 5; board(i, d, -1, z, z, cell(r() < .5 ? 0 : 1), .25, tint()); }, sakura: (i, d) => { const z = 6 + r() * 4; board(i, d, -.6, z, z, pic(r() < .5 ? 'sakura1' : 'sakura2'), .25, tint(.85, .3), flora); }, bambus: (i, d) => { const z = 10 + r() * 4; for (const e of [-1.6, 1.4]) board(i, d + e, -.6, z * .45, z, pic(r() < .5 ? 'bambus1' : 'bambus2'), .3, tint(.55, .6), flora); } }[bio];
      if (tank) buildTank({ T, i0, n: SEG, W, pt, solid, tube, zapf, plant, wall: bio === 'reis' ? .8 : 2.4 }); if (next) wegweiser({ i0, board, beam, tube, town }, -W - 2.6, bio === 'bambus' ? .3 : 0);
    }
    for (const c of T.corners) if (c.radius < 82 && c.end > S0 && c.s < S0 + SEG * STEP) for (let s = c.s + 12; s < c.end - 4; s += 11) {
      const i = Math.round(s / STEP); if (i < i0 || i >= i0 + SEG) continue; if ((scene === 'rast' || scene === 'ziel' || tank) && c.dir > 0) continue; const u = c.dir > 0 ? [.8755, .9995] : [.7505, .8745], fen = bio === 'bambus' ? .55 : 0;
      board(i, c.dir > 0 ? -W - .5 : W - .12, (c.dir > 0 ? .95 : 1) + fen, .85, 1.35, u, c.dir * .6, [1.05, 1.05, 1.05]);
    }
    for (const [b, m] of [[road, 'road'], [wall, 'wall'], [ground, dry ? 'sand' : 'ground'], [solid, 'solid'], [rice, 'rice'], [fence, 'fence'], [spr, 'sprite'], [sand, 'beach'], [shore, 'shore'], [sea, 'sea'], [aero, 'aero'], [glanz, 'glanz'], [stein, 'stein'], [palm, 'palm'], [haus2, 'haus2']]) if (b.i.length) G.add(b.mesh(this.m[m]));
    if (wild.i.length) G.add(wild.mesh(this.m.wild ??= wildMat()));
    if (zapf.i.length) G.add(zapf.mesh(this.tank));
    if (haus.i.length) G.add(haus.mesh(this.houses));
    if (town.i.length) G.add(town.mesh(this.m.town ??= cityMat(suburbTex())));
    if (flora.i.length) G.add(flora.mesh(this.m.flora ??= spriteMat(...this.blumen, 2)));
    if (baumbild.i.length) G.add(baumbild.mesh(this.m.baumbild ??= spriteMat(...this.wald, 1, true))); if (kirschbild.i.length) G.add(kirschbild.mesh(this.m.kirschbild ??= spriteMat(...this.blumen, 2, true)));
    if (baeume.length) { G.userData.baum = pflanzen(baeume); G.add(G.userData.baum); this.m.baum3 ??= baumStoff(); }
    this.gate(G, i0, pt); return G;
  }
  // 3D-Bäume nur in der Nähe der Kamera zeichnen
  baumNah(cam, bis) { for (const g of this.chunks.values()) { const b = g.userData.baum; if (!b) continue; const s = (g.userData.bm ??= b.children.map((m) => m.geometry.boundingSphere)); if (!(bis > 0)) { b.visible = false; continue; } b.visible = true; b.children.forEach((m, i) => { const d = Math.hypot(s[i].center.x - cam.x, s[i].center.z - cam.z) - s[i].radius + 6; /* 8 m Zugabe im Radius */ m.visible = d < bis; m.geometry.setDrawRange(0, m.userData.voll[d > 48 ? 0 : 1]); }); } }
  // Rand der Landschaft: hinter dem Gelände geht der Boden weiter und fällt dann ab, bis er im weiten Land verschwindet. So sieht die freie Kamera nie ins Leere
  rim(T, i0, pt, ground, edge, col, sides, n = SEG) {
    const reis = (s) => T.biome(Math.max(0, s)) === 'reis', far = (s) => { const z = Math.floor(s / ZONE) * ZONE, m = s - z; return reis(s) ? 0 : Math.min(1, (reis(z - 1) ? m : 99) / 60, (reis(z + ZONE) ? ZONE - m : 99) / 60); };
    for (let i = i0; i < i0 + n; i += 2) for (const g of sides) { const H = (j) => { const s = Math.min(j, i0 + n) * STEP, k = far(Math.min(s, (i0 + n) * STEP - .1)), e = edge(Math.min(j, i0 + n), g), h = e + ((e - 1.5) - e) * k + (-.6 - e) * (1 - k); return [e, h, h - .5, h - 9, h - 62]; }, a = T.node(i), b = T.node(i + 2), A = H(i), B = H(i + 2);
      for (let q = T.biome(i * STEP + .1) === 'reis' ? 1 : 0; q < 4; q++) ground.quad(pt(a, g * RIM[q], A[q]), pt(a, g * RIM[q + 1], A[q + 1]), pt(b, g * RIM[q + 1], B[q + 1]), pt(b, g * RIM[q], B[q]), undefined, col); }
  }
  // Akina: zwischen zwei Strassen geht das Gelände bis zur Mitte und trifft sich dort auf halber Höhe
  ridge(T, i, pt, ground, gy, col = [.42, .42, .36]) {
    for (const g of [-1, 1]) { const A = T.room(i, g), B = T.room(i + 2, g); if (Math.max(A.d, B.d) < 34.1 || (A.d > T.wide && B.d > T.wide)) continue; const a = T.node(i), b = T.node(i + 2), at = (R, j, t) => { const E = Math.min(R.d, T.wide), s = Math.min(34, R.d), d = s + Math.max(0, E - s) * t, e = gy(j, g * s), m = R.dy / 2 + (1 - R.w) * -30; return [g * d, e + (m - e) * t * t * (3 - 2 * t)]; };
      for (let q = 0; q < 3; q++) { const [d0, h0] = at(A, i, q / 3), [d1, h1] = at(A, i, (q + 1) / 3), [e0, k0] = at(B, i + 2, q / 3), [e1, k1] = at(B, i + 2, (q + 1) / 3); ground.quad(pt(a, d0, h0), pt(a, d1, h1), pt(b, e1, k1), pt(b, e0, k0), undefined, col); if (q === 2 && Math.max(A.d, B.d) > 60) ground.quad(pt(a, d1, h1), pt(a, d1 * 1.12, h1 - 45), pt(b, e1 * 1.12, k1 - 45), pt(b, e1, k1), undefined, col); } }
  }
  // Küste, wo das Meer zu Ende ist: ein flacher Damm quer zur Strasse, dahinter fällt er ab. dir: 1 am Ende des Strandes, -1 am Anfang
  coast(T, i, dir, pt, ground, sea) {
    const n = T.node(i), P = (d, f, h) => { const p = pt(n, d, h); return [p[0] + Math.sin(n.a) * f * dir, p[1], p[2] - Math.cos(n.a) * f * dir]; }, L = [[-1, sea - .4], [9, .7], [16, .4], [34, -9], [70, -62]], D = [-RIM[0], -60, -100, -160, -240, -345];
    for (let k = 0; k < D.length - 1; k++) for (let q = 0; q < L.length - 1; q++) { const [f0, h0] = L[q], [f1, h1] = L[q + 1]; ground.quad(P(D[k], f0, h0), P(D[k + 1], f0, h0), P(D[k + 1], f1, h1), P(D[k], f1, h1)); }
  }
  berg(o) {
    if (o.T.akina) { wald(o); buildHill(o, o.scene); return; }
    const { r, W, gy, board, any, tint, cell, prof, i0, scene } = o, near = { dorf: 13.5, hof: -11, rast: -17, tank: -31, ziel: -31 }[scene] ?? 0, in_ = (i) => i > i0 + 2 && i < i0 + SEG - 2; // near: so weit bleibt der Wald von den Häusern weg
    for (let j = 0; j < 40; j++) { const i = any(), z = 8 + r() * 6; let d = W + 3.5 + r() * 20; if (near > 0 && in_(i)) d = Math.max(d, W + near + r() * 6); if (scene === 'galerie') d = Math.max(d, W + 1.8 + z * .55); if (scene === 'schrein' && Math.abs(i - i0 - 15) < 5) { if (d < W + 17) continue; } board(i, d, gy(i, d) - 1.2, z, z, cell(r() < .5 ? 0 : 1), -.35 + r() * .3, tint()); } // Bergwald
    for (let j = 0; j < 26; j++) { const i = any(), z = 3 + r() * 2, d = W + 1.6 + r() * 2; if ((near > 0 && in_(i)) || (scene === 'galerie' && in_(i)) || (scene === 'schrein' && Math.abs(i - i0 - 15) < 4)) continue; board(i, d, Math.min(gy(i, d), prof[i - i0].w) - .3, z, z * .9, cell(2), -.3, tint()); }
    for (let j = 0; j < 24; j++) { const i = any(), z = 7 + r() * 4, f = Math.min(1, prof[i - i0].l1 / -7); let d = -W - 3.2 - r() * 16; if (near < 0 && in_(i)) { d = Math.min(d, -W + near - r() * 5); board(i, d, gy(i, d) - 1, z, z, cell(r() < .5 ? 0 : 1), .3, tint()); } else board(i, d, (d * .78 + 3) * f - z * .42 - r() * 2, z, z, cell(r() < .5 ? 0 : 1), .3, tint()); } // Talseite, Kronen unterhalb der Strasse
    for (let j = 0; j < 14; j++) { const i = any(), z = 2 + r() * 1.4; if (near < 0 && in_(i)) continue; board(i, -W - 1.9 - r() * 1.5, -1.6, z, z * .9, cell(2), .3, tint()); }
    buildHill(o, scene);
  }
  // Kirschblüten: Bäume beidseits, Lampions an der Schnur, rote Tore über der Strasse
  sakura({ T, r, i0, W, scene, gy, board, any, tint, cell, pic, tube, beam, spr, flora, solid, pt, first, mid }) {
    for (let i = i0; i < i0 + SEG; i += 5) for (const g of [-1, 1]) { const d = g * (W + 2.6 + r() * 1.6), z = 8 + r() * 2.5; board(i + ((r() * 4) | 0), d, gy(i, d) - .4, z, z, pic(r() < .5 ? 'sakura1' : 'sakura2'), g * -.25, tint(.95, .3), flora); }
    for (let j = 0; j < 44; j++) { const i = any(), g = r() < .5 ? -1 : 1, d = g * (W + 7 + r() * 19), z = 8 + r() * 5, pine = r() < .16; board(i, d, gy(i, d) - .8, z, z, pine ? cell(r() < .5 ? 0 : 1) : pic(r() < .5 ? 'sakura1' : 'sakura2'), g * -.3, tint(.6, .45), pine ? spr : flora); }
    for (let j = 0; j < 20; j++) { const i = any(), g = r() < .5 ? -1 : 1, d = g * (W + 1.7 + r() * 3), z = 1.8 + r() * 1.4; board(i, d, gy(i, d) - .35, z, z * .8, pic('busch'), g * -.3, tint(.8, .4), flora); }
    for (const g of [-1, 1]) for (let i = i0; i < i0 + SEG; i += 5) { if (scene === 'tank' && g < 0 && i > i0) break; const d = g * (W + .75), h = 3.5; tube(i, d, gy(i, d) - .3, h, .06, [.2, .14, .16], .05, 5); if (scene === 'tank' && g < 0) break; // vor der Tankstelle hängen keine Lampions
      const A = pt(T.node(i), d, h - .05), B = pt(T.node(i + 5), d, h - .05), at = (t) => A.map((v, k) => v + (B[k] - v) * t - (k === 1 ? .5 * 4 * t * (1 - t) : 0)); for (let k = 0; k < 6; k++) { const a = at(k / 6), b = at((k + 1) / 6); solid.quad(a, b, [b[0], b[1] + .03, b[2]], [a[0], a[1] + .03, a[2]], undefined, [.03, .03, .05]); }
      for (const t of [.17, .39, .61, .83]) { const o = at(t), n = T.node(i + Math.round(t * 5)), c = Math.cos(n.a) * .23, s = Math.sin(n.a) * .23; const l = cellUv('lampion'), y = Math.sin(n.a) * .02, z = -Math.cos(n.a) * .02; for (const e of [-1, 1]) { const X = o[0] + y * e, Z = o[2] + z * e, L = e < 0 ? l : [l[2], l[1], l[0], l[3], l[6], l[5], l[4], l[7]]; flora.quad([X - c, o[1] - .6, Z - s], [X + c, o[1] - .6, Z + s], [X + c, o[1], Z + s], [X - c, o[1], Z - s], L, [1.7, 1.55, 1.35]); }; } }
    if (first || mid) { const i = i0 + 10, red = [.86, .2, .13], X = W + .75; for (const g of [-1, 1]) { tube(i, g * X, -.3, 6.4, .34, red, .28, 10); tube(i, g * X, -.3, .55, .42, [.08, .08, .11], .42, 10); } beam(i, -X - .9, X + .9, 5.1, 5.1, .5, .16, red); beam(i, -X - 1.5, 0, 6.65, 6.35, .5, .24, red); beam(i, 0, X + 1.5, 6.35, 6.65, .5, .24, red); beam(i, -X - 1.8, 0, 7.2, 6.85, .22, .34, [.09, .09, .13]); beam(i, 0, X + 1.8, 6.85, 7.2, .22, .34, [.09, .09, .13]); beam(i, -.4, .4, 5.6, 5.6, .8, .1, [.09, .09, .13]); }
  }
  // Bambuswald: Halme dicht an der Strasse, das Laub schliesst sich oben zum Tunnel
  bambus({ r, i0, W, gy, board, any, tint, pic, tube, beam, flora, first }) {
    for (let j = 0; j < 68; j++) { const i = any(), g = j % 2 ? -1 : 1, z = 10 + r() * 4, w = z * .45, d = g * (W + .7 + w / 2 + r() * r() * 19), u = pic(r() < .5 ? 'bambus1' : 'bambus2'), m = (u[0] + u[2]) / 2; if (r() < .5) u[0] = u[6] = m; else u[2] = u[4] = m; board(i, d, gy(i, d) - .6, w, z, u, g * -.3 + (r() - .5) * .3, tint(.55, .6), flora); }
    for (let j = 0; j < 34; j++) { const i = any(), g = j % 2 ? -1 : 1, d = g * (W + .9 + r() * 2.6), v = .75 + r() * .5, R = .06 + r() * .05; tube(i, d, gy(i, d) - .4, 12, R, [.27 * v, .39 * v, .15 * v], R * .7, 5, r() * 1.6); }
    for (let j = 0; j < 15; j++) { const i = any(), d = (r() - .5) * 17, z = 6 + r() * 3; board(i, d, 7.2 + Math.abs(d) * -.12 + r() * 2, z * 1.25, z * .8, pic('laub'), (r() - .5) * .5, tint(.5, .5), flora); }
    for (let j = 0; j < 20; j++) { const i = any(), g = j % 2 ? -1 : 1, d = g * (W + 1.35 + r() * 1.8); board(i, d, gy(i, d) - .1, 2.4, .8 + r() * .5, pic('gras'), g * -.3, tint(.6, .4), flora); }
    if (first) { const i = i0 + 10, w = [.3, .2, .14], X = W + .7; for (const g of [-1, 1]) tube(i, g * X, -.3, 6.3, .26, w, .24, 8); beam(i, -X - 1.2, X + 1.2, 5.2, 5.2, .42, .2, w); beam(i, -X - .8, X + .8, 6, 6, .3, .16, w); }
  }
  // Reisfelder: Wasserflächen mit Pflanzreihen, Strommasten, Bauernhäuser, am Rand ein Waldstreifen
  reis({ T, r, i0, W, scene, board, any, tint, cell, pic, tube, flora, solid, haus, pt }) {
    for (const g of [-1, 1]) for (let k = 0; k < 5; k++) for (let i = i0; i < i0 + SEG; i += 2) { if ((i % 15 === 0 && k) || (scene === 'tank' && g < 0 && i > i0 + 1 && i < i0 + 28)) continue; const a = T.node(i), b = T.node(i + 2), d = g * (W + 2.6 + k * 1.15), v = .8 + r() * .35; flora.quad(pt(a, d, -.62), pt(b, d, -.62), pt(b, d, -.05), pt(a, d, -.05), cellUv('reis', r() < .5), [v, v, v]); }
    for (let j = 0; j < 40; j++) { const i = any(), g = j % 2 ? -1 : 1, d = g * (W + 36 + r() * 8), z = 6 + r() * 6; board(i, d, -1.2, z * 1.3, z, cell(r() < .6 ? 2 : r() < .5 ? 0 : 1), 0, tint(.7, .4)); }
    for (let j = 0; j < 14; j++) { const i = any(), g = j % 2 ? -1 : 1; board(i, g * (W + .75 + r() * .5), -.35, 1.6, .5 + r() * .3, pic('gras'), 0, tint(.8, .4), flora); }
    const P = (i) => pt(T.node(i), -W - 1.7, 0); const J = scene === 'tank' ? 30 : 15; for (const i of J > 15 ? [i0] : [i0, i0 + 15]) { tube(i, -W - 1.7, -.7, 7.6, .12, [.36, .33, .36], .09); const n = T.node(i); for (const h of [6.6, 7.2]) solid.quad(pt(n, -W - 2.6, h), pt(n, -W - .8, h), pt(n, -W - .8, h + .1), pt(n, -W - 2.6, h + .1), undefined, [.24, .23, .27]);
      for (const z of [-.8, .8]) for (const h of [6.7, 7.3]) { const A = pt(T.node(i), -W - 1.7 + z, h), B = pt(T.node(i + J), -W - 1.7 + z, h), at = (t) => A.map((v, k) => v + (B[k] - v) * t - (k === 1 ? .6 * 4 * t * (1 - t) : 0)); for (let k = 0; k < 8; k++) { const a = at(k / 8), b = at((k + 1) / 8); solid.quad(a, b, [b[0], b[1] + .025, b[2]], [a[0], a[1] + .025, a[2]], undefined, [.02, .02, .04]); } } }
    if (r() < .75) board(any(), (r() < .5 ? -1 : 1) * (W + 3.6 + r() * 3), -.7, 1.3, 2.6, pic('scheuche'), 0, [1, 1, 1], flora);
    for (const [g, j, far] of [[-1, 6, 19], [1, 19, 21]]) { if (r() < .3 || (scene === 'tank' && g < 0)) continue; const a = i0 + j + ((r() * 4) | 0), D = W + far + r() * 6, L = [D - 2.5, D + 10.5], A = T.node(a - 1), B = T.node(a + 7), n = ['heim1', 'heim2', 'heim3'][(r() * 3) | 0], v = .9 + r() * .2, E = [.40, .37, .31]; // Bauernhaus auf einem Erdsockel
      const K = [pt(A, g * L[0], -.02), pt(B, g * L[0], -.02), pt(B, g * L[1], -.02), pt(A, g * L[1], -.02)]; solid.quad(...K, undefined, E); K.forEach((q, k) => { const e = K[(k + 1) % 4]; solid.quad([q[0], q[1] - .75, q[2]], [e[0], e[1] - .75, e[2]], e, q, undefined, [.33, .32, .30]); }); place(haus, T, n, a, a + 6, g, D, 1, [v, v * .99, v * .95]); }
  }
  vorort(o) { buildSuburb({ ...o, n: SEG }); } // Vorstadt
  strand(o) { buildBeach(o); buildKueste({ ...o, ...o.echt }); }
  gate(G, i0, pt) { // Zeittor, im Rennen Ortstafel und Ziel
    const T = this.track, W = HALF_W, on = (s) => s >= i0 * STEP && s < (i0 + SEG) * STEP, l = T.city ? [...(T.biome(T.city - 2) === 'stadt' ? [] : [[T.city - 2, 1]]), ...(T.finish ? [[T.finish, 2]] : [])] : T.free || T.finish ? [] : [[Math.ceil((i0 * STEP + .01) / GATE) * GATE, 0]];
    for (const [s, k] of l) if (on(s)) {
      const n = T.nodes[s / STEP], a = pt(n, -W - .4, 4.6), b = pt(n, W + .2, 4.6), B = new Buf(), P = new Buf();
      B.quad(a, b, [b[0], b[1] + 1.5, b[2]], [a[0], a[1] + 1.5, a[2]]); G.add(B.mesh(this.gateMat[k]));
      for (const o of [a, b]) { const x = Math.cos(n.a) * .18, z = Math.sin(n.a) * .18; P.quad([o[0] - x, n.y, o[2] - z], [o[0] + x, n.y, o[2] + z], [o[0] + x, o[1] + 1.6, o[2] + z], [o[0] - x, o[1] + 1.6, o[2] - z], undefined, [[.8, .1, .12], [.5, .54, .62], [.86, .86, .84]][k]); }
      G.add(P.mesh(this.m.solid));
    }
  }
}
function gateTex(text, col) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 1024, 128); x.fillStyle = col; if (text === 'FINISH') { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32); } else for (let i = -1; i < 24; i++) { if (i > 4 && i < 17) continue; x.beginPath(); x.moveTo(i * 48, 128); x.lineTo(i * 48 + 24, 128); x.lineTo(i * 48 + 60, 0); x.lineTo(i * 48 + 36, 0); x.fill(); }
  x.fillStyle = '#07090f'; x.fillRect(0, 0, 1024, 8); x.fillRect(0, 120, 1024, 8); const t = new THREE.CanvasTexture(c), write = () => { x.fillStyle = '#f4f1ea'; x.fillRect(300, 12, 470, 104); x.fillStyle = '#07090f'; x.font = '104px Nightpass,Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(text, 535, 103); t.needsUpdate = true; };
  write(); document.fonts?.load('104px Nightpass', text).then(write, () => {}); return t;
}

export function sky() { // Panorama: Sterne, Mond, Bergketten, Stadtlichter
  const C = document.createElement('canvas'); C.width = 4096; C.height = 1024; const x = C.getContext('2d'), r = rng(42), H = 560;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#050a1a'); g.addColorStop(.6, '#0d1c42'); g.addColorStop(1, '#1d3566'); x.fillStyle = g; x.fillRect(0, 0, 4096, 1024);
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${r() < .5 ? '8,16,40' : '44,72,122'},.3)`; const px = r() * 4096, py = 150 + r() * 330, w = 200 + r() * 420; x.beginPath(); x.moveTo(px - w, py); x.quadraticCurveTo(px, py - 14 - r() * 26, px + w, py); x.quadraticCurveTo(px, py + 10 + r() * 14, px - w, py); x.fill(); }
  for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(235,240,255,${.35 + r() * .65})`; const s = r() < .06 ? 4 : 1 + r() * 1.6; x.fillRect(r() * 4096, r() * 430, s, s); }
  x.fillStyle = '#f2efd2'; x.beginPath(); x.arc(1750, 215, 50, 0, 7); x.fill(); x.fillStyle = '#d7d3b2'; for (const [a, b, c] of [[1735, 200, 11], [1770, 232, 15], [1742, 240, 6]]) { x.beginPath(); x.arc(a, b, c, 0, 7); x.fill(); }
  const ridge = (base, amp, col, f) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 1024); for (let i = 0; i <= 4096; i += 8) { const t = (i / 4096) * 6.2832; x.lineTo(i, base - amp * (.5 + .3 * Math.sin(t * f) + .2 * Math.sin(t * f * 2 + 1.3) + .08 * Math.sin(t * f * 7))); } x.lineTo(4096, 1024); x.fill(); };
  ridge(560, 120, '#142449', 5); ridge(575, 70, '#0c1734', 8);
  x.fillStyle = '#0a1228'; x.fillRect(0, 572, 4096, 460);
  for (let i = 0; i < 3600; i++) { const cl = (r() * 14 | 0) * 300 + r() * 260 - 60, d = Math.pow(r(), 2.2); x.fillStyle = ['#fff6d8', '#cfe0ff', '#ffd48a', '#ffffff', '#ff8a6b'][(r() * 4.3) | 0]; x.globalAlpha = .4 + r() * .6; const s = 1.5 + d * 3; x.fillRect(cl, 566 + d * 120, s * (r() < .1 ? 4 : 1), s); }
  for (let i = 0; i < 70; i++) { const px = r() * 4096, h = 8 + r() * 30; x.globalAlpha = 1; x.fillStyle = '#0a1228'; x.fillRect(px, 572 - h, 12, h + 4); x.fillStyle = '#ffe9b0'; for (let y = 0; y < h; y += 5) if (r() < .6) x.fillRect(px + 2 + (r() * 7 | 0), 574 - h + y, 2, 2); }
  const t = new THREE.CanvasTexture(C); t.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(500, 500, 760, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; return m;
}
