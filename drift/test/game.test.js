import test from 'node:test';
import assert from 'node:assert/strict';
import { Track, HALF_W } from '../src/track.js';
import { Duel, LANE, rivalSpec } from '../src/race.js';
import { HOVER, OVER } from '../src/physics.js';
import { ERAS, zoneOf, JUMP } from '../src/time.js';
import { SkyTrack, TAKE } from '../src/sky.js';
import { WALL, CARS, FLEET, carAt, newCar, step, newRun, score, reach, harm, SMOKE, head } from '../src/physics.js';
import { makeBot } from './bot.js';
import { drive, human } from './human.mjs';
import { Parking, APPROACH, BAY, FRONT, DEEP } from '../src/shop.js';
import { duel } from './duel.mjs';
import { buildHill } from '../src/hill.js';
import { Akina } from '../src/akina.js';
import { BIOMES, PLACES, WEST, ZONE, bay, placesOf, chosen, timeOf, code, TANKS } from '../src/biome.js';
import { Eye, SPACE, NARROW, ROAM, WILD, CEIL, ground, locate } from '../src/photo.js';
import { SEATS, VIEWS, seat, turnOf } from '../src/cabin.js';
import { BAYS, inBay } from '../src/blast.js';
import { slide, lens, blend, STOP, NAME, OUT, END, FAR } from '../src/opening.js';
import { forecast, dryBeach } from '../src/weather.js';
import { ENGINES, GEARS, Motor, Tyres, loop, squeal } from '../src/engine.js';
import { Traffic, outcome } from '../src/traffic.js';
import { Chase, chaseSpec } from '../src/chase.js';
import { chase } from './chase.mjs';
import { rng } from '../src/rng.js';
import { readFileSync } from 'node:fs';
import { load, size } from '../src/houses.js';
import { buildCity, WALK } from '../src/city.js';
import { buildKueste } from '../src/kueste.js';
import { mensch } from './mensch.js';
import { HELP } from '../src/physics.js';
import { buildSuburb, PATH } from '../src/suburb.js';
load(readFileSync(new URL('../src/cars/haus.bin', import.meta.url)), ''); // Formen der Häuser
load(readFileSync(new URL('../src/cars/tank.bin', import.meta.url)), '', 'tank');

export function play(seed, spec, wet, input = makeBot(), max = 400) {
  const track = new Track(seed), c = newCar(track, spec, wet), run = newRun(wet);
  let worst = -9, hits = 0, driftT = 0;
  while (!run.over && run.t < max) {
    track.ensure(c.s + 400);
    step(c, input(c), 1 / 120); score(run, c, 1 / 120);
    if (c.hit) hits++;
    const e = reach(c, track.at(c.s)); worst = Math.max(worst, e.right - HALF_W, e.out - (HALF_W - WALL)); // out: über der Leitplanke links, am Rastplatz steht sie weiter weg
    if (c.drift) driftT += 1 / 120;
    assert.ok(Number.isFinite(c.x + c.z + c.v + c.s) && c.d <= HALF_W && c.d >= -HALF_W - track.bay(c.s));
  }
  assert.ok(worst < 0.05, 'Karosserie in der Wand: ' + worst.toFixed(2)); return { worst: +worst.toFixed(3), hits, m: Math.round(c.s), t: Math.round(run.t), score: run.score, driftT: Math.round(driftT), top: Math.round(run.top * 3.6), gates: run.gates };
}

Track.curl = false; // die meisten Tests prüfen das Fahrgefühl mit einem Fahrer, der nie bremst: ohne Haarnadeln. Die haben eigene Tests am Schluss
const curly = (f) => { Track.curl = true; try { return f(); } finally { Track.curl = false; } };
test('jedes Auto schafft die Strecke, trocken und nass', () => {
  for (const spec of CARS) for (const wet of [false, true]) {
    const r = [1, 2, 3, 4].map((s) => play(s, spec, wet));
    console.log(spec.id, wet ? 'nass' : 'trocken', JSON.stringify(r));
    for (const x of r) { assert.ok(x.gates >= 3, 'zu schwer'); assert.ok(x.score > 1000); }
  }
});
test('nur Vollgas ohne Lenken endet bald: jedes Auto ist in weniger als 50 s kaputt', () => {
  for (const spec of CARS) for (const seed of [1, 2, 3]) {
    const t = new Track(seed), c = newCar(t, spec, false); let s = 0;
    while (c.harm < 1 && s < 50) { t.ensure(c.s + 400); step(c, { steer: 0 }, 1 / 120); s += 1 / 120; }
    assert.ok(c.harm >= 1, spec.id + ' fährt ohne Lenken weiter');
  }
});
test('Strecke kreuzt sich nicht und bleibt fahrbar', () => {
  for (let s = 0; s < 40; s++) {
    const t = new Track(s); t.ensure(8000);
    for (const n of t.nodes) { assert.ok(Math.abs(n.a) < 1.45); assert.ok(Math.abs(n.k) < 1 / 28, 'Radius ' + 1 / n.k); }
  }
});
test('Fahrgefühl: Twingo beherrschbar und klar schneller, dahinter AE86 und RX7 etwa gleichauf, Miata in der Mitte', () => {
  const r = Object.fromEntries(CARS.map((s) => [s.id, drive(s)])); console.log(JSON.stringify(r));
  assert.ok(r.king.aufprallProKm < .3, 'Twingo knallt zu oft in die Wand'); assert.ok(r.king.schnitt > r.oni.schnitt * 1.2);
  assert.ok(r.miata.schnitt > r.kei.schnitt && r.miata.schnitt < r.oni.schnitt);
  for (const top of ['hachi', 'kaze']) { for (const id of ['oni', 'yuki', 'miata', 'kei']) assert.ok(r[top].schnitt > r[id].schnitt * 1.04, top + ' nicht klar vor ' + id); assert.ok(r[top].schnitt < r.king.schnitt * .9); }
  assert.ok(Math.abs(r.hachi.schnitt - r.kaze.schnitt) < 5, 'AE86 und RX7 nicht gleichauf'); assert.ok(r.kaze.spitze > r.hachi.spitze); assert.ok(r.kaze.aufprallProKm < .7);
  const n = ['hachi', 'kaze'].map((id) => drive(CARS.find((c) => c.id === id), true).schnitt); console.log('nass', n); assert.ok(n[0] > n[1], 'AE86 im Regen nicht vorne'); assert.ok(r.hachi.spitze < r.oni.spitze * 1.05); assert.ok(r.hachi.aufprallProKm < .3); assert.ok(r.miata.aufprallProKm < .3);
});
test('Rennstrecke: Stadt mit Ziel, kreuzt sich nicht, Zielgerade gerade und flach', () => {
  for (let s = 0; s < 40; s++) {
    const t = new Track(s, true); assert.equal(t.city % 60, 0); assert.ok(t.finish > 2900 && t.finish < 4200, 'Länge ' + t.finish); assert.ok(t.length > t.finish + 600);
    for (const n of t.nodes) { assert.ok(Math.abs(n.a) < 1.45); assert.ok(Math.abs(n.k) < 1 / 28); }
    for (let m = t.finish - 200; m < t.finish + 600; m += 20) { const p = t.at(m); assert.ok(Math.abs(p.k) < 1e-6 && Math.abs(p.a) < .2); assert.ok(Math.abs(t.at(m + 2).y - p.y) < .01); }
  }
});
test('Rennen: beide kommen an, bleiben auf der Strasse, es ist knapp und beide können gewinnen', () => {
  let wins = 0, n = 0;
  for (const wet of [false, true]) for (const me of CARS) for (const own of CARS) if (own !== me) {
    const r = duel(me, own, 20 + n, wet), id = me.id + ' gegen ' + own.id; n++; if (r.won) wins++;
    assert.ok(r.me && r.foe, id + ' nicht angekommen'); assert.ok(Math.abs(r.me - r.foe) < 6, id + ' Abstand ' + (r.me - r.foe)); assert.ok(r.worst < .05, id + ' in der Wand ' + r.worst); assert.ok(r.deep < .12, id + ' ineinander ' + r.deep);
    const [s, d, v, fs, fd, fv] = r.park; assert.ok(v < .5 && fv < .5 && s > 100 && fs > 100 && Math.abs(d - fd) > 3, id + ' geparkt ' + r.park);
  }
  console.log('Siege', wins, 'von', n); assert.ok(wins > n * .3 && wins < n * .85);
});
test('Hinter dem Start geht die Strasse nahtlos weiter und kreuzt die Strecke nicht', () => {
  for (let s = 0; s < 40; s++) {
    const t = new Track(s, s % 2 === 0); t.ensure(1200);
    for (let i = -170; i < 0; i++) { const a = t.node(i), b = t.node(i + 1); assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 2) < .01 && Math.abs(a.a - b.a) < .02); }
    for (let i = -170; i < -20; i += 5) for (let j = 0; j < 600; j += 5) { const a = t.node(i), b = t.nodes[j]; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 30); }
  }
});
test('Heimweg: ab jeder Stelle führt die Strasse stetig und flach in die Stadt, jedes Auto parkt neben dem Laden', () => {
  for (let s = 0; s < 48; s++) {
    const t = new Track(s), from = 420 + s * 180; t.ensure(from + 120); t.goHome(from);
    assert.ok(t.city % 60 === 0 && t.home % 60 === 0 && t.length >= t.home + 480 && t.corners.every((c) => c.end <= from + 18 || c.s >= t.city));
    for (let i = 1; i < t.nodes.length; i++) { const a = t.nodes[i - 1], b = t.nodes[i]; assert.ok(Math.abs(a.k - b.k) < .008 && Math.hypot(a.x - b.x, a.z - b.z) > 1.99 && Math.abs(b.a) < 1.45); }
    const g = t.at(t.home); assert.ok(Math.abs(t.at(t.home + 60).a - g.a) < 1e-9 && Math.abs(t.at(t.home + 60).y - g.y) < 1e-6);
    for (let i = 0; i < from / 2 - 60; i += 3) assert.ok(Math.hypot(t.nodes[i].x - g.x, t.nodes[i].z - g.z) > 80);
    const c = newCar(t, CARS[s % 6], s % 12 < 6), H = human(); let u, i = 0; const at = () => t.home + APPROACH - Math.min(215, Math.max(45, c.v * c.v / 20));
    for (; c.s < at() && i < 120 * 400; i++) { if (i % 2 === 0) u = H(c); step(c, u, 1 / 120); }
    assert.ok(c.s >= at() && c.s < t.home); const p = new Parking(c); let n = 0, o = { x: c.x, z: c.z, phi: c.phi, v: c.v };
    for (; !p.done && n < 60 * 30; n++) { p.step(1 / 60); const m = Math.hypot(c.x - o.x, c.z - o.z); assert.ok(m < Math.max(.12, o.v / 50) + .05 && Math.abs(c.phi - o.phi) < .12, `Sprung ${s} ${p.phase} ${m}`); o = { x: c.x, z: c.z, phi: c.phi, v: c.v }; }
    assert.ok(p.done && n < 60 * 16, 'dauert ' + n / 60); assert.ok(Math.abs(c.s - t.home - BAY) < .01 && Math.abs(c.d - DEEP) < .01 && Math.abs(c.phi - t.at(c.s).a + Math.PI / 2) < .01 && c.v === 0);
  }
});
test('Einparken: das Auto berührt weder Laden noch Nachbarhaus', () => {
  const t = Track.street(), c = newCar(t, CARS[0], false); c.s = t.home - 60; c.v = 25; const p = new Parking(c);
  for (let n = 0; !p.done && n < 1800; n++) { p.step(1 / 60); const a = c.phi - t.at(c.s).a; for (const f of [-2.15, 0, 2.05]) for (const r of [-.86, .86]) { const u = c.s - t.home + Math.cos(a) * f - Math.sin(a) * r, d = c.d + Math.sin(a) * f + Math.cos(a) * r; assert.ok(d < FRONT - .3 || (d < 16 && u > BAY - 2.2 && u < BAY + 2.2), `Ecke ${u} ${d}`); } }
  assert.ok(p.done);
});
test('Landschaften: Zufall wechselt durch alle, einzeln bleibt fest, die Kurven sind überall dieselben', () => {
  for (const day of [false, true]) {
  const all = placesOf(day).slice(1), starts = new Set(); assert.ok(all.every((k) => !!BIOMES[k].day === day));
  for (let s = 0; s < 60; s++) {
    const t = new Track(s, false, 'zufall', day), b = Array.from({ length: 20 }, (_, i) => t.biome(i * ZONE + 1)); starts.add(b[0]); t.ensure(3000);
    for (let i = 1; i < 20; i++) assert.notEqual(b[i], b[i - 1]);
    for (let i = 0; i + all.length <= 20; i += all.length) assert.equal(new Set(b.slice(i, i + all.length)).size, all.length);
    const one = all[s % all.length], o = new Track(s, false, one); o.ensure(3000); for (let m = -300; m < 9000; m += 60) assert.equal(o.biome(m), one);
    for (let i = 0; i < 1400; i++) assert.ok(Math.abs(t.nodes[i].x - o.nodes[i].x) < 1e-9 && Math.abs(t.nodes[i].z - o.nodes[i].z) < 1e-9);
    const r = new Track(s, true, 'zufall', day); for (let m = 0; m < r.city; m += 60) assert.notEqual(r.biome(m), 'stadt'); assert.equal(r.biome(r.finish), 'stadt');
    t.goHome(1800); for (const k of [t, r]) { let p = k.profile(2), y = k.nodes[1].y; for (let m = 4; m < (k.city + 200); m += 2) { const q = k.profile(m), g = k.nodes[m / 2].y - k.nodes[m / 2 - 1].y; for (const e of ['w', 'r1', 'l1', 'r2', 'l2']) assert.ok(Math.abs(q[e] - p[e]) < (day ? 3.2 : 1.6), `Stufe ${e} bei ${m}: ${p[e]} ${q[e]}`); assert.ok(g <= 1e-9 && Math.abs(g - y) < .02, `Knick bei ${m}: ${y} ${g}`); p = q; y = g; } }
  }
  assert.equal(starts.size, all.length); }
  assert.equal(PLACES.length, 8); assert.deepEqual(placesOf(true), ['zufall', 'reis', 'vorort', 'strand']); assert.deepEqual(placesOf(false), ['zufall', 'berg', 'sakura', 'bambus', 'stadt']);
});
test('Schaden: sauber gefahren bleibt das Auto heil, wer ständig in die Wand fährt raucht zuerst und ist dann kaputt', () => {
  for (const spec of CARS) for (const wet of [false, true]) {
    const run = (f, max) => { const t = new Track(3), c = newCar(t, { ...spec }, wet, -2.4), r = { hits: 0, smoke: 0, dead: 0 }; for (let i = 0; i < 120 * max && !r.dead; i++) { t.ensure(c.s + 400); const h = c.harm; step(c, f(c, i), 1 / 120); assert.ok(c.harm >= h && c.harm - h <= .22 + 1e-9 && c.harm <= 1); if (c.hit) r.hits++; if (!r.smoke && c.harm >= SMOKE) r.smoke = i / 120; if (c.harm >= 1) r.dead = i / 120; } return { ...r, harm: c.harm }; };
    const H = human(.1, true); let u; const good = run((c, i) => (i % 2 ? u : (u = H(c))), 90), bad = run((c, i) => ({ steer: Math.sin(i / 120 * 1.9) }), 180);
    console.log(spec.id, wet ? 'nass' : 'trocken', JSON.stringify({ good, bad })); assert.ok(good.harm < SMOKE, spec.id + ' raucht ohne Grund'); assert.ok(bad.dead > bad.smoke + 1 && bad.smoke > 2 && bad.hits >= 6, spec.id + ' ' + JSON.stringify(bad));
  }
});
test('Wetter: Regen kommt und geht, trocken ist es öfter, klar und Regen bleiben fest, der Grip ändert sich weich', () => {
  let wet = 0, n = 0, turns = 0, starts = 0;
  for (let seed = 0; seed < 200; seed++) {
    const f = forecast(seed, 'zufall'); let last = f(0), at = 0; if (last) starts++;
    for (let s = 0; s < 9000; s += 10) { const w = f(s); n++; if (w) wet++; if (w !== last) { turns++; if (at) assert.ok(s - at >= 400, 'wechselt zu schnell ' + (s - at)); assert.ok(s % ZONE > 80 && s % ZONE < ZONE - 40); at = s; last = w; } assert.equal(f(s), w); }
    assert.ok(!forecast(seed, 'klar')(seed * 50) && forecast(seed, 'regen')(seed * 50));
  }
  console.log('nass', (wet / n).toFixed(2), 'Wechsel je 9 km', (turns / 200).toFixed(1), 'Start im Regen', starts / 200); assert.ok(wet / n > .25 && wet / n < .45 && turns / 200 > 5 && starts > 15 && starts < 70);
  const r = [0, .5, 1].map((w) => { const t = new Track(2), c = newCar(t, CARS[1], w); c.v = 20; for (let i = 0; i < 60; i++) step(c, { steer: .5 }, 1 / 120); return c.phi; }); assert.ok(r[0] > r[1] && r[1] > r[2]);
});
// Ausweichen: Gegenverkehr links, langsame Autos rechts, beide zugleich in der Mitte
const dodge = (F, c) => () => { let on = false, up = false; for (const o of [...F.cars, ...F.jam]) { const q = o.s - c.s; if (q < -7) continue; const t = q / Math.max(4, c.v - o.dir * o.v); if (t < 4 || q < 14) { if (o.dir < 0) on = true; else up = true; } } return on && up ? -.5 : up ? 2.2 : -2.6; };
const MIX = [...FLEET, ...CARS]; // was entgegenkommen kann
test('Gegenverkehr: vier Stufen, beide Fahrbahnen, wer ausweicht wird so gut wie nie getroffen, ein Unfall macht Schaden und man kommt immer weiter', () => {
  const rnd = rng(5), per = {}, bad = []; let met = 0;
  for (const level of ['off', 'low', 'medium', 'high']) {
    let n = 0, same = 0, m = 0, most = 0;
    for (const [i, spec] of CARS.entries()) {
      const t = new Track(i + 1), c = newCar(t, { ...spec }, i > 2, -2.4), F = new Traffic(t, level, rnd), H = human(.1, true, dodge(F, c)), seen = new Set(); let u, w = i;
      for (let k = 0; k < 120 * 70; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); { const b = F.step(c, 1 / 120, () => [MIX[w++ % MIX.length], 0]); if (b) bad.push(`${spec.id} ${level} bei ${c.s | 0}: Richtung ${b.car.dir}, quer ${b.car.d.toFixed(1)} / ${c.d.toFixed(1)}, ${JSON.stringify(F.cars.map((o) => [o.dir, (o.s - c.s) | 0]))}`); } most = Math.max(most, F.cars.length); for (const o of F.cars) { seen.add(o); if (k % 4 === 0) { const e = o.spec.box[1]; assert.ok(o.dir < 0 ? o.d - e > .4 : o.d + e < -.4, 'fährt über die Mitte'); assert.ok(Math.abs(o.d) + e < 5.6, 'streift die Mauer'); for (const q of F.cars) assert.ok(q === o || q.dir !== o.dir || Math.abs(q.s - o.s) > 5, 'ineinander'); } } }
      m += c.s; n += seen.size; met += seen.size; for (const o of seen) if (o.dir > 0) same++;
    }
    per[level] = n / m * 1000; console.log(level, 'Autos je km', per[level].toFixed(2), 'davon gleiche Richtung', (same / Math.max(1, n)).toFixed(2), 'höchstens zugleich', most); assert.ok(most <= 5); assert.ok(!n || (same / n > .28 && same / n < .7));
  }
  console.log('getroffen', bad.length, 'von', met, bad); assert.ok(bad.length <= met * .02, 'zu oft getroffen'); // der Testfahrer bremst nie und lenkt grob
  assert.ok(per.off === 0 && per.low > .9 && per.low < 2.2 && per.medium > 1.7 * per.low && per.high > 1.7 * per.medium);
  for (const spec of CARS) for (const lane of [3, 2, 1, -.2, 4.4]) { // absichtlich hinein, danach nur Gas geradeaus auf derselben Spur
    const t = new Track(7), c = newCar(t, { ...spec }, false, lane), F = new Traffic(t, 'low', rng(7)), H = human(.1, true, () => lane); c.s = 6; F.next = 0; F.lead = Infinity; let u, hit = null, hits = 0, after = 0, stuck = 0, room = 9;
    for (let k = 0; k < 120 * 60 && !(hits && !F.cars.length); k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); const h = c.harm; step(c, u, 1 / 120); const b = F.step(c, 1 / 120, hits ? null : () => [FLEET[lane === 2 ? 1 : 0], 0]); if (b) { hits++; hit = b; after = c.harm - h; } for (const o of F.cars) if (Math.abs(o.s - c.s) < o.spec.box[0] + spec.box[0]) room = /* nur solange sie nebeneinander sind */ Math.min(room, Math.abs(o.d - c.d) - o.spec.box[1] - spec.box[1]); if (hits) stuck++; assert.ok(Number.isFinite(c.x + c.z + c.v) && c.d < HALF_W && c.d > -HALF_W - t.bay(c.s)); }
    console.log(spec.id, lane, 'Treffer', hits, 'Wucht', (hit?.b ?? 0).toFixed(0), 'Schaden', after.toFixed(2), 'vorbei nach', (stuck / 120).toFixed(1) + 's');
    if (lane === 1 && !hits) assert.ok(room > .1 && room < 9, spec.id + ' fährt durch ein Auto hindurch, Abstand ' + room); // grob gelenkt und knapp vorbei
    else if (lane !== -.2) assert.ok(hits === 1 && after > .05 && after <= .43 && !F.cars.length && stuck < 120 * 6, spec.id + ' hängt fest auf ' + lane);
    if (lane === 3) assert.ok(outcome({ b: hit.b, before: 0 }, SMOKE) === 'dent' && c.harm >= SMOKE && outcome({ b: hit.b, before: c.harm }, SMOKE) === 'blast', spec.id + ' zweiter Frontalunfall muss explodieren');
  }
  assert.equal(outcome({ b: 15, before: .5 }, SMOKE), 'fire'); assert.equal(outcome({ b: 4, before: .9 }, SMOKE), 'dent');
});
test('Gegenverkehr hoch, immer auf der falschen Seite: nichts bleibt stecken, alle halten vor Unfallwagen', () => {
  for (const [i, spec] of CARS.entries()) {
    const t = new Track(20 + i), c = newCar(t, { ...spec }, false, 3), F = new Traffic(t, 'high', rng(i + 1)), H = human(.1, true, () => 3); let n = 0, u, hits = 0, slow = 0, worst = 0;
    for (let k = 0; k < 120 * 120; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); if (F.step(c, 1 / 120, () => [MIX[n++ % MIX.length], 0])) hits++; slow = c.v < 3 ? slow + 1 : 0; worst = Math.max(worst, slow); }
    console.log(spec.id, 'Unfälle', hits, 'Strecke', c.s | 0, 'längster Stillstand', (worst / 120).toFixed(1) + 's'); assert.ok(hits > 3 && worst < 120 * 6 && c.s > 800);
  }
});

