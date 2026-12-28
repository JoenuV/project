import { rng } from './rng.js';
import { ZONE, SCENE, zones, chosen, timeOf, nameOf, isDay, profile, hill, bay, TANKS } from './biome.js';
// Endlose Passstrasse. Heading a: 0 = -z, positiv = Rechtskurve.
// Links (d < 0) liegt das Tal, rechts (d > 0) der Berg.
export const STEP = 2; // Meter pro Knoten
export const SCENE_ROOM = SCENE / STEP; // Knoten je Abschnitt
export const HALF_W = 6; // halbe Strassenbreite
export const PASS = 2400; // Rennen: so viel Bergstrasse, danach Stadt mit Ziel
const DUSK = 1000; // Meter für Sonnenaufgang und Sonnenuntergang, höchstens zwei Zonen (eine Zeit dauert mindestens BLOCK Zonen)
const soft = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const WIDE = 40, FREE = { d: Infinity, dy: 0 }; // unter WIDE Metern Platz wird das Gelände schmaler
export const PINS = { berg: 1, sakura: 1, bambus: 1 }; // hier gibt es Haarnadelkurven
const GRACE = 720; // so weit nach dem Start noch keine
const MAX_A = 1.3; // Heading bleibt begrenzt, damit sich die Strecke nie kreuzt

export { rng };

