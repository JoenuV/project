// Ein Mensch am Handy, kein perfekter Fahrer: reagiert erst nach .28 s, lenkt ungenau und ruckweise, bremst fast nie und drückt Drift, wenn eine Kurve kommt
import { rng } from '../src/rng.js';
export function mensch(seed = 1, { delay = .28, noise = .22, brakes = false } = {}) {
  const r = rng(seed * 7919 + 1), old = []; let u = 0, err = 0, next = 0, t = 0, drift = false;
  return (c, dt) => {
    t += dt; const T = c.track, p = T.at(c.s); let far = 0; for (let i = 1; i < 6; i++) { const k = T.at(c.s + c.v * i * .16).k; if (Math.abs(k) > Math.abs(far)) far = k; }
    old.push({ t, d: c.d, rel: c.phi - p.a, k: T.at(c.s + c.v * .55).k, far, v: c.v }); while (old.length > 1 && old[1].t < t - delay) old.shift(); const o = old[0];
    if (t > next) { next = t + .12 + r() * .16; err = (r() - .5) * 2 * noise; const bend = Math.abs(o.k) > .006 ? Math.sign(o.k) * Math.min(1, .35 + Math.abs(o.k) * 14) : 0; u = Math.max(-1, Math.min(1, bend - o.rel * 1.6 - o.d * .11 + err)); drift = Math.abs(o.far) > .011 || (drift && Math.abs(o.k) > .006); }
    return { steer: u, drift: drift && Math.abs(u) > .1, brake: brakes && Math.abs(o.far) * o.v * o.v > 34 };
  };
}