test('Endlos: keine Uhr und keine Tore, Punkte zählen, die Strecke hält auch nach 100 km', () => {
  const track = new Track(3), c = newCar(track, CARS[0], false), run = newRun(false, true), bot = makeBot();
  while (run.t < 600) { track.ensure(c.s + 400); step(c, bot(c), 1 / 120); assert.ok(!score(run, c, 1 / 120).includes('gate')); assert.ok(!run.over); }
  assert.ok(c.s > 12000 && run.score > 1000 && run.gates === 0);
  track.ensure(100400); for (let s = 0; s < 100000; s += 50) { const p = track.at(s); assert.ok(Number.isFinite(p.x + p.y + p.z) && Math.abs(p.a) < 1.7); }
  track.goHome(99960); assert.ok(track.home > 99960 && track.length > track.home + 400);
});
test('Hin und her: schnelles Umlegen wirft das Auto in der Kurve herum, ohne in die Wand zu fahren', () => {
  for (const fixed of [false, true]) for (const spec of CARS) for (const per of [.45, .7, 1]) {
    let swings = 0, bends = 0, hits = 0, lo = 0, hi = 0, best = 0;
    for (const seed of [1, 2, 3, 4]) { const t = new Track(seed); t.ensure(9000); for (const co of t.corners.filter((q) => q.s > 200 && q.turn > .6).slice(0, 5)) {
      const p = t.at(co.s - 90), c = newCar(t, spec, false), H = human(), run = newRun(false, true); Object.assign(c, { fixed, s: co.s - 90, x: p.x, z: p.z, phi: p.a, d: 0, v: spec.top * .72 }); let u, T = 0; bends++;
      for (let i = 0; i < 1500 && c.s < co.end; i++) { if (c.s < co.s + 4) { if (i % 2 === 0) u = H(c); } else { T += 1 / 120; u = { steer: co.dir * (Math.floor(T / per + 1 - .35 / per) % 2 ? -1 : 1), drift: true }; } step(c, u, 1 / 120); score(run, c, 1 / 120); if (c.s > co.s + 4) { swings += c.flick; if (c.hit) hits++; lo = Math.min(lo, c.beta); hi = Math.max(hi, c.beta); } } best = Math.max(best, run.bestSwings ?? 0); } }
    const id = (fixed ? 'fest ' : 'frei ') + spec.id + ' Takt ' + per; assert.ok(swings / bends >= 1.5, id + ' nur ' + swings / bends); assert.ok(hits / bends < .8, id + ' Aufpralle ' + hits / bends); assert.ok(lo < -.35 && hi > .35, id + ' Winkel ' + lo + ' ' + hi); assert.ok(best >= 2, id);
  }
});
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
test('Gerader Drift: loslassen hält das Auto quer und geradeaus, ein ruhig gehaltener Daumen auch, mit seinem Winkel', () => {
  for (const spec of CARS) for (const hold of [0, .3, .6, -.3, -.6]) for (const dir of [1, -1]) for (const wet of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, wet), id = `${spec.id} ${hold} ${dir}`, side = hold < 0 ? -dir : dir; c.v = spec.top * .7; let hits = 0, most = 0, lo = 9;
    for (let i = 0; i < 120 * 6; i++) { t.ensure(c.s + 500); step(c, { steer: i < 42 ? dir : hold * dir, drift: true }, 1 / 120); if (c.hit) hits++; if (i > 360) { assert.equal(c.drift, side, id + ' falsche Seite'); lo = Math.min(lo, c.beta * side); most = Math.max(most, Math.abs(c.phi)); } }
    assert.ok(lo > spec.angle * (hold ? Math.abs(hold) * 1.2 : .8), id + ' nicht mehr quer ' + lo); assert.equal(hits, 0, id + ' in der Wand'); assert.ok(most < .12, id + ` nicht gerade ${most}`); assert.ok(c.v > 20, id);
  }
});
test('Freier Drift: der Winkel folgt dem Daumen stufenlos, wer in der Kurve nur loslässt, rutscht trotzdem hinaus', () => {
  for (const spec of CARS) {
    let last = 0; for (const s of [.2, .4, .6, .8, 1]) { const c = newCar(Track.street(), spec, false); c.v = spec.top * .6; for (let i = 0; i < 240; i++) step(c, { steer: s, drift: true }, 1 / 120); assert.ok(c.beta > last + spec.angle * .12, `${spec.id} Winkel wächst nicht bei ${s}`); last = c.beta; }
    let hits = 0, err = 0, n = 0; // der Daumen spielt frei herum und lenkt nur grob in die Kurve
    for (let q = 1; q < 4; q++) { const t = new Track(q * 17, false, 'berg'), c = newCar(t, spec, false), log = []; for (let i = 0; i < 120 * 40; i++) { const T = i / 120; t.ensure(c.s + 500); const base = clamp(t.at(c.s + c.v * .35).k * 45 - c.d * .12 - (c.phi - t.at(c.s).a) * 1.5, -.8, .8), u = clamp(base + .55 * Math.sin(T * (2.2 + q * .55)) + .3 * Math.sin(T * (5 + q * .45) + q), -1, 1); log.push(u); step(c, T < 3 ? { steer: 0 } : { steer: u, drift: true }, 1 / 120); if (c.hit) hits++; if (T > 4 && c.drift) { n++; err += Math.abs(c.beta / spec.angle / 1.38 - log[i - 30]); } } }
    assert.ok(hits <= (spec.id === 'king' ? 6 : 1), spec.id + ' Aufpralle ' + hits); /* der Twingo ist rund 50 km/h schneller als alle anderen */ assert.ok(err / n < .22, spec.id + ' folgt nicht ' + err / n);
  }
  let out = 0, n = 0; for (const seed of [1, 2, 3]) { const t = new Track(seed, false, 'berg'); t.ensure(6000); for (const co of t.corners.filter((q) => q.s > 200 && q.turn > .7).slice(0, 6)) { const p = t.at(co.s), c = newCar(t, CARS[0], false); Object.assign(c, { s: co.s, x: p.x, z: p.z, phi: p.a, d: 0, v: 35 }); n++; for (let i = 0; i < 960 && c.s < co.end; i++) { step(c, { steer: i < 30 ? co.dir * .6 : 0, drift: true }, 1 / 120); if (c.hit) { out++; break; } } } } assert.ok(out > n * .3, 'Kurven fahren sich von selbst ' + out + '/' + n);
});
test('Berg: Szenen kommen gemischt, nur mitten im Berg, und nichts ragt in die Fahrbahn', () => {
  const seen = {}, W = 6, SEG = 30; let all = 0;
  for (let s = 1; s < 60; s++) {
    const t = new Track(s * 7717, false, s % 2 ? 'berg' : 'zufall', s % 4 === 0); t.ensure(4000); assert.equal(t.scene(0) ?? t.scene(1), null);
    for (let k = 0; k < 60; k++) {
      const S = t.scene(k); if (S === 'tank') { assert.ok(TANKS.includes(t.biome(k * 60))); continue; } if (S) { assert.equal(t.biome(k * 60), 'berg'); assert.notEqual(S, t.scene(k - 1)); } if (t.biome(k * 60) !== 'berg') continue; all++; seen[S] = (seen[S] || 0) + 1; if (seen[S] > 6) continue;
      const pts = [], quad = (...q) => pts.push(...q.slice(0, 4)), B = { quad }, i0 = k * SEG, prof = Array.from({ length: SEG + 1 }, (_, i) => t.profile(k * 60 + Math.min(59.99, i * 2))), pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d];
      const tube = (i, d, h0, h1, R, c, R1 = R, N = 6, off = 0) => { const n = t.node(i), e = pt(n, d, h0); for (const q of [-R, R]) for (const h of [h0, h1]) { const p = pt(n, d + q, h); pts.push([p[0] + Math.sin(n.a) * off, p[1], p[2] - Math.cos(n.a) * off]); } }, beam = (i, d0, d1, h0, h1) => pts.push(pt(t.node(i), d0, h0), pt(t.node(i), d1, h1)), board = (i, d, h, w) => { const n = t.node(i); pts.push(pt(n, d - w / 2, h), pt(n, d + w / 2, h)); };
      const haus = { p: [], u: [], c: [], i: [] }; buildHill({ T: t, r: rng(k * 7919 + 13), i0, n: SEG, W, gy: (i, d) => (d > 0 ? prof[i - i0].w : 0), board, tube, beam, solid: B, town: B, haus, pt, S0: k * 60 }, S); for (let v = 0; v < haus.p.length; v += 3) pts.push(haus.p.slice(v, v + 3)); assert.equal(haus.p.length > 0, S === 'schrein' || S === 'dorf' || S === 'hof'); assert.ok(pts.length > 20);
      for (const p of pts) { let best = 1e9, n, u = 0; for (let i = i0 - 2; i <= i0 + SEG + 2; i++) { const q = t.node(i), e = (p[0] - q.x) ** 2 + (p[2] - q.z) ** 2; if (e < best) { best = e; n = q; u = (i - i0) * 2; } } const d = (p[0] - n.x) * Math.cos(n.a) + (p[2] - n.z) * Math.sin(n.a), h = p[1] - n.y; assert.ok(p.every(Number.isFinite)); assert.ok(h > 5 || Math.abs(d) > W - .1 && (d > 0 || S !== 'rast' || h < .06 || -d > W + bay(u) - .8), `${S}: d ${d.toFixed(2)} h ${h.toFixed(2)}`); }
    }
  }
  for (const S of ['dorf', 'hof', 'rast', 'galerie', 'schrein']) assert.ok(seen[S] > all * .02, S); assert.ok(seen.null > all * .35 && seen.null < all * .75);
});
test('Rastplatz und Tankstelle: man kann hineinfahren, parken, weiterfahren; nur die Tankstelle repariert', () => {
  let n = 0; for (const [place, name] of [['berg', 'rast'], ['vorort', 'tank'], ['berg', 'tank'], ['sakura', 'tank'], ['stadt:nacht', 'tank']]) for (const spec of CARS) for (let s = 1; s < 5; s++) {
    const t = new Track(s * 911, false, place); let k = 2; while (k < 200 && t.scene(k) !== name) k++; assert.equal(t.scene(k), name); t.ensure(k * 60 + 900); const a = k * 60, id = `${spec.id} ${name} ${s}`;
    assert.ok(t.bay(a) === 0 && t.bay(a + 60) === 0 && t.bay(a + 28) > 9); const c = newCar(t, spec, false, 0, a - 60), run = newRun(false); c.v = 18; c.harm = .5; let clock = 0;
    const go = (sec, f) => { for (let i = 0; i < sec * 120; i++) { step(c, f(), 1 / 120); score(run, c, 1 / 120); const e = reach(c, t.at(c.s)); assert.ok(e.out < .05 && e.right < HALF_W + .05, id + ' in der Wand ' + e.out); } };
    const lane = (d) => () => ({ steer: Math.max(-1, Math.min(1, ((d - c.d) * .09 - (c.phi - t.at(c.s).a)) * 5)), brake: c.v > 10 && c.s < a + 26, drift: false });
    for (let i = 0; i < 1200 && c.s < a + 22; i++) go(1 / 120, lane(c.s < a + 3 ? -3.5 : -11)); const h = c.harm; go(1.5, () => ({ steer: 0, brake: true, drift: false })); assert.ok(c.rest, `${id} parkt nicht: s ${c.s - a} d ${c.d} v ${c.v}`); clock = run.time;
    go(5, () => ({ steer: 0, brake: false, drift: false })); assert.equal(c.v, 0, id + ' rollt weg'); assert.equal(run.time, clock, 'Uhr läuft'); if (name === 'tank') assert.equal(c.harm, 0); else assert.ok(c.harm >= h);
    go(.3, () => ({ steer: .6, brake: false, drift: false })); go(12, () => ({ ...lane(0)(), brake: c.v > 12 })); assert.ok(c.s > a + 90 && c.d > -HALF_W, `${id} kommt nicht hinaus: ${c.s - a} ${c.d}`); if (name === 'tank') assert.ok(c.harm < .12, id + ' Schaden beim Hinausfahren ' + c.harm); n++;
  }
  assert.equal(n, CARS.length * 20);
  // etwa alle 1,2 km eine, nie in zwei Zonen hintereinander, nur in den Orten aus TANKS, keine am Strand, in der Zielstadt, auf Akina oder im Rennen am Lagerhaus
  for (const place of [...TANKS.map((b) => b + ':nacht'), 'zufall']) { let km = 0, n = 0; for (let s = 1; s < 30; s++) { const t = new Track(s * 13, false, place), l = []; for (let k = 0; k < 120; k++) if (t.scene(k) === 'tank') { l.push(k); assert.ok(TANKS.includes(t.biome(k * 60))); assert.ok(!t.tight(k) && t.room(k * 30 + 15, -1).d >= 40, 'kein Platz'); } for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] > 9, 'Tankstellen zu dicht'); n += l.length; km += 7.2; } console.log('Tankstellen', place, 'alle', (km / n).toFixed(2), 'km'); assert.ok(km / n > 1.1 && km / n < 1.7, place); }
  { const t = new Track(5, false, 'stadt:nacht'); t.ensure(3000); t.goHome(3000); for (let k = 50; k * 60 < t.length - 400; k++) assert.equal(t.scene(k), null); const s = new Track(3, false, 'strand'), a = new Akina(1), l = Track.street(); for (let k = 0; k < 100; k++) { assert.notEqual(s.scene(k), 'tank'); assert.notEqual(a.scene(k), 'tank'); if (k < 14) assert.equal(l.scene(k), null); } }
});
test('Hin und her schwingt wie ein Pendel: weich gezogen oder gerissen, das Heck springt nie', () => { // auf gerader Strasse, langsamere Takte brauchen eine Kurve
  for (const spec of CARS) for (const per of [.55, .7, .8]) for (const snap of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, false, -2), id = `${spec.id} Takt ${per} ${snap ? 'gerissen' : 'weich'}`; c.v = spec.top * .6; let last = 0, turn = 0, swings = 0, lo = 0, hi = 0, hits = 0, acc = 0, top = 0, yaw = 0, phi = c.phi, kink = 0;
    for (let i = 0; i < 120 * 6; i++) { const T = i / 120 - .25, w = Math.cos((T / per) * Math.PI), u = T < 0 ? 1 : snap ? Math.max(-1, Math.min(1, w * 8)) : w; step(c, { steer: u, drift: true }, 1 / 120); swings += c.flick; if (c.hit) hits++;
      const v = (c.beta - last) * 120, y = (c.phi - phi) * 120; if (T > 0) { acc = Math.max(acc, Math.abs(v - turn) * 120); if (T > per) top = Math.max(top, Math.abs(v)); kink = Math.max(kink, Math.abs(y - yaw) * 120); lo = Math.min(lo, c.beta); hi = Math.max(hi, c.beta); } last = c.beta; turn = v; phi = c.phi; yaw = y; }
    assert.equal(hits, 0, id + ' in der Wand'); assert.ok(swings >= Math.floor(5.6 / per) - 1, `${id} nur ${swings} Umschwünge`); assert.ok(lo < -spec.angle * .7 && hi > spec.angle * .7, `${id} Winkel ${lo} ${hi}`); if (!snap) assert.ok(top < (hi - lo) / 2 * Math.PI / per * 1.5, `${id} klappt um statt dem Daumen zu folgen`); assert.ok(acc < 80 && kink < 40, `${id} ruckt: ${acc.toFixed(0)} ${kink.toFixed(0)}`);
  }
});
test('Fester Drift, Gerader Drift: leicht gegenlenken oder loslassen hält das Auto quer und geradeaus, voller Gegeneinschlag dreht um', () => {
  for (const spec of CARS) for (const hold of [-.5, -.7, 0]) for (const dir of [1, -1]) for (const wet of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, wet), id = `${spec.id} ${hold} ${dir}`; c.fixed = true; c.v = spec.top * .7; let hits = 0, most = 0;
    for (let i = 0; i < 120 * 6; i++) { t.ensure(c.s + 500); step(c, { steer: i < 42 ? dir : hold * dir, drift: true }, 1 / 120); if (c.hit) hits++; if (i > 240) { assert.ok(c.drift === dir && c.beta * dir > spec.angle * .6, id + ' nicht mehr quer ' + c.beta); most = Math.max(most, Math.abs(c.phi)); } }
    assert.equal(hits, 0, id + ' in der Wand'); assert.ok(most < .12 && Math.abs(c.d) < 2, id + ` nicht gerade ${most} ${c.d}`); assert.ok(c.v > 20, id);
  }
  const t = Track.street(), c = newCar(t, CARS[0], false); c.fixed = true; c.v = 25; for (let i = 0; i < 260; i++) { t.ensure(c.s + 500); step(c, { steer: i < 40 ? 1 : i < 130 ? -.5 : -1, drift: true }, 1 / 120); } assert.equal(c.drift, -1);
});
test('Fester Drift, Hin und her schwingt wie ein Pendel: weich gezogen oder gerissen, das Heck springt nie', () => { // auf gerader Strasse, langsamere Takte brauchen eine Kurve
  for (const spec of CARS) for (const per of [.55, .7, .8]) for (const snap of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, false, -2), id = `${spec.id} Takt ${per} ${snap ? 'gerissen' : 'weich'}`; c.fixed = true; c.v = spec.top * .6; let last = 0, turn = 0, swings = 0, lo = 0, hi = 0, hits = 0, acc = 0, top = 0, yaw = 0, phi = c.phi, kink = 0;
    for (let i = 0; i < 120 * 6; i++) { const T = i / 120 - .25, w = Math.cos((T / per) * Math.PI), u = T < 0 ? 1 : snap ? Math.max(-1, Math.min(1, w * 8)) : w; step(c, { steer: u, drift: true }, 1 / 120); swings += c.flick; if (c.hit) hits++;
      const v = (c.beta - last) * 120, y = (c.phi - phi) * 120; if (T > 0) { acc = Math.max(acc, Math.abs(v - turn) * 120); if (T > per) top = Math.max(top, Math.abs(v)); kink = Math.max(kink, Math.abs(y - yaw) * 120); lo = Math.min(lo, c.beta); hi = Math.max(hi, c.beta); } last = c.beta; turn = v; phi = c.phi; yaw = y; }
    assert.equal(hits, 0, id + ' in der Wand'); assert.ok(swings >= Math.floor(5.6 / per) - 1, `${id} nur ${swings} Umschwünge`); assert.ok(lo < -spec.angle * .7 && hi > spec.angle * .7, `${id} Winkel ${lo} ${hi}`); if (!snap) assert.ok(top < (hi - lo) / 2 * Math.PI / per * 1.5, `${id} klappt um statt dem Daumen zu folgen`); assert.ok(acc < 80 && kink < 40, `${id} ruckt: ${acc.toFixed(0)} ${kink.toFixed(0)}`);
  }
});

