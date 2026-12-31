// Verfolgungsjagd, in zwei Rollen. Flucht: die Streife jagt den Spieler. Jagd (hunt): der Spieler sitzt im Streifenwagen und verfolgt Raser.
// meter 0..1: bei der Flucht wie nah die Festnahme ist, bei der Jagd wie weit der Raser gestellt ist. heat: Stufe, steigt mit jedem Wagen
import { step, OVER } from './physics.js';
import { rivalDriver, bump, hold, roll } from './race.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const LOST = 150, AWAY = 330, NEAR = 13, CRAWL = 9; // abgehängt ab so vielen Metern, entwischt ab, «dran» bis, langsam unter (m/s)

// Werte des anderen Wagens: nah an der Klasse des Spielers, je Stufe etwas stärker
export function chaseSpec(own, me, heat, hunt) {
  const s = { ...own, calm: me.calm, line: undefined, brake: Math.max(me.brake ?? 17, own.brake ?? 17) }, form = hunt ? .90 + .012 * Math.min(heat, 6) : .932 + .016 * Math.min(heat, 8);
  for (const k of ['top', 'acc', 'grip', 'slide', 'wet']) s[k] = lerp(me[k], own[k], .2) * (k === 'wet' ? 1 : form);
  s.base = { top: s.top, acc: s.acc, slide: s.slide, brake: s.brake }; return s;
}
// Der Streifenpolizist: holt auf, setzt sich daneben und drängt ab, vor dem Spieler bremst er ihn aus. Mit der Zeit lässt er nach
export function copPlan(C) {
  let t = 0;
  return (c, me, v, want, dt) => {
    t += dt; const gap = c.s - me.s, matt = clamp((C.age - 19 - 5 * C.heat) * .0062, 0, .3), hin = gap < 0 ? clamp(1 - gap * .0032, 1, 1.062 + .018 * Math.min(C.heat, 8)) : clamp(1 - gap * .022, .62, 1);
    if (gap > -15 && gap < 1.5) { const seite = c.d > me.d ? 1 : -1, stoss = t % 3.4 < 1.15; want = stoss ? me.d : me.d + seite * 2.7; if (Math.abs(want) > 3.7) want = me.d - seite * 2.7; } else if (gap >= 1.5 && gap < 26) want = me.d; // davor: Weg versperren
    // Tempo an den Spieler anpassen: nie an ihm vorbei davonfahren. Steht er, hält die Streife knapp davor
    const vmax = gap > 5 ? Math.max(0, me.v - (gap - 5) * .5) : gap > -22 ? me.v + 3.2 + Math.max(0, -gap - 5) * .55 : 99;
    return { pace: hin - matt, want, rate: 4.4, vmax };
  };
}
// Der Raser: fährt davon, lässt sich aber einholen. Ist man dran, schlägt er Haken
export function runnerPlan(C) {
  let t = 0; return (c, me, v, want, dt) => { t += dt; const gap = c.s - me.s, pace = clamp(1.005 + .008 * C.heat - Math.max(0, gap - 12) * .0062, .70 + .02 * Math.min(C.heat, 5), 1.05); if (gap < 16 && gap > -4) want = Math.sin(t * 1.7) * 3.1; return { pace: gap < 0 ? 1.1 : pace, want, rate: 4 }; };
}

export class Chase {
  constructor(me, hunt = false) { this.me = me; this.hunt = hunt; this.heat = 1; this.count = 0; this.meter = 0; this.foe = null; this.wait = 0; this.age = 0; this.far = 0; this.t = 0; this.bump = 0; this.news = []; }
  enter(foe) { this.foe = foe; this.age = this.far = 0; this.bot = rivalDriver(0, (this.hunt ? runnerPlan : copPlan)(this)); }
  get gap() { return this.foe ? this.foe.s - this.me.s : 0; } // vorn positiv
  // Der Wagen ist weg: abgehängt oder festgenommen. Nach einer Pause kommt der nächste, eine Stufe stärker
  next(e, wait) { this.foe = null; this.count++; this.heat++; this.meter = 0; this.wait = wait; this.news.push(e); }
  // Ein Schritt nach dem des Spielers. flow: Verkehr und Sperren
  step(dt, flow = null) {
    this.t += dt; const { me, foe, hunt } = this, nah = hunt ? 18 : NEAR; if (!foe) { this.wait -= dt; return; }
    this.age += dt; const dinge = flow ? [...flow.cars, ...flow.jam] : []; step(foe, this.bot(foe, me, dt, dinge), dt);
    let stoss = 0; for (let i = 0; i < 3; i++) { const k = bump(me, foe); if (k === null) break; hold(me); hold(foe); stoss = Math.max(stoss, k); } this.bump = Math.max(this.bump, stoss);
    for (const o of dinge) { const k = bump(foe, o, .3, .5); if (k === null) continue; hold(foe); flow.pushed(o); if (k > 1 && !o.crashed) { o.crashed = dt; o.skew = (o.skew ?? 0) + clamp((foe.d - o.d) * .16, -.4, .4); } } // auch er kann in den Verkehr krachen
    const gap = this.gap, weit = Math.abs(gap), dran = weit < nah && Math.abs((me.alt || 0) - (foe.alt || 0)) < OVER;
    if (hunt) { this.meter += dran ? dt * .17 * (1 - .4 * weit / nah) + Math.min(stoss, 5) * .022 : -dt * (weit > 60 ? .05 : .015); }
    else this.meter += dran ? dt * (me.v < CRAWL ? .34 : .018 + .004 * Math.min(this.heat, 6)) + Math.min(stoss, 5) * .006 : -dt * (weit > 30 ? .11 : .045);
    this.meter = clamp(this.meter, 0, 1); this.far = (hunt ? gap > AWAY : gap < -LOST) ? this.far + dt : 0;
    if (this.meter >= 1) { if (hunt) this.next('got', 6); else this.news.push('busted'); } else if (this.far > (hunt ? 3 : 1.5)) { if (hunt) this.news.push('away'); else this.next('lost', 8); }
  }
  // Festnahme: beide rollen aus, die Streife hält schräg davor
  halt(dt) { const { me, foe } = this; this.end ??= me.s + Math.max(9, me.v * me.v / 17); roll(me, me.d, this.end, dt); if (foe) roll(foe, me.d > 0 ? me.d - 3.1 : me.d + 3.1, Math.max(this.end + (this.hunt ? 14 : 3.4), foe.s), dt); }
}
