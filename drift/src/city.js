import * as THREE from 'three';
import { STEP, HALF_W, rng } from './track.js';
import { place, size } from './houses.js';
import { bay } from './biome.js';
import { buildTank } from './suburb.js';

// Die Stadt am Ziel. Ein gemalter Atlas: oben Fassaden (12 x 40 m), dann Läden (12 x 4.5 m), unten Leuchtschilder.
const INK = '#06080f', LIT = ['#ffe9a8', '#ffd98a', '#fff6d8', '#ffc877'], NEON = ['#ff3d4a', '#f6e98a', '#58d6ff', '#ff7ac8', '#7dffb0', '#ffb347'];
const SHOPS = ['Ramen', 'Coffee', 'Tyres', '24 h', 'Karaoke', 'Records', 'Sushi', 'Arcade'], SIGNS = ['Hotel', 'Ramen', 'Bar', 'Taxi', 'Sushi', 'Game', 'Park', 'Cafe', 'Books', 'Garage', 'Club', 'Night', 'Noodle', 'Bowl', 'Disco', '24 h'];
export function cityTex() {
  const C = document.createElement('canvas'); C.width = C.height = 2048; const x = C.getContext('2d'), t = new THREE.CanvasTexture(C); t.anisotropy = 8;
  const box = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const paint = () => {
    const r = rng(23), pick = (l) => l[(r() * l.length) | 0]; box('#10141f', 0, 0, 2048, 2048); x.textAlign = 'center'; x.textBaseline = 'middle';
    const wall = ['#2b3145', '#3a3344', '#26364a', '#443b3d', '#2f3a3f', '#1f2740', '#3d4258', '#352c3c'];
    for (let k = 0; k < 8; k++) { // Fassaden
      const o = k * 256; box(wall[k], o, 0, 256, 1024); for (let i = 0; i < 60; i++) { x.globalAlpha = .16; box(INK, o + r() * 250, r() * 1000, 2 + r() * 5, 20 + r() * 120); } x.globalAlpha = 1;
      const office = k % 3 === 1, cols = office ? 2 : 4 + (k % 2), rows = office ? 13 : 12, cw = 256 / cols, rh = 1024 / rows;
      for (let j = 0; j < rows; j++) { const dark = r() < .25; for (let i = 0; i < cols; i++) {
        const a = o + i * cw + cw * (office ? .05 : .16), b = j * rh + rh * .2, w = cw * (office ? .9 : .68), h = rh * (office ? .56 : .6), on = !dark && r() < (office ? .62 : .5), c = pick(LIT);
        box(INK, a - 3, b - 3, w + 6, h + 6); box(on ? c : r() < .5 ? '#141c31' : '#1c2742', a, b, w, h);
        if (on) { if (r() < .5) box('#b98a4c', a, b, w * (.2 + r() * .3), h); if (r() < .3) { x.fillStyle = INK; const q = a + w * (.4 + r() * .4), z = Math.min(w, h) * .18; x.beginPath(); x.arc(q, b + h * .5, z, 0, 7); x.fill(); x.fillRect(q - z * 1.5, b + h * .66, z * 3, h * .34); } }
        for (let m = 1; m < (office ? 5 : 2); m++) box(INK, a + w * m / (office ? 5 : 2) - 2, b, 4, h);
        if (!office && r() < .3) { box('#8b93a8', a + w * .1, b + h + 5, w * .6, rh * .14); box(INK, a + w * .22, b + h + 8, w * .16, rh * .09); } // Klimagerät
      } if (!office && k % 2) { box(INK, o, (j + 1) * rh - 8, 256, 7); box('#59617a', o, (j + 1) * rh - 14, 256, 5); } }
      box(INK, o, 0, 5, 1024); box(INK, o + 251, 0, 5, 1024); box(INK, o, 0, 256, 8);
    }
    for (let k = 0; k < 8; k++) { // Läden
      const o = (k % 4) * 512, b = 1024 + (k >> 2) * 256, n = NEON[k % 6]; box('#1a1f30', o, b, 512, 256); box(INK, o, b, 512, 8);
      box(k % 2 ? n : INK, o + 14, b + 14, 484, 70); if (!(k % 2)) { x.strokeStyle = n; x.lineWidth = 5; x.strokeRect(o + 18, b + 18, 476, 62); } x.fillStyle = k % 2 ? INK : n; x.font = '64px Nightpass,Impact,sans-serif'; x.fillText(SHOPS[k].toUpperCase(), o + 256, b + 52);
      if (k === 2) { for (let i = 0; i < 9; i++) box(i % 2 ? '#4a536b' : '#565f79', o + 20, b + 96 + i * 17, 472, 15); }
      else { box('#fff0be', o + 20, b + 96, 320, 124); box('#ffe08f', o + 366, b + 96, 100, 156); x.strokeStyle = INK; x.lineWidth = 7; x.strokeRect(o + 20, b + 96, 320, 124); x.strokeRect(o + 366, b + 96, 100, 160); box(INK, o + 178, b + 96, 6, 124); box(INK, o + 414, b + 96, 5, 160);
        for (let i = 0; i < 7; i++) { const q = o + 45 + i * 44 + r() * 14, z = 9 + r() * 5; x.fillStyle = i % 3 ? INK : '#8a3038'; x.beginPath(); x.arc(q, b + 152 + r() * 12, z, 0, 7); x.fill(); x.fillRect(q - z * 1.3, b + 172, z * 2.6, 48); }
        for (let i = 0; i < 8; i++) box(i % 2 ? '#c9ccd8' : '#b3262e', o + 14 + i * 61, b + 84, 61, 20); box(INK, o + 14, b + 102, 486, 4); }
    }
    SIGNS.forEach((s, k) => { // senkrechte Schilder
      const o = k * 128, n = NEON[(k * 5 + 1) % 6], full = k % 3 === 0; box(INK, o, 1536, 128, 512); if (full) box(n, o + 10, 1546, 108, 492); else { x.strokeStyle = n; x.lineWidth = 8; x.strokeRect(o + 12, 1548, 104, 488); }
      const l = s.toUpperCase().replace(' ', ''), h = 450 / l.length, z = Math.min(100, h * .98); x.fillStyle = full ? INK : n; x.font = z + 'px Nightpass,Impact,sans-serif'; [...l].forEach((c, i) => x.fillText(c, o + 64, 1570 + h * (i + .5) + z * .04));
    }); t.needsUpdate = true;
  };
  paint(); document.fonts?.load('64px Nightpass', 'RAMEN').then(paint, () => {}); return t;
}