test('Tankstelle: das Auto des Spielers bremst von selbst, Gegner und Bots nicht', () => {
  for (const spec of CARS) for (const v of [12, 26]) for (let s = 1; s < 4; s++) {
    const t = new Track(s, false, 'vorort'); let k = 2; while (t.scene(k) !== 'tank') k++; t.ensure(k * 60 + 900); const id = `${spec.id} ${v} ${s}`;
    for (const valet of [true, false]) {
      const c = newCar(t, spec, false, -4, k * 60 - 15), q = () => t.at(c.s); c.v = v; c.valet = valet; c.harm = .5; let hits = 0, jerk = 0;
      for (let i = 0; i < 900 && !c.rest && c.s < k * 60 + 45; i++) { const v0 = c.v; step(c, { steer: Math.max(-1, Math.min(1, (q().a - .3 - c.phi) * 4)), drift: false, brake: false }, 1 / 120); jerk = Math.max(jerk, (v0 - c.v) * 120); hits += !!c.hit; }
      if (!valet) { assert.ok(!c.rest && !c.pit, id + ' bremst ohne valet'); continue; }
      assert.ok(c.rest, id + ' hält nicht'); assert.equal(hits, 0, id + ' Aufprall'); assert.ok(jerk < 76); const e = reach(c, q()); assert.ok(Math.abs(c.s - k * 60 - 32) < .5 && c.d < -HALF_W - 2 && e.out < 0, id + ' steht falsch ' + c.d);
      for (let i = 0; i < 500; i++) step(c, { steer: 0, drift: false, brake: false }, 1 / 120); assert.equal(c.harm, 0); assert.equal(c.v, 0);
      for (let i = 0; i < 900 && c.s < k * 60 + 80; i++) step(c, { steer: i < 20 ? .6 : Math.max(-1, Math.min(1, (q().a + Math.max(-.4, Math.min(.4, -c.d * .09)) - c.phi) * 5)), drift: false, brake: c.v > 12 }, 1 / 120); assert.ok(c.s >= k * 60 + 80, id + ' bleibt hängen');
    }
  }
  const t = new Track(1, false, 'vorort'); let k = 2; while (t.scene(k) !== 'tank') k++; const c = newCar(t, CARS[0], false, 2, k * 60 - 20); c.v = 25; c.valet = true; while (c.s < k * 60 + 60) { step(c, { steer: Math.max(-1, Math.min(1, (t.at(c.s).a + (2 - c.d) * .1 - c.phi) * 4)), drift: false, brake: false }, 1 / 120); assert.ok(!c.pit, 'bremst beim Vorbeifahren'); }
});

