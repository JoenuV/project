// Verfolgungsjagd ohne Bild: menschlicher Testfahrer gegen Streife oder Raser. Aufruf: node test/chase.mjs
import { Track } from '../src/track.js';
import { CARS, newCar, step, carAt, harm } from '../src/physics.js';
import { Chase, chaseSpec } from '../src/chase.js';
import { Traffic } from '../src/traffic.js';
import { LANE } from '../src/race.js';
import { rng } from '../src/rng.js';
import { human } from './human.mjs';
export function chase(me, seed, { hunt = false, lead = .1, brake = true, level = 'off', bis = 240, wet = false } = {}) {
  const T = new Track(seed, false), cop = CARS[carAt('streife')], dt = 1 / 120, r = rng(seed + 7), a = newCar(T, { ...me }, wet, -LANE, 56), C = new Chase(a, hunt), other = () => (hunt ? CARS.filter((c) => c.id !== 'streife' && !c.fly && c.id !== 'king')[(r() * 8) | 0] : cop), F = new Traffic(T, level, r), H = human(lead, brake, () => -1);
  const los = (s, v) => { const c = newCar(T, chaseSpec(other(), a.spec, C.heat, hunt), wet, LANE * .6, s); c.v = v; C.enter(c); }; los(hunt ? 100 : 6, 0); const e = { t: 0, near: 0, lost: [], end: 'zeit', bumps: 0, maxM: 0, m: 0, count: 0, harm: 0 }; let u;
  for (let i = 0; e.t < bis; i++) { e.t += dt; T.ensure(a.s + 900); if (i % 2 === 0) u = H(a); step(a, u, dt); F.step(a, dt, () => [CARS[3], 3]); C.step(dt, F); if (C.bump > 3) harm(a, (C.bump - 2) * .012); if (C.bump > .5) e.bumps++; C.bump = 0; if (C.foe && Math.abs(C.gap) < 25) e.near += dt; e.maxM = Math.max(e.maxM, C.meter);
    for (const n of C.news.splice(0)) { if (n === 'lost' || n === 'got') e.lost.push(+C.t.toFixed(0)); else { e.end = n; } } if (e.end !== 'zeit') break; if (a.harm >= 1) { e.end = 'kaputt'; break; }
    if (!C.foe && C.wait <= 0) los(hunt ? a.s + 190 : Math.max(0, a.s - 120), a.v * (hunt ? .9 : 1.05)); }
  return { ...e, m: a.s, count: C.count, harm: a.harm };
}
if (process.argv[1].endsWith('chase.mjs')) for (const hunt of [false, true]) for (const [name, lead, brake] of [['gut', .1, true], ['mittel', .28, true], ['schwach', .1, false]]) for (const id of (process.argv[2] ?? 'hachi,oni,kei').split(',')) {
  const me = CARS[carAt(hunt ? 'streife' : id)]; if (hunt && id !== 'oni') continue; const l = [1, 2, 3, 4, 5].map((s) => chase(me, s * 31, { hunt, lead, brake, level: process.argv[3] ?? 'off', bis: 420 }));
  console.log(hunt ? 'Jagd  ' : 'Flucht', name.padEnd(8), me.id.padEnd(8), l.map((r) => `${r.t.toFixed(0)}s ${r.end} x${r.count} nah ${(r.near / r.t * 100).toFixed(0)}% Stoss ${r.bumps} Schaden ${r.harm.toFixed(1)} [${r.lost.slice(0, 4)}]`).join(' | ')); }