// Häuser der vorderen Zeile: Name, Breite in Knoten zu 2 m, Häufigkeit
const FRONT = [['zeile1', 8, 3], ['zeile2', 8, 3], ['ziegel', 4, 2.4], ['braun', 4, 2.4], ['gelb', 5, 2], ['creme', 8, .7], ['gruen', 5, 1.4], ['haus', 5, 1.6], ['laden', 3, 2.2], ['apart', 3, 2.4], ['surya', 3, .8], ['makmur', 4, .8], ['binbows', 9, 1.5]];
export const WALK = HALF_W + 3.6; // hier beginnen die Häuser
// Ein Abschnitt Stadt. h: Werkzeuge aus der Welt {pt, Buf}
export function buildCity(T, i0, n, { pt, road, solid, city, haus, zapf, tube, turm = city }, shop = false, tank = false) {
  const r = rng(i0 * 613 + 5), W = HALF_W, UV = 1 / 2048, e = 3;
  const cell = (a, b, w, h) => [(a + e) * UV, 1 - (b + h - e) * UV, (a + w - e) * UV, 1 - (b + e) * UV];
  const quad = (a, b, y0, y1, [u0, v0, u1, v1], col) => city.quad([a[0], a[1] + y0, a[2]], [b[0], b[1] + y0, b[2]], [b[0], b[1] + y1, b[2]], [a[0], a[1] + y1, a[2]], [u0, v0, u1, v0, u1, v1, u0, v1], col);
  const zebra = (s) => Math.abs(s - T.city - 30) < 3 || Math.abs(s - T.finish - 120) < 3, goal = (s) => Math.abs(s - T.finish) < 2.1;
  for (let i = i0; i < i0 + n; i++) {
    const p = T.node(i), q = T.node(i + 1), s = i * STEP, z = s + STEP, m = s + 1, strip = (B, d0, h0, d1, h1, uv, col) => B.quad(pt(p, d0, h0), pt(p, d1, h1), pt(q, d1, h1), pt(q, d0, h0), uv, col);
    strip(road, -W, 0, W, 0, [-W, s, W, s, W, z, -W, z], [1, goal(m) ? 2 : zebra(m) ? 3 : 1, 2]);
    for (const g of shop ? [-1] : [-1, 1]) { const k = i - i0; if (tank && g < 0 && k > 1 && k < 29) { if (k < 5 || k > 26) { const d = W + bay(k * 2) + .36, f = W + bay(k * 2 + 2) + .36, c = i % 2 ? [.2, .215, .27] : [.225, .24, .3], y = (d0, h0, d1, h1, e0, e1, c) => solid.quad(pt(p, -d0, h0), pt(p, -d1, h1), pt(q, -e1, h1), pt(q, -e0, h0), undefined, c); y(d, .16, 33, .16, f, 33, c); y(d, 0, d, .16, f, f, [.5, .52, .58]); if (k === 4 || k === 27) { const n = k === 4 ? q : p, D = k === 4 ? f : d; solid.quad(pt(n, -D, 0), pt(n, -33, 0), pt(n, -33, .16), pt(n, -D, .16), undefined, [.5, .52, .58]); } } continue; } const a = g * W, w = g * WALK, o = g * (W + .12), pave = i % 2 ? [.2, .215, .27] : [.225, .24, .3];
      strip(solid, a, 0, a + g * .02, .16, undefined, [.5, .52, .58]); strip(solid, a + g * .02, .16, w, .18, undefined, pave); strip(solid, w, .1, w + g * 26, .1, undefined, [.13, .145, .19]);
      const gate = shop && s - T.home >= 18 && s - T.home < 50; // gegenüber dem Laden offen, dort steht das Auto der Garage
      if (!gate) for (const h of [.5, .8]) strip(solid, o, h, o, h + .11, undefined, h > .6 ? [.8, .82, .86] : [.62, .64, .7]); // Geländer am Trottoir
      if (i % 2 === 0 && !gate) { const c = pt(p, o, .1), f = [Math.sin(p.a) * .09, -Math.cos(p.a) * .09]; solid.quad(c, [c[0] + f[0], c[1], c[2] + f[1]], [c[0] + f[0], c[1] + .82, c[2] + f[1]], [c[0], c[1] + .82, c[2]], undefined, [.6, .62, .68]); }
    }
    if (((i % 10) + 10) % 10 === 5) for (const g of shop ? [-1] : tank ? [1] : [-1, 1]) { // Laternen, das Licht auf der Strasse malt der Shader
      const x = Math.cos(p.a), y = Math.sin(p.a), b = pt(p, g * (W + .55), 0), k = pt(p, g * (W - 1.1), 6.5), up = (o, d, h) => [o[0] + x * d, o[1] + h, o[2] + y * d], ink = [.05, .06, .1], glow = [6, 5.2, 3.2];
      solid.quad(up(b, -.08, 0), up(b, .08, 0), up(b, .06, 6.6), up(b, -.06, 6.6), undefined, ink); solid.quad(up(b, 0, 6.5), up(b, 0, 6.65), up(k, 0, .12), up(k, 0, 0), undefined, ink);
      solid.quad(up(k, -.5, -.02), up(k, .5, -.02), up(k, .42, .16), up(k, -.42, .16), undefined, ink); solid.quad(up(k, -.42, -.14), up(k, .42, -.14), up(k, .5, -.02), up(k, -.5, -.02), undefined, glow);
    }
  }
  for (const g of [-1, 1]) for (const far of [0, 1]) { if ((shop && g > 0 && !far) || (tank && g < 0 && !far)) continue; // vordere Häuserzeile, dahinter Hochhäuser
    let i = i0, last = ''; const end = i0 + n;
    while (i < end) {
      if (!far) { // vorne Häuser aus 3D-Dateien, so gewählt, dass der Rest der Zeile aufgeht; nie zweimal dasselbe nebeneinander
        const rest = end - i, L = FRONT.filter(([n, q]) => n !== last && (n !== 'binbows' || (i0 / 30 + g * 2) % 4 === 0) && (q === rest || rest - q >= 3)), sum = L.reduce((s, q) => s + q[2], 0); let z = r() * sum, m = L[0]; for (const q of L) { m = q; if ((z -= q[2]) < 0) break; } const [name, w] = m, j = i + w, v = .86 + r() * .28, D = g * WALK; last = name; place(haus, T, name, i, j, g, WALK + .05, 1, [v, v * (.96 + r() * .06), v * (.93 + r() * .12)]);
        if (size(name).h > 10 && r() < .8) { const m = r() < .5 ? i : j - 1, k = (r() * 16) | 0, h = 5 + r() * 2.5, z = 1.1 + r() * .4, u = cell(k * 128, 1536, 128, 512), e0 = g < 0 ? D + .1 : D - .1 - z, A = pt(T.node(m), e0, 0), E = pt(T.node(m), e0 + z, 0); quad(A, E, h, h + z * 3.6, u, [1.1, 1.1, 1.1]); const f = (o) => [o[0] + Math.sin(T.node(m).a) * .08, o[1], o[2] - Math.cos(T.node(m).a) * .08]; quad(f(E), f(A), h, h + z * 3.6, u, [1.1, 1.1, 1.1]); } // Leuchtschild quer zur Fassade
        i = j; continue;
      }
      let w = 8 + ((r() * 4) | 0); if (end - i - w < 4) w = end - i;
      const H = 34 + r() * 34, D = g * (WALK + (tank && g < 0 ? 27 : 17)), B = D + g * 16, j = Math.min(end, i + w - 1), a = pt(T.node(i), D, .1), b = pt(T.node(j), D, .1), c = pt(T.node(i), B, .1), col = [.62, .68, .86], side = col.map((q) => q * .62);
      // Fassaden in Feldern zu 12 x 24 m (cars/turm.webp, tools/haus/turm.py). Jede Wand beginnt an einer anderen Stelle im Bild, sonst sehen alle Fenster gleich aus
      const f = (r() * 4) | 0, z = pt(T.node(j), B, .1), at = (o, y) => [o[0], o[1] + y, o[2]], hell = .86 + r() * .3, ton = [hell, hell * (.97 + r() * .05), hell * (.93 + r() * .1)], st = f === 2 ? 3 : 24 / 7, top = Math.round(H / st) * st;
      const wand = (p, q, k) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(L / 12 * 2) / 2), v0 = ((r() * 6) | 0) * st; for (let x = 0; x < n - .01;) { const x1 = Math.min(n, x + 1), P = (u, y) => [p[0] + (q[0] - p[0]) * u / n, p[1] + y, p[2] + (q[2] - p[2]) * u / n], u0 = (f + .002) / 4, u1 = (f + (x1 - x) * .996 + .002) / 4; for (let y = 0; y < top - .01;) { const at0 = (y + v0) % 24, y1 = Math.min(top, y + 24 - at0), e = 1 / 1024, a0 = at0 / 24 + (at0 ? 0 : e), a1 = (at0 + y1 - y) / 24 - e; turm.quad(P(x, y), P(x1, y), P(x1, y1), P(x, y1), [u0, a0, u1, a0, u1, a1, u0, a1], ton.map((c) => c * k)); y = y1; } x = x1; } };
      for (const [m, n, k] of g < 0 ? [[a, b, 1], [c, a, .82], [b, z, .82], [z, c, .7]] : [[b, a, 1], [a, c, .82], [z, b, .82], [c, z, .7]]) wand(m, n, k);
      const dk = [.24, .24, .25]; solid.quad(at(a, top - .02), at(b, top - .02), at(z, top - .02), at(c, top - .02), undefined, [.30, .30, .31]); for (const [m, n] of [[a, b], [b, z], [z, c], [c, a]]) solid.quad(at(m, top - .1), at(n, top - .1), at(n, top + 1), at(m, top + 1), undefined, dk); // Brüstung
      { const M = (u, v) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v), kasten = (u, v, du, dv, h, col) => { const Q = [M(u, v), M(u + du, v), M(u + du, v + dv), M(u, v + dv)]; Q.forEach((q, k) => { const e = Q[(k + 1) % 4]; solid.quad(at(q, top), at(e, top), at(e, top + h), at(q, top + h), undefined, col); }); solid.quad(...Q.map((q) => at(q, top + h)), undefined, col.map((c) => c * 1.15)); }; kasten(.12 + r() * .2, .2 + r() * .2, .28, .3, 2.6 + r() * 1.4, [.34, .33, .32]); kasten(.6 + r() * .12, .3 + r() * .3, .16, .16, 1.6, [.42, .43, .44]); const m = M(.5, .5); solid.quad(at([m[0] - .08, m[1], m[2]], top), at([m[0] + .08, m[1], m[2]], top), at(m, top + 7), at(m, top + 7), undefined, [.5, .1, .08]); } // Treppenhaus, Kühler, Antenne
      i += w;
    }
  }
  if (tank) buildTank({ T, i0, n, W, pt, solid, tube, zapf });
}