test('Spin: antippen dreht 360, halten rutscht bei 180 rückwärts, danach steht die Nase wieder vorne', () => {
  for (const spec of CARS) for (const [hold, want] of [[8, 360], [150, 180]]) {
    const t = Track.street(), c = newCar(t, spec, false, 0), run = newRun(false); c.v = 28; let got = 0, last = 0, far = 0, back = 0; const events = [];
    for (let i = 0; i < 540; i++) { step(c, { steer: 0, drift: false, brake: false, spin: i >= 10 && i < 10 + hold }, 1 / 120); events.push(...score(run, c, 1 / 120)); got ||= c.spun; far = Math.max(far, Math.abs(c.spin)); if (Math.abs(Math.abs(c.spin) - Math.PI) < .3) back++; const jump = Math.abs(Math.sin((head(c) - last) / 2)); assert.ok(!i || jump < .06, spec.id + ' springt ' + jump); last = head(c); assert.ok(!c.hit); }
    assert.equal(got, want, spec.id); assert.equal(c.spin, 0); assert.ok(events.includes('spin')); assert.equal(run.spun, want); assert.ok(want === 180 ? back > 60 : back < 30, spec.id + ' ' + back); assert.ok(run.score + run.chain + (run.banked ?? 0) > 100, spec.id + ' keine Punkte');
  }
});

test('Spin durch abruptes Lenken: von Anschlag zu Anschlag ohne Drift, sonst nie', () => {
  const run = (spec, inp, s = 2.4) => { const t = Track.street(), c = newCar(t, spec, false, 0); c.v = 28; let far = 0, end = 0; for (let i = 0; i < s * 120; i++) { step(c, { steer: 0, drift: false, brake: false, thumb: true, ...inp(i / 120) }, 1 / 120); far = Math.max(far, Math.abs(c.spin)); end ||= c.spun; } return { far, end, spin: c.spin, d: c.d }; };
  const rip = (gap, hold, g = 1) => (t) => ({ steer: t < .15 ? -g : t < .15 + gap ? 0 : t < .15 + gap + hold ? g : 0 });
  for (const spec of CARS) {
    const quick = run(spec, rip(.08, .1));
    assert.equal(quick.end, 360, spec.id); assert.equal(run(spec, rip(.08, .1, -1)).end, 360, spec.id + ' links'); assert.ok(Math.abs(quick.d) < 3.2);
    const held = run(spec, rip(.08, 9), 1.4); assert.ok(Math.abs(Math.abs(held.spin) - Math.PI) < .3, spec.id + ' ' + held.spin);
    assert.equal(run(spec, rip(.35, .3)).far, 0, 'langsam'); assert.equal(run(spec, (t) => ({ steer: Math.sin(t * 7) })).far, 0, 'weiches Hin und Her');
    assert.equal(run(spec, (t) => ({ ...rip(.08, .3)(t), drift: true })).far, 0, 'im Drift'); assert.equal(run(spec, (t) => ({ ...rip(.08, .3)(t), thumb: false })).far, 0, 'Tasten und Bots');
    const late = run(spec, (t) => ({ ...rip(.05, .6)(t), drift: t > .32 })); assert.equal(late.end, 0, 'Schwung in die Kurve'); assert.equal(late.spin, 0); assert.ok(late.far < 1.2, spec.id + ' ' + late.far);
  }
});

test('Skyway: 500 m Strasse, dann Flug ohne Mauern, Heimweg landet in der Stadt', () => {
  const spec = CARS.find((c) => c.id === 'delo');
  for (const seed of [3, 44, 901]) for (const wild of [0, 1]) {
    const T = new SkyTrack(seed), c = newCar(T, spec, false, 0), bot = makeBot(1); let hit = 0, wide = 0, jump = 0, y = T.at(0).y, home = false, i = 0;
    assert.equal(T.lift(TAKE), 0); assert.ok(T.lift(TAKE + 200) > 10); assert.ok(T.lift(TAKE + 520) > 90);
    for (; i < 120 * 150; i++) {
      T.ensure(c.s + 900); const u = wild && c.air > .5 ? { steer: Math.sin(i / 300) > 0 ? 1 : -1, drift: i % 700 < 200, lift: Math.sign(Math.sin(i / 170)), thumb: true } : bot(c); step(c, u, 1 / 120); if (c.air > .05) hit = Math.max(hit, c.hit);
      wide = Math.max(wide, Math.abs(c.d)); const h = T.at(c.s).y + c.alt; jump = Math.max(jump, Math.abs(h - y)); y = h; if (c.s < TAKE) assert.equal(c.air, 0);
      if (!home && c.s > 2600) { home = true; T.goHome(Math.ceil((c.s + 420) / 60) * 60, c.s); } if (home && c.s > T.home - 20) break;
    }
    assert.ok(home && c.s > T.home - 21, 'kommt an: ' + c.s); assert.equal(T.lift(c.s), 0); assert.equal(hit, 0); assert.ok(wide < 12.5, 'Bahn ' + wide); assert.ok(jump < .6, 'Sprung ' + jump); assert.equal(c.harm, 0, 'Schaden ' + c.harm);
  }
  const T = new SkyTrack(5); T.ensure(900); T.goHome(900, 300); for (let s = 0; s < 1300; s += 10) assert.equal(T.lift(s), 0);
  for (let k = 0; k < 60; k++) { const q = T.ring(k); assert.ok(Math.abs(q.d) < 8.5 && Math.abs(q.h) < 5.6); }
  assert.ok(!PLACES.includes('himmel'));
});

test('Spin schleudert: gut anderthalb Sekunden, das Auto rutscht zur Seite und das Heck schwingt nach', () => {
  for (const spec of CARS) for (const g of [-1, 1]) for (const v of [16, 30]) {
    const t = Track.street(), c = newCar(t, spec, false, 0); c.v = v; let from = 0, to = 0, lo = 0, hi = 0, sway = 0, last = 0, hit = 0;
    for (let i = 0; i < 360; i++) { const T = i / 120; step(c, { steer: T < .15 ? -g : T < .23 ? 0 : T < .33 ? g : 0, thumb: true }, 1 / 120); if (c.spin) { from ||= T; lo = Math.min(lo, c.d); hi = Math.max(hi, c.d); } else if (from) { to ||= T; sway = Math.max(sway, Math.abs(c.beta)); } hit += !!c.hit; if (i) assert.ok(Math.abs(Math.sin((head(c) - last) / 2)) < .06); last = head(c); }
    const id = `${spec.id} ${v}`; assert.ok(to - from > 1.4 && to - from < 2, id + ' dauert ' + (to - from)); assert.ok(hi - lo > (v > 20 ? 1.2 : .6), id + ' schleudert nur ' + (hi - lo)); assert.ok(sway > .15, id + ' schwingt nicht nach ' + sway); assert.equal(hit, 0, id);
  }
});



test('Gegenverkehr hat alles, was zum Zeichnen nötig ist (sonst wird er unsichtbar)', () => {
  const T = new Track(3), c = newCar(T, CARS[0], false), F = new Traffic(T, 'high', rng(5)); c.v = 25; let n = 0;
  for (let i = 0; i < 120 * 30; i++) { T.ensure(c.s + 600); step(c, makeBot(1)(c), 1 / 120); F.step(c, 1 / 120, () => [CARS[1], 1]); for (const q of F.cars) { n++; for (const k of ['x', 'y', 'z', 's', 'd', 'v', 'phi', 'beta', 'steer', 'drift', 'alt']) assert.ok(Number.isFinite(q[k]), k + ' fehlt'); assert.ok(q.spec.box); } } assert.ok(n > 0);
});


test('DeLorean: fährt auf Rädern, hebt auf Wunsch ab, fliegt über den Verkehr und landet wieder', () => {
  const spec = CARS.find((c) => c.id === 'delo'), T = new Track(12), c = newCar(T, spec, false), H = human(); let top = 0;
  const run = (s) => { let u; for (let i = 0; i < s * 120; i++) { if (i % 2 === 0) u = H(c); step(c, u, 1 / 120); assert.ok(c.alt >= 0 && c.alt < HOVER + .4); assert.ok(Math.abs(c.d) < 6); top = Math.max(top, c.v); } };
  run(6); assert.equal(c.alt, 0); assert.equal(c.air, 0); c.up = true; run(3); assert.ok(Math.abs(c.alt - HOVER) < .05 && c.air === 1); assert.ok(Math.abs(c.y - T.at(c.s).y - c.alt) < .01);
  const F = new Traffic(T, 'off'), o = F.spawn(c.s, CARS[0]); o.s = c.s + 1; o.d = c.d; F.place(o); assert.equal(F.step(c, 1 / 120, null), null); // drüber hinweg
  c.up = false; run(3); assert.equal(c.alt, 0); assert.equal(c.air, 0); assert.ok(HOVER > OVER);
  c.up = true; c.harm = 0; run(20); assert.equal(c.harm, 0, 'in der Luft gibt es keine Mauern'); assert.ok(top > JUMP && top < 52, 'Spitze ' + top); assert.ok(spec.top < CARS.find((q) => q.id === 'kaze').top);
});
test('Zeitsprung: gleiche Kurven, andere Landschaft, Höhe ohne Knick und wieder zurück', () => {
  assert.equal(JUMP.toFixed(1), (88 * .44704).toFixed(1));
  for (const race of [false, true]) for (const seed of [2, 77]) {
    const T = new Track(seed, race, 'berg'), base = T.zone; T.ensure(1500); const k = T.nodes.map((n) => n.x), at = 700; let n = 0;
    for (const E of [...ERAS.slice(1), ERAS[0]]) {
      T.shift(zoneOf(E, Math.floor(at / 600), T.biome(at), base), 250, E.west, !!E.day); T.ensure(2000); assert.ok(T.biome(at) && (!E.zones || E.zones.includes(T.biome(at)))); assert.ok(T.nodes.slice(0, k.length).every((q, i) => q.x === k[i]));
      for (let i = 1; i < T.nodes.length; i++) { const g = (T.nodes[i].y - T.nodes[i - 1].y) / 2; assert.ok(Number.isFinite(g) && g < .001 && g > -.09, `${E.year} ${i * 2} ${g}`); if (i > 126) assert.ok(Math.abs(g - (T.nodes[i - 1].y - T.nodes[i - 2].y) / 2) < .0031); } n++;
    } assert.equal(n, 4); assert.equal(T.zone, base); assert.equal(T.biome(at), 'berg'); if (race) assert.equal(T.biome(T.finish), 'stadt');
  }
});