export class Track {
  static curl = true;
  constructor(seed, race = false, place = 'berg', day = false) { // place: Name (auch mit «:tag» oder «:nacht»), «zufall» oder eigene Auswahl. day: gilt nur bei «zufall»
    // h: eigener Zufall der Haarnadeln, sonst wären alle anderen Kurven je Landschaft anders. curl false: keine Haarnadeln
    this.r = rng(seed); this.h = rng(seed * 31 + 7); this.seed = seed; this.curl = Track.curl; const all = race === 'street' ? ['stadt:nacht'] : chosen(place, race ? ['stadt'] : [], day); this.day = timeOf(all); const list = zones(seed, all); this.zone = (n) => nameOf(list(n)); this.light = (n) => isDay(list(n)); this.places = all.map(nameOf); this.mixed = all.length > 1; // day: true Tag, false Nacht, 'beide'. light(n): Zone n am Tag?
    this.nodes = [{ x: 0, y: 0, z: 0, a: 0, k: 0 }];
    this.corners = [];
    this.heading = 0;
    if (race === 'street') { this.level = -1e4; this.city = -1e4; this.home = 360; this.straight(900); return; }
    this.straight(130);
    if (race) this.town(); else this.ensure(400);
  }
  // Landschaft und Geländequerschnitt bei Meter s
  biome(s) { return s >= this.city ? 'stadt' : this.zone(this.zoneAt(Math.floor(s / ZONE))); }
  zoneAt(z) { return z > 0 && this.city - z * ZONE < 120 ? z - 1 : z; } // kein Wechsel mehr kurz vor der Stadt
  // Szene im Abschnitt k (60 m): Tankstelle oder, nur mitten im Berg, etwas aus HILL
  scene(k) {
    const s = k * SCENE, at = this.pumps(Math.floor(s / ZONE)); if (at === k) return 'tank';
    const b = (m) => this.biome(m) === 'berg'; if (!(k > 1 && b(s) && b(s - 1) && b(s + SCENE))) return null; const e = hill(this.seed, k); if (e && this.tight(k)) return null; if (at !== null && Math.abs(at - k) === 1 && (e === 'rast' || e === 'hof' || e === 'galerie')) return null; /* neben der Tankstelle bleibt die linke Seite frei */ if (e !== 'rast') return e;
    return this.bend(k) < 0.009 ? e : null; // Rastplatz nur, wo die Strasse fast gerade ist
  }
  tight(k) { const a = k * SCENE - 40, b = a + SCENE + 80; this.ensure(b + 280); return this.corners.some((c) => c.pin && c.end > a && c.s < b); } // bei Haarnadeln keine Häuser
  bend(k) { this.ensure((k + 1) * SCENE + 280); if (this.length < (k + 1) * SCENE) return 9; let m = 0; for (let i = 0; i <= SCENE / STEP; i++) m = Math.max(m, Math.abs(this.nodes[(k * SCENE) / STEP + i].k)); return m; }
  // Abschnitt der Tankstelle in Zone z, sonst null. Die Stadt am Schluss hat keine
  pumps(z) { if (z < 0 || z * ZONE >= this.city) return null; const k = this.station(z); return k === null || (k + 1) * SCENE > this.city ? null : k; }
  // Tankstelle: höchstens eine je Zone von 600 m, im geradesten Abschnitt mit genug Platz links (nicht am Rand und nicht unter Brücke oder Tor)
  station(z) {
    if (z < 0) return null; const M = this.stations ??= new Map(); if (M.has(z)) return M.get(z); if (z > 0 && this.station(z - 1) !== null) { M.set(z, null); return null; } // vereinzelt: nicht in zwei Zonen hintereinander
    let at = null, min = 0.0125; for (let j = 1; j < 9; j++) { if (j === 5) continue; const k = (z * ZONE) / SCENE + j, b = k > 1 && TANKS.includes(this.biome(k * SCENE)) && !this.tight(k) ? this.bend(k) : 9; if (b < min && this.roomy(k)) { min = b; at = k; } } M.set(z, at); return at;
  }
  roomy(k) { for (let i = 0; i <= SCENE / STEP; i += 3) if (this.room((k * SCENE) / STEP + i, -1).d < WIDE) return false; return true; }
  // So viel weiter links steht die Leitplanke bei Meter s (Rastplatz), sonst 0
  bay(s) {
    const k = Math.floor(s / SCENE); if (k < 2) return 0; let q = this.lay; if (q?.k !== k) { const e = this.scene(k); q = { k, on: e === 'rast' || e === 'tank' || e === 'ziel' }; if (this.length >= (k + 1) * SCENE) this.lay = q; } return q.on ? bay(s - k * SCENE) : 0;
  }
  land(s) { return this.biome(s); } // Querschnitt neben der Strasse
  profile(s) {
    const z = this.pumps(Math.floor(s / ZONE)), p = profile((q) => this.land(q), s, this.city, this.scene(Math.floor(s / SCENE)), z === null ? null : s - z * SCENE), i = Math.round(s / STEP), R = this.room(i, 1).d, L = this.room(i, -1).d;
    if (R < WIDE) { const f = (R / WIDE) ** 1.3; p.r1 *= f; p.r2 *= f; p.w = Math.max(p.w * soft((R - 15) / 14), Math.min(p.w, .1)); } if (L < WIDE) { const f = (L / WIDE) ** 1.3; p.l1 *= f; p.l2 *= f; } return p; // in der Haarnadel ist innen kaum Platz: flacher, ganz innen Leitplanke statt Mauer
  }
  // Platz neben Knoten i auf Seite g (1 rechts, -1 links): so weit reicht das Gelände, bis die Strasse auf der anderen Seite der Kurve näher ist. dy: so viel höher liegt sie dort
  room(i, g) {
    if (i < 0 || i >= this.nodes.length) return FREE; const M = this.rooms ??= new Map(), key = i * 2 + (g > 0 ? 1 : 0), old = M.get(key); if (old) return old;
    const n = this.nodes[i], c = Math.cos(n.a) * g, e = Math.sin(n.a) * g; let d = 99, dy = 0; for (let j = Math.max(0, i - 130); j < Math.min(this.nodes.length, i + 131); j++) { const q = this.nodes[j], x = q.x - n.x, z = q.z - n.z, u = x * c + z * e; if (u < 1) continue; const r = (x * x + z * z) / (2 * u); if (r < d) { d = r; dy = q.y - n.y; } }
    const o = d < WIDE ? { d, dy } : FREE; if (i + 130 < this.nodes.length || this.finish || this.home) M.set(key, o); return o;
  }
  get length() { return (this.nodes.length - 1) * STEP; }
  // Sonne bei Meter s: 1 am Tag, vor der Stadt geht sie unter
  // Wechseln Tag und Nacht, geht sie um die Grenze herum auf oder unter, je zur Hälfte in beiden Orten
  sun(s) {
    if (!this.day) return 0; const home = soft(((this.city ?? Infinity) - 30 - s) / 330); if (this.day === true) return home;
    const z = Math.floor(s / ZONE), m = s - z * ZONE, day = this.bright(z), edge = Math.min(this.bright(z - 1) !== day ? m : Infinity, this.bright(z + 1) !== day ? ZONE - m : Infinity); return Math.min(home, soft(.5 + (day ? 1 : -1) * edge / DUSK));
  }
  bright(z) { return z * ZONE < (this.city ?? Infinity) && this.light(this.zoneAt(z)); }
  // Am Meer ist alles flach, vorher läuft das Gefälle aus. Danach bleibt es noch so weit eben, wie das Meer in Kurven reicht, sonst läge es über der Strasse
  calm(s) { const z = Math.floor(s / ZONE), m = s - z * ZONE, sea = (n) => this.biome(n * ZONE + 1) === 'strand'; return sea(z) ? 0 : (sea(z - 1) ? soft((m - 460) / 140) : 1) * (sea(z + 1) ? soft((ZONE - m) / 140) : 1); }
  // Gefälle bei Meter s, je nach Landschaft
  fall(s) {
    const calm = this.calm(s); if (!calm) return 0;
    const flat = this.level === undefined ? 1 : Math.max(0, Math.min(1, 1 - (s - this.level) / 120)), g = profile((q) => this.land(q), s, this.city).g; // ohne Szene, die braucht schon fertige Kurven
    return (-0.055 - 0.025 * Math.sin(s / 170)) * flat * g * calm;
  }
  // Zeitsprung: gleiche Kurven, andere Landschaft. Ab Meter `from` wird die Höhe neu gerechnet, danach muss die Welt neu gebaut werden
  shift(zone, from, west = false, day = false, now = from) { // now: ab hier dürfen die Kurven anders sein, wenn es in der neuen Landschaft keine Haarnadeln gibt
    this.rooms = null; this.zone = zone; this.day = day; this.west = west; this.stations = new Map(); this.lay = null; let last;
    const cut = this.finish || this.home ? null : this.corners.find((c) => c.pin && c.s > now && !PINS[this.biome(c.s)]); if (cut) { this.nodes.length = cut.s / STEP + 1; this.corners = this.corners.filter((c) => c.s < cut.s); this.heading = this.nodes[this.nodes.length - 1].a; this.ensure(cut.s + 700); }
    for (let i = Math.max(1, Math.floor(from / STEP)); i < this.nodes.length; i++) { const want = this.fall(i * STEP); last = last === undefined ? want : Math.min(last + 0.003, Math.max(last - 0.003, want)); this.nodes[i].y = this.nodes[i - 1].y + last * STEP; }
  }
  push(k) {
    const n = this.nodes[this.nodes.length - 1];
    const a = n.a + k * STEP, m = n.a + (k * STEP) / 2;
    const s = this.nodes.length * STEP;
    const want = this.fall(s), o = this.nodes[this.nodes.length - 2], last = o ? (n.y - o.y) / STEP : want;
    const grade = Math.min(last + 0.003, Math.max(last - 0.003, want)); // das Gefälle ändert sich immer weich
    this.nodes.push({ x: n.x + Math.sin(m) * STEP, y: n.y + grade * STEP, z: n.z - Math.cos(m) * STEP, a, k });
  }
  straight(len) { for (let i = 0; i < len / STEP; i++) this.push(0); }
  corner() {
    const hard = Math.min(1, this.length / 5000), r = this.r;
    if (this.curl && this.length > GRACE && PINS[this.biome(this.length)] && this.h() < this.mood() && this.pins(hard)) return;
    const free = (d) => (d < 0 ? this.heading + MAX_A : MAX_A - this.heading), side = (min = .6) => { let d = r() < .5 ? -1 : 1; if (free(d) < min || (r() < .6 && free(d) < free(-d))) d = -d; return d; }; // Platz je Seite
    const radius = () => 95 - 24 * hard - r() * (30 + 5 * hard) + (r() < .25 ? 35 : 0), kind = r();
    if (kind < .10) { const d = side(.3); this.bow(70 + r() * 90, .16 + r() * .34, d, 14 + r() * 12, 14 + r() * 12); } // Knick
    else if (kind < .24) { let d = side(); for (let n = 2 + (r() * 3 | 0); n > 0; n--) { this.bow(50 - 8 * hard + r() * 40, Math.min(free(d), .4 + r() * .75), d, 16 + r() * 8, 16 + r() * 8); if (r() < .4) this.straight(4 + r() * 16); d = -d; } } // Schlangenlinie
    else if (kind < .34) { const d = side(); this.bow(115 + r() * 85, Math.min(free(d), .6 + r() * .9), d, 24 + r() * 20, 24 + r() * 20); } // langer schneller Bogen
    else if (kind < .56) { const d = side(); this.bow(radius(), Math.min(free(d), .7 + r() * (1 + .8 * hard)), d, 14 + r() * 24, 14 + r() * 24, (r() < .5 ? -1 : 1) * (.2 + r() * .35)); } // macht zu oder macht auf
    else { const d = side(); this.arc(radius(), Math.min(.6 + r() * (1 + .8 * hard), free(d)), d); }
  }
  // Stück zwischen zwei Kurven: meist kurz bis mittel, ab und zu eine lange Gerade
  gap() { const u = this.r(); this.straight(u < .35 ? 6 + this.r() * 12 : u < .92 ? 20 + this.r() * 80 : 110 + this.r() * 90); }
  // Wie kurvig es gerade ist: ruhige und verwinkelte Abschnitte wechseln sich unregelmässig ab
  mood() { if (!(this.length < this.until)) { const h = this.h; this.until = this.length + 250 + h() * 900; this.twist = [0, .08, .22, .4, .65][h() * 5 | 0]; } return this.twist; }
  // Krümmung je Knoten. a, b: Länge von Ein- und Auslauf, skew über 0 macht auf, unter 0 macht zu
  static shape(R, turn, a, b, skew = 0) {
    for (let n = 5; ; n++) { const L = n * STEP, f = Array.from({ length: n }, (_, i) => { const d = (i + .5) * STEP; return Math.min(1, d / a, (L - d) / b) * (1 - Math.abs(skew) * (skew > 0 ? d / L : 1 - d / L)); }), sum = f.reduce((s, v) => s + v, 0) * STEP / R; if (sum >= turn || n > 400) return f.map((v) => v * turn / sum / R); }
  }
  pave(K, dir, pin = false) {
    const s = this.length; let peak = 0, turn = 0; for (const k of K) { this.push(dir * k); peak = Math.max(peak, k); turn += k * STEP; }
    this.heading = this.nodes[this.nodes.length - 1].a; this.corners.push({ s, end: this.length, dir, radius: 1 / peak, turn, ...(pin && { pin }) });
  }
  bow(R, turn, dir, a, b, skew) { if (turn > .08) this.pave(Track.shape(R, turn, a, b, skew), dir); }
  // Haarnadeln wie am Pass von Akina, jede anders: eng oder weiter, spitz oder halb herum, aufmachend, zumachend oder mit doppeltem Scheitel, allein oder in unregelmässigen Ketten.
  // Zuerst wird alles geplant und nur gebaut, was ganz in diese Landschaft passt
  pins(hard) {
    const r = this.h, from = this.length, me = this.biome(from), end = (this.pass ?? Infinity) - 40, fits = (m) => from + m < end && this.biome(from + m) === me && this.biome(from + m + 40) === me && Math.floor((from + m + 40) / ZONE) - Math.floor(from / ZONE) < 2;
    const plan = []; let head = this.heading, len = 0, good = 0; const add = (R, turn, dir, a, b, skew, pin) => { const K = Track.shape(R, turn, a, b, skew); plan.push([K, dir, pin]); head += dir * turn; len += K.length * STEP; }, line = (m) => { const n = Math.max(1, Math.round(m / STEP)); plan.push([n]); len += n * STEP; }, ramp = () => 9 + r() * r() * 22;
    let g = Math.abs(head) > .5 ? Math.sign(head) : r() < .5 ? -1 : 1; const n = r() < .13 ? 4 + (r() * 3 | 0) : r() < .5 ? 1 : 2 + (r() * 2 | 0);
    const need = (.62 + r() * .65) * g - head; if (Math.abs(need) > .2) add(40 + r() * 70, Math.abs(need), Math.sign(need), 12 + r() * 20, 12 + r() * 20, (r() - .5) * .7); line(34 + r() * r() * 90);
    for (let i = 0; i < n; i++) {
      const room = (g > 0 ? head + MAX_A : MAX_A - head) - .02; if (room < 1.45) break; const turn = Math.min(room, 1.5 + Math.sqrt(r()) * 1.1), size = () => { const u = r(); return u < .28 ? 14 + r() * 2.5 : u < .7 ? 16.5 + r() * 6.5 : 23 + r() * 10; }, skew = () => (r() < .55 ? (r() < .5 ? -1 : 1) * (.15 + r() * .4) : 0);
      if (turn > 1.9 && r() < .22) { const f = .34 + r() * .32; add(size(), turn * f, -g, ramp(), ramp(), 0, true); line(6 + r() * 20); add(size(), turn * (1 - f), -g, ramp(), ramp(), skew(), true); } else add(size(), turn, -g, ramp(), ramp(), skew(), true);
      if (!fits(len + 20)) break; good = plan.length; g = -g; const u = r(), m = u < .3 ? 5 + r() * 14 : u < .75 ? 20 + r() * 34 : 55 + r() * 80;
      if (m > 60 && r() < .6) { const d = r() < .5 ? -1 : 1, q = .14 + r() * .24; line(m * .4); if (Math.abs(head + d * q) < MAX_A) add(60 + r() * 60, q, d, 12, 12); line(m * .4); } else line(m);
    }
    if (!good) return false; for (const [K, dir, pin] of plan.slice(0, good)) if (dir) this.pave(K, dir, pin); else this.straight(K * STEP); return true;
  }
  arc(radius, turn, dir) {
    const kMax = 1 / radius, ramp = 18;
    const hold = turn / kMax - ramp;
    const len = Math.max(ramp * 2, hold + ramp * 2);
    const peak = turn / (len - ramp);
    const n = Math.round(len / STEP), s0 = this.length;
    for (let i = 0; i < n; i++) {
      const d = (i + 0.5) * STEP, u = Math.min(1, d / ramp, (n * STEP - d) / ramp);
      this.push(dir * peak * u);
    }
    this.heading = this.nodes[this.nodes.length - 1].a;
    this.corners.push({ s: s0, end: this.length, dir, radius: 1 / peak, turn });
  }
  // Rennstrecke mit Ende: Pass, dann Stadt mit weiten Bögen, Zielgerade und Auslauf
  town(pass = PASS) {
    this.pass = pass;
    while (this.length < pass) { this.corner(); this.gap(); }
    this.straight(60 + (60 - (this.length % 60)) % 60); // Stadtgrenze auf einer Abschnittsgrenze
    while (this.length % 60) this.straight(STEP);
    this.city = this.level = this.length; this.straight(80);
    if (Math.abs(this.heading) > 0.12) this.arc(150, Math.abs(this.heading), -Math.sign(this.heading));
    const d = this.r() < 0.5 ? -1 : 1;
    this.straight(90); this.arc(130, 0.6, d); this.straight(60); this.arc(130, 0.6, -d); this.straight(220);
    this.finish = this.length; this.straight(900);
  }
  // Zeit abgelaufen: ab Meter `from` (noch nicht gebaut) neu weiterbauen, hinunter in die Stadt bis zum Laden bei `home`
  goHome(from) {
    this.rooms = null; this.lay = null; for (const [z, k] of this.stations ?? []) if (k * SCENE >= from - SCENE) this.stations.set(z, null);     this.nodes.length = from / STEP + 1; this.corners = this.corners.filter((c) => c.s < from - 4); for (const c of this.corners) c.end = Math.min(c.end, from + 18);
    const k = this.nodes[this.nodes.length - 1].k; this.level = from; for (let i = 1; i <= 9; i++) this.push(k * (1 - i / 9)); this.heading = this.nodes[this.nodes.length - 1].a;
    this.city = from + 120; this.straight(this.city + 30 - this.length); this.arc(this.fly ? 340 : 170, 0.3, this.heading > 0 ? -1 : 1);
    this.home = this.city + 240; this.straight(this.home + 480 - this.length);
  }
  // Die Strasse vor dem Laden, gerade und flach, für den Garage-Bildschirm
  static street() { return new Track(1, 'street'); }
  ensure(s) {
    if (this.finish || this.home) return;
    while (this.length < s) {
      this.corner();
      this.gap();
    }
  }
  // Knoten i, auch hinter dem Start: dort kommt die Strasse in einem weiten Bogen vom Berg herunter (nur zum Anschauen)
  node(i) {
    if (i >= 0) return this.nodes[i];
    const B = this.behind ??= [this.nodes[0]];
    while (B.length <= -i) {
      const n = B[B.length - 1], d = B.length * STEP, k = d > 50 && d < 200 ? Math.min(1, (d - 50) / 20, (200 - d) / 20) / 130 : 0, a = n.a - k * STEP, m = (n.a + a) / 2;
      B.push({ x: n.x - Math.sin(m) * STEP, y: n.y + 0.055 * STEP, z: n.z + Math.cos(m) * STEP, a, k });
    }
    return B[-i];
  }
  at(s) {
    const f = Math.max(0, s / STEP), i = Math.min(this.nodes.length - 2, f | 0), t = f - i;
    const p = this.nodes[i], q = this.nodes[i + 1], l = (u, v) => u + (v - u) * t;
    return { x: l(p.x, q.x), y: l(p.y, q.y), z: l(p.z, q.z), a: l(p.a, q.a), k: l(p.k, q.k) };
  }
}
