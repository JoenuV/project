// Rennen eins gegen eins: Gegner am Steuer, Rempler, Rennstand
import { reach, beyond, step, tow, lock, head, settle, glide, OVER } from './physics.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const LANE = 2.4; // Startplätze links und rechts der Mitte

// Der Gegner fährt sein eigenes Auto, aber nah an der Klasse des Spielers. So bleibt jedes Duell offen.
export function rivalSpec(own, me, form = 0.94) {
  const s = { ...own, calm: me.calm, line: undefined, brake: me.brake };
  for (const k of ['top', 'acc', 'grip', 'slide', 'wet']) s[k] = lerp(me[k], own[k], 0.25) * (k === 'top' || k === 'acc' ? form : 1);
  s.base = { top: s.top, acc: s.acc, slide: s.slide, brake: s.brake ?? 17 }; return s;
}

// Spur frei halten: liegt etwas im Weg, auf die andere Seite
const frei = (c, want, dinge) => { const v = Math.max(8, c.v); let o = null; for (const q of dinge) { const ds = q.s - c.s, zu = v - (q.dir ?? 1) * (q.v ?? 0); if (ds > -5 && ds < 10 + Math.max(0, zu) * 1.9 && (!o || q.s < o.s)) o = q; } return o && Math.abs(o.d - want) < 2.9 ? (o.d > 0 ? Math.min(want, o.d - 3.5) : Math.max(want, o.d + 3.5)) : want; };
// Fahrer: folgt seiner Spur, schneidet Kurven leicht, driftet wenn der Griff nicht reicht, macht Platz
// fair 0..1: hält das Rennen spannend. Liegt er vorn, nimmt er auch in den Kurven Tempo heraus, liegt er weit hinten, holt er auf
// plan: eigene Absicht statt des Rennens (src/chase.js), gibt Tempo (pace), Spur (want) und wie schnell er quer wechselt (rate), dazu höchstens vmax. dinge: was im Weg steht
export function rivalDriver(fair = 0, plan = null) {
  let lane = null, drift = false;
  return (c, foe, dt, dinge = []) => {
    const { track: T, spec } = c, v = c.v, w = 1 + (spec.wet - 1) * c.wet, here = T.at(c.s), kn = T.at(c.s + v * 0.12).k;
    // Tempo: etwas schneller, wenn er zurückliegt, etwas langsamer, wenn er enteilt
    const gap = c.s - foe.s; let pace = clamp(1 - gap * (gap > 0 ? 0.0045 + 0.0035 * fair : 0.0045 - 0.002 * fair), 0.78 - 0.16 * fair, 1.06 + 0.16 * fair), want = 0, rate0 = 3.2, enge = fair, vmax = 99;
    if (plan) { want = clamp(T.at(c.s + v * 0.9).k * 110, -1, 1) * 2; ({ pace, want, rate: rate0, vmax = 99 } = plan(c, foe, v, want, dt)); want = frei(c, want, dinge); enge = .6; }
    spec.top = spec.base.top * pace; spec.acc = spec.base.acc * pace; const curve = lerp(1, clamp(pace, 0.7, 1.12), enge); spec.slide = spec.base.slide * curve;
    if (lane === null) lane = c.d;
    if (!plan) want = c.s < 60 ? c.d : clamp(T.at(c.s + v * 0.9).k * 110, -1, 1) * 2;
    const ds = foe.s - c.s, reachS = 9 + Math.max(0, v - foe.v) * 1.4;
    if (!plan && ds > -8 && ds < reachS && c.s >= 60) want = Math.abs(c.d - foe.d) > 2.6 && Math.abs(ds) < 6 ? foe.d + Math.sign(c.d - foe.d) * 3.3 : foe.d > 0 ? foe.d - 3.4 : foe.d + 3.4;
    if (foe.done) want = foe.d > 0 ? -LANE : LANE;
    lane += clamp(clamp(want, -3.7, 3.7) - lane, -rate0 * dt, rate0 * dt);
    const rel = c.phi - here.a, aim = clamp(((lane - c.d) * 1.1) / Math.max(v, 12), -0.3, 0.3);
    const rate = v * kn + (aim - rel) * 2.4, lat = (Math.max(v, spec.calm ?? 9) * (rate - c.k * v * 0.36)) / w;
    if (!drift) drift = v > 13 && Math.abs(lat) > spec.grip * 0.92 && Math.abs(kn) > 0.007;
    else if (Math.abs(kn) < 0.004 || lat * (c.drift || lat) < spec.slide * 0.04) drift = false;
    let far = 0; for (let i = 0; i < 7; i++) far = Math.max(far, Math.abs(T.at(c.s + v * i * 0.2).k));
    const steer = c.drift ? lock(lat / spec.slide) : drift ? Math.sign(lat) : lat / spec.grip;
    return { steer: clamp(steer, -1, 1), drift, brake: v > vmax || far * v * v * 0.64 > spec.slide * w * 0.95 };
  };
}