test('Reihenfolge der Autos: die mit Special am Schluss, alte Speicherstände zeigen noch auf dasselbe Auto', () => {
  assert.deepEqual(CARS.map((c) => c.name), ['AE86', 'RX7', 'R32', 'RX7 FC', 'Impreza', 'Miataaaaaaa', 'Beetle', 'Kei Truck', 'R31 Patrol', 'Twingo', 'DeLorean']);
  ['hachi', 'kaze', 'oni', 'yuki', 'king', 'miata', 'kei', 'mad', 'delo', 'demon'].forEach((id, i) => { const want = id === 'mad' || id === 'demon' ? 'hachi' : id; /* gibt es nicht mehr */ assert.equal(CARS[carAt(i)].id, want); assert.equal(CARS[carAt(id)].id, want); });
  assert.equal(carAt(-1, -1), -1); assert.equal(carAt('weg'), 0);
});

test('Langsame Autos in der gleichen Richtung: Auffahren macht Schaden, danach kommt jedes Auto weiter, wer steht wird nicht gerammt', () => {
  for (const spec of CARS) for (const lane of [-4, -3, -2.6]) {
    const t = new Track(7), c = newCar(t, { ...spec }, false, lane), F = new Traffic(t, 'low', rng(7)), H = human(.1, true, () => lane); c.s = 6; F.lead = 0; F.next = Infinity; let u, hits = 0, after = 0, stuck = 0;
    for (let k = 0; k < 120 * 90 && !(hits && !F.cars.length); k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); const h = c.harm; step(c, u, 1 / 120); const b = F.step(c, 1 / 120, hits ? null : () => [FLEET[0], 0]); if (b) { hits++; after = c.harm - h; assert.ok(b.car.dir > 0 && b.b < spec.top - 10, 'Wucht ' + b.b); } if (hits) stuck++; assert.ok(Number.isFinite(c.x + c.z + c.v) && Math.abs(c.d) < HALF_W); }
    assert.ok(hits === 1 && after > 0 && after <= .43 && !F.cars.length && stuck < 120 * 7, `${spec.id} auf ${lane}: ${hits} ${after} ${stuck}`);
  }
  const t = new Track(9), c = newCar(t, CARS[0], false, -2.4), F = new Traffic(t, 'off'); c.s = 400; const o = F.spawn(c.s, FLEET[0], 0, 1); o.s = c.s - 25; c.v = 0; const p = t.at(c.s); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; c.phi = p.a;
  for (let k = 0; k < 1200; k++) assert.ok(!F.step(c, 1 / 120, null), 'von hinten gerammt'); assert.ok(o.v < .5 && c.s - o.s > 4.5);
});

test('Stau: nur bei high, selten, nie auf beiden Fahrbahnen, wer ausweicht kommt durch, wer hineinfährt kommt wieder los', () => {
  const kinds = CARS.map((c, k) => [c, k]); let km = 0, jams = 0; const dirs = new Set(), bad = [];
  for (let i = 0; i < 12; i++) for (const level of i < 2 ? ['medium', 'high'] : ['high']) {
    const spec = kinds[i % kinds.length][0], t = new Track(i + 50), c = newCar(t, { ...spec }, false, -2.4), F = new Traffic(t, level, rng(i + 3)), H = human(.1, true, dodge(F, c)); F.kinds = kinds; let u, n = i, last = 0;
    for (let k = 0; k < 120 * 200; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); const b = F.step(c, 1 / 120, () => [MIX[n++ % MIX.length], 0]); if (b && F.jam.includes(b.car)) bad.push([spec.id, c.s | 0, b.car.dir, c.d]);
      if (F.jam.length && !last) { jams++; dirs.add(F.jam[0].dir); assert.equal(level, 'high'); } last = F.jam.length;
      if (last && k % 6 === 0) { const d = F.jam[0].dir; assert.ok(last <= 10); for (const [q, o] of F.jam.entries()) { assert.ok(o.dir === d && o.d * d < -2 && Math.abs(o.d) + o.spec.box[1] < 5.6); if (q) assert.ok(o.s - F.jam[q - 1].s > o.spec.box[0] + F.jam[q - 1].spec.box[0], 'ineinander'); } assert.ok(F.cars.every((o) => o.s < c.s + 25 || o.crashed), 'andere Fahrbahn nicht frei'); } }
    if (level === 'high') km += c.s / 1000;
  }
  console.log('Stau', jams, 'auf', km.toFixed(0), 'km', bad); assert.ok(dirs.size === 2 && jams / km > .1 && jams / km < .35); assert.ok(bad.length <= jams * .1, 'im Stau getroffen');
  for (const [spec] of kinds) for (const dir of [-1, 1]) { // mitten hinein
    const t = new Track(7), lane = dir < 0 ? 3 : -4, c = newCar(t, { ...spec }, false, lane), F = new Traffic(t, 'high', rng(7)), H = human(.1, true, () => lane); F.kinds = kinds; let u, stuck = 0, hits = 0; c.s = 6; for (let q = 0; q < 50; q++) { F.jam = []; F.block(c.s); if (F.jam[0].dir === dir) break; }
    for (let k = 0; k < 120 * 90 && F.jam.length; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); if (F.step(c, 1 / 120, null)) hits++; if (hits) stuck++; assert.ok(Number.isFinite(c.x + c.z + c.v) && Math.abs(c.d) < HALF_W); } assert.ok(hits > 0 && !F.jam.length && stuck < 120 * 40, `${spec.id} ${dir}: ${hits} ${stuck}`);
  }
});

test('Tag und Nacht: jeder Ort geht zu beiden Zeiten, die Sonne scheint bis vor die Stadt, nachts bleibt es dunkel', () => {
  for (const b of Object.keys(BIOMES)) for (let s = 1; s < 5; s++) for (const race of [false, true]) {
    const t = new Track(s, race, b + ':tag'); t.ensure(3000); assert.equal(t.day, true); if (race) assert.equal(t.sun(t.finish), 0); else { assert.equal(t.sun(2000), 1); t.goHome(1800); assert.equal(t.sun(t.home), 0); assert.equal(t.sun(1500), 1); }
    let p = 1; for (let m = 0; m < t.city; m += 5) { const q = t.sun(m); assert.ok(q <= p && p - q < .05); p = q; }
    const n = new Track(s, race, b + ':nacht'); n.ensure(3000); assert.equal(n.day, false); assert.equal(n.sun(700), 0); if (!race || b !== 'stadt') assert.equal(n.biome(700), b); }
  assert.ok(new Track(4, false, 'strand').day && !new Track(4, false, 'berg').day);
});
test('Meer: am Strand ist die Strasse eben, und auch danach liegt sie nie unter dem Wasser', () => {
  let hits = 0, low = 0; for (let s = 1; s < 60; s++) { const t = new Track(s, false, s % 2 ? ['strand:tag', 'berg:nacht'] : ['strand:nacht', 'berg:nacht']); t.ensure(7000); const N = t.nodes; assert.ok(N.length > 3400);
    for (let i = 0; i < 3400; i += 6) { if (t.biome(i * 2 + 1) !== 'strand') continue; const a = N[i], F = [Math.sin(a.a), -Math.cos(a.a)], L = [-Math.cos(a.a), -Math.sin(a.a)]; for (const b of N.slice(i, i + 420)) assert.ok(b.y <= a.y + 1e-9);
      for (let j = i; j < Math.min(N.length, i + 420); j += 2) { const x = N[j].x - a.x, z = N[j].z - a.z, f = x * F[0] + z * F[1], l = x * L[0] + z * L[1]; if (f >= -1 && f < 13 && l > 25 && l < 336) { hits++; assert.ok(N[j].y > a.y - 1.3, `Seed ${s}: Strasse bei ${j * 2} m unter dem Meer von ${i * 2} m, ${(N[j].y - a.y).toFixed(1)}`); } } }
    low = Math.min(low, N[3400].y); }
  assert.ok(low < -30, 'am Berg geht es bergab'); console.log('Meer geprüft', hits);
});

test('Am Strand regnet es nie: der Regen hört vorher auf, sonst bleibt das Wetter, wie es ist', () => {
  let wet = 0, sand = 0; for (let s = 1; s < 60; s++) { const t = new Track(s, false, 'zufall', true), sky = forecast(s, 'regen'), f = dryBeach(t, sky), g = dryBeach(t, forecast(s, 'zufall'));
    for (let m = 0; m < 6000; m += 20) { const near = [0, 100, 200, 320].some((d) => t.biome(m + d) === 'strand'); if (near) { sand++; assert.ok(!f(m) && !g(m)); } else if (![160].some((d) => t.biome(m + d) === 'strand')) { assert.ok(f(m)); wet++; } } }
  assert.ok(wet > 3000 && sand > 3000); const n = new Track(3, false, 'berg'); assert.ok(dryBeach(n, forecast(3, 'regen'))(500)); const b = new Track(3, false, 'strand', true); assert.ok(!dryBeach(b, forecast(3, 'regen'))(500));
});
test('Motor: schaltet sauber hoch und zurück, reagiert auf Gas, Steigung und Drift', () => {
  const dt = 1 / 60; for (const c of CARS) {
    const m = new Motor(c.id, c); assert.ok(ENGINES[c.id], c.id); let v = 0, ups = 0, downs = 0, last = -9, t = 0; const go = (secs, i, a) => { for (let k = 0; k < secs * 60; k++) { v = Math.max(0, v + a(v) * dt); t += dt; const ev = m.step(dt, { v, brake: false, drift: 0, beta: 0, ...i }); for (const e of ev) { if (e === 'up') ups++; if (e === 'down') downs++; if (e === 'up' || e === 'down') { assert.ok(t - last > .2, c.id + ' schaltet hektisch'); last = t; } } assert.ok(m.rpm >= 0 && m.rpm < 1.05 && m.load >= 0 && m.load <= 1.01 && m.boost >= 0 && m.boost <= 1); } };
    const gas = (v) => c.acc * (1 - (v / c.top) ** 2); go(14, {}, gas); assert.equal(ups, 4, c.id + ' Gänge'); assert.equal(m.gear, 5); assert.ok(m.rpm > .75); const flat = m.load; go(1, { slope: .12 }, () => 0); assert.ok(m.load > flat + .05, 'bergauf mehr Gas');
    ups = 0; const calm = m.rpm; go(1.2, { drift: 1, beta: .5 }, () => 0); assert.ok(m.rpm > calm, 'Räder drehen durch'); assert.ok(m.step(dt, { v, brake: false, drift: -1, beta: -.2 }).includes('kick')); go(3, { brake: true }, () => -c.top / 2.4); assert.ok(downs >= 3 && m.gear === 1 && m.load < .05, c.id + ' zurück'); assert.equal(ups, 0);
    m.step(dt, { v: 0, rev: 1 }); for (let i = 0; i < 20; i++) m.step(dt, { v: 0, rev: 1 }); assert.ok(m.rpm > .8); }
  assert.ok(GEARS.every((g, i) => !i || g > GEARS[i - 1]));
});
test('Reifen: quietschen mit dem Winkel, nass zischen sie, im Sand knirschen sie, in der Luft sind sie still', () => {
  const run = (o) => { const y = new Tyres(), ev = []; for (let i = 0; i < 60; i++) ev.push(...y.step(1 / 60, { v: 30, phi: 0, beta: 0, drift: 0, grip: 10, wet: 0, dust: 0, ...o })); y.ev = ev; return y; };
  const roll = run({}), a = run({ drift: 1, beta: .2 }), b = run({ drift: 1, beta: .45 }), wet = run({ drift: 1, beta: .45, wet: 1 }), sand = run({ drift: 1, beta: .45, dust: .85 }), air = run({ drift: 1, beta: .45, air: true });
  assert.ok(roll.cry < .01 && a.cry > .15 && b.cry > a.cry + .15); assert.ok(b.pitch < a.pitch); assert.ok(wet.cry < b.cry * .2 && wet.spray > .4 && b.spray === 0); assert.ok(sand.cry < b.cry * .2 && sand.grit > .4); assert.ok(air.cry < .01 && air.scrub < .01 && !air.ev.length); assert.deepEqual(b.ev, ['break']);
  const hard = new Tyres(); let phi = 0; for (let i = 0; i < 60; i++) hard.step(1 / 60, { v: 40, phi: (phi += .3 / 60), beta: 0, drift: 0, grip: 10, wet: 0, dust: 0 }); assert.ok(hard.cry > .15, 'am Limit in der Kurve quietscht es leise');
});
test('Klangschleifen: gleich laut, ohne Knackser an der Naht, jeder Motor klingt anders', () => {
  const sum = new Set(); for (const [id, E] of Object.entries(ENGINES)) for (const f of [.1, .45, .84]) { const x = loop(E, E.idle + (E.red - E.idle) * f, 24000); let p = 0, d = 0; for (let i = 0; i < x.length; i++) { p += x[i] ** 2; if (i) d = Math.max(d, Math.abs(x[i] - x[i - 1])); } assert.ok(x.length > 12000 && x.length < 40000); assert.ok(Math.abs(Math.sqrt(p / x.length) - .22) < .001); assert.ok(Math.abs(x[0] - x.at(-1)) <= d * 1.01, id); if (f === .45) sum.add(x[500].toFixed(4)); }
  assert.equal(sum.size, Object.keys(ENGINES).length); const q = squeal(24000); assert.ok(q.every(Number.isFinite) && Math.abs(q[0] - q.at(-1)) < .5);
});

test('Fotokamera: bleibt über dem Boden und vor Häusern und Felswand, zeigt immer auf das Auto, Zoom und Drehen haben Grenzen', () => {
  let n = 0, close = 0; for (let s = 1; s < 14; s++) for (const [place, day] of [['berg', false], ['stadt', false], ['bambus', false], ['vorort', true], ['strand', true], ['reis', true]]) {
    const t = new Track(s, false, place, day); t.ensure(1500); for (let i = 0; i < 60; i++) {
      const at = 200 + i * 15, d = -5 + (i * 7) % 10, p = t.at(at), car = { s: at, d, x: p.x + Math.cos(p.a) * d, z: p.z + Math.sin(p.a) * d, alt: 0 }, e = new Eye(i * .7, .1, i % 2 === 0, i % 5 ? 1 : 1.9); e.drag(i * 31 % 400, i * 53 % 500 - 250); e.zoom(.3 + i % 9 * .4);
      const v = e.view(car, t, p.a + (i % 7 - 3) * .2); assert.ok([v.x, v.y, v.z, v.fov, ...v.at].every(Number.isFinite)); assert.ok(v.fov >= 10 && v.fov <= 92 && v.r <= 19 * 1.9 + .01 && v.r >= 1.5);
      let q = null, b = 1e9; for (let m = Math.max(0, at - 45); m < at + 45; m += .5) { const w = t.at(m), k = Math.hypot(v.x - w.x, v.z - w.z); if (k < b) { b = k; q = w; } } const side = (v.x - q.x) * Math.cos(q.a) + (v.z - q.z) * Math.sin(q.a), [l, r] = SPACE[t.biome(at)] ?? NARROW;
      assert.ok(side > Math.min(l, d - 2.2, t.bay(at) ? -11 : 0) - .8 && side < Math.max(r, d + 2.2) + .8, place + ' ' + side.toFixed(1)); assert.ok(v.y > q.y + .1); n++; if (v.r < e.dist - .1) close++; } }
  assert.ok(n > 4000 && close > 300 && close < n * .8); const e = new Eye(0, .1, false); e.drag(0, 9999); assert.equal(e.tilt, 1.35); e.zoom(100); assert.equal(e.dist, 3); e.zoom(.001); assert.equal(e.dist, 19);
});

test('Eigene Orte: es kommen nur die gewählten zu ihrer Zeit, alle gleich oft, bei Tag und Nacht gemischt geht die Sonne sanft auf und unter', () => {
  const all = Object.keys(BIOMES).flatMap((b) => [code(b, true), code(b, false)]); assert.equal(all.length, 14); assert.deepEqual(chosen([]), ['berg:nacht']); assert.deepEqual(chosen(['stadt', 'quatsch', 'berg']), ['berg:nacht', 'stadt:nacht']); assert.deepEqual(chosen(['strand', 'strand:nacht']), ['strand:tag', 'strand:nacht']); assert.deepEqual(chosen(['stadt:tag'], ['stadt']), ['stadt:tag']);
  assert.deepEqual([timeOf(['strand:tag', 'berg:tag']), timeOf(['strand:nacht']), timeOf(['berg:tag', 'berg:nacht'])], [true, false, 'beide']); const r = rng(99);
  for (let set = 1; set < 220; set++) { const mine = set <= 14 ? [all[set - 1]] : set === 15 ? all : all.filter(() => r() < .15 + (set % 5) * .15); if (!mine.length) continue; const t = new Track(set, false, mine), at = (T, m) => T.biome(m) + (T.sun(m) > .5 ? ':tag' : ':nacht'), b = Array.from({ length: 34 }, (_, i) => at(t, i * ZONE + 300)), n = {}; for (const k of b) n[k] = (n[k] ?? 0) + 1;
    assert.deepEqual(Object.keys(n).sort(), [...mine].sort()); if (timeOf(mine) !== 'beide') assert.ok(Math.max(...Object.values(n)) - Math.min(...Object.values(n)) <= 1); 
    // Blöcke: gleiche Zeit bleibt mindestens drei Orte zusammen, beide Zeiten dauern ähnlich lange, bei mehreren Orten einer Zeit nie zweimal derselbe
    if (timeOf(mine) === 'beide') { const L = [], D = b.map((c) => c.endsWith(':tag')); for (const d of D) if (L.length && L[L.length - 1][0] === d) L[L.length - 1][1]++; else L.push([d, 1]); const full = L.slice(0, -1); assert.ok(full.length >= 1 && full.every(([, k]) => k >= 3), JSON.stringify(L)); for (let i = 1; i < full.length; i++) { const q = full[i][1] / full[i - 1][1]; assert.ok(q > .59 && q < 1.7, JSON.stringify(L)); } }
    for (let i = 1; i < 34; i++) if (b[i] === b[i - 1]) assert.equal(mine.filter((c) => c.split(':')[1] === b[i].split(':')[1]).length, 1);
    const race = new Track(set, true, mine), names = mine.map((c) => c.split(':')[0]), city = names.every((k) => k === 'stadt'); for (let m = 0; m < race.city; m += 60) assert.ok(names.includes(race.biome(m)) && (city || race.biome(m) !== 'stadt')); assert.equal(race.biome(race.finish), 'stadt'); assert.equal(race.sun(race.finish), 0);
    if (set % 6) continue; t.ensure(9000); const one = new Track(set, false, 'berg'); one.ensure(9000); for (let i = 0; i < 4500; i += 9) assert.ok(Math.abs(t.nodes[i].x - one.nodes[i].x) < 1e-9);
    if (set % 4) t.goHome(6000); let p = t.sun(0), y = t.nodes[1].y; for (let m = 2; m < 9000 && (!t.home || m < t.home); m += 2) { const q = t.sun(m), g = t.nodes[m / 2].y - t.nodes[m / 2 - 1].y; assert.ok(Math.abs(q - p) < .03, 'Sonne springt'); assert.ok(g <= 1e-9 && Math.abs(g - y) < .02, 'Knick'); if (t.biome(m) === 'strand') assert.ok(g > -.03, 'Meer schief ' + g); if (m > t.city) assert.equal(q, 0); p = q; y = g; } }
});

test('Perspektiven: jedes Auto hat einen Platz für Fahrer, Haube und Kamera hinten, im Drift dreht der Blick zur Fahrtrichtung', () => {
  assert.deepEqual(VIEWS, ['Chase', 'Fixed', 'Hood', 'Driver', 'Drone']);
  for (const { id, box } of CARS) { const S = SEATS[id]; assert.ok(S, id); const [x, y, z] = S.eye; const side = ['miata', 'kaefer', 'king', 'delo'].includes(id) ? -1 : 1; /* Lenkrad links wie im echten Auto oder im 3D-Modell */ assert.ok(x * side > .2 && x * side < S.w - .2, id + ' sitzt auf der falschen Seite'); assert.ok(y > S.cut[0] + .1 && y < S.roof[0], id + ' Augen zwischen Brett und Dach'); assert.ok(z > S.roof[1] && z < 1 && S.cut[1] < S.roof[1]);
    for (const port of [false, true]) for (const v of [1, 2, 3]) { const q = seat(v, id, 0, port), l = seat(v, id, .7, port), r = seat(v, id, -.7, port); assert.ok([...q.at, q.yaw, q.pitch, q.fov].every(Number.isFinite)); assert.ok(l.yaw <= q.yaw && r.yaw >= q.yaw && Math.abs(l.yaw) < .7); if (v === 1) { assert.ok(q.at[2] > box[0] && q.at[1] > 2.9, id + ' hinten oben'); if (!port) assert.ok(!l.yaw); } } }
  assert.ok(turnOf({ drift: 1, beta: .7, steer: 0 }) < -1 && turnOf({ drift: 0, beta: 0, steer: 1 }) > 1); // Gegenlenken im Drift
});

test('Fotokamera frei: zwei Finger schieben sie überall hin, nie unter den Boden oder neben die Welt, mit Schwung, und heim zum Auto', () => {
  let far = 0; for (let s = 1; s < 9; s++) for (const place of ['berg', 'sakura', 'bambus', 'stadt', 'vorort', 'strand', 'reis']) {
    const t = new Track(s, false, place); t.ensure(4000); const p = t.at(600), car = { s: 600, d: -2, x: p.x - Math.cos(p.a) * 2, z: p.z - Math.sin(p.a) * 2, alt: 0 }, e = new Eye(s, .4, s % 2 === 0), r = (k) => Math.sin(s * 12.9 + k * 78.2); let last = e.view(car, t, p.a);
    for (let i = 0; i < 500; i++) { const g = Math.floor(i / 50); if (i % 50 < 30) { e.shift(r(g) * 26, r(g + .5) * 26); if (g % 3 === 0) e.zoom(1 + r(g + .2) * .05); if (g % 4 === 1) e.drag(r(g + .7) * 12, r(g + .9) * 5); }
      e.roam(1 / 60, [0, 0, 0], i % 50 < 30, car, t, p.a, [0, 1e9]); const v = e.view(car, t, p.a), q = locate(t, v.x, v.z, e.s ?? 600), [lo, hi] = ROAM[place]; assert.ok([v.x, v.y, v.z, v.fov, ...v.at].every(Number.isFinite));
      assert.ok(q.d > lo - 2.6 && q.d < hi + 2.6, place + ' quer ' + q.d.toFixed(1)); assert.ok(v.y > q.q.y + ground(t, q.s, q.d) + .1, place + ' unter dem Boden'); assert.ok(e.o.every((x) => Math.abs(x) < 4000) && v.at[1] < q.q.y + CEIL + 40); last = v; }
    far = Math.max(far, e.moved); assert.ok(e.free); e.home(); assert.ok(!e.free); const b = e.view(car, t, p.a); assert.ok(Math.hypot(b.at[0] - car.x, b.at[2] - car.z) < 1e-9); }
  assert.ok(far > 40, 'kommt weit: ' + far); assert.ok(WILD[0] < 0);
  const t = new Track(3, false, 'reis'); t.ensure(3000); const p = t.at(500), car = { s: 500, d: 0, x: p.x, z: p.z, alt: 0 }, e = new Eye(Math.PI, .3, false); e.dist = 3; for (let i = 0; i < 40; i++) { e.zoom(1.05); e.roam(1 / 60, [0, 0, 0], true, car, t, p.a); } const a = locate(t, car.x + e.o[0], car.z + e.o[2], 500).s; assert.ok(a > 508, 'fliegt nach vorn ' + a); for (let i = 0; i < 60; i++) e.roam(1 / 60, [0, 0, 0], false, car, t, p.a); assert.ok(locate(t, car.x + e.o[0], car.z + e.o[2], 500).s > a + 1, 'Schwung');
});

test('Vorspann: das Auto driftet ohne Sprung ins Bild und steht am Schluss genau auf dem Platz in der Garage', () => {
  assert.ok(NAME < STOP && STOP < OUT && OUT < END && END < 6); const a = slide(0); assert.equal(a.back, FAR); let p = a, far = 0;
  for (let t = 1 / 60; t < END; t += 1 / 60) { const q = slide(t); assert.ok(q.back <= p.back + 1e-9 && p.back - q.back < 1.2 && Math.abs(q.beta - p.beta) < .11 && Math.abs(q.side - p.side) < .1, 'Sprung bei ' + t.toFixed(2)); assert.ok(Math.abs((p.back - q.back) * 60 - (p.v + q.v) / 2) < 1.5); assert.ok(q.side - 2.4 < 1.5 && q.side >= 0); far = Math.max(far, q.beta); p = q; }
  assert.ok(far > 1 && far < 1.2, 'richtig quer'); const z = slide(OUT); assert.deepEqual([z.back, z.v, z.brake], [0, 0, false]); assert.ok(Math.abs(z.side) + Math.abs(z.beta) < 1e-9);
  for (const port of [false, true]) for (let t = 0; t <= END; t += .05) { const l = lens(t, port); assert.ok(l.h > .25 && l.h < .5, 'am Boden'); assert.ok(l.f > 4 && l.fov < 75 && l.follow >= 0 && l.follow <= 1); } assert.equal(blend(OUT), 0); assert.equal(blend(END), 1);
});

test('Motorbrand: jedes Auto hat seinen Motorraum, vorne vor der Scheibe, beim DeLorean hinten, beim Kei Truck unter der Ladefläche', () => {
  for (const { id, box } of CARS) { const b = BAYS[id]; assert.ok(b, id); assert.ok(b.z0 < b.z1 && b.z0 > -box[0] - .2 && b.z1 < box[0] && b.w < box[1], id); for (let i = 0; i < 200; i++) { const [x, y, z] = inBay(b); assert.ok(Math.abs(x) < box[1] + .1 && y > .4 && y < 2 && z >= b.z0 - .04 && z <= b.z1, id); }
    if (id === 'delo' || id === 'kaefer') assert.ok(b.z0 > 1); else if (id === 'kei') assert.ok(b.under && b.z0 > SEATS[id].eye[2] && b.z1 < 1); else assert.ok(b.z1 <= SEATS[id].cut[1] + .2, id + ' brennt vor der Scheibe'); }
});