// Zwei gedrehte Rechtecke auf der Strasse: trennt sie und tauscht Schwung aus. Gibt die Wucht zurück, null ohne Berührung.
// share: Anteil, den a beim Trennen ausweicht; loss: wie viel Schwung der Stoss kostet
export function bump(a, b, share = 0.5, loss = 0.62) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 42 || Math.abs((a.alt || 0) - (b.alt || 0)) > OVER) return null;
  const ax = (c) => { const h = head(c); return [[Math.sin(h), -Math.cos(h), c.spec.box[0]], [Math.cos(h), Math.sin(h), c.spec.box[1]]]; };
  const A = ax(a), B = ax(b), half = (Q, nx, nz) => Q.reduce((s, [x, z, l]) => s + Math.abs(x * nx + z * nz) * l, 0);
  let best = 9, nx = 0, nz = 0;
  for (const [x, z] of [...A, ...B]) {
    const d = dx * x + dz * z, over = half(A, x, z) + half(B, x, z) - Math.abs(d);
    if (over <= 0) return null; if (over < best) { best = over; const g = d < 0 ? -1 : 1; nx = x * g; nz = z * g; }
  }
  const move = (c, k) => { c.x += nx * k; c.z += nz * k; const p = c.track.at(c.s); c.s = Math.max(0, c.s + (nx * Math.sin(p.a) - nz * Math.cos(p.a)) * k); c.d += (nx * Math.cos(p.a) + nz * Math.sin(p.a)) * k; };
  move(a, -best * share); move(b, best * (1 - share));
  const V = (c) => [Math.sin(c.phi) * c.v, -Math.cos(c.phi) * c.v], va = V(a), vb = V(b), vn = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz;
  if (vn <= 0) return 0;
  const j = vn * loss, kick = (c, u, g) => { const x = u[0] + nx * j * g, z = u[1] + nz * j * g; if (c.v > 3) c.phi += clamp(Math.atan2(x, -z) - c.phi, -0.09, 0.09); c.v = Math.max(0, Math.hypot(x, z) * (x * Math.sin(c.phi) - z * Math.cos(c.phi) < 0 ? 0 : 1)); };
  kick(a, va, -1); kick(b, vb, 1); return vn;
}
// Nach einem Rempler darf niemand in der Mauer stecken
export function hold(c) {
  const p = c.track.at(c.s), over = beyond(reach(c, p));
  if (over) { c.x -= Math.cos(p.a) * over; c.z -= Math.sin(p.a) * over; c.d -= over; }
}
export const clock = (t) => `${Math.floor(t / 60)}:${(Math.floor((t % 60) * 10) / 10).toFixed(1).padStart(4, '0')}`;

// Nach dem Ziel: sanft in die Stadt rollen und nebeneinander anhalten
export function roll(c, lane, stop, dt) {
  c.v = Math.max(0, c.v - ((c.v * c.v) / (2 * Math.max(1.5, stop - c.s))) * dt); if (c.v < 0.4) c.v = 0;
  c.s += c.v * dt; c.d += clamp((lane - c.d) * 1.2, -1.6, 1.6) * Math.min(1, c.v / 8) * dt; c.beta *= Math.exp(-dt * 3); settle(c, dt); c.steer *= Math.exp(-dt * 5); c.drift = 0; c.touch = 0; c.hit = 0; c.boost = 0; c.braking = true;
  const p = c.track.at(c.s); c.phi += (p.a - c.phi) * Math.min(1, dt * 4); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; if (c.alt) { c.up = false; glide(c, p, dt); } c.y = p.y + c.alt; tow(c, dt);
}
export const STOP = 150; // so weit hinter dem Ziel wird geparkt

// Ein Duell: zwei Autos, eine Strecke. Der Spieler steht links, der Gegner rechts.
export class Duel {
  constructor(me, foe, fair = 0) { this.me = me; this.foe = foe; this.bot = rivalDriver(fair); this.t = 0; this.tMe = 0; this.tFoe = 0; this.top = 0; this.end = me.track.finish; this.bump = 0; }
  get gap() { return this.me.s - this.foe.s; }
  get won() { return this.tMe > 0 && !(this.tFoe > 0 && this.tFoe <= this.tMe); }
  // Nach dem Schritt des Spielers: Gegner bewegen, Rempler lösen, Ziel prüfen
  step(dt) {
    const { me, foe } = this; this.t += dt; this.top = Math.max(this.top, me.v);
    if (this.tFoe) roll(foe, this.lane ?? (foe.d < me.d ? -LANE : LANE), this.end + STOP, dt); else step(foe, this.bot(foe, me, dt), dt);
    if (this.tMe) roll(me, -this.lane, this.end + STOP, dt);
    for (let i = 0; i < 3; i++) { const k = bump(me, foe); if (k === null) break; hold(me); hold(foe); this.bump = Math.max(this.bump, k); } // mehrmals, falls einer an der Mauer steht
    if (!this.tFoe && foe.s >= this.end) this.tFoe = this.t;
    if (!this.tMe && me.s >= this.end) { this.tMe = this.t; this.lane = foe.d < me.d ? -LANE : LANE; me.done = true; return true; }
    return false;
  }
  // Vorsprung am Ziel in Sekunden, solange der andere noch fährt geschätzt
  get margin() { return this.tFoe ? Math.max(0.1, Math.abs(this.tMe - this.tFoe)) : Math.max(0.1, (this.end - this.foe.s) / Math.max(this.foe.v, 12)); }
}