test('Haarnadeln: eng wie in Akina, nur am Berg, im Kirschwald und im Bambus, die Strasse kreuzt sich nie und das Gelände hat Platz', () => curly(() => {
  let km = 0, n = 0, five = 0; for (let s = 0; s < 40; s++) for (const place of ['berg', 'sakura', 'zufall']) for (const race of [false, true]) {
    const t = new Track(s, race, place); t.ensure(8000); const N = t.nodes, P = t.corners.filter((c) => c.pin); km += (race ? 2.4 : 8) * (place === 'zufall' ? 0 : 1); if (place !== 'zufall') n += P.length;
    for (const q of N) assert.ok(Math.abs(q.a) < 1.45 && Math.abs(q.k) < 1 / 13.5, 'zu eng ' + 1 / q.k);
    for (const c of P) { assert.ok(c.s > 700 && c.radius > 13.5 && c.radius < 40 && c.turn > .45, JSON.stringify(c)); assert.ok(['berg', 'sakura', 'bambus'].includes(t.biome(c.s)) && ['berg', 'sakura', 'bambus'].includes(t.biome(c.end))); assert.ok(c.end < (t.city ?? Infinity)); assert.equal(t.scene(Math.floor((c.s + 20) / 60)), null, 'Haus in der Haarnadel'); }
    for (let i = 4; i < P.length; i++) if (P[i].s - P[i - 4].s < 420) five++;
    for (let i = 0; i < N.length; i += 3) for (let j = i + 24; j < Math.min(N.length, i + 160); j += 3) assert.ok(Math.hypot(N[i].x - N[j].x, N[i].z - N[j].z) > 24, `zwei Strassen zu nah bei ${i * 2}`);
    let p = t.profile(2), y = N[1].y; for (let m = 4; m < Math.min(3000, t.city ?? 3000); m += 2) { const g = N[m / 2].y - N[m / 2 - 1].y; assert.ok(g <= 1e-9 && Math.abs(g - y) < .02, 'Knick'); y = g; for (const k of [-1, 1]) assert.ok(t.room(m / 2, k).d > 13, 'kein Platz'); const q = t.profile(m); for (const e of ['w', 'r1', 'l1']) assert.ok(Math.abs(q[e] - p[e]) < 2.6, `Stufe ${e} bei ${m}: ${p[e]} ${q[e]}`); p = q; }
  } console.log('Haarnadeln je km', (n / km).toFixed(2), 'Fünferketten', five); assert.ok(n / km > .8 && n / km < 3 && five > 5); // bunt gemischt: enge und weite, spitze und halbe, dicht und weit auseinander
  { const all = []; for (let s = 0; s < 30; s++) { const t = new Track(s, false, 'berg'); t.ensure(6000); all.push(...t.corners.filter((c) => c.pin)); } const spread = (f) => { const v = all.map(f).sort((a, b) => a - b), at = (q) => v[Math.floor(q * (v.length - 1))]; return [at(.1), at(.5), at(.9)]; }, R = spread((c) => c.radius), W = spread((c) => c.turn); console.log('Radius', R.map((v) => v.toFixed(0)), 'Winkel', W.map((v) => (v * 57.3).toFixed(0))); assert.ok(R[2] / R[0] > 1.6 && W[2] / W[0] > 1.7, 'zu ähnlich'); }
}));
test('Haarnadeln: jedes Auto kommt gebremst durch, trocken und nass, ohne hängen zu bleiben', () => curly(() => {
  for (const spec of CARS) for (const wet of [false, true]) for (const fixed of [false, true]) { let hits = 0, pins = 0, m = 0, slow = 99, harm = 0; for (const seed of [1, 2, 3]) { const t = new Track(seed, false, 'berg'), c = newCar(t, { ...spec }, wet, 0), H = human(.1, true); c.fixed = fixed; let u; for (let i = 0; i < 120 * 90; i++) { t.ensure(c.s + 500); if (i % 2 === 0) u = H(c); step(c, u, 1 / 120); if (c.hit > 5) hits++; if (i > 1200) slow = Math.min(slow, c.v); } m += c.s; harm = Math.max(harm, c.harm); pins += t.corners.filter((q) => q.pin && q.end < c.s).length; }
    console.log(spec.id, wet ? 'nass' : 'trocken', fixed ? 'classic' : 'neu', 'Haarnadeln', pins, 'harte Aufpralle', hits, 'langsamstes', (slow * 3.6).toFixed(0), 'km/h, Schaden', harm.toFixed(2), 'Schnitt', (m / 270 * 3.6).toFixed(0)); assert.ok(pins > 3, 'keine Haarnadel'); assert.ok(hits <= pins * .5 + 1, `${spec.id} ${wet} ${fixed}: ${hits} Aufpralle in ${pins} Haarnadeln`); assert.ok(slow > 4, spec.id + ' bleibt hängen ' + slow); }
}));

test('Haarnadeln: Rennen bleiben knapp, der Verkehr hält die Spur, die Fotokamera bleibt über dem Boden, nach dem Zeitsprung keine im Reisfeld', () => curly(() => {
  let wins = 0, n = 0, wide = 0; for (const [i, me] of CARS.entries()) for (const k of [1, 4, 7]) { const own = CARS[(i + k) % CARS.length], r = duel(me, own, 40 + n, n % 3 === 0), id = me.id + ' gegen ' + own.id; n++; if (r.won) wins++; wide = Math.max(wide, Math.abs(r.me - r.foe)); assert.ok(r.me && r.foe && Math.abs(r.me - r.foe) < 9 && r.worst < .05, id + ' ' + JSON.stringify([r.me, r.foe, r.worst])); }
  console.log('Siege', wins, 'von', n, 'grösster Abstand', wide.toFixed(1)); assert.ok(wins > n * .25 && wins < n * .85);
  const rnd = rng(3); let met = 0, bad = 0; for (const [i, spec] of CARS.entries()) { const t = new Track(i + 1, false, 'berg'), c = newCar(t, { ...spec }, false, -2.4), F = new Traffic(t, 'high', rnd), H = human(.1, true, dodge(F, c)), seen = new Set(); let u, w = i; for (let k = 0; k < 120 * 70; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); if (F.step(c, 1 / 120, () => [MIX[w++ % MIX.length], 0])) bad++; for (const o of F.cars) { seen.add(o); if (!o.crashed && k % 4 === 0) assert.ok(Math.abs(o.d) + o.spec.box[1] < 5.8, 'streift die Mauer ' + o.d); } } met += seen.size; } console.log('Verkehr', bad, 'von', met); assert.ok(bad <= met * .05);
  let looked = 0; for (let s = 1; s < 7; s++) { const t = new Track(s, false, 'berg'); t.ensure(5000); for (const co of t.corners.filter((q) => q.pin).slice(0, 3)) { const m = (co.s + co.end) / 2, p = t.at(m), car = { s: m, d: 0, x: p.x, z: p.z, alt: 0 }, e = new Eye(s, .3, false), r = (k) => Math.sin(s * 7.7 + k * 31.3); for (let i = 0; i < 300; i++) { if (i % 50 < 30) e.shift(r(i / 50 | 0) * 26, r((i / 50 | 0) + .5) * 26); e.roam(1 / 60, [0, 0, 0], i % 50 < 30, car, t, p.a, [0, 1e9]); const v = e.view(car, t, p.a), q = locate(t, v.x, v.z, e.s ?? m); assert.ok([v.x, v.y, v.z, ...v.at].every(Number.isFinite)); assert.ok(v.y > q.q.y + ground(t, q.s, q.d) - .3, 'Kamera unter dem Boden ' + [v.y - q.q.y, ground(t, q.s, q.d), q.d]); looked++; } } } assert.ok(looked > 2000);
  for (let s = 0; s < 20; s++) { const t = new Track(s, false, 'berg'); t.ensure(5000); const at = 1500, x = t.at(at + 60).x; t.shift(() => 'reis', at - 400, true, true, at + 90); assert.ok(t.corners.every((c) => !c.pin || c.s <= at + 90)); assert.ok(Math.abs(t.at(at + 60).x - x) < 1e-9, 'Strasse springt'); t.ensure(5000); for (let i = 1; i < t.nodes.length; i++) assert.ok(Math.abs(t.nodes[i].a - t.nodes[i - 1].a) < .16 && t.nodes[i].y <= t.nodes[i - 1].y + 1e-9, 'Knick'); }
}));

test('Akina: echte Strecke mit den vier Haarnadeln am Stück, nie zu eng, beide kommen ins Ziel', () => {
  const T = new Akina(5), pins = T.corners.filter((c) => c.pin); assert.equal(T.city, undefined); assert.equal(T.finish, 8622, 'das Ziel bleibt, wo es war'); assert.ok(T.pass > 8700 && T.length >= T.finish + 800); assert.equal(T.scene(T.goal), 'ziel'); { const l = T.corners.filter((c) => c.s < T.finish).at(-1); assert.ok(l.end < T.finish - 60 && l.end > T.finish - 600, 'letzte Kurve vor dem Ziel ' + l.end); for (const g of T.guests) assert.ok(-g.d - 2.2 > HALF_W + T.bay(g.s) + .2, 'Zuschauer im Weg'); for (let s = T.pass; s < T.length; s += 60) assert.equal(T.biome(s), 'berg'); } assert.ok(pins.length >= 10, 'Haarnadeln ' + pins.length);
  let four = 0; for (let i = 0; i + 3 < pins.length; i++) { const l = pins.slice(i, i + 4); if (l[3].end - l[0].s < 520 && l.every((c, k) => !k || c.dir === -l[k - 1].dir)) four++; } assert.ok(four, "vier Haarnadeln hintereinander"); assert.ok(T.nodes[0].y - T.at(T.finish).y > 430, 'bergab'); { const n = T.nodes[0], z = T.at(T.finish); assert.ok(Math.abs(z.x - n.x - 2296) < 12 && Math.abs(n.z - z.z - 2207) < 12, 'nicht wie die echte Strasse: Ikaho liegt nordöstlich vom See ' + [z.x - n.x, n.z - z.z]); } const low = []; T.hill((...q) => low.push(...q)); for (const n of T.nodes) assert.ok(T.under(n.x, n.z) < n.y - 1, 'der Berg ragt in die Strasse'); assert.ok(low.length > 8000 && low.every((v) => v.every(Number.isFinite)));
  for (let i = 1; i < T.nodes.length; i++) { const a = T.nodes[i - 1], b = T.nodes[i]; assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 2) < .15, 'Schritt bei ' + i); assert.ok(Math.abs(b.y - a.y) < .3 && Math.abs(b.a - a.a) < .2, 'Knick bei ' + i); for (const g of [-1, 1]) assert.ok(T.room(i, g).d > 9.5, 'zu eng bei ' + i); }
  const me = newCar(T, CARS[0], false, -LANE), foe = newCar(T, rivalSpec(CARS[1], CARS[0]), false, LANE), D = new Duel(me, foe), H = human(); let u, k = 0; for (; k < 120 * 420 && !(D.tMe && D.tFoe); k++) { if (k % 2 === 0) u = H(me); if (!D.tMe) step(me, u, 1 / 120); D.step(1 / 120); }
  console.log('Akina', D.tMe.toFixed(0), D.tFoe.toFixed(0)); assert.ok(D.tMe > 120 && D.tFoe > 120, 'nicht angekommen'); assert.equal(new Akina(5, true).day, true);
});

test('Häuser aus 3D-Dateien: Stadt und Vorstadt lückenlos bebaut, nichts ragt auf die Strasse, wenige Dreiecke', () => curly(() => {
  const buf = () => ({ p: [], u: [], c: [], i: [], quad(a, b, c, d) { const n = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); } }), pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d], no = () => {}, uv = () => [0, 0, 1, 0, 1, 1, 0, 1];
  let most = 0, low = 1e9; for (const place of ['stadt:nacht', 'vorort:tag']) for (let seed = 1; seed < 7; seed++) {
    const T = new Track(seed, false, place); T.ensure(2600);
    for (let k = 2; k < 36; k++) { const i0 = k * 30, haus = buf(), solid = buf(), town = buf(), r = rng(k * 7919 + 13); if (place[0] === 's') buildCity(T, i0, 30, { pt, road: buf(), solid, city: buf(), haus }); else buildSuburb({ T, r, i0, n: 30, W: HALF_W, board: no, any: () => i0 + ((r() * 30) | 0), tint: () => [1, 1, 1], cell: uv, pic: uv, tube: no, beam: no, spr: buf(), flora: buf(), solid, town, haus, pt, first: k % 10 === 0, mid: false, scene: null });
      most = Math.max(most, haus.i.length / 3); low = Math.min(low, haus.i.length / 3); assert.ok(haus.p.every(Number.isFinite)); assert.equal(haus.p.length, haus.c.length); assert.equal(haus.p.length / 3 * 2, haus.u.length);
      for (let v = 0; v < haus.p.length; v += 3) { const [x, y, z] = haus.p.slice(v, v + 3); let b = null, best = 1e9; for (let i = i0 - 12; i < i0 + 42; i++) { const q = T.node(i), e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < best) { best = e; b = q; } } if (y - b.y < 2.7) assert.ok(Math.sqrt(best) > HALF_W + .55, place + ' ' + seed + ' Abschnitt ' + k + ': ' + Math.sqrt(best).toFixed(2)); } } }
  console.log('Häuser je 60 m: Dreiecke', low, 'bis', most); assert.ok(low > 200 && most < 5200); assert.ok(size('binbows').w > 15 && WALK > PATH);
}));
test('Tankstelle aus der 3D-Datei: nichts steht auf der Strasse oder dort, wo das Auto hält', () => {
  const buf = () => ({ p: [], u: [], c: [], i: [], quad(a, b, c, d) { this.p.push(...a, ...b, ...c, ...d); } }), pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d], no = () => {}, uv = () => [0, 0, 1, 0, 1, 1, 0, 1]; let seen = 0, near = 99;
  for (let seed = 1; seed < 40; seed++) { const T = new Track(seed, false, 'vorort'); let k = 2; while (T.scene(k) !== 'tank') k++; T.ensure(k * 60 + 300); const i0 = k * 30, zapf = buf(), r = rng(seed);
    buildSuburb({ T, r, i0, n: 30, W: HALF_W, board: no, any: () => i0 + ((r() * 30) | 0), tint: () => [1, 1, 1], cell: uv, pic: uv, tube: no, beam: no, spr: buf(), flora: buf(), solid: buf(), town: buf(), haus: buf(), zapf, pt, first: false, mid: false, scene: 'tank' });
    assert.ok(zapf.p.length > 1000 && zapf.p.every(Number.isFinite)); seen++;
    for (let v = 0; v < zapf.p.length; v += 3) { const [x, y, z] = zapf.p.slice(v, v + 3); let b = null, best = 1e9; for (let i = i0 - 6; i < i0 + 36; i++) { const q = T.node(i), e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < best) { best = e; b = q; } } const h = y - b.y; if (h > .12 && h < 2.7) near = Math.min(near, Math.sqrt(best)); } }
  console.log('Tankstellen', seen, 'nächstes Teil', near.toFixed(1), 'm neben der Mitte'); assert.ok(near > HALF_W + 6.4 + 1.1, 'zu nah am Halteplatz: ' + near);
});
test('Tankstelle in der Stadt: linke Häuserzeile macht Platz, rechts bleibt sie stehen', () => {
  const buf = () => ({ p: [], u: [], c: [], i: [], quad(a, b, c, d) { this.p.push(...a, ...b, ...c, ...d); } }), pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d], T = new Track(13, false, 'stadt:nacht'); let k = 2; while (T.scene(k) !== 'tank') k++; T.ensure(k * 60 + 300);
  const side = (tank) => { const B = { road: buf(), solid: buf(), city: buf(), haus: buf(), zapf: buf() }; buildCity(T, k * 30, 30, { pt, ...B, tube: () => {} }, false, tank); let l = 0, r = 0, low = 0; for (const n of ['city', 'haus']) for (let v = 0; v < B[n].p.length; v += 3) { const [x, , z] = B[n].p.slice(v, v + 3); let b = null, best = 1e9; for (let i = k * 30; i <= k * 30 + 30; i++) { const q = T.node(i), e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < best) { best = e; b = q; } } const d = (x - b.x) * Math.cos(b.a) + (z - b.z) * Math.sin(b.a); if (d < 0) { l++; if (d > -33) low++; } else r++; } return { l, r, low, zapf: B.zapf.p.length }; }, a = side(true), b = side(false);
  assert.ok(a.zapf > 1000 && b.zapf === 0); assert.equal(a.low, 0, 'Haus auf der Tankstelle'); assert.ok(b.low > 100 && a.r > 100 && a.l > 0);
});
test('Strand in Realistic: Palmen, Gras, Schirme und Häuser lassen die Strasse frei, Wedel bleiben über den Autos', () => {
  const buf = () => ({ p: [], u: [], c: [], i: [], quad(a, b, c, d) { this.p.push(...a, ...b, ...c, ...d); } }), pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d]; let most = 0;
  for (let seed = 1; seed < 9; seed++) { const T = new Track(seed, false, 'strand:tag'); T.ensure(1500); for (let k = 2; k < 14; k++) { const i0 = k * 30, B = { palm: buf(), haus: buf(), stein: buf(), wild: buf() }, W = HALF_W;
    const board = (i, d, h, w, ht, uv, tw, col, M) => { assert.ok(Math.abs(d) - w / 2 > W + .1, 'Gras ragt auf die Strasse: ' + d + ' ' + w); const n = T.node(i); M.quad(pt(n, d - w / 2, h), pt(n, d + w / 2, h), pt(n, d + w / 2, h + ht), pt(n, d - w / 2, h + ht)); }, tube = (i, d, h0, h1, R, c, R1, N, off, M) => { const n = T.node(i); M.quad(pt(n, d, h0), pt(n, d + R, h0), pt(n, d + R, h1), pt(n, d, h1)); }, beam = (i, d0, d1, h0, h1, H, t, c, off, M) => { const n = T.node(i); M.quad(pt(n, d0, h0), pt(n, d1, h1), pt(n, d1, h1 + H), pt(n, d0, h0 + H)); };
    buildKueste({ T, i0, n: 30, W, gy: () => 0, board, tube, beam, pt, ...B }); most = Math.max(most, B.palm.p.length / 12 * 2);
    for (const m in B) { assert.ok(B[m].p.length > 100 && B[m].p.every(Number.isFinite), m); for (let v = 0; v < B[m].p.length; v += 3) { const [x, y, z] = B[m].p.slice(v, v + 3); let b = null, best = 1e9; for (let i = i0 - 2; i < i0 + 33; i++) { const q = T.node(i), e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < best) { best = e; b = q; } } if (y - b.y < 2.6 && y - b.y > .05) assert.ok(Math.sqrt(best) > W + .05, m + ' auf der Strasse ' + Math.sqrt(best).toFixed(2)); } } } }
  console.log('Palmen je 60 m: höchstens', most, 'Dreiecke'); assert.ok(most < 16000);
});
test('Fahrhilfe: ein gewöhnlicher Mensch kommt mit jedem Auto durch Berg und Haarnadeln, ohne Hilfe nicht', () => {
  const H = 1 / 120; for (const fixed of [false, true]) for (const spec of CARS) for (const wet of [false, true]) { let hits = 0, km = 0, drift = 0; for (let s = 1; s < 3; s++) { const T = new Track(s * 17, false, 'berg:nacht'), c = newCar(T, spec, wet, 0), M = mensch(s); c.assist = HELP[2]; c.fixed = fixed; for (let i = 0; i < 120 * 60; i++) { T.ensure(c.s + 900); step(c, M(c, H), H); hits += !!c.hit; drift += c.drift ? H : 0; assert.ok(Number.isFinite(c.x)); } km += c.s / 1000; assert.ok(c.harm < .1, spec.id + ' Schaden ' + c.harm); }
    assert.ok(hits <= km, `${spec.id} ${fixed} ${wet}: ${hits} Aufpralle auf ${km.toFixed(1)} km`); assert.ok(km > 2.6, spec.id + ' zu langsam ' + km); assert.ok(drift > 20, spec.id + ' driftet kaum'); }
  const T = new Track(17, false, 'berg:nacht'), c = newCar(T, CARS[0], false, 0), M = mensch(1); let n = 0; for (let i = 0; i < 120 * 60; i++) { T.ensure(c.s + 900); step(c, M(c, H), H); n += !!c.hit; } assert.ok(n > 5, 'Vergleich ohne Hilfe');
});
test('Bremse mit Gefühl: halber Druck bremst halb so stark, und leicht gebremst dreht das Auto enger ein, im Griff und im Drift', () => {
  const H = 1 / 120, fahr = (druck, drift, fixed) => { const T = new Track(3, false, 'stadt:nacht'), c = newCar(T, CARS[0], false, 0), v0 = c.v = 30; c.fixed = fixed; let turn = 0; for (let i = 0; i < 60; i++) { const p = c.phi; step(c, { steer: .8, drift, brake: druck }, H); turn += c.phi - p; } return { weg: v0 - c.v, turn }; };
  for (const fixed of [false, true]) for (const drift of [false, true]) { const [a, l, m, v] = [0, .35, .5, 1].map((d) => fahr(d, drift, fixed)); assert.ok(l.weg > a.weg + 1.5 && m.weg > l.weg + 1 && v.weg > m.weg * 1.6, 'Stärke ' + [a, l, m, v].map((q) => q.weg.toFixed(1))); assert.ok(l.turn > a.turn * 1.12, 'dreht nicht enger ein ' + [a.turn, l.turn]); }
  const T = new Track(3, false, 'stadt:nacht'), c = newCar(T, CARS[0], false, 0); c.v = 30; for (let i = 0; i < 60; i++) step(c, { steer: 0, drift: false, brake: true }, H); assert.ok(c.v < 20, 'ja/nein geht weiterhin');
});
test('Mittlere Fahrhilfe: nur Drift halten oder nichts tun endet in der Wand, wer lenkt, kommt gut durch', () => {
  const H = 1 / 120, m = (fixed, wer) => { let hits = 0, weg = 0; for (const spec of CARS) for (let s = 1; s < 5; s++) { const T = new Track(s * 17, false, 'berg:nacht'), c = newCar(T, spec, false, 0), M = wer(s); c.assist = HELP[1]; c.fixed = fixed; for (let i = 0; i < 120 * 60; i++) { T.ensure(c.s + 900); step(c, M(c, H), H); hits += !!c.hit; c.harm = 0; } weg += c.s; } return weg / Math.max(1, hits); };
  for (const fixed of [false, true]) { const halten = m(fixed, () => (c) => ({ steer: c.drift || c.v < 13 ? 0 : .6 * (Math.sign(c.k) || 1), drift: true, brake: false })), nichts = m(fixed, () => () => ({ steer: 0, drift: false, brake: false })), lenken = m(fixed, mensch); console.log('Light, Meter bis zum Aufprall: Drift halten', halten.toFixed(0), 'nichts', nichts.toFixed(0), 'lenken', lenken.toFixed(0)); assert.ok(halten < 350 && nichts < 250 && lenken > 2000); }
});
test('Akina mit Fahrhilfe: ein Mensch gewinnt oft, aber nicht immer, und es bleibt knapp. Wer nichts tut, verliert', () => {
  const H = 1 / 120, lauf = (id, s, M) => { const spec = CARS[id], T = new Akina(s), me = newCar(T, spec, false, -LANE), foe = newCar(T, rivalSpec(CARS[(id + s) % CARS.length], spec, 1), false, LANE), D = new Duel(me, foe, 1); me.assist = 1; let i = 0; for (; i < 120 * 400 && !D.tMe; i++) { step(me, M(me, H), H); D.step(H); } assert.ok(D.tMe, spec.id + ' kommt nicht an'); return [D.won, me.s - foe.s]; };
  let won = 0, lazy = 0; const n = 6; for (let i = 0; i < n; i++) { const [w, gap] = lauf(i, i + 1, mensch(i + 40)); won += w; assert.ok(gap < 260, 'zu einfach ' + gap); if (i < 3) lazy += lauf(i, i + 1, () => ({ steer: 0, drift: false, brake: false }))[0]; }
  console.log('Akina: Mensch gewinnt', won, 'von', n, ', ohne Lenken', lazy, 'von 3'); assert.ok(won >= n / 2 && lazy <= 1);
});

test('Verfolgungsjagd: wer trödelt wird gefasst, wer gut fährt hängt die Streife ab, Raser lassen sich stellen, Sperren lassen eine Fahrbahn frei', () => {
  const lahm = (id) => { const T = new Track(5, false), a = newCar(T, { ...CARS[carAt(id)] }, false, -2.4, 56), C = new Chase(a), b = newCar(T, chaseSpec(CARS[carAt('streife')], a.spec, 1, false), false, 1.4, 6); C.enter(b); let t = 0; for (; t < 40 && !C.news.length; t += 1 / 120) { T.ensure(a.s + 900); step(a, { steer: Math.max(-1, Math.min(1, (T.at(a.s + 6).a - a.phi) * 3)), brake: a.v > 6 }, 1 / 120); C.step(1 / 120); assert.ok(C.gap < 14, 'Streife fährt davon: ' + C.gap); } assert.equal(C.news[0], 'busted'); return t; };
  for (const id of ['hachi', 'king', 'kei']) assert.ok(lahm(id) < 25, id);
  for (const [id, seed] of [['hachi', 31], ['kei', 62], ['oni', 93]]) { const r = chase(CARS[carAt(id)], seed, { bis: 160 }); assert.ok(r.count >= 1 && r.end !== 'kaputt', id + ' ' + JSON.stringify(r)); assert.ok(r.near / r.t > .1, 'die Streife ist nie nah: ' + id); }
  for (const seed of [31, 62]) { const r = chase(CARS[carAt('streife')], seed, { hunt: true, bis: 90 }); assert.ok(r.count >= 1, 'kein Raser gestellt'); }
  const T = new Track(9, false); T.ensure(3000); const F = new Traffic(T, 'off'), a = newCar(T, { ...CARS[0] }, false, -2.4, 400); a.v = 30; F.polizei = { at: 0, spec: CARS[carAt('streife')], kind: 0 }; F.step(a, 1 / 120, () => [CARS[3], 3]); assert.equal(F.jam.length, 2); const g = -F.jam[0].dir; for (const c of F.jam) { assert.ok(c.d * g > 0, 'Sperre auf zwei Fahrbahnen'); assert.ok(Math.abs(c.d) - c.spec.box[0] > .2, 'ragt über die Mitte'); }
});
