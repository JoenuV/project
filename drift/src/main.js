import * as THREE from 'three';
import { Track, HALF_W } from './track.js';
import { CARS, carAt, FLEET, START, newCar, step, head, newRun, score, harm, SMOKE, OVER, HELP } from './physics.js';
import { natur } from './natur.js';
import { Lab, REGLER, FILTER, FRAME, FARBEN, glatt, stufe, tiefe } from './lab.js';
import { U, landMat, looks, realize } from './shader.js';
import { buildCar } from './car.js';
import { BIOMES, WEST, LAND, DAY, GOLD, chosen, timeOf, code, nameOf } from './biome.js';
import { daySky, Bubbles, Ghosts, Shades } from './day.js';
import { SkyTrack, SkyShow, HIMMEL, TAKE, wolkenmeer, CLOUD } from './sky.js';
import { World, sky, BACK } from './world.js';
import { Chase, chaseSpec } from './chase.js';
import { Duel, rivalSpec, LANE, clock } from './race.js';
import { Parking, APPROACH, BAY, DEEP } from './shop.js';
import { Akina } from './akina.js';
import { DACH } from './suburb.js';
import { Real } from './real.js';
import { Puffs, Ribbon, Skids, Rain, Air, Flame, Glow, Flare } from './fx.js';
import { SKIES, WETTING, DRYING, forecast, dryBeach } from './weather.js';
import { Times, ERAS, JUMP, HOLE, AFTER, zoneOf } from './time.js';
import { Traffic, LEVELS, MOST, outcome } from './traffic.js';
import { Crowd } from './crowd.js';
import { Overlay } from './overlay.js';
import { Sound } from './audio.js';
import { Motor, Tyres } from './engine.js';
import { Fire, BAYS, inBay, burn as blazing, puddle, bang as detonate } from './blast.js';
import { Eye, keep, SPACE, NARROW } from './photo.js';
import { slide, lens, blend, STOP, NAME, OUT, END } from './opening.js';
import { seat, turnOf, VIEWS } from './cabin.js';
import { Cabin } from './cockpit.js';
import { Pixel } from './pixel.js';
import { Film, retro } from './retro.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const zuletzt = new Map(), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nightpass.' + k)) ?? d; } catch { return d; } }, set(k, v) { const s = JSON.stringify(v); if (zuletzt.get(k) === s) return; zuletzt.set(k, s); try { localStorage.setItem('nightpass.' + k, s); } catch { /* privat */ } } }; // gleiche Werte nicht nochmals schreiben, das bremst am Handy
const num = (n) => Math.round(n).toLocaleString('en-US');

function boot() {
  THREE.ColorManagement.enabled = false;
  const gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false /* alle Looks zeichnen zuerst in ein eigenes Bild, dort wird geglättet */, powerPreference: 'high-performance' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  gl.setClearColor(0x050a1a); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .2, 900), dome = sky(); scene.add(dome);
  const world = new World(scene), puffs = new Puffs(scene), blaze = new Puffs(scene, 420), bursts = new Puffs(scene, 640), flare = new Flare(scene), shine = new Flare(scene, true), pyro = new Fire(scene), skids = new Skids(scene), rain = new Rain(scene), leaves = new Air(scene), flies = new Air(scene, true), flames = [0, 1].map(() => new Flame(scene)), trails = [0, 1, 2, 3].map(() => new Ribbon(scene)), ink = new Overlay($('ink')), snd = new Sound(); snd.t0 = 0;
  const show = new SkyShow(scene); show.u.uS = puffs.m.uniforms.uS; let skyway = false, flew = false, camAlt = 0; // Special des DeLorean: Himmel
  const times = new Times(scene); let era = 0, leap = 0, cool = 0, nova = 0, ice = 0; // Zeitsprung: era = Nummer in ERAS, leap = Sekunden seit dem Verschwinden, cool = bis der nächste möglich ist, nova = Blitz, ice = vereist nach der Ankunft
  const schwarz = new THREE.MeshBasicMaterial({ color: 0x040506, side: THREE.DoubleSide }), schott = (body, [L, W], pop) => { // die Wände reichen bis knapp unter Haube und Heckklappe: auch durch den schmalen Schlitz über der Stossstange sieht man nichts mehr
    const g = new THREE.BufferGeometry(), x = W - .13, P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), ray = new THREE.Raycaster(), auf = new THREE.Vector3(0, -1, 0); body.updateMatrixWorld(true);
    const blech = []; body.traverse((o) => { if (o.isMesh && o.visible) blech.push(o); }); const deckel = (X, Z) => { ray.set(new THREE.Vector3(X, 3, Z).applyMatrix4(body.matrixWorld), auf); const h = ray.intersectObjects(blech, false)[0]; return h ? body.worldToLocal(h.point.clone()).y - (pop ? .075 : .035) : .6; };
    for (const z of [-L + .42, L - .34]) { const N = 8, H = Array.from({ length: N + 1 }, (_, i) => Math.max(.3, Math.min(1.05, deckel(-x + 2 * x * i / N, z)))); for (let i = 0; i < N; i++) { const a = -x + 2 * x * i / N, b = -x + 2 * x * (i + 1) / N; q([a, .2, z], [b, .2, z], [b, H[i + 1], z], [a, H[i], z]); } }
    q([-x * .62, .24, -L + .42], [x * .62, .24, -L + .42], [x * .62, .24, L - .34], [-x * .62, .24, L - .34]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); body.add(new THREE.Mesh(g, schwarz)); };
  const models = [...CARS, ...FLEET].map((c) => { const m = buildCar(c.id); m.pop?.(0); /* mit geschlossenen Klappen messen, sonst sticht die Wand durch den Deckel */ if (c.id !== 'truck') schott(m.body, c.box, !!m.pop); m.root.visible = false; const r = m.root; r.updateMatrixWorld = function (force) { if (this.visible || force) Object.getPrototypeOf(this).updateMatrixWorld.call(this, force); }; /* unsichtbare Autos kosten nichts */ scene.add(r); return m; });

  // Was beim Rammen durch die Luft fliegt: alle Autos ausser dem Truck selbst, dazu der Kastenwagen
  let sirene = store.get('sirene', true) !== false, hilfe = clamp(store.get('hilfe', 2) | 0, 0, 2), gaeste = []; const KINDS = [...CARS.keys()].concat(CARS.length), crowd = new Crowd(scene, KINDS.map((i) => models[i])), kindOf = (i) => KINDS.findIndex((k) => (CARS[k] ?? FLEET[k - CARS.length]).id === (CARS[i] ?? FLEET[i - CARS.length]).id);
  let sel = carAt(store.get('auto', 0)), wet = false, mode = 'garage', track, car, run, model, acc = 0, last = 0, cama = 0, roll = 0, shake = 0, count = 0, orb = 5.25, tilt = .19, spin = 0, idle = 9, held = null, burn = 0, launch = 0, fire = 0, blast = 0, flared = false, ratio = Math.min(devicePixelRatio || 1, 2), smokeT = 0, rumble = 0, gear = 1, boosted = false;
  const pixel = new Pixel(); const ZENIT = new THREE.Color(), BILDER = { pixel: 'Pixel', normal: 'Realistic', retro: '2000s' }; let bild = store.get('bild', 'pixel'), film = null, real = null, echt = false, cityK = 0; /* echt: «Realistic» läuft */ if (!BILDER[bild]) bild = 'pixel'; let px = bild === 'pixel', fein = false /* Foto in voller Schärfe */; if (bild !== 'pixel') retro(true, bild === 'normal'); let popK = 0;
  // Rennen: vs = eingeschaltet, foeSel = gewählter Gegner (-1 zufällig), foe/foeM = sein Auto und Modell, duel = laufendes Rennen
  let akina = store.get('akina', false); // Rennen auf der festen Strecke statt auf einer zufälligen
  let vs = store.get('rennen', false),     free = store.get('endlos', false), // free = ohne Uhr
     cop = store.get('jagd', false), jagd = null, POLIZEI = carAt('streife'), /* Verfolgungsjagd (src/chase.js): cop = eingeschaltet, jagd = die laufende */
     foeSel = carAt(store.get('gegner', -1), -1), foe = null, foeI = -1, foeM = null, duel = null, orbE = 0, foeSmoke = 0, pair = 0;
  // Heimweg nach Ablauf der Zeit: rec = neuer Rekord, best = alter; park = das Einparken neben dem Laden; stand = abgestellte Autos [Modell, Meter ab dem Laden, quer, Drehung]
  // Feuer nach einem Unfall mit rauchendem Motor: burning = Stärke des Brandes, blown = Explosion {t: Sekunden seither}
  let burning = 0, blown = null, blazeT = 0; blaze.m.uniforms.uS = bursts.m.uniforms.uS = crowd.lamps.u.uS = puffs.m.uniforms.uS;
  let puffT = 0, spit = 1, smoking = false, wreck = false; // Schaden: Motorrauch, Totalschaden; spit = bis zur nächsten Flamme im Drift
  let way = null, park = null, panE = 0, glim = 1, lit = 1, own = 1, stand = []; // lit: Licht am eigenen Auto, geht nach dem Einparken aus; own: dasselbe, am Tag aus. lamp: von Hand an oder aus, null = von selbst
  let lamp = null, photo = null; const shines = () => lamp ?? sun < .5;
  const SHOW = 31; // Garage: das gewählte Auto steht auf der Strasse vor dem Tofu Shop, die Kamera dreht sich rundherum
  function abstellen(list) { stand = list; for (const [i, u, d, turn] of list) { const m = models[i], p = track.at(track.home + u), r = m.root; r.rotation.order = 'YXZ'; r.position.set(p.x + Math.cos(p.a) * d, p.y, p.z + Math.sin(p.a) * d); r.rotation.set(0, turn - p.a, 0); m.body.rotation.set(0, 0, 0); m.wheels.forEach((w) => { w.st.rotation.y = 0; }); m.pop?.(0); if (m.top) m.top(m.k = pour ? 1 : 0); m.seat?.(false); m.brake(false); m.lights(0); r.updateMatrixWorld(); } }
  // Landschaft: 'zufall' wechselt unterwegs, sonst eine einzelne; seen = zuletzt angesagte
  // places: gewählte Orte mit ihrer Tageszeit («strand:tag»), sie wechseln sich unterwegs ab. sun: Sonne 0..1, geht auf dem Heimweg unter
  let places = Array.isArray(store.get('orte')) ? chosen(store.get('orte')) : chosen(BIOMES[store.get('ort')] ? store.get('ort') : 'zufall', [], store.get('zeit') === 'tag') /* früher gab es nur einen Ort */, seen = '', sun = 0, heaven = null; const blue = () => { if (!heaven) { scene.add(heaven = daySky()); gl.initTexture(heaven.material.uniforms.t.value); } };
  const bubbles = new Bubbles(scene), ghosts = new Ghosts(scene), shades = new Shades(scene);
  // Wetter: weather = Einstellung, rains(s) = regnet es bei Meter s, pour = gerade Regen, rainK = wie nass alles ist (0..1), wet = rainK über der Hälfte
  let weather = SKIES.includes(store.get('wetter')) ? store.get('wetter') : 'zufall', rains = () => false, pour = false, rainK = 0;
  // Gegenverkehr: nur im Drift-Lauf, vier Stufen (früher nur an und aus). flow = Verkehr, jedes Auto darin kennt sein Modell
  let busy = store.get('verkehr', 'low'), flow = null; if (busy === false) busy = 'off'; if (!(busy in LEVELS)) busy = 'low';
  let fixed = store.get('drift', 'frei') === 'fest'; // Fahrart: frei = Daumen gibt den Winkel vor, fest = nur die Seite
  let mph = store.get('mph', false); const speed = (v) => Math.round(v * (mph ? 2.23694 : 3.6)), tempo = (v) => speed(v) + (mph ? ' mph' : ' km/h'), weit = (m, n) => (m / (mph ? 1609.344 : 1000)).toFixed(n), weg = (m, n = 2) => weit(m, n) + (mph ? ' mi' : ' km'); // Anzeige in km/h oder mph, lange Strecken dann in Meilen
  let words = store.get('texte', true); // eingeblendete Texte beim Fahren
  const want = { vs, free, cop, weather, places, akina }; // gewählt in den Einstellungen, gilt ab dem nächsten Start
  const beams = Array.from({ length: MOST }, headlight), glows = beams.map(() => new Glow()), dark = () => { for (const g of glows) g.o.visible = false; $('warn').classList.remove('on'); }; for (const b of beams) scene.add(b); for (const g of glows) scene.add(g.o);
  const input = { steer: 0, drift: false, brake: false }, keys = new Set();

  // iOS meldet der App vom Home-Bildschirm die Höhe ohne Statusleiste, unten bleibt sonst ein schwarzer Streifen: das Bild füllt den ganzen Schirm
  // Das iPhone meldet mitten im Spiel plötzlich eine andere Höhe, und innerHeight widerspricht dabei der Fläche, auf der die Seite wirklich liegt. Darum wird ein festes Element gemessen (#mass).
  // Tempo vor Schönheit: jede Stufe zeichnet weniger Bildpunkte, in Realistic auch weniger Proben (real.js, stufe). Welche Stufe ein Gerät schafft, merkt sich das Spiel für jeden Look
  const HANDY = matchMedia('(pointer: coarse)').matches, STUFEN = { normal: [1, .88, .77, .67, .58, .5], retro: [1, .85, .72, .62], pixel: [1] }, stufen = { ...store.get('tempo', {}) }; let zahl = 0, lahm = 0, summe = 0, warten = 40, ruhig = 0, dreissig = false, erst = 0, rauf = -1e5; const zuFrueh = {};
  // Im Fotomodus zählt das Bild und nicht das Tempo: dort nie tiefer als Stufe 1, egal wie weit es beim Fahren hinunterging
  const level = () => Math.min(photo ? 1 : 9, clamp(stufen[bild] | 0, 0, STUFEN[bild].length - 1)); if (!('normal' in stufen)) stufen.normal = HANDY ? 1 : 0;
  function setzStufe(l) { stufen[bild] = l; store.set('tempo', stufen); neu = true; ruhig = 0; warten = 24; }
  function regeln(roh) { // roh: gemessene Dauer des letzten Bildes. Fällt ein Drittel der Bilder aus, geht es sofort eine Stufe tiefer, hinauf erst nach acht ruhigen Sekunden
    if (roh > .25) { warten = 24; zahl = lahm = summe = 0; return; } if (warten > 0) { warten--; return; } zahl++; summe += roh; if (roh > .0225) lahm++; if (zahl < 40 && lahm < 14) return;
    const l = level(), mittel = summe / zahl, zuViel = lahm > zahl * .3, jetzt = performance.now(); if (dreissig) { if (mittel < .025) dreissig = false; }
    else if (zuViel) { if (l < STUFEN[bild].length - 1) { zuFrueh[bild + l] = [Math.min(6e5, (zuFrueh[bild + l]?.[0] ?? 3e4) * 2), jetzt]; /* so lange nicht wieder probieren, jedes Mal doppelt so lang */ const zwei = mittel > .03 && jetzt - rauf > 8000; if (!erst) erst = mittel; setzStufe(Math.min(STUFEN[bild].length - 1, l + (zwei ? 2 : 1))); }
      else if (mittel > .0318 && mittel < .0348 && Math.abs(mittel - erst) < .001 && bild !== 'pixel') { dreissig = true; setzStufe(2); } } // fest 30 Bilder, egal wie wenig gezeichnet wird: Stromsparmodus. Dann nützt Verzichten nichts
    else if (lahm < zahl * .04) { const z = zuFrueh[bild + (l - 1)]; if (++ruhig >= 12 && l > 0 && (!z || jetzt - z[1] > z[0])) { rauf = jetzt; setzStufe(l - 1); } } else ruhig = 0;
    zahl = lahm = summe = 0; }
  // gap: so viel fehlt bis zum unteren Rand, darüber wird die Seite verlängert. sock: grösste Lücke bisher, so weit oben bleiben die Knöpfe, damit nichts springt
  let viewH = innerHeight; const sock = store.get('sockel', {}), mass = () => $('mass').offsetHeight || innerHeight;
  // Jede Grössenänderung leert die Zeichenfläche. Darum mitten im Spiel nur vormerken (neu) und vor dem nächsten Bild ausführen, sonst blitzt es schwarz
  let neu = false, leer = false;
  // Die Seite darf nie verschoben sein, sonst liegen Bild und Tippflächen auseinander
  const gerade = () => { if (scrollX || scrollY || document.body.scrollTop || document.documentElement.scrollTop) { scrollTo(0, 0); document.body.scrollTop = document.documentElement.scrollTop = 0; } }; for (const e of ['scroll', 'touchstart', 'pageshow', 'orientationchange', 'focus']) addEventListener(e, gerade, { capture: true, passive: true }); visualViewport?.addEventListener('scroll', gerade);
  let masse = ''; function resize() { gerade(); neu = false; const w = innerWidth, ih = mass(), full = navigator.standalone ? (ih > w ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)) : 0, gap = full - ih > 0 && full - ih <= 100 ? full - ih : 0, h = viewH = ih + gap, lage = h > w ? 'hoch' : 'quer'; if (gap > (sock[lage] ?? 0)) { sock[lage] = gap; store.set('sockel', sock); } const so = navigator.standalone ? sock[lage] ?? 0 : 0;
    for (const [k, v] of [['--voll', h], ['--so', so], ['--seite', h - so], ['--h1', (h - so) / 100]]) document.documentElement.style.setProperty(k, v + 'px'); for (const n of [820, 390]) document.documentElement.classList.toggle('n' + n, h - so <= n); /* feste Masse, egal welche Höhe das iPhone gerade meldet */ document.documentElement.classList.toggle('sock', so > 0); document.body.classList.toggle('app', !!navigator.standalone); cam.aspect = w / h; document.body.classList.toggle('px', px);
    const jetzt = [w, h, devicePixelRatio, px, bild, ratio, fein, level()].join(); if (jetzt === masse) return; masse = jetzt; leer = true; // gleich gross wie vorher: Bild stehen lassen, neu anlegen kostet am Handy einen Ruck
    if (px) { // rund 160 Bildpunkte auf der kurzen Seite, hochskaliert wird per CSS
      const dpr = devicePixelRatio || 1, cell = Math.max(1, Math.round((Math.min(w, h) * dpr) / 160)) / dpr, lw = Math.round(w / cell), lh = Math.round(h / cell);
      gl.setPixelRatio(1); gl.setSize(lw, lh, false); pixel.rt.setSize(lw, lh); puffs.m.uniforms.uS.value = leaves.u.uS.value = bubbles.u.uS.value = flies.u.uS.value = lh * .8; ink.size(w, h, 1 / cell); return;
    }
    let q = ratio; if (bild === 'retro') { film ??= new Film(); if (!fein) q = Math.min(q, Math.max(.8, 660 / Math.min(w, h))) * STUFEN.retro[level()]; film.size(Math.round(w * q), Math.round(h * q)); } if (bild === 'normal') { real ??= new Real(gl); q = fein ? Math.min(q, 1900 / Math.max(w, h)) : Math.max(.6, Math.min(q, 1.75) * STUFEN.normal[level()]); real.stufe(fein ? 0 : level()); real.size(Math.round(w * q), Math.round(h * q)); } // Auflösung wie am Automaten
    gl.setPixelRatio(q); gl.setSize(w, h, false); puffs.m.uniforms.uS.value = leaves.u.uS.value = bubbles.u.uS.value = flies.u.uS.value = h * q * .8; ink.size(w, h, Math.min(ratio, 1.5)); }
  // Bilder vor der Fahrt auf die Grafikkarte laden, eines pro Bild, sonst ruckelt es beim ersten Haus oder beim ersten fremden Auto
  let getippt = -1e4; for (const e of ['pointerdown', 'touchstart']) addEventListener(e, () => { getippt = performance.now(); }, { capture: true, passive: true });
  const bereit = (g) => { gl.setRenderTarget(px ? pixel.rt : bild === 'retro' ? film.rt : real.main); gl.compile(g, cam, scene); gl.setRenderTarget(null); };
  const geladen = new WeakMap(), offen = []; let suchen = 0, fuer = '', bauen = []; function vorladen() {
    // Zeichenprogramme aller Autos für diesen Look übersetzen, ein Auto pro Bild. Sonst passiert es, wenn das Modell zum ersten Mal entgegenkommt
    if (bild === 'normal' && !echt) return; if (fuer !== bild) { fuer = bild; const da = new Set(world.chunks.values()); bauen = [...models.map((m) => m.root), ...scene.children.filter((o) => !da.has(o) && !models.some((m) => m.root === o))]; /* auch Scheinwerferschein, Rauch und Feuer: sonst hakt es beim ersten Gegenverkehr */ } const M = bauen.shift(); if (M) { if (echt) realize(M); bereit(M); return; } const K = crowd.kinds.find((p) => p && p.fuer !== bild); if (K) { K.fuer = bild; const g = new THREE.Group(); for (const p of K) g.add(p.k === 'line' ? new THREE.LineSegments(p.g, p.mat) : new THREE.Mesh(p.g, p.mat)); if (echt) realize(g); bereit(g); return; }
    if (!offen.length && --suchen < 0) { suchen = 30; const nimm = (t) => { const i = t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && !t.isDataTexture && t.image; if (!i || t.version < 1 || geladen.get(t) === t.version || i.complete === false || !(i.width > 0)) return; geladen.set(t, t.version); offen.push(t); }, mat = (m) => { if (!m) return; nimm(m.map); for (const k in m.uniforms) nimm(m.uniforms[k]?.value); };
      for (const m of Object.values(world.m)) mat(m); scene.traverse((o) => { if (o.material) for (const q of Array.isArray(o.material) ? o.material : [o.material]) mat(q); }); }
    const t = offen.shift(); if (t) gl.initTexture(t);
  }
  const frisch = () => { for (const g of world.chunks.values()) if (g.userData.echt !== echt) { g.userData.echt = echt; realize(g); } }; // Abschnitte, die erst nach einem Look-Wechsel gebaut wurden
  // Fotomodus: Unschärfe und Farben. Pixel Art bekommt sie vor dem Raster, die anderen Looks ganz am Schluss
  // Filter beim Fahren: einer der Filter aus dem Fotomodus oder der eigene Look von dort. Ohne Filter kostet es nichts
  let mein = store.get('meinlook', null), filter = store.get('filter', 0), spielW = null; if (!mein || typeof mein !== 'object' || FARBEN.some((k) => !(mein[k] >= 0 && mein[k] <= 1))) mein = null; if (filter !== 'mein' && !(Number.isInteger(filter) && filter > 0 && filter < FILTER.length)) filter = 0;
  let weich = clamp(+store.get('unschaerfe', 0) || 0, 0, 1); const setzWeich = (v) => { weich = clamp(v, 0, 1); store.set('unschaerfe', weich); setzFilter(filter); };
  const setzFilter = (f) => { filter = f === 'mein' && !mein ? 0 : f; spielW = filter === 'mein' ? { ...glatt(), ...mein, blur: weich } : filter || weich ? { ...glatt(), filter: filter / (FILTER.length - 1), blur: weich } : null; store.set('filter', filter); }; setzFilter(filter);
  const korn = () => (photo || ink.calm ? 0 : Math.floor(performance.now() / 45) % 61); // beim Fahren lebt das Filmkorn, sonst sähe es aus wie Schmutz auf der Scheibe
  // Schärfe: im Foto rund um das Auto, beim Fahren auch die nahe Strasse davor, sonst sieht man die Kurve nicht. Vom Fahrersitz aus ist nur die Ferne weich
  const mitteA = new THREE.Vector3(), imBild = () => { mitteA.copy(model.root.position).project(cam); return mitteA.z < 1 && Math.abs(mitteA.x) < 1 && Math.abs(mitteA.y) < 1; }; // fliegt die Kamera frei, bleibt das Auto scharf, solange es im Bild ist
  const innen = () => !photo && mode === 'drive' && riding() && view > 1, punkt = () => (photo && !(photo.free && imBild()) ? photo.weit ?? 8 : innen() ? 6 : cam.position.distanceTo(model.root.position)), schaerfe = () => (photo ? [2.4, 2.4] : innen() ? [99, 22] : hoch > .5 ? [5, 9] : [2.4, 18]), proben = () => (fein ? 150 : photo ? 44 : px ? 28 : bild === 'normal' ? [22, 20, 18, 15, 12, 10][level()] : 20);
  let lab = null, labor = null, entW = null; const kammer = () => { const w = entW = photo ? photo.w : spielW && weich && hoch > .01 ? { ...spielW, blur: Math.min(1, weich * (1 + .6 * hoch)) } : spielW, /* von oben ist alles kleiner, da braucht es mehr */ on = !!lab?.an(w) || (w && (lab ??= new Lab()).an(w)), z = on && w.blur > .004, G = gl.domElement; if (px) tiefe(pixel.rt, !!z); else if (bild === 'retro' && film) tiefe(film.rt, !!z); labor = null; if (!on || (bild === 'normal' && !(real?.ready && real.ok))) return;
    const b = G.width, h = G.height; if (px) { lab.out.setSize(b, h); labor = (t, d) => { lab.entwickle(gl, t, d, cam, w, punkt(), proben(), lab.out, b, h, korn(), ...schaerfe()); return lab.out.texture; }; } else { lab.klein(!photo && w.blur > .004); lab.rt.setSize(b, h); labor = lab.rt; } };
  const fertig = () => { if (labor?.isWebGLRenderTarget) lab.entwickle(gl, labor.texture, entW.blur > .004 ? (bild === 'retro' ? film.rt : real.main).depthTexture : null, cam, entW, punkt(), proben(), null, labor.width, labor.height, korn(), ...schaerfe()); };
  const draw = () => (leer = false, dress(), stage(), frisch(), baeume3(), kammer(), malen0(), fertig());
  const malen0 = () => (px ? pixel.render(gl, scene, cam, labor) : bild === 'retro' ? film.render(gl, scene, cam, ink.calm || photo || opening || (mode !== 'drive' && mode !== 'pause') ? 0 : clamp((car.v - 14) / 34, 0, 1) + (car.boost > 0 ? .35 : 0), sun, labor) : bild === 'normal' && real?.ready && real.ok ? shoot3d() : gl.render(scene, cam));
  // Ab hier steht statt des 3D-Baums ein Bild. Am Handy etwas früher. Pixel Art bleibt gemalt
  const WEIT = HANDY ? [58, 74] : [78, 98]; const baeume3 = () => { const FERN = bild === 'normal' && level() > 2 ? (level() > 4 ? [24, 34] : [38, 50]) : WEIT; if (px) U.uNah.value.set(-2, -1); else { U.uNah.value.set(...FERN); natur(true); } world.baumNah(cam.position, px ? 0 : FERN[1]); };
  const paintAs = (v) => { bild = v; px = v === 'pixel'; if (echt && v !== 'normal') { echt = false; looks(false, scene); } retro(v !== 'pixel', v === 'normal'); resize(); }
  // «Realistic»: was gemalt oder gemogelt ist (Himmel, Lichtkegel, runde Schatten, Lichtbahnen), bleibt weg, dafür rechnet real.js alles aus
  let real0 = 0, teile = 0, takt = 0; function shoot3d() {
    wolkenmeer(scene, cam, track.fly && track.lift(car.s) > 8 ? track.at(car.s).y - track.lift(car.s) + CLOUD : null);
    { const k = Math.round((car.s - DACH[0]) / 60), an = sun < .5 && !track.fly && mode !== 'garage' && track.scene?.(k) === 'tank'; if (an) { const q = track.at(k * 60 + DACH[0]); U.uDach.value.set(q.x + Math.cos(q.a) * DACH[1], q.y + DACH[2], q.z + Math.sin(q.a) * DACH[1], 1.3 * (1 - sun * 2)); } else U.uDach.value.w = 0; } // Licht der Tankstelle auf den Autos
    if (!echt) { echt = true; looks(true, scene); U.uDeep.value = real.ao.texture; } frisch(); const kids = scene.children.length + (dressed ? 1e4 : 0) + crowd.used.size * 100; if (kids !== teile || !(++takt % 40)) { teile = kids; realize(scene); } /* später gebaute Teile */
    const b = track.fly ? 'stadt' : track.biome(spot()), t = performance.now(), dt = clamp((t - real0) / 1000, .004, .05), city = b === 'stadt' || b === 'himmel' ? 1 : 0; real0 = t; cityK += (city - cityK) * (photo || mode === 'garage' ? 1 : .03); const boxes = [[car, model], ...(foe ? [[foe, foeM]] : []), ...(flow ? flow.cars.slice(0, 4).map((c) => [c, models[c.model]]) : [])].map(([c, m]) => ({ id: m.root.id, m: m.root.matrixWorld, size: [c.spec.box[1] + .22, 1.35, c.spec.box[0] + .25] }));
    real.render(gl, scene, cam, { vor: photo ? 0 : hoch * 14, tief: photo?.free ? track.at(spot()).y : car.y, dt, ziel: labor, gain: mode === 'garage' ? 2.3 : 1, day: early() ? .5 : sun, wet: rainK, city: track.fly && track.lift(car.s) > 38 ? cityK * .25 : cityK, still: !!photo || mode === 'pause' || mode === 'garage' || ink.calm, mirror: rainK > .05 || b === 'reis' || b === 'strand' || b === 'stadt' || b === 'vorort', near: !!city, close: mode === 'garage' || (photo && !photo.free), boxes, chunks: world.chunks.values(), hide: [dome, heaven, times.dusk, shades.o, ghosts.o, ...beams, ...trails.map((q) => q.o)] });
  }
  const home = {}; // Strecke der Garage, bleibt beim Autowechsel stehen
  function setup(seed) {
    shut();
    vs = want.vs && !skyway; cop = want.cop && !vs && !skyway; akina = want.akina; free = skyway || cop || (want.free && !vs); crowd.clear(); bursts.clear(); weather = want.weather; places = want.places; seen = '';  burning = 0; blown = null; blaze.clear(); pyro.clear(); U.uBlaze.value = U.uChar.value = 0;
    const inn = mode === 'garage', race = vs && !inn, same = inn && home.track && world.track === home.track; track = inn ? (home.track ??= Track.street()) : skyway ? new SkyTrack(seed) : race && akina ? new Akina(seed, timeOf(places) === true) : new Track(seed, race, places); if (track.day) blue(); rains = dryBeach(track, forecast(seed, inn && weather === 'zufall' ? 'klar' : weather)); if (skyway) { const r0 = rains; rains = (s) => s < TAKE + 150 && r0(s); } pour = rains(6); rainK = +pour; wet = pour; track.free = free; const hetz = cop && !inn, hunt = hetz && !!CARS[sel].siren; foeI = race ? rival() : hetz ? (hunt ? raser() : POLIZEI) : -1; car = newCar(track, { ...CARS[sel] }, wet, -LANE, hetz ? 56 : START); car.assist = inn ? 0 : HELP[hilfe]; car.fixed = fixed; car.valet = true; puffT = 0; smoking = wreck = false; run = newRun(wet, free); foe = duel = foeM = way = park = jagd = null; for (const c of ['jagd', 'hunt']) document.body.classList.toggle(c, c === 'jagd' ? hetz : hunt); orbE = panE = 0; lit = 1; flow = race || inn || skyway ? null : new Traffic(track, busy); jams(); if (hetz) { jagd = new Chase(car, hunt); flow.most = MOST - 1; if (!hunt) { flow.polizei = { at: Infinity, spec: CARS[POLIZEI], kind: kindOf(POLIZEI) }; crowd.warm([kindOf(POLIZEI)]); } verfolger(hunt ? 104 : START, 0); } $('nova').style.background = '#e6f3ff'; zone0 = track.zone; day0 = track.day; rain0 = rains; epoch(0); leap = nova = ice = 0; cool = 8; document.body.classList.toggle('time', !!CARS[sel].fly); document.body.classList.toggle('wing', !!CARS[sel].fly && !track.fly && !hetz); { const S = !!car.spec.siren; document.body.classList.toggle('sirene', S && !track.fly); $('fly').textContent = S ? 'Siren' : 'Fly'; $('fly').setAttribute('aria-label', S ? 'Siren on or off' : 'Fly or land'); if (S) $('fly').classList.toggle('on', sirene); } abstellen(inn ? [[sel ? 0 : 1, BAY, DEEP, Math.PI / 2]] : []); beams.forEach((b, i) => (b.visible = race && !i));
    mot = new Motor(CARS[sel].id, CARS[sel]); tyres = new Tyres(); foeEar = race || hetz ? new Motor(CARS[foeI].id, CARS[foeI]) : null;
    if (race) { foe = newCar(track, rivalSpec(CARS[foeI], CARS[sel], (akina ? [.925, 1.09, .985][hilfe] : .925) /* auf der echten Strasse am Haruna geht es flüssiger, da braucht der Gegner mehr */ + Math.random() * .03 - .022 * Math.min(4, store.get('pech', 0))), wet, LANE, START); foeM = models[foeI]; foeM.k = rainK; duel = new Duel(car, foe, 1); } /* pech: Niederlagen am Stück, der nächste Gegner ist etwas schwächer */ rainy(0);
    flew = false; camAlt = 0; document.body.classList.toggle('sky', !!track.fly); { const o = CARS.map((_, i) => i).filter((i) => i !== sel && !CARS[i].fly && CARS[i].id !== 'king'), kd = track.fly ? o.map(kindOf) : []; gaeste = (track.guests ?? []).map(({ s, d, i }) => { const l = o.filter((k) => k !== foeI), c = l[i % l.length], P = track.at(s), kind = kindOf(c); crowd.parts(kind); return { id: 'gast' + i, kind, spec: CARS[c], s, x: P.x + Math.cos(P.a) * d, y: P.y + .03, z: P.z + Math.sin(P.a) * d, phi: P.a + Math.PI / 2 + (i % 2 ? .05 : -.04), rx: 0, rz: 0, h: 0, back: i % 3 !== 1 }; }); /* Zuschauer am Ziel von Akina, Nase zur Strasse */ for (const k of kd) crowd.parts(k); show.start(track, kd, track.fly ? o.map((i) => CARS[i]) : []); }
    if (!same) world.reset(track, inn ? track.home + SHOW : 0); trails.forEach((t) => t.clear()); skids.clear(); ink.clear(); cama = 0; roll = 0; boosted = false; air(99); pose(0); hud();
  }
  // Verfolgungsjagd: der nächste Wagen kommt. Raser: irgendein Auto ausser Streife, Twingo und DeLorean, das nicht gerade im Verkehr fährt
  const raser = () => { const o = CARS.map((_, i) => i).filter((i) => i !== sel && !CARS[i].siren && !CARS[i].fly && CARS[i].id !== 'king' && !flow?.cars.some((c) => c.model === i)); return o[(Math.random() * o.length) | 0]; };
  function verfolger(s, v) {
    if (jagd.hunt && jagd.count) { foeI = raser(); foeEar = new Motor(CARS[foeI].id, CARS[foeI]); } track.ensure(s + 60); foe = newCar(track, chaseSpec(CARS[foeI], CARS[sel], jagd.heat, jagd.hunt), wet, LANE * .6, s); foe.wet = rainK; foe.v = v; foeM = models[foeI]; foeM.k = rainK; trails[2].clear(); trails[3].clear(); jagd.enter(foe);
  }
  // Was in der Jagd passiert ist: abgehängt, gestellt, gefasst oder entwischt
  function neues(dt) {
    if (foe) { jagd.lohn = (jagd.lohn ?? 0) + dt * 40 * jagd.heat; const p = Math.floor(jagd.lohn); jagd.lohn -= p; run.score += p; } // Punkte für jede Sekunde mit der Streife im Nacken
    for (const e of jagd.news.splice(0)) {
      if (e === 'lost' || e === 'got') {
        const plus = 1500 * (jagd.heat - 1); run.score += plus; car.harm = Math.max(0, car.harm - .2); foe = null; toast((e === 'lost' ? 'Lost them' : 'Arrested') + ' +' + num(plus)); snd.blip([523, 659, 784, 1047], .1); navigator.vibrate?.([30, 40, 30]); trails[2].clear(); trails[3].clear(); if (flow.polizei && jagd.heat > 1 && flow.polizei.at === Infinity) flow.polizei.at = car.s + 260;
      } else return gefasst(e);
    }
    if (!foe && jagd.wait <= 0 && !early()) { verfolger(jagd.hunt ? car.s + 190 : Math.max(0, car.s - 115), car.v * (jagd.hunt ? .9 : 1.06)); toast(jagd.hunt ? 'New speeder ahead' : 'Police behind you'); }
  }
  function gefasst(art) {
    cash(); const r = way = book(); r.jagd = art; if (art === 'away') foe = null; mode = 'end'; document.body.dataset.mode = 'arrive'; release(); acc = 0; dark(); orbE = 0; car.up = false; ink.clear(); toast('');
    document.body.classList.add('goal', 'lost'); txt('count', art === 'busted' ? 'Busted!' : art === 'away' ? 'Got away' : 'Wrecked'); $('count').classList.remove('on'); void $('count').offsetWidth; $('count').classList.add('on'); snd.boom(1); snd.blip([440, 330, 220]); navigator.vibrate?.(60);
    setTimeout(() => { if (way === r && mode === 'end') { $('count').classList.remove('on'); finish(); } }, 2800);
  }
  const rival = () => { const o = CARS.map((_, i) => i).filter((i) => i !== sel); return foeSel >= 0 && foeSel !== sel ? foeSel : o[(Math.random() * o.length) | 0]; };
  // Regen kommt und geht: die Tropfen, die nasse Strasse und der Grip ändern sich zusammen über ein paar Sekunden
  function rainy(dt) {
    if (dt) { const now = rains(car.s); if (now !== pour) { pour = now; if (mode === 'drive' && !way) toast(now ? 'Rain' : 'Rain stops'); } rainK = clamp(rainK + (pour ? dt / WETTING : -dt / DRYING), 0, 1); }
    wet = rainK > .5; car.wet = run.wet = U.uWet.value = rain.u.uK.value = rainK; if (foe) foe.wet = rainK; rain.o.visible = rainK > .02; for (const [i] of stand) if (dt) cover(models[i], dt);
  }
  // Entgegenkommende Autos: Scheinwerfer, Hupe, Warnung am Rand, Rauch nach dem Unfall
  function oncoming(dt) {
    let near = 1e3, slow = 1e3; glows.forEach((g, i) => { const c = flow?.cars[i]; g.o.visible = !!c && !c.crashed && sun < .5; if (!c) return; const m = models[c.model], left = c.s - car.s;
      if (c.crashed) { if (c.crashed < 6 && Math.random() < dt * 14) { v3.set((Math.random() - .5) * .8, .9, (m.eyes?.[2] ?? -1.9) + .3).applyMatrix4(m.body.matrixWorld); puffs.emit(v3.x, v3.y, v3.z, { size: .25, grow: 1, max: .8, spark: .2, vy: 1.1 }); } return; }
      g.set(m.body.matrixWorld, ...(m.eyes ?? [.54, .66, -2.1]), cam.position.distanceTo(m.root.position)); if (c.dir > 0) { g.o.visible = false; if (left > 0 && Math.abs(c.d - car.d) < 2.4) slow = Math.min(slow, left); return; } if (left > 0) near = Math.min(near, left); if (!c.honk && left < 75 && left > 0 && car.d > 0) { c.honk = true; snd.horn(); } });
    const on = near < (LEVELS[flow?.level]?.warn ?? 210), up = slow < Math.max(30, (car.v - 14) * 3.2), j = flow?.jam.find((c) => c.s > car.s - 4); if (j && !j.told) { for (const c of flow.jam) c.told = true; snd.horn(); } if (on || up || j) txt('warn', j ? (j.steht ? 'Roadblock' : 'Jam') + (j.dir < 0 ? ', keep left' : ', keep right') : up && slow < near ? 'Car ahead' : 'Oncoming car'); $('warn').classList.toggle('on', car.alt < OVER && (on || up || !!j) && mode === 'drive');
  }
  // Stimmung der Landschaft: Nebelfarbe, Himmel, Blütenblätter und Glühwürmchen
  const GREY = new THREE.Color(0x101a30), PINK = new THREE.Color(1, .74, .85), NOON = new THREE.Color(0x0b5fc4), DIM = new THREE.Color(.56, .64, .7), tone = new THREE.Color(), LEAF = new THREE.Color(.5, .72, .34), hue = new THREE.Color();
  // Eine andere Zeit einstellen: Himmel, Regen und Landschaft
  const early = () => !!ERAS[era].west; let zone0 = null, rain0 = null, day0 = false;
  function epoch(n) { era = n; const E = ERAS[n]; times.set(E);  rains = E.west ? () => false : rain0; }
  const spot = () => (photo?.free ? photo.s : car.s); // dort gelten Landschaft und Sonne: beim Auto oder bei der freien Kamera
  function air(dt, soft = dt) { // soft: Zeit für Licht und Farben, im Fotomodus läuft nur sie weiter
    const b = track.fly ? (track.lift(car.s) > 38 ? 'himmel' : 'stadt') : track.biome(spot() + (mode === 'garage' || photo?.free ? 0 : 25)), E = ERAS[era], B = E.fog && !way ? E : LAND[b] ?? HIMMEL, k = 1 - Math.exp(-soft * (photo ? 5 : 1.3)); hue.fromArray(B.fog);
    // Tag: helle Luft, weite Sicht; vor der Stadt wird es golden und dann Nacht. Im Ödland ist es Tag bis zur Druckwelle
    const D = E.day ?? DAY[b] ?? DAY.vorort, to = photo && photo.sun !== null ? photo.sun : mode === 'garage' || track.fly ? 0 : track.sun(spot()); sun += (to - sun) * (1 - Math.exp(-soft * (photo ? 12 : 2))); if (soft > 9 || Math.abs(to - sun) < .002) sun = to; const gold = 4 * sun * (1 - sun);
    U.uDay.value = sun; crowd.day = sun > .5; pixel.mode(!!E.west || pyro.o.visible, sun > .02); pyro.u.uPix.value = +px; if (sun > 0) blue(); if (heaven) { heaven.visible = sun > .004; heaven.position.copy(dome.position); const h = heaven.material.uniforms; h.k.value = Math.min(1, sun * 1.8); h.gold.value = Math.min(1, gold * 1.25) * (sun < .5 ? 1 : gold); h.tint.value.lerp(tone.fromArray(D.sky).multiplyScalar(1 - .3 * rainK), soft > 9 ? 1 : k); gl.setClearColor(tone.set(0x050a1a).lerp(bild === 'retro' ? ZENIT.setRGB(.33, .48, .70).multiply(h.tint.value) : NOON, sun * sun)); }
    hue.lerp(tone.fromArray(D.fog).lerp(DIM, .5 * rainK), sun).lerp(tone.fromArray(GOLD), gold * .7); U.uHaze.value += (1 - .42 * sun * (1 - .5 * rainK) - U.uHaze.value) * k; hue.lerp(GREY, .4 * rainK * (1 - sun)); U.uFog.value.lerp(hue, k); dome.material.color.lerp(hue.fromArray(B.sky), k); times.update(dt, cam, track, car.s, !!way);
    leaves.update(dt, b === 'sakura' ? 1 - .5 * rainK : b === 'bambus' ? .12 : 0, cam.position, b === 'sakura' ? PINK : b === 'bambus' ? LEAF : null); bubbles.update(dt, sun * (bild === 'normal' ? 0 : b === 'strand' ? 1 : b === 'vorort' ? .12 : 0) * (1 - rainK), cam.position); ghosts.update(cam, sun * (1 - rainK) * .8); flies.update(dt, pour ? 0 : b === 'reis' ? 1 - sun : b === 'bambus' ? .3 : 0, cam.position);
    if (mode === 'drive' && track.mixed && !skyway && !way && car.s > 40 && b !== seen) { seen = b; toast(B.name); }
  }
  function pose(dt) {
    if (mode === 'garage') { const q = opening && slide(opening.t); car.s = track.home + SHOW - (q ? q.back : 0); car.d = -LANE + (q ? q.side : 0); if (q) { car.phi = track.at(car.s).a; car.v = q.v; car.beta = q.beta; car.drift = q.beta > .12 ? 1 : 0; car.braking = q.brake; } const p = track.at(car.s); car.x = p.x + Math.cos(p.a) * car.d; car.z = p.z + Math.sin(p.a) * car.d; }
    model = models[sel]; models.forEach((m, i) => (m.root.visible = i === sel || (!!foe && i === foeI) || !!flow?.cars.some((c) => c.model === i) || (stand.some((q) => q[0] === i) && car.s > track.home - 330)));
    glim = mode === 'count' ? glimmer(3 - count) : 1; own = lamp === null ? lit * (1 - clamp((sun - .35) / .2, 0, 1)) : lamp ? lit : 0; U.uOn.value = own * glim * (opening ? .45 : 1); bulbs(); if (mode === 'count') popO = Math.max(0, popK); else flaps(dt); popK += ((own < .5 || (track.fly && track.lift(car.s) < .12) ? 0 : 1) - popK) * (1 - Math.exp(-dt * 5)); stellen(car, model, dt); if (foe) { stellen(foe, foeM, dt); const B = beams[jagd ? MOST - 1 : 0]; throwBeam(jagd ? MOST - 1 : 0, foeM); /* in der Jagd gehört der letzte Lichtkegel ihm, die anderen dem Verkehr */ if (mode === 'count') B.visible = glim > .5 && sun < .5; else B.visible = others() && !leap; } dazzle(); shades.update([...(foe ? [foe] : []), ...(flow?.cars ?? []), ...(flow?.jam ?? [])], track, sun);
    if (flow) beams.forEach((b, i) => { if (jagd && foe && i === MOST - 1) return; const c = flow.cars[i]; b.visible = !!c && !c.crashed && others(); if (c) { stellen(c, models[c.model], dt); throwBeam(i, models[c.model]); } });
    { const l = photo?.leer ? [] : gaeste.length && Math.abs(car.s - gaeste[0].s) < 420 ? gaeste : flow?.jam ?? []; if (l.length || crowd.used.size) crowd.update(l, track, cam.position); } if (track.fly) { const l = show.update(dt, car, way); crowd.update(photo?.leer ? [] : l, track, cam.position); } else show.o.visible = false;
    const p = track.at(car.s), g = (track.at(car.s + 2).y - p.y) / 2, h = head(car);
    U.uBox.value.set(car.spec.box[1] + .04, car.spec.box[0] - .1); U.uCar.value.set(car.x, p.y + car.alt, car.z); U.uF.value.set(Math.sin(h), g, -Math.cos(h)); U.uR.value.set(Math.cos(h), 0, Math.sin(h)); U.uBrake.value += (((car.braking || car.slow > .4) && lit === 1 ? 1 : 0) - U.uBrake.value) * .3;
  }
  // Licht einschalten im Countdown: zuerst dunkel, die Klappen gehen auf, dann springt das Licht an, blendet kurz und beruhigt sich
  const ON = .5, glimmer = (t) => (t < ON ? 0 : Math.min(1, (t - ON) / .07) * (1 + .75 * Math.exp(-(t - ON) * 6.5)));
  // Licht der anderen Autos: nachts immer an, am Tag nur auf dem Foto, wenn auch das eigene an ist
  let popO = 0; const flaps = (dt) => { popO += (+others() - popO) * (1 - Math.exp(-dt * 5)); }; // ihre Klappscheinwerfer
  const others = () => sun < .5 || (!!photo && own > .5);
  function dazzle() { // Schein in der Linse, nur solange die Kamera von vorn ins Licht schaut. Auf dem Foto auch rot von hinten und bei allen anderen Autos
    const l = [], side = (p, h) => { const dx = cam.position.x - p.x, dz = cam.position.z - p.z; return (Math.sin(h) * dx - Math.cos(h) * dz) / (Math.hypot(dx, dz) || 1); }, white = (p, h) => { const f = clamp((side(p, h) - .1) / .7, 0, 1); if (f > 0) l.push([p, f * glim * (ink.calm ? .6 : 1) * (1 - .2 * sun)]); }, red = (p, h) => { const f = clamp((-side(p, h) - .15) / .6, 0, 1); if (f > 0) l.push([p, -f * .8]); };
    const quer = mode === 'drive' && !photo ? Math.cos(head(car) - car.phi) : 1; if ((mode === 'count' || opening || photo || mode === 'garage' || quer < .35) && glim > .02 && (photo || sun < .5)) { // beim Fahren nur, wenn das Auto sich dreht oder rückwärts rollt
      const day = photo && sun > .5 && others(); for (const [c, m, on] of [[car, model, own > .5], ...(foe ? [[foe, foeM, others()]] : []), ...(day && flow ? flow.cars.filter((c) => !c.crashed).map((c) => [c, models[c.model], true]) : [])]) if (on) { for (const { o, c: q } of m.lens) white(o.localToWorld(q.clone()), head(c)); if (photo || (mode === 'garage' && !opening)) for (const q of m.lamps) red(m.body.localToWorld(q.clone()), head(c)); }
      if (day) for (const c of flow?.jam ?? []) { const u = crowd.used.get(c.id); if (!u || c.crashed) continue; const m = crowd.models[c.kind], [x, y, z] = m.eyes ?? [.54, .62, -2.1]; for (const g of [-1, 1]) white(new THREE.Vector3(g * x, y, z - .1).applyMatrix4(u.g.matrix), c.phi); for (const q of m.lamps) red(q.clone().applyMatrix4(u.g.matrix), c.phi); }
    } if (sirM && !ink.calm && track.at(car.s)) for (const [i, q] of sirM.sirene.licht.entries()) { const p = q.clone().applyMatrix4(sirM.body.matrixWorld), a = Math.atan2(cam.position.x - p.x, cam.position.z - p.z), t = U.uT.value * 8.8, g = Math.max(0, Math.cos(a - (i ? t : -t - 1.6))) ** 7; if (g > .04) l.push([p, -g * (1.7 - .8 * sun)]); } const near = ([p]) => (p.x - cam.position.x) ** 2 + (p.z - cam.position.z) ** 2; if (l.length > 64) l.sort((a, b) => near(a) - near(b)); U.uVorn.value += ((quer < .35 ? 1 : 0) - U.uVorn.value) * .15; /* rollt das Auto rückwärts auf die Kamera zu, sieht man sonst nur den dunklen Fleck gleich vor der Stossstange */ const sanft = !!sirM || quer < .35 || photo || (mode === 'garage' && !opening); flare.set(sanft ? [] : l); shine.set(sanft ? l : []);
  }
  function throwBeam(i, m) { beams[i].matrix.copy(m.root.matrixWorld); beams[i].matrixWorldNeedsUpdate = true; }
  function stellen(c, m, dt) { // ein Auto auf die Strasse stellen
    const p = track.at(c.s), g = (track.at(c.s + 2).y - p.y) / 2, h = head(c), r = m.root;
    r.rotation.order = 'YXZ'; r.position.set(c.x, p.y + c.alt, c.z); r.rotation.set(Math.atan(g * Math.cos(h - p.a)) + (c.air ? c.climb / Math.max(15, c.v) * .8 : 0), -h, 0);
    m.body.rotation.z = clamp(c.beta * .09 + c.steer * c.v * .0012 + (c.spin ? c.whirl * .02 : 0), -.1, .1); m.nose = (m.nose ?? 0) + ((c.braking ? -.025 : .008) - (m.nose ?? 0)) * (1 - Math.exp(-dt * 9)); m.body.rotation.x = m.nose + launch * .035; /* nickt weich ein */ if (c.air) { m.body.rotation.z -= c.air * (c.steer * .34 + clamp(c.k * c.v, -1, 1) * .16); m.body.rotation.z += Math.sin(U.uT.value * 1.7) * .018 * c.air; } if (burn) m.body.rotation.z += (Math.random() - .5) * .014 * burn;
    for (const w of m.wheels) { w.sp.rotation.x -= ((c.v / (m.R ?? .31)) * (w.front ? 1 : c.drift ? 1.5 : 1) + (w.front ? 0 : burn * 60)) * dt; if (w.front) w.st.rotation.y = photo?.w && c === car && photo.w.wheels !== .5 ? (.5 - photo.w.wheels) * 1.4 : -(c.drift ? -c.beta * .75 + c.steer * .1 : c.steer * .4); }
    m.pop?.(m.fly && !track.fly ? clamp((c.alt ?? 0) / .9, 0, 1) : Math.max(0, c === car || mode === 'count' ? popK : popO)); m.fly?.(track.fly ? track.lift(c.s) + c.alt : c.alt ?? 0); if (m.thrust) { const t = c === car ? Math.max(.95 * clamp((c.air ?? 0) * 1.2, 0, 1), surge, trail > 0 ? 1 : 0, lamp === false ? 0 : .1 + .3 * clamp(c.v / 40, 0, 1)) : .2; m.power = (m.power ?? 0) + (t - (m.power ?? 0)) * (1 - Math.exp(-dt * 7)); m.thrust(m.power * (.92 + .08 * Math.sin(U.uT.value * 41))); } /* Licht aus den Düsen: wenig beim Fahren, voll in der Luft und vor dem Zeitsprung */ if (c === car && leap) r.visible = false; cover(m, dt); m.seat?.(c !== car || !blown); m.brake((c.braking || (mode === 'garage' && lamp !== false)) && (c !== car || lit === 1));
    if (c === car && blown) { const t = blown.t, u = clamp(t / .62, 0, 1); r.position.y += 3.4 * u * (1 - u); r.rotation.x += Math.sin(u * 3.14) * .2; m.body.rotation.z += Math.sin(u * 3.14) * blown.side * .3 + blown.side * .035 * u; } // hochgeschleudert
    m.lights((c === car ? own : c.crashed || !others() ? 0 : 1) * (c === car || c === foe ? Math.min(1, glim) : 1), sun, !!photo && sun > .5); r.updateMatrixWorld();
  }
  // Stoffverdeck: fährt bei Regen in gut anderthalb Sekunden zu, bei trockenem Wetter wieder auf
  function cover(m, dt) { if (!m.top) return; const to = pour ? 1 : 0, k0 = m.k ?? 0; m.k = k0 + clamp(to - k0, -dt / 1.6, dt / 1.6); if (m === model && m.k !== k0) { if (k0 === 1 - to) snd.hit(500, .5, .25); if (m.k === to) snd.hit(1500, .06, .4); } m.top(m.k); }
  // Licht von Hand: beim Fahren, in der Garage und im Fotomodus. Es bleibt so bis zum nächsten Start
  const LAMPS = [...document.querySelectorAll('.lamp')]; let shown = null;
  function bulbs() { const on = shines() && lit > 0; if (on === shown) return; shown = on; for (const b of LAMPS) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }
  function flick() { if (lit < 1 || mode === 'count') return; lamp = !shines(); if (photo) photo.auto = false; snd.start(); snd.hit(lamp ? 3200 : 1800, .05, .4); bulbs(); }
  // Fotomodus: die Welt steht still, die Kamera kreist frei um das Auto. Aus der Pause und aus der Garage
  function shoot(on) {
    if (on === !!photo) return; const inn = mode === 'garage';
    if (on) { if (!inn && (mode !== 'pause' || pause.was !== 'drive')) return; close(); snd.start(); const big = 1, port = cam.aspect < 1; photo = new Eye(inn ? orb : car.d - car.beta > 0 ? -.72 : .72, inn ? Math.max(.08, tilt) : .13, port, big); photo.bild = bild; photo.sun = null; photo.w = Object.fromEntries(Object.entries(REGLER).map(([k, r]) => [k, r[1]])); photo.w.time = sun; photo.w.rain = rainK; if (spielW) for (const k of [...FARBEN, 'blur']) photo.w[k] = spielW[k]; /* das Foto beginnt so, wie das Spiel gerade aussieht */ photo.f0 = photo.f; photo.nass = rainK; photo.old = [cam.position.clone(), cam.quaternion.clone(), cam.up.clone(), cam.fov]; held = null; fingers.clear(); keys.clear(); $('camt').classList.toggle('off', store.get('fotos', 0) > 2); }
    else { leeren(false); const { bild: p, old: o, sun: s, free: f } = photo; if (photo.auto) lamp = null; if (rainK !== photo.nass) { rainK = photo.nass; rainy(0); } if (inn) { orb = photo.turn; idle = 0; spin = 0; } photo = null; resize(); if (f && !inn) world.update(car.s, 99, BACK); if (p !== bild) paintAs(p); cam.position.copy(o[0]); cam.quaternion.copy(o[1]); cam.up.copy(o[2]); cam.fov = o[3]; settle(); if (s !== null || f) air(0, 99); trails.forEach((t) => (t.o.material.opacity = 1)); if (!inn) { pose(0); air(0); draw(); } }
    document.body.classList.toggle('photo', on); txt('cp', BILDER[bild]); document.body.classList.remove('mehr'); if (on) { resize(); waehle('time'); } else zeigRahmen();
  }
  // Zwei Finger schieben die Kamera frei durch die Welt, die Strecke wird um sie herum weitergebaut. Am Computer auch WASD oder Pfeile, Q und E
  function wander(dt) {
    const k = (a, b) => (has(...a) ? 1 : 0) - (has(...b) ? 1 : 0), inn = mode === 'garage';
    photo.roam(dt, [k(['d', 'arrowright'], ['a', 'arrowleft']), k(['e'], ['q']), k(['w', 'arrowup'], ['s', 'arrowdown'])], fingers.size > 0, car, track, head(car), inn ? [car.s - 200, car.s + 150] : [0, track.finish || track.home ? track.length - 120 : 1e9]); $('cback').hidden = !photo.free; if (!inn) world.update(spot(), 2, BACK);
  }
  function still() { const v = photo.view(car, track, head(car)); cam.up.set(0, 1, 0); cam.position.set(v.x, v.y, v.z); cam.fov = v.fov; cam.lookAt(...v.at); if (photo.w) cam.rotateZ((photo.w.tilt - .5) * -1.571); photo.weit = v.r; settle(); }
  // Fotomodus: Bilder drehen sich zur Kamera. Am Tag liegt unter dem Rand der Welt weites Land bis zum Horizont, so ist das Tal am Berg grün
  let land = null, sandy = null, landY = 0;
  function stage() {
    U.uFace.value = photo ? 1 : 0; const dry = early(), on = !!track && !track.fly && (dry ? !!photo?.free || hoch > .02 : sun > .02 || hoch > .02); if (land) land.visible = on; if (!on) return;
    if (!land) { const g = new THREE.CircleGeometry(700, 48); g.rotateX(-Math.PI / 2); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); land = new THREE.Mesh(g, landMat()); land.frustumCulled = false; land.renderOrder = -8; sandy = [land.material, world.m.sand]; scene.add(land); landY = NaN; }
    land.material = sandy[+dry]; const s = spot(); let y = Infinity; for (const m of [-120, 0, 110, 220, 330]) { const q = Math.min(track.length, Math.max(0, s + m)), P = LAND[track.biome(q)] ?? LAND.stadt; y = Math.min(y, track.at(q).y + Math.min(-1.8, P.l2, P.r2) - 1.4); } landY = !(Math.abs(landY - y) < 60) || y < landY ? y : landY + (y - landY) * .01; land.position.set(cam.position.x, landY, cam.position.z);
  }
  function frozen(dt) { wander(dt); flaps(dt); popK += ((own < .5 || (track.fly && track.lift(car.s) < .12) ? 0 : 1) - popK) * (1 - Math.exp(-dt * 5)); still(); pose(0); air(0, dt); if (photo.sun !== null) trails.forEach((t) => (t.o.material.opacity = 1 - .9 * sun)); glare(); rain.u.uC.value.copy(cam.position); draw(); }
  // Tag oder Nacht nur für das Foto, danach ist wieder die Zeit der Strecke
  function noon(v) { if (!photo) return; if (lamp === null && shines()) { lamp = true; photo.auto = true; } /* wer das Licht an hat, behält es am Tag */ photo.sun = photo.w.time = clamp(v, 0, 1); }
  // Alle Regler teilen sich eine Leiste: antippen wählt, der grosse Regler verstellt, − und + feiner
  let regler = 'time'; const chips = {}, feste = { filter: FILTER.length, frame: FRAME.length };
  function stelle(k, v) { if (!photo) return; v = clamp(v, 0, 1); if (feste[k]) v = stufe(v, feste[k]) / (feste[k] - 1); else if (Math.abs(v - REGLER[k][1]) < .025 && REGLER[k][1] === .5) v = .5; /* rastet in der Mitte ein */
    if (k === 'time') noon(v); else photo.w[k] = v; if (k === 'zoom') photo.f = photo.f0 / 2 ** ((v - REGLER.zoom[1]) * 2.6); if (k === 'rain') { rainK = v; rainy(0); } if (k === 'frame') zeigRahmen(); anzeige(); }
  function anzeige() { if (!photo) return; for (const k in chips) { const v = photo.w[k], an = k === 'time' ? photo.sun !== null : Math.abs(v - REGLER[k][1]) > .004, b = chips[k]; b.lastChild.textContent = REGLER[k][2](v); b.classList.toggle('an', an); b.setAttribute('aria-pressed', k === regler); } const da = verkehrDa(), t = $('p-traffic'); t.disabled = !da; t.lastChild.textContent = !da ? 'None' : photo.leer ? 'Off' : 'On'; t.classList.toggle('an', !!photo.leer); { const s = imSpiel(), leer = !lookAn(), q = $('p-spiel'); q.lastChild.textContent = s ? 'In game: on' : 'Use in game'; q.classList.toggle('an', s); q.disabled = leer && !s; } $('cs').value = Math.round(photo.w[regler] * 100); }
  function waehle(k) { regler = k; $('cz').classList.toggle('zeitbahn', k === 'time'); $('cs').setAttribute('aria-label', k === 'time' ? 'Time of day, from night to day' : REGLER[k][0]); document.body.classList.toggle('andere', k !== 'time'); const trocken = !!track && (track.fly || track.biome(spot()) === 'strand' || early()); chips.rain.disabled = trocken; anzeige(); }
  // Verkehr weg fürs Foto: solange er aus ist, kennt das Bild keinen. Auf dem Weg zurück ins Spiel stehen alle Autos wieder genau da, wo sie waren. Der Gegner im Rennen bleibt
  const verkehrDa = () => !!(photo?.flow ?? flow)?.cars.length || !!(photo?.flow ?? flow)?.jam.length || !!track?.fly || (gaeste.length > 0 && Math.abs(car.s - gaeste[0].s) < 420);
  function leeren(on) { if (!photo || !!photo.leer === on) return; photo.leer = on; if (on) { photo.flow = flow; flow = null; if (!foe) beams.forEach((b) => (b.visible = false)); } else { flow = photo.flow; photo.flow = null; } }
  // Diesen Look auch beim Fahren: nimmt Farben, Körnung, Filter und Unschärfe mit, nochmals tippen nimmt ihn wieder weg
  const lookAn = () => [...FARBEN, 'blur'].some((k) => Math.abs(photo.w[k] - REGLER[k][1]) > .004), imSpiel = () => !!spielW && [...FARBEN, 'blur'].every((k) => Math.abs(photo.w[k] - spielW[k]) < .004);
  function insSpiel() { if (!photo) return; if (imSpiel()) { weich = 0; store.set('unschaerfe', 0); setzFilter(0); } else { weich = photo.w.blur; store.set('unschaerfe', weich); const w = Object.fromEntries(FARBEN.map((k) => [k, photo.w[k]])), nur = FARBEN.every((k) => k === 'filter' || Math.abs(w[k] - REGLER[k][1]) < .004); if (nur) setzFilter(stufe(w.filter, FILTER.length)); else { mein = w; store.set('meinlook', mein); setzFilter('mein'); } } anzeige(); }
  // Bildformat: Balken ausserhalb, beim Auslösen wird zugeschnitten
  const schnitt = (b, h) => { const r = photo ? FRAME[stufe(photo.w.frame, FRAME.length)][1] : 0; return r ? (b / h > r ? [h * r, h] : [b, b / r]) : [b, h]; };
  function zeigRahmen() { const r = $('rahmen'), W0 = W(), H0 = Hh(), [b, h] = schnitt(W0, H0); r.hidden = !photo || (b === W0 && h === H0); r.style.cssText = `width:${b}px;height:${h}px;left:${(W0 - b) / 2}px;top:${(H0 - h) / 2}px`; }
  // Eigene Bedienung: das Spiel unterbindet Wischgesten auf der ganzen Seite, damit läge auch ein gewöhnlicher Regler lahm. Die ganze Fläche zählt, der Finger darf darüber hinausrutschen
  { const z = $('cz'); let id = null; const zu = (e) => { const b = $('cs').getBoundingClientRect(); stelle(regler, (e.clientX - b.left - 18) / Math.max(1, b.width - 36)); }; z.addEventListener('pointerdown', (e) => { id = e.pointerId; try { z.setPointerCapture(id); } catch { /* schon weg */ } zu(e); snd.start(); }); addEventListener('pointermove', (e) => { if (e.pointerId === id) { zu(e); document.body.classList.add('zieht'); } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (e.pointerId !== id) return; id = null; document.body.classList.remove('zieht'); snd.hit(2000, .04, .3); }); }
  $('cs').oninput = (e) => stelle(regler, e.target.value / 100); for (const [id, v] of [['cn', 0], ['ct', 1]]) $(id).onclick = () => { stelle(regler, regler === 'time' ? v : photo.w[regler] + (v ? 1 : -1) * (feste[regler] ? 1 / (feste[regler] - 1) : .05)); snd.start(); snd.hit(v ? 2600 : 1500, .05, .4); };
  for (const k in REGLER) { const b = chips[k] = document.createElement('button'); b.innerHTML = '<span></span><b></b>'; b.firstChild.textContent = REGLER[k][0]; b.id = 'p-' + k; b.onclick = () => { waehle(k); snd.start(); snd.hit(2200, .03, .3); }; $('chips').append(b); }
  { const b = document.createElement('button'); b.id = 'p-traffic'; b.innerHTML = '<span>Traffic</span><b>On</b>'; $('chips').append(b); b.onclick = () => { leeren(!photo.leer); anzeige(); snd.start(); snd.hit(photo.leer ? 1800 : 2600, .05, .4); }; }
  { const b = document.createElement('button'); b.id = 'p-reset'; b.innerHTML = '<span>All</span><b>Reset</b>'; $('chips').append(b); b.onclick = () => { for (const k in REGLER) if (k !== 'time') stelle(k, k === 'rain' ? photo.nass : REGLER[k][1]); photo.sun = null; photo.w.time = sun; leeren(false); anzeige(); snd.hit(900, .05, .4); }; }
  { const b = document.createElement('button'); b.id = 'p-spiel'; b.innerHTML = '<span>This look</span><b>Use in game</b>'; $('chips').append(b); b.onclick = () => { insSpiel(); snd.start(); snd.hit(2600, .05, .4); }; }
  $('cm').onclick = () => { const on = document.body.classList.toggle('mehr'); $('cm').setAttribute('aria-pressed', on); if (!on) waehle('time'); snd.start(); snd.hit(2000, .04, .3); };
  // Scheinwerfer der anderen folgen der Kamera und dem Licht
  const glare = () => glows.forEach((g, i) => { const c = flow?.cars[i]; g.o.visible = !!c && !c.crashed && c.dir < 0 && sun < .5; if (!g.o.visible) return; const m = models[c.model]; g.set(m.body.matrixWorld, ...(m.eyes ?? [.54, .66, -2.1]), cam.position.distanceTo(m.root.position)); });
  // Auslösen: einmal gross zeichnen und in ein eigenes Bild kopieren, Pixel Art wird scharf vergrössert
  let shotUrl = '', shotFile = null;
  function snap() {
    const c = document.createElement('canvas'), g = $('gl'), r0 = ratio, x = c.getContext('2d'); fein = true; if (!px) { ratio = Math.min(3, 2560 / Math.max(W(), Hh())); resize(); } still(); draw();
    const k = px ? Math.max(1, Math.ceil(2000 / Math.max(g.width, g.height))) : 1; const [sb, sh] = schnitt(g.width, g.height).map(Math.round), sx = (g.width - sb) >> 1, sy = (g.height - sh) >> 1; c.width = sb * k; c.height = sh * k; x.imageSmoothingEnabled = false; x.drawImage(g, sx, sy, sb, sh, 0, 0, c.width, c.height); fein = false; if (!px) { ratio = r0; resize(); draw(); }
    snd.hit(5200, .03, .6); setTimeout(() => snd.hit(3000, .04, .4), 70); store.set('fotos', store.get('fotos', 0) + 1);
    c.toBlob((b) => { if (!b || !photo) return; if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = URL.createObjectURL(b); shotFile = new File([b], 'nightpass-' + new Date().toISOString().slice(0, 19).replace(/\D/g, '') + '.png', { type: 'image/png' }); $('pic').src = shotUrl; $('shot').hidden = false; }, 'image/png');
  }
  $('cback').onclick = () => { if (!photo?.free) return; photo.home(); if (mode !== 'garage') world.update(car.s, 99, BACK); air(0, 99); snd.start(); snd.hit(1800, .04, .35); };
  // Ein Finger dreht, zwei zoomen und verschieben, am Computer zoomt das Mausrad und die rechte Taste schiebt
  const fingers = new Map();
  $('gl').addEventListener('pointerdown', (e) => { if (photo) { fingers.set(e.pointerId, [e.clientX, e.clientY]); $('camt').classList.add('off'); } });
  addEventListener('pointermove', (e) => {
    const f = photo && fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; if (fingers.size === 1) photo[e.buttons === 2 || e.shiftKey ? 'shift' : 'drag'](dx, dy); else { const [o] = [...fingers].find(([id]) => id !== e.pointerId).slice(1), a = Math.hypot(f[0] - o[0], f[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 20 && b > 20) photo.zoom(b / a); photo.shift(dx / 2, dy / 2); } f[0] = e.clientX; f[1] = e.clientY;
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => fingers.delete(e.pointerId)); addEventListener('blur', () => fingers.clear());
  $('gl').addEventListener('wheel', (e) => { if (photo) photo.zoom(Math.exp(-clamp(e.deltaY, -80, 80) * .003)); }, { passive: true });
  // Perspektiven beim Fahren (src/cabin.js): Verfolger, fest hinten über dem Auto, Motorhaube, Fahrer. Nur beim Fahren selbst, davor und danach zeigt die Kamera das Auto von aussen
  let view = clamp(store.get('blick', 0) | 0, 0, VIEWS.length - 1), dressed = null, hoch = 0, fern = null; const DROHNE = 4, riding = () => view > 0 && view < DROHNE && !photo && !blown && (mode === 'drive' || (mode === 'pause' && pause.was === 'drive') || (mode === 'count' && ink.calm));
  const cabin = () => (model.cabin ??= new Cabin(model, CARS[sel].id));
  function dress() { const on = view === 3 && !!track && riding(); rain.u.uN.value = on ? 2 : 0; if (dressed && (!on || dressed !== model)) { dressed.cabin.show(false); dressed = null; } if (on) { cabin().show(true); dressed = model; } }
  function nextView() { if (mode !== 'drive') return; view = (view + 1) % VIEWS.length; store.set('blick', view); snd.start(); snd.hit(2200, .04, .35); toast(VIEWS[view] + ' view'); fovCut = true; } let fovCut = false;
  function ride(dt, port, v, k) {
    const q = seat(view, CARS[sel].id, car.beta, port), M = (view === 1 ? model.root : model.body).matrixWorld, j = ink.calm ? 0 : shake * (view === 1 ? 1 : .22) + (car.boost > 0 ? .01 : 0), n = () => (Math.random() - .5) * j, cp = Math.cos(q.pitch);
    cam.position.set(q.at[0] + n(), q.at[1] - (view === 1 ? duck * Math.max(0, q.at[1] - 4.9) : 0) + n(), q.at[2]).applyMatrix4(M);
    if (view === 1 && !track.fly) { // hinten über dem Auto: vor Häusern und Bäumen näher heran
      const p = track.at(car.s), l = (cam.position.x - p.x) * Math.cos(p.a) + (cam.position.z - p.z) * Math.sin(p.a), [lo, hi] = SPACE[track.biome(car.s)] ?? NARROW, to = clamp(l, Math.min(track.bay(car.s) ? -11 : lo, car.d - .6), Math.max(hi, car.d + .6)); if (to !== l) { const f = (to - car.d) / (l - car.d); cam.position.x = car.x + (cam.position.x - car.x) * f; cam.position.z = car.z + (cam.position.z - car.z) * f; }
    }
    aim.set(Math.sin(q.yaw) * cp, -Math.sin(q.pitch), -Math.cos(q.yaw) * cp).transformDirection(M).multiplyScalar(9).add(cam.position); cam.up.set(0, 1, 0); if (!ink.calm) cam.up.transformDirection(M); cam.lookAt(aim);
    const f = q.fov + v * 9 + (car.boost > 0 ? 5 : 0); cam.fov = fovCut ? f : cam.fov + (f - cam.fov) * k; fovCut = false; if (view === 3) cabin().update(dt, turnOf(car), car.v, revs(), mph, model.top ? model.k ?? 0 : 1, ERAS[era].year);
  }
  // Vorspann (src/opening.js): nur einmal beim Öffnen der App, Antippen überspringt ihn
  let opening = null;
  function open() { if (store.get('intro', true) === false) return; opening = { t: ink.calm ? STOP : 0, name: false }; popK = 1; document.body.classList.add('opening'); $('op').className = ''; $('op').hidden = false; }
  function shut() { if (!opening) return; opening = null; car.v = car.beta = car.drift = 0; car.braking = false; document.body.classList.remove('opening'); $('op').hidden = true; idle = 0; }
  function skip() { if (opening && opening.t < OUT) opening.t = OUT; }
  function overture(dt) {
    const o = opening; o.t += dt; effects(dt);
    if (car.drift && (o.s = (o.s ?? 0) - dt) <= 0) { o.s = .022; for (const w of [2, 3]) { v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); const k = clamp(car.v / 30, .25, 1); puffs.emit(v3.x + (Math.random() - .5) * .5, v3.y, v3.z + (Math.random() - .5) * .5, { size: .7 + Math.random() * .7, grow: 2.3 + Math.random() * 1.6, max: 1.2 + Math.random() * 1.1, vy: .9 + Math.random() * 1.1, vx: Math.sin(car.phi) * car.v * .16 * k + (Math.random() - .25) * 2.4, vz: -Math.cos(car.phi) * car.v * .16 * k + (Math.random() - .5) * 1.6 }); } }
    if (o.t >= NAME && !o.name) { o.name = true; $('op').classList.add('on'); if (!ink.calm) shake = .8; } if (o.t >= OUT && !o.out) { o.out = true; $('op').classList.add('off'); document.body.classList.remove('opening'); trails.forEach((t) => t.clear()); } if (o.t >= END) shut();
  }
  function ground(port) {
    const q = lens(opening.t, port, 1), s0 = track.home + SHOW, p = track.at(s0), X = Math.sin(p.a), Z = Math.cos(p.a), e = blend(opening.t), at = (v, f, r, h) => v.set(p.x + X * f + Z * (-LANE + r), p.y + h, p.z - Z * f + X * (-LANE + r)), n = () => (Math.random() - .5) * (ink.calm ? 0 : q.shake);
    at3.copy(cam.position); qa.copy(cam.quaternion); const f0 = cam.fov; at(eye, q.f, q.r, q.h); eye.x += n(); eye.y += n(); at(aim, 0, 0, q.up); aim.x += (car.x - aim.x) * q.follow; aim.z += (car.z - aim.z) * q.follow; cam.position.copy(eye); cam.up.set(Z * Math.sin(q.lean), Math.cos(q.lean), X * Math.sin(q.lean)); cam.lookAt(aim); cam.fov = q.fov; if (e > 0) { cam.position.lerp(at3, e); cam.quaternion.slerp(qa, e); cam.fov += (f0 - cam.fov) * e; }
  }
  const qa = new THREE.Quaternion();
  function camera(dt) {
    if (photo) { wander(dt); return still(); }
    const port = cam.aspect < 1, p = car, B = NEARBY;
    if (mode === 'garage') {
      // rundum drehbar: der Finger führt, danach Schwung, nach kurzer Pause dreht es von selbst weiter
      idle += dt; if (held === null) { orb += spin * dt; spin *= Math.exp(-dt * 3); orb += dt * .22 * clamp((idle - 1.5) / 1.5, 0, 1); }
      // Hochformat: Auto in die freie Fläche zwischen Titel und Menü setzen
      const hh = Hh(), top = port ? $(document.body.dataset.panel || 'garage').offsetTop : 0, free = Math.max(70, top - 122), R = (port ? clamp(.8 * hh / (.53 * free), 8.1, 10.4) : 7.4), low = port ? .5 - (hh / 2 - (128 + top) / 2) / (hh / 2) * .53 * R : 0, x = Math.sin(orb), z = Math.cos(orb), sx = port ? 0 : 1.9;
      // Zwischen den Häusern ist seitlich wenig Platz: Kamera näher heran, dafür weiter aufgezogen, das Auto bleibt gleich gross
      const close = Math.min(R, (x > 0 ? 9.2 : 6.9) / Math.max(.01, Math.abs(x) * Math.cos(tilt))), f0 = port ? 56 : 42; cam.fov = Math.atan(Math.tan(f0 * Math.PI / 360) * R / close) * 360 / Math.PI; cam.up.set(0, 1, 0);
      cam.position.set(p.x + x * close * Math.cos(tilt), p.y + .3 + close * Math.sin(tilt), p.z - z * close * Math.cos(tilt)); cam.lookAt(p.x - z * sx, p.y + (port ? low : .85), p.z - x * sx - z * (port ? 0 : .2)); if (opening) { idle = 0; ground(port); }
    } else {
      const k = 1 - Math.exp(-dt * 6.5), v = car.v / 45; cama += (car.phi + car.beta * .12 - cama) * k; roll += (car.beta * -.13 - roll) * (1 - Math.exp(-dt * 4)); shake *= Math.exp(-dt * 7);
      const beside = foe && mode !== 'end' ? clamp(1.6 - Math.abs(car.s - foe.s) / 7, 0, 1) : 0; pair += (beside - pair) * (1 - Math.exp(-dt * 2.5)); // Gegner daneben: Kamera etwas zurück und zu ihm hin
      const R = (port ? 5.9 : 5.6) + B.back + v * .7 + pair * (port ? 1.5 : .5), H = (port ? 3.05 : 2.5) + B.up, s = Math.sin(cama), c = Math.cos(cama); duck += ((model.cam && ([-16, 0, 12].some((m) => track.scene(Math.floor((car.s + m) / 60)) === 'galerie') || car.d < -8) ? 1 : 0) - duck) * (1 - Math.exp(-dt * 5)); const h0 = H - duck * Math.max(0, H - 5.7), j = ink.calm ? 0 : shake + (car.boost > 0 ? .03 : 0), n = () => (Math.random() - .5) * j;
      const side = clamp(-car.d * .12, -.6, .6) + (foe ? clamp(foe.d - car.d, -3, 3) * pair * (port ? .22 : .08) : 0); cam.position.set(p.x - s * R + c * side + n(), p.y + h0 + n(), p.z + c * R + s * side + n()); if (car.alt || camAlt) if (!track.fly) { camAlt += (car.alt * .58 - camAlt) * (1 - Math.exp(-dt * 5)); cam.position.y += camAlt - car.alt; roll -= car.air * car.steer * .06 * Math.min(1, dt * 4); if (!car.alt && camAlt < .01) camAlt = 0; } if (track.fly) { camAlt += (car.alt - camAlt) * (1 - Math.exp(-dt * 4)); const g = clamp((track.at(car.s + 5).y - track.at(Math.max(0, car.s - 5)).y) / 10, -.45, .45); cam.position.y += camAlt - car.alt - g * R * .75; roll += (-car.air * (car.steer * .1 + car.k * car.v * .05)) * Math.min(1, dt * 4); } cam.up.set(c * Math.sin(roll), Math.cos(roll), s * Math.sin(roll));
      { const q = foe ? clamp(foe.d - car.d, -3, 3) * pair * (port ? .36 : .12) : 0; aim.set(p.x + s * (3.2 + B.far) + c * q, p.y + (port ? -.05 : .55), p.z - c * (3.2 + B.far) + s * q); if (track.fly) aim.y += clamp((track.at(car.s + 8).y - track.at(car.s).y) / 8, -.45, .45) * 3; } if (mode === 'count' && !ink.calm) return intro(port);
      if (park) { // Einparken: die Kamera bleibt auf der Strasse stehen und schaut auf Laden und Parkplatz
        if (park.phase > 0) orbE += dt; const t = Math.min(1, orbE / 2.8), e = t * t * (3 - 2 * t), q = track.at(track.home), X = Math.sin(q.a), Z = Math.cos(q.a), spot = (v, u, d, h) => v.set(q.x + X * u + Z * d, q.y + h, q.z - Z * u + X * d);
        if (document.body.dataset.mode === 'end') panE += dt; const g = Math.min(1, panE / .9), b = g * g * (3 - 2 * g), m = (x, y) => x + (y - x) * b;
        // erst dem Auto nachschauen, mit dem Ergebnis dann Platz für die Tafel lassen (hochkant unten, quer rechts)
        cam.position.lerp(spot(eye, m(19.5, port ? 21.2 : 20.4), port ? m(-4.6, -2) : m(-3.4, -.6), port ? 1.9 : 1.75), e); aim.lerp(port ? spot(at3, m((car.s - track.home + 27) / 2, 25.6), m((car.d + 8) / 2, 8.5), m(1, .6 - 6.5 * (1 - 1.44 * $('end').offsetTop / Hh()))) : spot(at3, m((car.s - track.home + 26) / 2, 21.7), m((car.d + 8) / 2, 8.5), 1.15), e); cam.up.lerp(at3.set(0, 1, 0), e);
      }
      if (mode === 'end' && (duel || jagd || blown || park?.phase > 0)) { // angekommen: um das Auto herum, dahinter die Stadt
        orbE += dt; const u = clamp((orbE - .9) / 4.2, 0, 1), e = u * u * (3 - 2 * u), sd = Math.sign(car.d) || -1, w = cama + sd * -(e * (blown ? .72 : 2.55) + Math.max(0, orbE - 5) * (ink.calm || blown ? 0 : .012)), r2 = R + e * (port ? 1.5 : .6), h2 = H - e * (blown ? .9 : 1.75), // nach der Explosion nur bis zur Seite, vorne steht das andere Auto
          sx = port ? 0 : 1.9 * e;
        cam.position.set(p.x - Math.sin(w) * r2, p.y + h2, p.z + Math.cos(w) * r2); cam.up.set(0, 1, 0); aim.lerp(at3.set(p.x + Math.cos(w) * sx, p.y + (port ? -.7 : .75), p.z + Math.sin(w) * sx), e);
        if (blown || track.akina) { const q = track.at(p.s ?? car.s), X = Math.cos(q.a), Z = Math.sin(q.a), l = (cam.position.x - q.x) * X + (cam.position.z - q.z) * Z, o = clamp(l, -5, 5) - l; cam.position.x += X * o; cam.position.z += Z * o; } // auf der Strasse bleiben, daneben stehen Mauer und Bäume
      }
      const oben = drohne(dt, port, v); if (riding()) ride(dt, port, v, k); else { const f = ((port ? 64 : 50) + v * 11 + (car.boost > 0 ? 6 : 0)) * (1 - oben) + (port ? 56 : 48) * oben; cam.lookAt(aim); cam.fov = fovCut ? f : cam.fov + (f - cam.fov) * k; fovCut = false; }
    }
    settle();
  }
  // Drohne: hoch über der Strasse hinter dem Auto. Sie folgt dem Verlauf der Strasse und nicht dem Heck, so sieht man den ganzen Drift. Unter einem Dach taucht sie ab
  const weg0 = new THREE.Vector3(), blick0 = new THREE.Vector3(); let schau = 0; function drohne(dt, port, v) {
    const an = view === DROHNE && mode === 'drive' && !park && !blown, dach = an && [-20, -5, 10, 25, 40, 55].some((m) => track.scene?.(Math.floor((car.s + m) / 60)) === 'galerie'), ziel = an && !dach ? 1 : 0;
    hoch = clamp(hoch + clamp(ziel - hoch, -dt * 1.1, dt * .8), 0, 1); if (hoch < .001) { fern = null; schau = 0; return 0; }
    const e = hoch * hoch * (3 - 2 * hoch), H = (port ? 22 : 19) + v * 2.5, R = (port ? 25 : 22) + v * 3, a = track.at(Math.max(0, car.s - R)), D = car.d * .55, w = ink.calm ? 0 : shake * .5;
    // Ort immer vom Auto aus gemessen und geglättet, damit es ruhig bleibt. In der Haarnadel nicht zu nah heran
    weg0.set(a.x + Math.cos(a.a) * D - car.x, 0, a.z + Math.sin(a.a) * D - car.z); { const l = weg0.length() || 1; weg0.multiplyScalar(Math.max(l, R * .8) / l); } weg0.y = H; if (!fern) fern = weg0.clone(); fern.lerp(weg0, 1 - Math.exp(-dt * 3.2));
    // Blick: das Auto bleibt fest im unteren Drittel, dazu schaut die Kamera zur Hälfte dorthin, wo die Strasse in 40 bis 70 m ist. So sieht man auch in der Kurve, was entgegenkommt
    const f = track.at(car.s + 42 + v * 26), hin = (x, z) => Math.atan2(x - fern.x, -(z - fern.z)), th = hin(0, 0), breit = Math.atan(Math.tan((port ? 28 : 24) * Math.PI / 180) * cam.aspect), dreh = clamp(Math.atan2(Math.sin(hin(f.x - car.x, f.z - car.z) - th), Math.cos(hin(f.x - car.x, f.z - car.z) - th)) * .62, -breit * .66, breit * .66);
    schau += (dreh - schau) * (1 - Math.exp(-dt * 2.6)); const yaw = th + schau, neig = Math.atan2(fern.y, Math.hypot(fern.x, fern.z)) - (port ? .188 : .194), L = 40;
    const x = car.x + (Math.random() - .5) * w, z = car.z + (Math.random() - .5) * w; cam.position.lerp(at3.set(x + fern.x, car.y + fern.y, z + fern.z), e); blick0.set(x + fern.x + Math.sin(yaw) * Math.cos(neig) * L, car.y + fern.y - Math.sin(neig) * L, z + fern.z - Math.cos(yaw) * Math.cos(neig) * L); aim.lerp(blick0, e); cam.up.lerp(at3.set(0, 1, 0), e).normalize(); return e;
  }
  // Von oben: ein gelber Pfeil am Rand zeigt Gegenverkehr, der noch ausserhalb des Bildes ist
  const kommt = $('kommt'); let kommtAn = false; function warnen() {
    let c = null; if (hoch > .6 && mode === 'drive' && flow) for (const o of flow.cars) if (o.dir < 0 && !o.crashed && o.s > car.s + 4 && o.s < car.s + 170 && (!c || o.s < c.s)) c = o;
    if (c) { const P = mitteA.set(c.x, c.y + .6, c.z).project(cam), um = P.z > 1 ? -1 : 1, W0 = W(), H0 = Hh(), port = H0 > W0, oben = port ? 168 : 70, x = (P.x * um * .5 + .5) * W0, y = (.5 - P.y * um * .5) * H0; if (P.z < 1 && x > 8 && x < W0 - 8 && y > (port ? 60 : 30)) c = null; else { const X = clamp(x, 34, W0 - 34), Y = clamp(y, oben, H0 * .55), nah = c.s - car.s < 80; kommt.style.transform = `translate(${X.toFixed(0)}px,${Y.toFixed(0)}px) rotate(${(Math.atan2(y - Y || -1, x - X) * 57.3 + 90).toFixed(0)}deg)`; kommt.classList.toggle('nah', nah); } }
    if (!!c !== kommtAn) { kommtAn = !!c; kommt.toggleAttribute('hidden', !kommtAn); }
  }
  let duck = 0; // hohe Kamera des Sattelzugs: in der Galerie unter das Dach
  const NEARBY = { back: 0, up: 0, far: 0 }; // Abstand der Kamera
  const aim = new THREE.Vector3(), eye = new THREE.Vector3(), at3 = new THREE.Vector3();
  function settle() {
    cam.updateProjectionMatrix(); dome.position.set(cam.position.x, cam.position.y + 14, cam.position.z); U.uCam.value.copy(cam.position);
  }

  // Countdown als Manga-Panels: 3 Scheinwerfer klappen auf, 2 durchdrehendes Hinterrad, 1 Rauch von hinten und Sprung in die Fahrkamera.
  // Jede Einstellung schlägt mit Weitwinkel ein und zieht sich dann zusammen.
  function intro(port) {
    const s = Math.sin(car.phi), c = Math.cos(car.phi), y = track.at(car.s).y, t = clamp(Math.ceil(count) - count, 0, 1), e = 1 - (1 - t) ** 3, imp = Math.exp(-t * 11), set = (v, f, r, h) => v.set(car.x + s * f + c * r, y + h, car.z - c * f + s * r); let fov, lean;
    if (count > 2) { set(eye, 5.3 - e * .9, -2.5 + e * .8, .3 + t * .1); set(at3, 1, port ? -.1 : 0, port ? 1.15 : .95); fov = port ? 66 : 44; lean = -.15 + t * .04; }
    else if (count > 1) { const x = port ? Math.sign(model.pipes[0][0]) : 1; set(eye, -4.7 + e * .75 + t * .25, x * (2.05 - e * .3), .5); set(at3, -1.7, x * .3, port ? 1 : .74); fov = port ? 62 : 44; lean = x * (.13 - t * .04); }
    else { const q = t * t * t, x = Math.sign(model.pipes[0][0]); set(eye, -5 + e * .5, x * 3, 1.1); set(at3, 0, x * .1, port ? 1.35 : 1.05); eye.lerp(cam.position, q); at3.lerp(aim, q); fov = (port ? 60 : 44) + q * (port ? 4 : 6); lean = x * .12 * (1 - q); }
    const j = () => (Math.random() - .5) * (imp * .16 + burn * .018 + (ink.calm ? 0 : shake * .07)); cam.position.copy(eye); cam.position.x += j(); cam.position.y += j(); cam.up.set(c * Math.sin(lean), Math.cos(lean), s * Math.sin(lean)); cam.lookAt(at3); cam.fov = Math.min(105, fov * (1 + imp * .6)); settle();
    if (glim && !flared) { flared = true; snd.hit(3200, .05, .35); } // Klick vom Relais
  }
  // Ein Schlag des Countdowns: Zahl, Farbbalken, Blitz, Paukenschlag
  function beat(n) {
    document.body.dataset.beat = n; txt('count', n ? String(n) : 'Go!'); txt('cap', n === 3 ? CARS[sel].name : n === 2 ? (foe ? 'vs ' + CARS[foeI].name : CARS[sel].kind) : '');
    for (const id of ['count', 'fx']) { const l = $(id).classList; l.remove('on'); void $(id).offsetWidth; l.add('on'); }
    snd.boom(n ? .8 : 1); snd.blip(n ? [330 + (3 - n) * 55] : [660, 880, 1320], .1); navigator.vibrate?.(n ? 25 : 70);
  }
  // Gasstösse im Stand: Drehzahl 0..1.1 über den Countdown, wroom-wroom bei 3 und 2, Begrenzer bei 1
  const vroom = (t, a, up = .11, down = .15) => (t < a ? 0 : t < a + up ? (t - a) / up : Math.exp(-(t - a - up) / down));
  const revving = () => { const t = Math.ceil(count) - count; return count > 2 ? .14 + .66 * Math.max(vroom(t, .1), vroom(t, .5)) : count > 1 ? .16 + .92 * Math.max(vroom(t, .06), vroom(t, .48, .15)) : Math.min(1, .3 + t * 5) * .96 + (t > .14 && (t * 12) % 1 > .5 ? .1 : 0); };
  // Knall und Stichflamme genau dann, wenn das Gas weggeht
  const BLASTS = [[2.72, .5], [2.3, .6], [1.79, 1], [1.33, 1.25], [.82, .6], [.66, .7], [.5, .6], [.34, .8], [.18, .7]];
  function bang(k) { fire = k; snd.bang(Math.min(1, k * .75) * .55); if (!ink.calm) shake = Math.max(shake, k * .3); const s = Math.sin(car.phi), c = Math.cos(car.phi); for (const q of model.pipes) for (let i = 0; i < 5 * k; i++) { v3.set(q[0], q[1], q[2] + .1).applyMatrix4(model.body.matrixWorld); const b = 2 + Math.random() * 5, o = (Math.random() - .5) * 3; puffs.emit(v3.x, v3.y, v3.z, { size: .05 + Math.random() * .06, grow: 0, spark: 1, g: 8, vy: .5 + Math.random() * 2.2, max: .45, vx: -s * b + c * o, vz: c * b + s * o }); } }
  function pops(k) { fire = Math.max(fire, k); snd.bang(.16 + k * .12); const s = Math.sin(car.phi), c = Math.cos(car.phi), h = head(car); for (const q of model.pipes) for (let i = 0; i < 3; i++) { v3.set(q[0], q[1], q[2] + .1).applyMatrix4(model.body.matrixWorld); const b = 2 + Math.random() * 4; puffs.emit(v3.x, v3.y, v3.z, { size: .05 + Math.random() * .05, grow: 0, spark: 1, g: 8, vy: .5 + Math.random() * 1.6, max: .35, vx: s * car.v * .8 - Math.sin(h) * b, vz: -c * car.v * .8 + Math.cos(h) * b }); } }
  // Rauch dort, wo der Motor sitzt (BAYS): erst hell und dünn, je kaputter desto dunkler und dichter
  function engine(dt) {
    const k = clamp((car.harm - SMOKE) / (1 - SMOKE), 0, 1); if (car.harm < SMOKE || (puffT -= dt) > 0) return; puffT = .14 - k * .07;
    v3.set(...inBay(BAYS[CARS[sel].id])).applyMatrix4(model.body.matrixWorld); v3.y += .08;
    puffs.emit(v3.x, v3.y, v3.z, { size: .2 + k * .1 + Math.random() * .1, grow: .7 + k * .4, max: .5 + k * .2, spark: .06 + k * .26, vy: 1 + Math.random() * .7, vx: Math.sin(car.phi) * car.v * .8 + (Math.random() - .5) * .8, vz: -Math.cos(car.phi) * car.v * .8 + (Math.random() - .5) * .8 });
  }
  function exhaust(dt) {
    if (mode === 'count') while (blast < BLASTS.length && count <= BLASTS[blast][0]) { const [at, k] = BLASTS[blast++]; bang(k); if (at < 2 && at > 1) { ink.shout(['BU', 'O', 'N'], W() * (cam.aspect < 1 ? .25 : .86), Hh() * (cam.aspect < 1 ? .375 : .5), near(k > 1.1 ? .19 : .15), k > 1.1 ? -.1 : .06, .36); } }
    if (car.drift && mode === 'drive' && (spit -= dt) < 0) { spit = Math.random() < .35 ? .14 : .5 + Math.random() * 1.3; pops(.75 + Math.random() * .55); } // Fehlzündungen im Drift
    if (launch > .35) fire = Math.max(fire, launch * 1.45); fire *= Math.exp(-dt * 7.5); if (fire < .04) fire = 0; U.uFire.value = Math.min(1, fire); flames.forEach((f, i) => f.update(dt, fire, model.pipes[i], model.body));
  }
  // Reifen drehen im Stand durch (1..0) und beim Losfahren (launch 1..0)
  function burnout(dt) {
    burn = mode === 'count' && count < 1.2 ? 1 : 0; if (launch > 0) launch = Math.max(0, launch - dt * 1.1); const k = Math.max(burn, launch), far = count < 1 && !launch; if (!k || (smokeT -= dt) > 0) return; smokeT = .03;
    const s = Math.sin(car.phi), c = Math.cos(car.phi); for (const w of [2, 3]) { v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); const side = w === 2 ? -1 : 1, b = 2.5 + Math.random() * 3.5, o = side * (far && side === Math.sign(model.pipes[0][0]) ? .1 : .3 + Math.random() * 1.1); puffs.emit(v3.x - s * .3, v3.y - .12, v3.z + c * .3, { size: .3 + Math.random() * .25, grow: (wet ? 1.5 : 2.1) * (far ? .7 : 1), max: .5 + Math.random() * .3, vy: .5 + Math.random() * .9, vx: -s * b + c * o, vz: c * b + s * o }); }
  }
  const v3 = new THREE.Vector3();
  // Zeitmaschine: schwebt (keine Reifenspuren, kein Reifenrauch). Bei 88 Meilen pro Stunde zieht sie kurz zwei Feuerspuren
  const hovers = (m) => (m.root.userData.air ?? 0) > .3; let trail = 0, crackle = 0;
  let surge = 0; // 0..1: so weit ist die Zeitmaschine geladen. Nur auf Rädern, in der Luft gibt es keinen Zeitsprung
  function flux(dt) {
    cool = Math.max(0, cool - dt); if (ice > 0) { ice -= dt; if (Math.random() < dt * 24) { v3.set((Math.random() - .5) * 1.7, .5 + Math.random() * .7, (Math.random() - .5) * 3.6).applyMatrix4(model.body.matrixWorld); puffs.emit(v3.x, v3.y, v3.z, { size: .3 + Math.random() * .3, grow: 1.1, max: .7, vy: .9, vx: Math.sin(car.phi) * car.v * .7, vz: -Math.cos(car.phi) * car.v * .7 }); } }
    const k = mode === 'drive' && !way && !run.over && !cool && !skyway && !car.up && car.air < .02 ? clamp((car.v - JUMP + 5) / 5, 0, 1) : 0; // lädt auf: Blitze um die Schnauze
    surge = k; if (k > 0 && Math.random() < dt * 60 * k) { v3.set((Math.random() - .5) * 2.4, .25 + Math.random() * 1.1, -2.2 + Math.random() * (1 + 3 * k)).applyMatrix4(model.body.matrixWorld); blaze.emit(v3.x, v3.y, v3.z, { size: .5 + Math.random() * .9 * k, grow: 0, max: .14 + Math.random() * .12, spark: 6, vx: Math.sin(car.phi) * car.v, vz: -Math.cos(car.phi) * car.v }); }
    if (k > 0 && (crackle -= dt) < 0) { crackle = .07 + Math.random() * .16; snd.hit(2600 + Math.random() * 2600, .05, .12 + .2 * k); } if (k >= 1) return vanish(); if (trail <= 0) return; trail -= dt;
    const s = Math.sin(head(car)), c = Math.cos(head(car)), n = Math.max(1, Math.round(car.v * dt / .45)); for (const x of [-.8, .8]) for (let i = 0; i < n; i++) { const b = 1.6 + (i + Math.random()) * .45; blaze.emit(car.x + c * x - s * b, track.at(Math.max(0, car.s - b)).y + car.alt + .15, car.z + s * x + c * b, { size: .34 + Math.random() * .22, grow: -.2, max: .5 + Math.random() * .45, spark: 2, vy: .5 + Math.random() * .7 }); }
  }
  // 88 Meilen pro Stunde: Blitz, das Auto ist weg, zwei Feuerspuren brennen die Strasse entlang
  function vanish() {
    leap = .001; nova = ink.calm ? .3 : .85; car.drift = car.boost = car.spin = car.whirl = 0; car.steer = 0; trail = fire = 0; acc = 0; for (let i = 0; i < 3; i++) setTimeout(() => leap && snd.hit(420 - i * 90, .22, .8), i * 90);
    snd.boom(.8); navigator.vibrate?.([30, 40, 30, 40, 60]); if (!ink.calm) { shake = 1; cam.fov += 14; } ink.shout(['GA', 'GA', 'GA'], W() * .5, Hh() * .27, near(.22), -.1, .7); trails.forEach((t) => t.clear());
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, q = Math.random() * 1.6; blaze.emit(car.x + Math.cos(a) * q, car.y + Math.random() * 1.6, car.z + Math.sin(a) * q, { size: .8 + Math.random() * 1.4, grow: 0, max: .2 + Math.random() * .3, spark: 6, vx: Math.cos(a) * 4, vz: Math.sin(a) * 4 }); }
  }
  function leaping(dt) {
    leap += dt; const reach = 58 * Math.min(1, leap / .3); for (let i = 0; i < 9; i++) for (const x of [-.8, .8]) { const b = 1 + Math.random() * reach, p = track.at(car.s + b), d = car.d + x; blaze.emit(p.x + Math.cos(p.a) * d, p.y + car.alt + .15, p.z + Math.sin(p.a) * d, { size: .34 + Math.random() * .3, grow: -.2, max: .3 + Math.random() * .3, spark: 2, vy: .5 + Math.random() * .8 }); }
    pose(dt); if (leap > HOLE) appear();
  }
  // Ankunft in der nächsten Zeit: gleiche Strasse, andere Landschaft
  function appear() {
    leap = 0; cool = track.fly ? 40 : 20; ice = 2.6; epoch((era + 1) % ERAS.length); const E = ERAS[era], c = car;
    if (!track.fly) { track.shift(zoneOf(E, Math.floor(c.s / 600), track.biome(c.s), zone0), Math.max(0, c.s - BACK - 120), E.west, E.zones ? !!E.day : day0, c.s + 90); world.reset(track, c.s); c.y = track.at(c.s).y + c.alt; if (foe) foe.y = track.at(foe.s).y; }
    flow?.start(c.s); blaze.clear(); pyro.clear(); puffs.clear(); skids.clear(); trails.forEach((t) => t.clear()); seen = track.biome(c.s + 25); layK = Math.floor((c.s + 150) / 60);
    c.v = AFTER; c.beta = c.turn = c.aim = 0; c.phi = track.at(c.s).a; c.served = -1; cama = c.phi; trail = 1.5; run.leaps = (run.leaps ?? 0) + 1; if (jagd && foe) jagd.next(jagd.hunt ? 'got' : 'lost', 8); /* im Zeitsprung abgehängt */ if (!duel) run.score += 880;
    air(99); nova = ink.calm ? .35 : 1; snd.blast(); snd.boom(1); snd.blip([330, 494, 659, 988], .09); navigator.vibrate?.(120); if (!ink.calm) { shake = 1; cam.fov += 20; } toast(String(E.year)); ink.shout(['DO', 'O', 'N'], W() * .5, Hh() * .27, near(.26), -.1, .9);
  }
  // Abheben und landen auf Knopfdruck
  // Sirene des Streifenwagens: Rundumlicht dreht sich, rötet Strasse und Häuser, dazu der Heulton. Auch beim Gegner und im Verkehr
  function sirenen() {
    model.sirene && (model.sirene.an.value = sirene ? 1 : 0); let m = model.sirene && sirene ? model : null, fremd = 0; if (!m && foe && foeM.sirene) { m = foeM; fremd = .5 * Math.max(0, 1 - Math.abs(foe.s - car.s) / 130); } if (!m && flow) for (const c of flow.cars) if (models[c.model].sirene && !c.crashed && Math.abs(c.s - car.s) < 110) { m = models[c.model]; fremd = .5 * (1 - Math.abs(c.s - car.s) / 110); } if (foe && foeM.sirene) foeM.sirene.an.value = 1;
    if (m) { v3.copy(m.sirene.ort).applyMatrix4(m.body.matrixWorld); U.uSir.value.set(v3.x, v3.y, v3.z, 1); } else U.uSir.value.w = 0; sirM = m;
    { const g = jagd && !jagd.hunt && foe && mode === 'drive' ? clamp(1 + jagd.gap / 48, 0, 1) * (jagd.gap < 2 ? 1 : 0) : 0, k = g * (ink.calm ? .5 : .35 + .65 * Math.max(0, Math.cos(U.uT.value * 8.8)) ** 2); if (k > .004 || rotK > .004) $('rot').style.opacity = (rotK = k).toFixed(3); } // die Streife ist hinter der Kamera: ihr Licht streift von unten ins Bild
    snd.siren(mode === 'drive' && m ? (m === model ? .8 : fremd) : 0);
  }
  let sirM = null, rotK = 0; function wing() { if (jagd && car.spec.fly) return; if (car.spec.siren && !track.fly) { if (mode !== 'drive' && mode !== 'count') return; sirene = !sirene; store.set('sirene', sirene); $('fly').classList.toggle('on', sirene); snd.start(); snd.blip([sirene ? 740 : 420], .07); navigator.vibrate?.(20); return; } if (mode !== 'drive' || way || leap || !car.spec.fly || track.fly || car.pit || car.rest) return; car.up = !car.up; snd.blip(car.up ? [330, 494, 740] : [740, 494, 330], .07); if (car.up) { trail = Math.max(trail, .5); bang(.9); } navigator.vibrate?.(25); }
  function effects(dt) {
    engine(dt);
    const h = head(car), rx = Math.cos(h), rz = Math.sin(h), slip = car.spin ? .8 : car.drift ? Math.abs(car.beta) : 0, lit = clamp((car.v - 14) / 22, 0, 1) * (.45 + slip) + .3 * clamp((car.kraft - .6) / .35, 0, 1); // Lichtstreifen werden erst bei starkem Bremsen kräftiger
    model.lamps.forEach((l, i) => { v3.copy(l).applyMatrix4(model.body.matrixWorld); trails[i].update(v3, rx, rz, Math.min(1, lit) * clamp(Math.cos(h - car.phi) * 2 - .3, 0, 1) /* rückwärts lägen sie vor dem Auto */ * (lamp === false && !car.braking ? 0 : 1) * (1 - .9 * sun) * (track.fly ? 1 : 1 - car.air)); });
    const air = hovers(model), skid = !air && (launch > .25 || car.drift || car.spin || (car.blockiert && !park && !car.pit)); smokeT -= dt; if (model.flux) flux(dt);
    [2, 3].forEach((w, i) => {
      v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); v3.y = track.at(car.s - 1.2).y + .02; skids.add(i, skid ? v3 : null, rx, rz);
      if (skid && smokeT <= 0) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .45 + Math.random() * .3, grow: wet ? 1.1 : 2.1, max: wet ? .45 : .85, vx: Math.sin(car.phi) * car.v * .25 + (Math.random() - .5) * 2, vz: -Math.cos(car.phi) * car.v * .25 + (Math.random() - .5) * 2 });
      else if ((wet || air) && car.v > 15 && smokeT <= 0) puffs.emit(v3.x, v3.y + .1, v3.z, { size: .25, grow: 1.3, max: .3, vy: 1, vx: Math.sin(car.phi) * car.v * .5, vz: -Math.cos(car.phi) * car.v * .5 });
    }); if (smokeT <= 0) smokeT = .035;
    if (car.touch && car.v > 8) { const p = track.at(car.s + car.touchAt), sd = car.touch, ed = HALF_W - .1 + (sd < 0 ? track.bay(car.s + car.touchAt) : 0); for (let i = 0; i < (car.hit ? 14 : 1); i++) puffs.emit(p.x + Math.cos(p.a) * sd * ed, p.y + .5, p.z + Math.sin(p.a) * sd * ed, { size: .07 + Math.random() * .07, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 3, max: .5, vx: Math.sin(p.a) * car.v * .6 - Math.cos(p.a) * sd * Math.random() * 4, vz: -Math.cos(p.a) * car.v * .6 - Math.sin(p.a) * sd * Math.random() * 4 }); }
  }
  // «Realistic»: was ein vorbeifahrendes Auto aufwirbelt. Blätter im Fahrtwind, Staub vom Strassenrand, mehr Gischt bei Nässe; ab und zu fällt ein Blatt vom Baum
  function wirbel(dt) {
    if (!echt || track.fly || car.air > .1) return; const b = track.biome(car.s), y = track.at(car.s).y, sx = Math.sin(car.phi), sz = -Math.cos(car.phi), r = () => Math.random() - .5, wood = b === 'berg' || b === 'bambus' || b === 'sakura';
    const leaf = (x, h, z, o) => puffs.emit(x, y + h, z, { size: .07 + Math.random() * .05, grow: 0, spark: 7, g: 1.6, drag: 1.3, max: 2.6, floor: y + .03, rot: Math.random() * 60, ...o });
    if (wood && !wet && car.v > 9 && Math.random() < dt * car.v * .55) leaf(car.x - sx * 1.6 + r() * 2, .12, car.z - sz * 1.6 + r() * 2, { vx: sx * car.v * .38 + r() * 5, vz: sz * car.v * .38 + r() * 5, vy: 1.2 + Math.random() * 2.4 });
    if (wood && Math.random() < dt * 2.2) { const p = track.at(car.s + 14 + Math.random() * 30), d = r() * 15; leaf(p.x + Math.cos(p.a) * d, 4 + Math.random() * 4 + p.y - y, p.z + Math.sin(p.a) * d, { vx: r() * 1.4, vz: r() * 1.4, vy: -.5, g: .7, drag: 1, max: 5, floor: p.y + .03 }); }
    if (!wet && b !== 'stadt' && Math.abs(car.d) > 4.7 && car.v > 8 && Math.random() < dt * 34) puffs.emit(car.x - sx * 1.4 + r() * 1.4, y + .15, car.z - sz * 1.4 + r() * 1.4, { size: .35 + Math.random() * .3, grow: 2, max: .9, spark: .16, vy: .7, g: .4, drag: 1.2, vx: sx * car.v * .35, vz: sz * car.v * .35 });
    if (wet && car.v > 13 && Math.random() < dt * car.v * 1.1) puffs.emit(car.x - sx * 1.9 + r() * 1.7, y + .2, car.z - sz * 1.9 + r() * 1.7, { size: .3 + Math.random() * .3, grow: 2.6, max: .55, vy: 1.6, g: 3, drag: 1.5, vx: sx * car.v * .55 + r() * 2, vz: sz * car.v * .55 + r() * 2 });
  }
  // Der Gegner: Rauch, Reifenspuren, Rücklichtbahnen, Funken beim Rempeln
  function foeFx(dt) {
    const c = foe, h = head(c), rx = Math.cos(h), rz = Math.sin(h), slip = c.drift ? Math.abs(c.beta) : 0, lit = clamp((c.v - 14) / 22, 0, 1) * (.45 + slip) + .3 * clamp((c.kraft - .6) / .35, 0, 1), skid = !hovers(foeM) && (c.drift || launch > .25 || c.blockiert);
    foeM.lamps.forEach((l, i) => { v3.copy(l).applyMatrix4((foeM.rig ?? foeM.body).matrixWorld); trails[2 + i].update(v3, rx, rz, Math.min(1, lit) * (1 - .9 * sun)); }); const puff = (foeSmoke -= dt) <= 0; if (puff) foeSmoke = .05;
    [2, 3].forEach((w) => { v3.setFromMatrixPosition(foeM.wheels[w].st.matrixWorld); v3.y = track.at(c.s - 1.2).y + .02; skids.add(w, skid ? v3 : null, rx, rz); if (skid && puff) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .4 + Math.random() * .3, grow: wet ? 1.1 : 1.9, max: wet ? .4 : .7, vx: Math.sin(c.phi) * c.v * .3 + (Math.random() - .5) * 2, vz: -Math.cos(c.phi) * c.v * .3 + (Math.random() - .5) * 2 }); });
    const D = duel ?? jagd, k = D.bump; D.bump = 0; if (k < .6) return; if (k > 3) harm(car, (k - 2) * .012); const y = track.at(car.s).y + .5, mx = (car.x + c.x) / 2, mz = (car.z + c.z) / 2;
    for (let i = 0; i < Math.min(16, 4 + k * 4); i++) puffs.emit(mx, y, mz, { size: .07 + Math.random() * .07, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 3, max: .5, vx: Math.sin(car.phi) * car.v * .7 + (Math.random() - .5) * 7, vz: -Math.cos(car.phi) * car.v * .7 + (Math.random() - .5) * 7 });
    shake = Math.max(shake, Math.min(.8, k * .1)); if (snd.t0 > U.uT.value) return; snd.t0 = U.uT.value + .3; snd.hit(900, .25, Math.min(.9, .2 + k * .1)); if (k > 3) { ink.shout(['GA', 'N'], W() * .5, Hh() * .33, near(.24), -.12, .6); navigator.vibrate?.(30); }
  }
  const W = () => innerWidth, Hh = () => viewH, near = (f) => (Math.min(W(), Hh()) * f);
  let wasDrift = 0;
  let ahead = 0;
  function lead() { // Führungswechsel ansagen
    const g = duel.gap, now = g > 3 ? 1 : g < -3 ? -1 : ahead; if (now !== ahead && ahead && mode === 'drive' && !duel.tFoe) { toast(now > 0 ? 'You lead' : CARS[foeI].name + ' leads'); snd.blip(now > 0 ? [660, 990] : [440, 330], .1); } ahead = now;
  }
  // Umschwung beim Hin und Her: Rauchstoss von den Hinterreifen, Kreischen (jedes Mal höher), kurzer Ruck, Zähler
  function swing(n) {
    for (const w of [2, 3]) { v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); for (let i = 0; i < 6; i++) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .5 + Math.random() * .4, grow: wet ? 1.4 : 2.6, max: wet ? .5 : .9, vx: Math.sin(car.phi) * car.v * .3 + (Math.random() - .5) * 5, vz: -Math.cos(car.phi) * car.v * .3 + (Math.random() - .5) * 5 }); }
    snd.hit(1500 + Math.min(8, n) * 180, .3, .28); if (n < 2) return; toast(n + ' swings'); snd.blip([440 + Math.min(10, n) * 70], .08);
  }
  function events(ev) {
    if (car.drift && car.drift !== wasDrift) { const L = car.drift > 0; ink.shout(['GI', 'YA', 'A'], W() * (L ? .33 : .67), Hh() * .33, near(.2), L ? -.22 : .16, .9); }
    wasDrift = car.drift;
    if (car.hit) { shake = Math.min(1, car.hit * .09); snd.hit(700, .35, Math.min(1, car.hit * .12)); if (car.hit > 4) ink.shout(['GA', 'N'], W() * .5, Hh() * .33, near(.3), -.12, .7); navigator.vibrate?.(40); }
    if (car.boost > 0 && !boosted) { ink.shout(['DO', 'DO', 'DO'], W() * .5, Hh() * .27, near(.18), -.14, .9); snd.hit(2400, .3, .25); } boosted = car.boost > 0;
    for (const e of ev) {
      if (e === 'ring') { const n = show.streak; snd.blip([523 * 2 ** (Math.min(12, n) / 12), 784 * 2 ** (Math.min(12, n) / 12)], .08); if (n > 1) toast(n + ' rings'); }
      if (e === 'gate') { toast('+' + Math.round(run.added) + ' s'); snd.blip([660, 880, 1320]); }
      if (e === 'bank') { toast('+' + num(run.banked)); snd.blip([880, 1175], .1); }
      if (e === 'swing') swing(run.swings);
      if (e === 'spin') { toast(run.spun + '\u00b0 spin'); snd.blip(run.spun === 360 ? [523, 784, 1047] : [523, 698], .08); }
      if (e === 'lost') toast('Chain lost');
      if (e === 'mult') { snd.blip([520 + run.mult * 90], .09); $('mult').classList.remove('pop'); void $('mult').offsetWidth; $('mult').classList.add('pop'); }
    }
  }
  let tt; function toast(s) { if (!words) return; const t = $('toast'); t.textContent = s; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1300); }

  const ticks = Array.from({ length: 16 }, () => $('rev').appendChild(document.createElement('i')));
  const txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
  let mot, tyres, foeEar; // Motor und Reifen des eigenen Autos, Motor des Gegners (engine.js)
  function revs() { gear = car.v < 1 ? 'N' : mot.gear; return clamp(.12 + mot.rpm * .88, .1, 1); }
  // Ton: Motor und Reifen reagieren auf Gas, Gang, Steigung, Winkel, Nässe und Untergrund, der Hall auf die Umgebung
  const ROOM = { stadt: .34, vorort: .13, berg: .12, bambus: .1, sakura: .05, schlucht: .3, ruine: .3 };
  function engines(dt, live) {
    const b = track.biome(car.s), air = !!track.fly || car.alt > .3, scene = track.scene?.(Math.floor(car.s / 60)), dust = WEST[b] || early() ? .85 : 0, i = { v: car.v, brake: car.braking, lock: car.blockiert, drift: car.drift, beta: car.beta, spin: car.spin, air, slope: air ? 0 : (track.at(car.s + 6).y - track.at(car.s).y) / 6, launch: mode === 'drive' ? launch : 0, rev: mode === 'count' ? Math.min(1.03, revving()) : null };
    const ev = live ? [...mot.step(dt, i), ...tyres.step(dt, { ...i, phi: car.phi, grip: car.spec.grip, wet: rainK, dust, burn: Math.max(burn * .8, launch * .75) })] : []; snd.drive(dt, mot, tyres, ev, { v: car.v, wet: live ? rainK : 0, air, room: air ? 0 : scene === 'galerie' ? .6 : ROOM[b] ?? 0, live });
    // Das nächste andere Auto hört man von der Seite, auf der es ist, im Vorbeifahren mit Doppler
    let o = foe && mode !== 'end' ? foe : null, far = 60, id = o && CARS[foeI].id, r = 0, l = 0; if (o) { if (dt) foeEar.step(dt, { v: o.v, brake: o.braking, drift: o.drift, beta: o.beta, rev: mode === 'count' ? Math.min(1, revving() * .9) : null }); r = foeEar.rpm; l = foeEar.load; }
    else if (!blown) { o = flow?.cars.filter((c) => !c.crashed).sort((a, b) => Math.abs(a.s - car.s) - Math.abs(b.s - car.s))[0]; far = 110; if (o) { id = o.spec.id; r = clamp(.22 + o.v / 60, 0, .8); l = .55; } }
    const near = o && live ? clamp(1 - Math.abs(o.s - car.s) / far, 0, 1) ** 2 * (foe ? .8 : 1) : 0, side = o ? ((o.x - car.x) * Math.cos(car.phi) + (o.z - car.z) * Math.sin(car.phi)) / 9 : 0; snd.foe(id, r, l, near, o ? (o.s > car.s ? 1 : -1) * (car.v - (o.dir ?? 1) * o.v) : 0, side);
  }
  // Anzeige der Jagd: Abstand, Punkte, Balken bis zur Festnahme, Stufe. Rot, wenn die Streife dran ist
  let lang = false; function tafel() {
    const g = Math.abs(jagd.gap), da = !!foe; txt('tl', jagd.hunt ? 'Speeder' : 'Police'); txt('time', da ? Math.round(g) + ' m' : '- - -'); $('tb').classList.toggle('low', da && !jagd.hunt && g < 25 && mode === 'drive'); txt('sl', 'Score'); txt('score', num(run.score)); txt('dist', 'Heat ' + jagd.heat);
    const P = $('prog'); P.style.setProperty('--m', (jagd.meter * 100).toFixed(1) + '%'); P.classList.toggle('voll', jagd.meter > .7);
  }
  function hud() {
    const r = mode === 'count' ? revving() : revs(), n = Math.round(r * 16); txt('kmh', String(speed(car.v))); txt('unit', mph ? 'mph' : 'km/h'); txt('gear', String(gear)); if (car.spec.fly) { txt('year', String(ERAS[way ? 0 : era].year)); $('year').style.setProperty('--k', cool && !leap ? 1 - cool / (track.fly ? 40 : 20) : 1); $('year').classList.toggle('ready', !cool); txt('fly', car.up ? 'Land' : 'Fly'); $('fly').classList.toggle('on', !!car.up); } ticks.forEach((t, i) => t.classList.toggle('on', i < n));
    document.body.classList.toggle('race', vs); if (jagd) tafel(); else { txt('tl', duel ? 'Place' : way ? 'Garage' : free ? mph ? 'Miles' : 'Km driven' : 'Time'); txt('sl', duel ? 'Gap' : 'Score');
    if (duel) { const g = duel.gap, end = duel.end, first = duel.tFoe ? false : g >= 0; txt('time', first ? '1/2' : '2/2'); $('tb').classList.toggle('low', !first && mode === 'drive'); txt('score', (g < 0 ? '-' : '+') + num(Math.abs(g)) + ' m'); txt('dist', num(Math.max(0, end - car.s)) + ' m'); $('pm').style.left = clamp(car.s / end, 0, 1) * 100 + '%'; $('pf').style.left = clamp(foe.s / end, 0, 1) * 100 + '%'; }
    else { const left = way ? Math.max(0, track.home + APPROACH - car.s) : run.gate - car.s; txt('time', way ? num(left) : free ? weit(car.s, 1) : run.time.toFixed(1)); $('time').parentElement.classList.toggle('low', !way && run.time < 8 && mode === 'drive'); txt('score', num(run.score)); txt('dist', free && !way ? '' : num(Math.max(0, left)) + ' m'); } }
    { const l = !way && !duel && run.score >= 1e6; if (l !== lang) { lang = l; $('score').classList.toggle('lang', l); } } // ab einer Million kleiner, sonst fehlt die letzte Ziffer
    const hp = clamp(1 - car.harm, 0, 1), H = $('hp'), pc = Math.ceil(hp * 100); if (H.ariaValueNow !== String(pc)) { H.ariaValueNow = pc; H.firstElementChild.firstElementChild.style.width = pc + '%'; H.className = hp <= 1 - SMOKE ? (hp <= .3 ? 'low' : 'mid') : ''; }
    const on = run.chain > 0; $('chain').classList.toggle('on', on); if (on) { txt('mult', 'x' + run.mult); txt('pts', num(run.chain)); txt('deg', Math.round(Math.abs(car.beta) * 57.3) + '°'); }
    const c = track.corners.find((c) => c.end - 10 > car.s), d = c ? c.s - car.s : 999, show = mode === 'drive' && d < (c?.pin ? 190 : 130); $('note').classList.toggle('on', show);
    if (show) { $('arrow').style.transform = `scaleX(${c.dir})`; txt('kind', (c.pin && c.radius < 28 && c.turn > 1.3) || c.turn > 1.75 ? 'Hairpin' : c.radius < 58 ? 'Tight' : c.radius < 80 ? 'Medium' : 'Wide'); txt('in', d > 0 ? Math.round(d / 10) * 10 + ' m' : 'now'); }
  }

  // Garage
  const STAT = ['Speed', 'Accel', 'Grip', 'Drift'];
  function garage() {
    if (photo) shoot(false); if (mode !== 'garage') lamp = null; skyway = false; mode = 'garage'; dark(); document.body.dataset.mode = mode; document.body.classList.remove('intro', 'wait', 'laden', 'goal', 'lost'); launch = burn = fire = 0; for (const id of ['count', 'fx']) $(id).classList.remove('on'); setup(store.get('strecke', 5)); const c = CARS[sel]; txt('name', c.name); document.body.classList.toggle('long', c.name.length > 7); txt('kindc', c.kind); txt('info', c.note);
    $('stats').innerHTML = STAT.map((s, i) => `<div><span>${s}</span><b role="img" aria-label="${c.stats[i]} out of 10">${Array.from({ length: 10 }, (_, k) => `<i class="${k < c.stats[i] ? 'on' : ''}"></i>`).join('')}</b></div>`).join('');
    const b = store.get('best', {})[key()]; txt('go', vs ? 'Start race' : cop ? 'Start chase' : 'Start run'); $('sky').hidden = c.id !== 'delo'; options();
    const d = store.get('duelle', {})[key()]; if (vs) txt('best', d ? tally(d) + (d.t ? ', best time ' + clock(d.t) : '') : 'No race with this car yet'); else txt('best', b ? 'Best ' + num(b.score) + ' points, ' + weg(b.m, 1) : 'No best run with this setup yet');
    store.set('auto', CARS[sel].id);
  }
  const tally = (d) => d.w + (d.w === 1 ? ' win, ' : ' wins, ') + d.l + (d.l === 1 ? ' loss' : ' losses');
  const key = () => CARS[sel].id + (weather === 'regen' ? '-regen' : '') + (skyway ? '-sky' : cop ? '-jagd' : free ? '-endlos' : vs && akina ? '-haruna' : '');
  const pick = (d) => { popK = -.6; idle = 0; sel = (sel + d + CARS.length) % CARS.length; models[sel].k = 0; garage(); snd.blip([440], .08); };
  function go() {
    lamp = null; snd.start(); mode = 'count'; ahead = 0; document.body.classList.remove('goal', 'lost'); dark(); setup((Math.random() * 1e9) | 0); snd.warm(foe && !jagd ? [CARS[foeI].id] : flow ? [...CARS.filter((c) => !c.fly).map((c) => c.id), 'truck'] : []); close(); txt('again', vs ? 'Race again' : cop ? 'Chase again' : 'Run again'); document.body.dataset.mode = 'drive'; count = 3; warte = { t: 0, n: 0, f: null }; popK = -2; flared = false; launch = fire = blast = 0; document.body.classList.add('intro', 'wait', 'laden'); const runs = store.get('fahrten', 0); store.set('fahrten', runs + 1); const first = runs; txt('hint', 'Steer on the left, the throttle is automatic. Turn into a corner and hold Drift. Too many crashes wreck the car.'); const news = first < 3 ? null : NEWS.find(([k]) => store.get(k, 0) < 3); if (news) { store.set(news[0], store.get(news[0], 0) + 1); txt('hint', news[1]); } let fresh = false; if (jagd) { const j = store.get('jagden', 0); store.set('jagden', j + 1); txt('hint', jagd.hunt ? 'You are the police. Stay close to the speeder and bump into it until the blue bar is full.' : 'The police is after you. The red bar fills while they are close, fast if you are slow. Get 150 m ahead to lose them.'); fresh = j < 3; } const sk = skyway ? store.get('himmel', 0) : 9; if (CARS[sel].fly && !skyway) { const z = store.get('zeit', 0); store.set('zeit', z + 1); if (z < 3) txt('hint', 'Tap Fly to glide over traffic, tap Land to come back down. Hit 88 mph (142 km/h) to jump to another year.'); fresh = z < 3; } if (skyway) { store.set('himmel', sk + 1); txt('hint', 'After 500 m the car takes off. In the air: thumb left and right to steer, up and down to climb and dive. Fly through the rings.'); } $('hint').classList.toggle('on', skyway ? sk < 3 : first < 3 || !!news || fresh); input.steer = 0; input.drift = input.brake = false; release();
  }
  // Zeit abgelaufen: Punkte sind gezählt, weiterfahren in die Stadt bis zum Laden
  function book() { run.m = car.s; const all = store.get('best', {}), b = run.old === undefined ? (run.old = all[key()] ?? null) : run.old, rec = !b || run.score > b.score; if (rec) { all[key()] = { score: run.score, m: run.m }; store.set('best', all); } return { rec, best: b }; }
  function cash() { run.over = true; const pts = Math.round(run.chain * run.mult); run.score += pts; run.bestChain = Math.max(run.bestChain, pts); run.chain = 0; }
  // Endlos: beim Pausieren schon sichern (die App kann jederzeit geschlossen werden), beim Verlassen samt laufender Kette
  const stash = () => { if (free && !run.over && run.score > 0) book(); };
  // Aussteigen mitten in der Fahrt: die Punkte bis hierher zählen, nur ein Rennen verfällt
  const leave = () => { if (!duel && mode === 'pause' && !run.over) { cash(); if (run.score > 0) book(); } };
  function timeUp(broken = false) {
    way = book(); car.up = false; world.goHome(car.s); const o = CARS.map((_, i) => i).filter((i) => i !== sel && !flow?.cars.some((c) => c.model === i)), a = o.splice((Math.random() * o.length) | 0, 1)[0];
    abstellen([[a, 40.5, -4.7, 0], [o[(Math.random() * o.length) | 0], 47, -4.7, 0]]); // zwei andere stehen schon am Strassenrand
    toast(burning ? 'Car on fire' : broken ? 'Car wrecked' : free ? 'Score saved' : 'Time up'); snd.blip([660, 550, 440], .12); const my = way; setTimeout(() => { if (way === my && mode === 'drive') toast('To the garage'); }, 1500);
  }
  // Motor aus, eine halbe Sekunde später klackt der Schalter und das Licht erlischt
  function lights(dt) { park.off = (park.off ?? 0) + dt; if (park.off > .5) { if (lit === 1) snd.hit(1800, .04, .35); lit = Math.max(0, lit - dt * 7); } }
  // Am Ziel: niemand wird mehr gerammt
  function parkIn() { mode = 'end'; document.body.dataset.mode = 'arrive'; release(); acc = 0; flow = null; beams.forEach((b) => (b.visible = false)); dark(); park = new Parking(car); }
  function finish() {
    const { rec, best: b } = way; document.body.dataset.mode = 'end';
    txt('endt', way.jagd ? { busted: 'Busted', away: 'Speeder got away' }[way.jagd] ?? 'Car wrecked' : blown ? 'Blown up' : rec ? 'New best' : burning ? 'Burnt out' : wreck ? 'Car wrecked' : 'Back in the garage'); txt('ends', num(run.score));
    const rows = [['Distance', weg(run.m)], skyway ? ['Rings', num(run.rings ?? 0)] : jagd ? [jagd.hunt ? 'Arrests' : 'Police lost', num(jagd.count)] : ['Best chain', num(run.bestChain)], ['Top speed', tempo(run.top)], [rec && !blown ? 'Car' : 'Best', rec ? (blown ? 'New best' : CARS[sel].name) : num(b.score)]];
    $('endl').innerHTML = rows.map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join(''); snd.blip(rec ? [660, 880, 1100, 1320] : [440, 330, 220]);
  }
  // Rennen vorbei: erst in die Stadt rollen, dann das Ergebnis zeigen
  function arrived() {
    mode = 'end'; document.body.dataset.mode = 'arrive'; release(); const won = duel.won, my = duel, all = store.get('duelle', {}), d = all[key()] ?? { w: 0, l: 0, t: 0 }, rec = !d.t || my.tMe < d.t; d[won ? 'w' : 'l']++; if (rec) d.t = my.tMe; all[key()] = d; store.set('duelle', all); store.set('pech', won ? 0 : store.get('pech', 0) + 1);
    document.body.classList.add('goal'); document.body.classList.toggle('lost', !won); txt('count', won ? 'Win!' : 'Lost'); $('count').classList.remove('on'); void $('count').offsetWidth; $('count').classList.add('on'); snd.boom(1); snd.blip(won ? [660, 880, 1100, 1320] : [440, 330, 220]); navigator.vibrate?.(60);
    txt('endt', won ? 'You beat ' + CARS[foeI].name : CARS[foeI].name + ' wins'); txt('ends', clock(my.tMe));
    const rows = [[won ? 'Ahead by' : 'Behind by', my.margin.toFixed(1) + ' s'], ['Top speed', tempo(my.top)], [rec ? 'New best' : 'Best', clock(d.t)], ['Races won', d.w + ' of ' + (d.w + d.l)]];
    $('endl').innerHTML = rows.map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join(''); setTimeout(() => { if (duel === my && mode === 'end') { $('count').classList.remove('on'); document.body.dataset.mode = 'end'; } }, 2600);
  }
  function pause(on) { if (on && (mode === 'drive' || mode === 'count')) { pause.was = mode; mode = 'pause'; document.body.dataset.mode = 'pause'; release(); if (!duel && !way) stash(); $('heim').hidden = !!duel || !!jagd || !!way || pause.was !== 'drive'; $('foto').hidden = pause.was !== 'drive'; } else if (!on && mode === 'pause') { mode = pause.was; document.body.dataset.mode = 'drive'; last = 0; } }
  $('prev').onclick = () => pick(-1); $('next').onclick = () => pick(1);  $('go').onclick = $('again').onclick = go; $('sky').onclick = () => { skyway = true; go(); }; $('restart').onclick = $('jetzt').onclick = () => { leave(); go(); }; $('home').onclick = $('out').onclick = garage; $('quit').onclick = () => { leave(); garage(); }; $('heim').onclick = () => { snd.start(); cash(); pause(false); }; $('pause').onclick = () => pause(true); $('resume').onclick = () => { snd.start(); pause(false); };
  for (const b of LAMPS) b.onclick = flick; $('view').onclick = nextView; $('foto').onclick = $('gcam').onclick = () => shoot(true); $('cx').onclick = () => shoot(false); $('cp').onclick = () => { const l = Object.keys(BILDER); paintAs(l[(l.indexOf(bild) + 1) % l.length]); txt('cp', BILDER[bild]); }; $('snap').onclick = snap; $('more').onclick = () => { $('shot').hidden = true; }; $('keep').onclick = () => { if (shotFile) keep(shotFile, shotUrl); };
  // Einstellungen: alles an einem Ort, erreichbar aus Garage, Pause und Ergebnis
  let malT = 0, maleNoch = 2, halb = false, tip = '', look = null; // look: gewählt, aber noch nicht gezeichnet
  // Kacheln: zeigen nur den jetzigen Wert, ein Tipp schaltet zum nächsten. Jede Wahl hat eine Kennung, die auch TIPS und act benutzen
  const act = {}, an = {}, KACHELN = [['Weather', { dry: 'Clear', wet: 'Rain', mix: 'Random' }], ['Traffic', { 't-off': 'Off', 't-low': 'Low', 't-medium': 'Medium', 't-high': 'High' }], ['Road', { zufall: 'Random road', akina: 'Akina' }], ['Help', { 'h-full': 'Full', 'h-light': 'Light', 'h-off': 'Off' }], ['Drift', { dfree: 'New', dfixed: 'Classic' }], ['Look', { pixel: 'Pixel', smooth: 'Realistic', retro: '2000s' }], ['Speed', { kph: 'km/h', mph: 'mph' }], ['Pop-ups', { words: 'On', nowords: 'Off' }], ['Sound', { loud: 'On', mute: 'Off' }]].map(([name, o]) => { const ids = Object.keys(o), b = document.createElement('button'); b.id = 'k-' + name.toLowerCase(); b.innerHTML = `<span>${name}</span><b></b><i aria-hidden="true">${'<u></u>'.repeat(ids.length)}</i>`; $('kacheln').append(b); const jetzt = () => Math.max(0, ids.findIndex((i) => an[i])); b.onclick = () => act[ids[(jetzt() + 1) % ids.length]]();
    return () => { const n = jetzt(), w = o[ids[n]]; b.children[1].textContent = w; b.classList.toggle('aus', w === 'Off'); [...b.lastChild.children].forEach((u, i) => u.classList.toggle('an', i === n)); b.setAttribute('aria-label', `${name}: ${w}. Tap for ${o[ids[(n + 1) % ids.length]]}`); }; });
  function options() {
    malT = Math.max(malT, .3); maleNoch = 2; // erst zeichnen, wenn kurz niemand tippt
    const on = (id, v) => { an[id] = v; $(id)?.setAttribute('aria-pressed', v); }, off = store.get('stumm', false), r = foeSel >= 0 && foeSel !== sel ? CARS[foeSel].name : 'Random';
    on('solo', !want.vs && !want.free && !want.cop); on('free', want.free); on('race', want.vs); on('cop', want.cop); $('filter').children[1].textContent = nameF(); $('rival').hidden = $('k-road').hidden = !want.vs;  $('k-traffic').hidden = want.vs; on('dry', want.weather === 'klar'); on('wet', want.weather === 'regen'); on('mix', want.weather === 'zufall'); for (const l in LEVELS) on('t-' + l, busy === l); /* jede Art zeigt nur, was für sie gilt */ on('akina', want.akina); on('zufall', !want.akina); const gewaehlt = look ?? bild; on('smooth', gewaehlt === 'normal'); on('pixel', gewaehlt === 'pixel'); on('retro', gewaehlt === 'retro'); on('dfree', !fixed); on('dfixed', fixed); car.fixed = fixed; ['h-off', 'h-light', 'h-full'].forEach((k, i) => on(k, hilfe === i)); car.assist = HELP[hilfe]; store.set('hilfe', hilfe); on('kph', !mph); on('mph', mph); on('words', words); on('nowords', !words); document.body.classList.toggle('still', !words); ink.mute = !words; on('loud', !off); on('mute', off); $('rival').children[1].textContent = r; $('place').children[1].textContent = want.vs && want.akina ? 'Akina' : ortName(); for (const k of KACHELN) k(); snd.mute(!off);
    store.set('rennen', want.vs); store.set('jagd', want.cop); store.set('akina', want.akina); store.set('endlos', want.free); store.set('gegner', CARS[foeSel]?.id ?? -1); store.set('wetter', want.weather); store.set('verkehr', busy); store.set('bild', gewaehlt); store.set('drift', fixed ? 'fest' : 'frei'); store.set('texte', words); store.set('mph', mph); store.set('orte', want.places); const T = timeOf(want.places); on('sun', !!T); on('moon', T !== true); for (const b of TILES) b.setAttribute('aria-pressed', want.places.includes(b.dataset.ort));
    for (const [id, v] of [['tags', true], ['nachts', false]]) on(id, allOf(v).every((c) => want.places.includes(c))); txt('ortt', 'Tap the sun or the moon to choose when you drive where.' + (T === 'beide' ? ' The sun rises and sets on the way.' : want.places.length > 1 ? ' The places take turns.' : ''));
    txt('sum', [want.vs ? 'Race vs ' + r : want.cop ? 'Police chase' : want.free ? 'Infinite' : 'Drift run', { klar: 'Clear', regen: 'Rain', zufall: 'Changing weather' }[beachy() ? 'klar' : want.weather], T === 'beide' ? 'Day and night' : T ? 'Day' : 'Night', ortName(), ...(gewaehlt === 'pixel' ? [] : [BILDER[gewaehlt] + ' look'])].map((s) => s.replaceAll(' ', '\u00a0')).join('\u00a0/ '));
    { const n = mode === 'pause' && later(); $('jetzt').hidden = !n; txt('restart', n ? 'Restart with changes' : 'Restart'); $('restart').classList.toggle('neu', n); }
    txt('tip', tip || (mode !== 'garage' && later() ? 'Your changes start with the next run.' : ''));
  }
  const later = () => !skyway && (want.vs !== vs || want.cop !== cop || (vs && want.akina !== akina) || (!want.vs && !want.cop && want.free !== free) || (vs && foeSel >= 0 && foeSel !== sel && foeSel !== foeI) || want.weather !== weather || want.places.join() !== places.join()), names = () => [...new Set(want.places.map(nameOf))], ortName = () => { const n = names(); return n.length === 1 ? BIOMES[n[0]].name : n.length === 7 ? 'All places' : n.length + ' places'; }, beachy = () => names().join() === 'strand', TILES = [...document.querySelectorAll('[data-ort]')];
  // Hinweise zu neuen Kniffen, je drei Fahrten lang
  const NEWS = [['ruck', 'New: spins. Without Drift, rip the stick from one side all the way to the other. Let go for a 360, keep holding for a 180.'], ['tank', 'New: gas stations repair your car, in the suburbs, the city, on the mountain, in the cherry and bamboo woods and between the rice fields. Watch for the red sign, pull over to the left and the car stops by itself.'], ['rast', 'New: you can drive into the rest area on the mountain. Watch for the blue sign, pull over to the left and brake to park.'], ['wahl', 'New: two ways to drift. New: your thumb sets the angle. Classic: you pick the side, the car takes its full angle. Choose under Settings / Drift.']];
  const TIPS = { 'h-full': 'The car follows the road and slows down for tight corners. You choose the line and the drift.', 'h-light': 'Helps only while you steer into the corner yourself. Just holding Drift ends in the wall.', 'h-off': 'No help at all. Brake early, hairpins are brutal.', sun: 'Sunshine at all your places. Tap the button next to it to choose day or night for each one.', moon: 'Night at all your places. Tap the button next to it to choose day or night for each one.', solo: 'Drift for points and reach the time gates. When time is up, drive on to the garage.', free: 'No timer, no gates. Drive as long as you like. Pause and tap Drive home to finish.', race: 'One against one down the pass. The finish is in the city.', cop: 'The police is after you. Get 150 m ahead to lose them, each new car is tougher. In the R31 Patrol you do the chasing.', dfree: 'New drift. While you hold Drift, your thumb sets the angle. Swing left and right as you like, or let go of the stick to stay sideways.', dfixed: 'The old drift. The stick picks the side and the car takes its full angle. Pull across to swing, or steer a little against the slide to drift straight.', words: 'Points, warnings and manga words pop up while you drive.', kph: 'Speed in km/h, distance in km.', mph: 'Speed in mph, distance in miles.', akina: 'The real road at Mount Haruna: from the lake over the pass and down to Ikaho, 8.6 km.', zufall: 'A new pass every race.', nowords: 'Nothing pops up while you drive. Oncoming cars still honk.', dry: 'Dry road, full grip.', wet: 'Slippery road, longer slides. Drift points x1.25, and 2 s more per gate in drift runs.', mix: 'Rain comes and goes while you drive.', 't-off': 'No oncoming cars.', 't-low': 'A car comes towards you now and then. Stay left.', 't-medium': 'Regular oncoming traffic. A smoking car that crashes head-on blows up.', 't-high': 'Busy road, hardly a break. A smoking car that crashes head-on blows up.' };
  // Fahrhilfe: 2 voll, 1 mittel, 0 aus. Vorgabe voll, sonst ist jede Haarnadel eine Wand
  let baut = 0, tippzeit = 0; // Zuerst gilt die Wahl und die Anzeige, erst danach kommt der Ton. Geht beim Ton etwas schief, bleibt die Wahl trotzdem
  const ton = (f = 520) => { try { snd.start(); snd.blip([f], .08); } catch { /* ohne Ton */ } };
  const change = (id, f) => { act[id] = () => { const t0 = performance.now(); f(); tip = beachy() && (id === 'wet' || id === 'mix') ? 'It never rains at the beach. This counts for all other places.' : TIPS[id] || ''; if (mode === 'garage') { options(); baut = 1; } else { if (tip && later() && !id.startsWith('t-')) tip += ' From your next start.'; options(); } ton(); tippzeit = Math.round(performance.now() - t0); }; if ($(id)) $(id).onclick = act[id]; };
  const as = (m) => { klappe(false); want.vs = m === 'race'; want.free = m === 'free'; want.cop = m === 'cop'; }; for (const m of ['solo', 'free', 'race', 'cop']) change(m, () => as(m)); change('akina', () => { want.akina = true; }); change('zufall', () => { want.akina = false; }); change('dry', () => { want.weather = 'klar'; }); change('wet', () => { want.weather = 'regen'; }); change('mix', () => { want.weather = 'zufall'; });
  for (const l in LEVELS) change('t-' + l, () => { busy = l; if (!way) flow?.set(l, car.s); jams(); });
  // Sonne und Mond: alle gewählten Orte nur am Tag oder nur in der Nacht
  const only = (v) => { want.places = chosen(want.places.map((c) => code(nameOf(c), v))); }; change('sun', () => only(true)); change('moon', () => only(false));
  // Orte wählen: jeder am Tag, in der Nacht oder beides, zuoberst alle auf einmal. Einer bleibt immer
  const pickOrte = (l) => { if (!l.length) { snd.hit(300, .08, .4); return; } want.places = chosen(l); options(); baut = 1; ton(); };
  for (const b of TILES) b.onclick = () => { const o = b.dataset.ort; pickOrte(want.places.includes(o) ? want.places.filter((p) => p !== o) : [...want.places, o]); };
  const allOf = (v) => Object.keys(BIOMES).map((b) => code(b, v)); for (const [id, v] of [['tags', true], ['nachts', false]]) $(id).onclick = () => { const l = allOf(v), rest = want.places.filter((p) => !l.includes(p)); pickOrte(l.every((p) => want.places.includes(p)) ? rest : [...rest, ...l]); };
  $('cred').onclick = () => { document.body.dataset.panel = 'credits'; txt('mess', ' / last tap ' + tippzeit + ' ms / sound ' + (store.get('stumm', false) ? 'off' : snd.c?.state ?? 'waiting') + ' / ' + gl.domElement.width + 'x' + gl.domElement.height + ' / quality ' + (STUFEN[bild].length - level()) + ' of ' + STUFEN[bild].length + ' / ' + Math.round(1 / takt60) + ' fps' + ' / page ' + mass() + ' screen ' + screen.height + (real?.pannen ? ' / skipped ' + real.pannen + ': ' + real.panne : '')); }; // zum Nachsehen, wenn auf einem Gerät etwas hakt $('zurueck').onclick = () => { options(); document.body.dataset.panel = 'settings'; };
  $('place').onclick = () => { klappe(false); options(); document.body.dataset.panel = 'orte'; ton(); }; const back = () => { tip = mode !== 'garage' && later() ? 'Your places change with the next run.' : ''; options(); document.body.dataset.panel = 'settings'; }; $('ortok').onclick = back;
  // Ausklappmenü für den Gegner: die Liste klappt direkt unter dem Knopf auf, ein Tipp wählt und klappt zu. Das eigene Auto ist gesperrt
  const listeFoe = [-1, ...CARS.keys()].map((i) => { const b = document.createElement('button'), c = CARS[i]; b.id = 'a-' + (c?.id ?? 'zufall'); b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = c?.name ?? 'Random'; $('autos').append(b);
    b.onclick = () => { foeSel = i; tip = c ? c.note : 'A different car every race.'; klappe(null); options(); ton(440); }; return () => { const eigen = i === sel; b.disabled = eigen; b.lastChild.textContent = eigen ? 'Your car' : c?.kind ?? 'Surprise me'; b.setAttribute('aria-pressed', !eigen && (foeSel === i || (i < 0 && foeSel === sel))); }; });
  // Dasselbe für den Filter beim Fahren
  const SAGT = ['Plain picture', 'Strong colors', 'Black and white', 'Old photo', 'Soft and pale', 'Movie colors', 'Old tape'], nameF = () => (filter === 'mein' ? 'My look' : filter || !weich ? FILTER[filter] : '') + (weich ? (filter ? ' + ' : '') + 'Blur' : '');
  const listeFilter = [...FILTER.keys(), 'mein'].map((i) => { const b = document.createElement('button'); b.id = 'f-' + (i === 'mein' ? i : FILTER[i].toLowerCase()); b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = i === 'mein' ? 'My look' : FILTER[i]; $('looks').append(b);
    b.onclick = () => { setzFilter(i); klappe(null); options(); ton(440); }; return () => { b.disabled = i === 'mein' && !mein; b.lastChild.textContent = i !== 'mein' ? SAGT[i] : mein ? 'From photo mode' : 'Make one in photo mode'; b.setAttribute('aria-pressed', filter === i); }; });
  // Unschärfe beim Fahren: vier Stufen am Ende der Filterliste. Ein eigener Wert aus dem Fotomodus markiert die nächste Stufe
  const WEICH = [['Off', 0], ['Low', .28], ['Mid', .5], ['High', .8]], reihe = document.createElement('div'); reihe.id = 'weich'; reihe.setAttribute('role', 'group'); reihe.setAttribute('aria-label', 'Blur while driving'); reihe.innerHTML = '<span>Blur</span>'; $('looks').append(reihe);
  const listeWeich = WEICH.map(([n, v]) => { const b = document.createElement('button'); b.id = 'w-' + n.toLowerCase(); b.innerHTML = '<b></b>'; b.firstChild.textContent = n; reihe.append(b); b.onclick = () => { setzWeich(v); options(); for (const f of listeWeich) f(); ton(440); }; return () => b.setAttribute('aria-pressed', v === (weich ? WEICH.slice(1).reduce((x, y) => (Math.abs(y[1] - weich) < Math.abs(x[1] - weich) ? y : x))[1] : 0)); });
  let klappt = null; function klappe(was) { klappt = was || null; for (const [k, l] of [['rival', 'autos'], ['filter', 'looks']]) { $(l).hidden = klappt !== k; $(k).setAttribute('aria-expanded', klappt === k); } document.body.classList.toggle('klapp', !!klappt); document.body.classList.toggle('klappf', klappt === 'filter'); if (klappt) for (const f of klappt === 'rival' ? listeFoe : [...listeFilter, ...listeWeich]) f(); }
  for (const k of ['rival', 'filter']) $(k).onclick = () => { klappe(klappt === k ? null : k); ton(); };
  // Der Look wird erst gezeichnet, wenn einen Moment niemand mehr tippt: das dauert, und schnelle Tipps blieben sonst hängen
  let malen = 0; for (const [id, v] of [['smooth', 'normal'], ['pixel', 'pixel'], ['retro', 'retro']]) change(id, () => { look = v; clearTimeout(malen); malen = setTimeout(() => { if (look && look !== bild) { paintAs(look); draw(); } look = null; options(); }, 320); });
  change('dfree', () => { fixed = false; }); change('dfixed', () => { fixed = true; }); ['h-off', 'h-light', 'h-full'].forEach((k, i) => change(k, () => { hilfe = i; }));
  change('kph', () => { mph = false; }); change('mph', () => { mph = true; });
  change('words', () => { words = true; }); change('nowords', () => { words = false; $('toast').classList.remove('show'); ink.clear(); });
  change('loud', () => store.set('stumm', false)); change('mute', () => store.set('stumm', true));
  // Beim Schliessen wird die Garage einmal neu gebaut, falls sich etwas geändert hat
  function close() { delete document.body.dataset.panel; tip = ''; klappe(false); if (baut) { baut = 0; if (mode === 'garage') setTimeout(() => mode === 'garage' && garage(), 30); } }
  for (const b of document.querySelectorAll('.set')) b.onclick = () => { tip = ''; klappe(false); options(); document.body.dataset.panel = 'settings'; };
  $('done').onclick = close;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); snd.sleep(); } else snd.wake(); });
  for (const t of ['focus', 'pageshow']) addEventListener(t, () => snd.wake()); for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, () => snd.wake(true), true); // egal womit es weitergeht, der Ton kommt mit
  // Garage: Auto mit dem Finger drehen, hoch und runter ändert die Blickhöhe
  let ox = 0, oy = 0, ot = 0; const turned = () => $('turn').classList.toggle('on', !store.get('gedreht', false)); turned();
  $('gl').addEventListener('pointerdown', (e) => { if (mode !== 'garage' || photo) return; held = e.pointerId; ox = e.clientX; oy = e.clientY; ot = e.timeStamp; spin = 0; });
  addEventListener('pointermove', (e) => { if (e.pointerId !== held) return; const dx = (e.clientX - ox) * .0085, ms = Math.max(4, e.timeStamp - ot); orb += dx; tilt = clamp(tilt + (e.clientY - oy) * .004, .03, .62); spin = spin * .6 + clamp(dx / ms * 1000, -7, 7) * .4; ox = e.clientX; oy = e.clientY; ot = e.timeStamp; idle = 0; if (Math.abs(dx) > .02 && !store.get('gedreht', false)) { store.set('gedreht', true); turned(); } });
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, (e) => { if (t !== 'blur' && e.pointerId !== held) return; if (e.timeStamp - ot > 90) spin = 0; held = null; idle = 0; });

  // Steuerung. Touch: Zustand wird bei jedem Ereignis neu aus ALLEN aufliegenden Fingern berechnet.
  // So kann nichts hängen bleiben, wenn iOS ein einzelnes Loslassen verschluckt (z. B. bei Systemgesten).
  const pad = $('pad'), knob = $('knob'), btn = { drift: $('drift'), brake: $('brake') };
  const steerTo = (x, y) => { let u = 0, l = 0; if (x !== null) { const b = pad.getBoundingClientRect(); if (b.width) { u = clamp((x - b.left - b.width / 2) / (b.width * .4), -1, 1); if (track?.fly) l = clamp((b.top + b.height / 2 - y) / (b.height * .5), -1, 1); } } input.lift = Math.sign(l) * Math.max(0, Math.abs(l) - .22) / .78; input.steer = Math.sign(u) * Math.pow(Math.abs(u), 1.25); knob.style.transform = l ? `translate(${u * pad.clientWidth * .36}px,${-l * pad.clientHeight * .24}px)` : u ? `translateX(${u * pad.clientWidth * .36}px)` : ''; };
  const press = (k, on) => { if (k === 'brake') { if (!on) hart = false; bremsen = on; } else input[k] = on; btn[k].classList.toggle('down', on); };
  // Bremse mit Gefühl: kurz antippen bremst leicht, halten immer stärker, den Finger nach oben schieben sofort voll. Der Ring am Knopf zeigt, wie stark
  let bremsen = false, hart = false, bremsY = null, druck = 0, gezeigt = 0; const bremse = (dt, taste) => { const an = bremsen || taste; druck = an ? Math.min(1, hart ? druck + dt * 9 : Math.max(druck, .22) + dt * (druck < .5 ? .55 : .95)) : Math.max(0, druck - dt * 7); if (druck !== gezeigt) { gezeigt = druck; btn.brake.style.setProperty('--druck', Math.round(druck * 100) + '%'); } return an ? druck : 0; };
  const release = () => { steerTo(null); press('drift', false); press('brake', false); keys.clear(); };
  // iOS löst keinen Klick aus, solange ein zweiter Finger aufliegt oder wenn der Finger beim Tippen rutscht. Beim Fahren liegt fast
  // immer ein Daumen auf. Pause und Ausstieg gelten darum schon beim Berühren. Alle anderen Knöpfe klicken selbst, sobald der Finger auf dem Knopf loslässt, egal wie weit er
  // dabei gerutscht ist oder wie schnell der nächste Tipp folgt
  const AT_ONCE = [$('pause'), $('out'), $('lamp'), $('view')], taps = new Map(); let eigen = -1e9;
  // Schickt das Handy nach unserem Klick noch seinen eigenen, würde ein Knopf mit zwei Werten gleich zurückschalten oder das Menü dahinter getroffen
  addEventListener('click', (e) => { if (e.isTrusted && e.detail && performance.now() - eigen < 700) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const tap = (e) => {
    if (e.type === 'touchcancel') return taps.clear();
    if (e.type === 'touchstart') for (const t of e.changedTouches) {
      const b = t.target.closest?.('button'); if (!b || b.closest('.ctl')) continue;
      if (AT_ONCE.includes(b)) { if (e.cancelable) e.preventDefault(); b.click(); taps.set(t.identifier, null); } else taps.set(t.identifier, b);
    }
    if (e.type === 'touchend') for (const t of e.changedTouches) { if (!taps.has(t.identifier)) continue; const b = taps.get(t.identifier); taps.delete(t.identifier); eigen = performance.now(); if (!b?.offsetParent) continue; if (e.cancelable) e.preventDefault(); const r = b.getBoundingClientRect(), x = t.clientX, y = t.clientY; if (x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14) b.click(); }
  };
  const touches = (e) => {
    let x = null, y = 0, drift = false, brake = false;
    for (const t of e.touches) { if (pad.contains(t.target)) { x = t.clientX; y = t.clientY; } else if (btn.drift.contains(t.target)) drift = true; else if (btn.brake.contains(t.target)) { brake = true; bremsY ??= t.clientY; if (bremsY - t.clientY > 26) hart = true; } } if (!brake) bremsY = null;
    if (e.type === 'touchstart') for (const t of e.changedTouches) if ($('fly').contains(t.target)) wing();
    steerTo(x, y); press('drift', drift); press('brake', brake);
    if (e.cancelable && e.type === 'touchstart' && e.target.closest?.('.ctl')) e.preventDefault(); // keine Zurück-Geste, keine Lupe
    tap(e);
  };
  for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, touches, { passive: false, capture: true });
  addEventListener('pointercancel', release, true);
  // Maus
  let grab = null; const mouse = (e) => e.pointerType !== 'touch';
  addEventListener('pointerdown', (e) => { if (!mouse(e)) return; if ($('fly').contains(e.target)) return wing(); if (pad.contains(e.target)) { grab = 'pad'; steerTo(e.clientX, e.clientY); } else for (const k in btn) if (btn[k].contains(e.target)) { grab = k; press(k, true); } });
  addEventListener('pointermove', (e) => { if (mouse(e) && grab === 'pad') { if (e.buttons) steerTo(e.clientX, e.clientY); else { grab = null; steerTo(null); } } });
  addEventListener('pointerup', (e) => { if (!mouse(e) || !grab) return; if (grab === 'pad') steerTo(null); else press(grab, false); grab = null; });
  for (const t of ['blur', 'pagehide', 'orientationchange']) addEventListener(t, release); // nicht bei resize: das iPhone meldet mitten im Drift neue Höhen, dann gingen Lenkung und Drift verloren
  for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.target.id !== 'pic' && e.preventDefault()); document.addEventListener('touchmove', (e) => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => {
    const drive = mode === 'drive' || mode === 'count';
    if (/^l$/i.test(e.key) && !e.repeat) return flick(); if (/^c$/i.test(e.key) && !e.repeat) return nextView(); if (photo) { if (e.key === 'Escape') { if ($('shot').hidden) shoot(false); else $('shot').hidden = true; } else if (/^(Arrow.*|[wasdqe])$/i.test(e.key)) { keys.add(e.key.toLowerCase()); e.preventDefault(); } return; }
    if (mode === 'garage' && e.key === 'ArrowLeft') pick(-1); else if (mode === 'garage' && e.key === 'ArrowRight') pick(1); else if (e.key === 'Escape' && document.body.dataset.panel) document.body.dataset.panel === 'orte' ? back() : close(); else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat && !document.body.dataset.panel) pause(mode !== 'pause');
    else if (drive && !e.repeat && /^f$/i.test(e.key)) wing();
    else if (drive && /^(Arrow|[ adswe]$)/i.test(e.key)) { keys.add(e.key.toLowerCase()); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.top') && (park?.phase > 0 || blown?.t > 1.2) && document.body.dataset.mode === 'arrive') finish(); }); // Tippen zeigt das Ergebnis sofort
  const has = (...k) => k.some((x) => keys.has(x));

  // Arten für den Stau (Nummern wie in KINDS), der Kastenwagen etwas öfter. Die Modelle werden vor dem Start geladen, sonst ruckelt es
  const QUEUE = KINDS.map((i, k) => [CARS[i] ?? FLEET[i - CARS.length], k]).filter(([c]) => !c.fly); QUEUE.push(...Array(3).fill(QUEUE.at(-1)));
  function jams() { if (!flow) return; flow.kinds = QUEUE; if (busy === 'high') crowd.warm(QUEUE.map((q) => q[1])); }
  // Zwei von fünf sind Kastenwagen, eines von sieben ein Mini-Truck (hat eigene Modelle), sonst Autos aus der Garage.
  function nextCar() {
    const r = Math.random(), want = r < .4 ? 'truck' : r < .54 ? 'kei' : '', all = models.map((_, i) => i).filter((i) => i !== sel && i !== foeI && !(jagd && CARS[i]?.siren) && CARS[i]?.id !== 'kei' && !CARS[i]?.fly && !flow.cars.some((c) => c.model === i)), l = all.filter((i) => (FLEET[i - CARS.length]?.id ?? '') === want), o = l.length ? l : all, i = o[(Math.random() * o.length) | 0];
    models[i].k = rainK; return [CARS[i] ?? FLEET[i - CARS.length], i];
  }
  function clash({ car: c, b }) { // Zusammenstoss mit dem Gegenverkehr: Funken zwischen den Autos
    const y = car.y + .5, x = (car.x + c.x) / 2, z = (car.z + c.z) / 2; for (let i = 0; i < Math.min(26, 6 + b); i++) puffs.emit(x, y, z, { size: .07 + Math.random() * .08, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 4, max: .6, vx: (Math.random() - .5) * 13, vz: (Math.random() - .5) * 13 });
    snd.boom(Math.min(1, .3 + b * .03));
  }
  // Motor fängt Feuer: das Auto ist kaputt und fährt brennend zur Garage
  let echo = []; // Feuer und Explosion kommen aus src/blast.js. echo: wann es nach dem ersten Knall nochmals kracht
  function ignite() { if (burning) return; burning = 1; car.harm = 1; snd.hit(500, .9, .9); if (way) toast('Car on fire'); }
  // Rauchendes Auto frontal in den Gegenverkehr: Feuerball, der Lauf ist an Ort und Stelle vorbei
  function explode() {
    if (!way) { cash(); way = book(); } mode = 'end'; document.body.dataset.mode = 'arrive'; release(); car.up = false; acc = 0; dark(); ink.clear(); toast(''); blown = { t: 0, side: Math.random() < .5 ? -1 : 1 }; burning = 1; car.harm = 1; wreck = true; lit = 0; car.v = Math.min(car.v, 5); orbE = -.5;
    const y = car.y + .7, sx = Math.sin(car.phi), sz = -Math.cos(car.phi), ex = car.x + sx, ez = car.z + sz;
    echo = detonate(pyro, ex, y, ez, { k: 1.25, calm: ink.calm, floor: track.at(car.s).y }); U.uBlaze.value = ink.calm ? 1 : 2.4;
    snd.blast(); shake = 1; navigator.vibrate?.([90, 40, 160]); ink.shout(['DO', 'O', 'N'], W() * .5, Hh() * .24, near(.3), -.1, 1.5);
  }
  // Nach der Explosion: ausrollen, brennen, dann das Ergebnis
  function burnt(dt) {
    for (const e of echo) if (!e.done && blown.t >= e[0]) { e.done = true; shake = Math.max(shake, e[1]); U.uBlaze.value = ink.calm ? 1 : 2.2 * e[1]; snd.blast(); snd.boom(e[1]); navigator.vibrate?.(80 * e[1]); }
    blown.t += dt; const n = teilen(dt), H = dt / n; for (let i = 0; i < n; i++) { if (car.v > 0) { step(car, { steer: 0, brake: true }, H); car.v = Math.max(0, car.v - 5 * H); } else car.braking = false; flow.step(car, H, null); }
    car.hit = 0; U.uChar.value = Math.min(1, blown.t * 6); if (blown.t > .62 && !blown.down) { blown.down = true; shake = .5; snd.boom(.8); } world.update(car.s); pose(dt); effects(dt); for (const g of glows) g.o.visible = false; if (blown.t > 3.4 && document.body.dataset.mode === 'arrive') finish();
  }
  const POOL = [[-1.35, -1.9, .9], [1.4, -1.2, .8], [-1.45, -.9, .7], [1.45, -.3, .8], [-1.4, .1, .6], [-.8, -2.6, 1], [.7, -2.7, .9], [-1.3, 1, .55], [1.7, -2.2, .6], [1.5, .8, .5]]; // Pfützen neben dem Auto: x, z, Grösse
  // Flammen, Russ und Feuerschein, solange das Auto brennt; in der Garage geht das Feuer aus
  function fires(dt) {
    if (park?.phase > 0) burning = Math.max(.001, burning - (burning > .001 ? dt / 2.4 : 0)); const on = burning > .01; U.uBlaze.value += ((on ? burning * (blown ? .85 : .5) * (.8 + Math.random() * .35) + (blown ? Math.max(0, (ink.calm ? .6 : 1.9) - blown.t * 1.6) : 0) : 0) - U.uBlaze.value) * Math.min(1, dt * 14); if (!on) return;
    const bay = BAYS[CARS[sel].id], f = track.at(car.s).y; blazing(pyro, dt, { m: model.body.matrixWorld, vx: Math.sin(car.phi) * car.v, vz: -Math.cos(car.phi) * car.v, bay, hood: (model.motor && model.motor[1] < -1 ? model.motor[1] : model.eyes?.[2] ?? -1.9) + .75, top: model.motor && model.motor[1] < -1 ? model.motor[0] : .82, all: !!blown && blown.t > .25, k: burning, box: CARS[sel].box });
    if (blown && (blazeT -= dt) <= 0) { blazeT = .055; const a = POOL[(Math.random() * POOL.length) | 0]; v3.set(a[0] * CARS[sel].box[1] / .88, .15, a[1] * CARS[sel].box[0] / 2.1).applyMatrix4(model.root.matrixWorld); puddle(pyro, v3.x, f + .02, v3.z, a[2]); } // brennendes Benzin auf der Strasse
    if (Math.random() < .12) snd.hit(1500 + Math.random() * 2200, .04, .1);
  }
  // Abheben nach 500 m: Knall, Feuerspur, Räder klappen ein
  function takeoff() { flew = true; trail = 1.7; bang(1.6); snd.boom(1); snd.blip([330, 494, 659, 988], .1); if (!ink.calm) { shake = 1; cam.fov += 22; } navigator.vibrate?.(80); toast('Take-off'); ink.shout(['BU', 'O', 'O'], W() * .5, Hh() * .27, near(.24), -.12, .9); }
  // Der weisse Blitz des Zeitsprungs klingt ab
  function flashed(dt) { nova = Math.max(0, nova - dt * 1.9); $('nova').style.opacity = nova > .02 ? Math.min(1, nova * 1.2).toFixed(2) : 0; }
  let layK = 0, rested = false, mend = false, rattle = 0; // Rastplatz: schon angekündigt, schon geparkt
  function tick(dt) {
    if (leap) return leaping(dt);
    const kb = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0), inp = api.bot ? api.bot(car) : { steer: kb || input.steer, drift: input.drift || has(' '), brake: bremse(dt, !track.fly && has('arrowdown', 's')), spin: has('e'), thumb: !kb, lift: input.lift || (track.fly ? (has('arrowup', 'w') ? 1 : 0) - (has('arrowdown', 's') ? 1 : 0) : 0) };
    let ev = [], hit = 0, boom = false, n = teilen(dt); const H = dt / n;
    if (duel) while (n-- > 0 && mode === 'drive') { step(car, inp, H); hit = Math.max(hit, car.hit); if (duel.step(H)) arrived(); }
    else while (n-- > 0 && !boom && (way || !run.over)) { step(car, inp, H); if (flow) { const b = flow.step(car, H, way || early() ? null : nextCar); if (b) { clash(b); const o = outcome(b, SMOKE); if (o === 'blast') boom = true; else if (o === 'fire') ignite(); } } hit = Math.max(hit, car.hit); if (jagd && !way && mode === 'drive' && !jagd.news.length) jagd.step(H, flow); if (!way) { ev.push(...score(run, car, H)); if (skyway) { const e = show.step(car, run); if (e) ev.push(e); } } }
    if (jagd) { neues(dt); if (mode !== 'drive') return; }
    if (skyway && !flew && car.air > .02 && !way) takeoff(); if (track.fly && Math.abs(track.lift(car.s) - 72) < 12 && Math.random() < dt * 40) puffs.emit(car.x + (Math.random() - .5) * 9, car.y + (Math.random() - .5) * 3, car.z + (Math.random() - .5) * 9, { size: 1.4 + Math.random(), grow: 3, max: .5, vy: 0, vx: Math.sin(car.phi) * car.v * .5, vz: -Math.cos(car.phi) * car.v * .5 });
    if (!duel && !way) { const k = Math.floor((car.s + 150) / 60); if (k !== layK) { layK = k; const e = track.scene(k); if (e === 'rast') toast('Rest area on the left'); if (e === 'tank') toast('Gas station on the left'); } } const fix = car.rest && track.scene(Math.floor(car.s / 60)) === 'tank'; if (car.rest && !rested) toast(fix && car.harm > 0 ? 'Repairing' : 'Parked'); rested = !!car.rest;
    if (fix && car.harm > 0) { mend = true; if ((rattle -= dt) < 0) { rattle = .09 + Math.random() * .3; snd.hit(1800 + Math.random() * 1600, .035, .22); } } else if (mend) { mend = false; if (!car.harm) { snd.blip([523, 659, 784, 1047], .1); toast('Repaired'); } } if (smoking && car.harm < SMOKE * .6) smoking = false;
    car.hit = hit; rainy(dt); world.update(car.s); pose(dt); oncoming(dt); effects(dt); wirbel(dt); if (duel) { foeFx(dt); lead(); } else if (jagd && foe) foeFx(dt); events(ev); if (boom) return explode();
    if (car.v > car.spec.top * .93 && (rumble -= dt) < 0) { rumble = 3.5; ink.shout(['DO', 'DO'], W() * .2, Hh() * .3, near(.17), .3, 1); }
    if (!smoking && car.harm >= SMOKE) { smoking = true; toast('Engine smoking'); }
    if (car.harm >= 1) { // kaputt: Notlauf. Im Drift-Lauf geht es direkt zur Garage, im Rennen mit letzter Kraft ins Ziel in der Stadt
      if (!wreck) { wreck = true; bang(1.1); if (duel) toast('Car wrecked'); else if (jagd && !way) return gefasst('wreck'); else if (!way && !run.over) { cash(); timeUp(true); } }
      car.spec.top = Math.max(CARS[sel].top * .68, car.spec.top - dt * 8);
    }
    if (way) { if (car.s > track.home + APPROACH - clamp((car.v * car.v) / 20, 45, 215)) parkIn(); } else if (run.over) timeUp();
  }
  // Jedes Bild rechnet genau die Zeit, die es zeigt. Früher lief die Fahrt in festen Schritten von 1/120 s und der Rest blieb liegen: das Auto rückte mal um einen, mal um drei Schritte vor und ruckelte auch bei 60 Bildern
  const teilen = (dt) => Math.max(1, Math.ceil(dt * 120 - .25));
  // Der Takt des Bildschirms ist gleichmässig, die gemeldete Zeit schwankt. Kleine Schwankungen werden geglättet, die Summe bleibt genau
  let takt60 = 1 / 60, schuld = 0, fremd = 0; function glatte(roh) { if (Math.abs(roh - takt60) < .0035) { fremd = 0; takt60 += (roh - takt60) * .04; schuld += roh - takt60; const z = clamp(schuld * .08, -.0004, .0004); schuld -= z; return takt60 + z; } if (++fremd > 4) { takt60 = clamp(roh, .004, .05); schuld = fremd = 0; } return roh; }
  // Der Countdown beginnt erst, wenn die Grafikkarte das erste Bild der neuen Strecke wirklich fertig hat. Sonst lädt sie noch, während die Zahlen schon laufen, und man sieht solange das letzte Bild aus der Garage statt des Vorspanns
  let warte = null; function bereitet(dt) {
    const w = warte, g = gl.getContext(); w.t += dt; w.n++; if (w.n >= 2 && !w.f) { w.f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); w.n0 = w.n; return; }
    const da = !w.f ? false : w.n > w.n0 && [g.ALREADY_SIGNALED, g.CONDITION_SATISFIED].includes(g.clientWaitSync(w.f, 0, 0)); if (!(da && (!bauen.length || w.t > 1.6)) && w.t < 4 && !g.isContextLost()) return;
    if (w.f) g.deleteSync(w.f); warte = null; last = 0; document.body.classList.remove('laden'); beat(3);
  }
  function frame(now) {
    requestAnimationFrame(frame); const roh = last ? Math.max(0, (now - last) / 1000) : .016; let dt = Math.min(.05, glatte(roh)); last = now; if (neu) resize(); if (blown && blown.t < .4 && !ink.calm) dt *= .45; // Explosion in Zeitlupe
    if (mode !== 'pause') {
      U.uT.value += dt; rain.u.uT.value += dt;
      if (mode === 'count' && !warte) { const a = Math.ceil(count); count -= dt; const b = Math.ceil(count); if (count < 1) document.body.classList.remove('intro'); if (b !== a) { beat(Math.max(0, b)); if (b <= 0) { mode = 'drive'; launch = 1; bang(1.6); if (!ink.calm) { shake = 1; cam.fov += 20; } setTimeout(() => mode === 'drive' && ink.shout(['BU', 'O', 'O'], W() * .5, Hh() * .27, near(.24), -.12, .9), 620); setTimeout(() => { if (mode !== 'count') { $('count').classList.remove('on'); $('fx').classList.remove('on'); document.body.classList.remove('wait'); } }, 900); setTimeout(() => $('hint').classList.remove('on'), 5000); } } }
      if (mode === 'drive') tick(dt); else if (mode === 'garage' || mode === 'count') { rainy(dt); pose(dt); if (opening) overture(dt); } else if (mode === 'end' && blown) burnt(dt); else if (mode === 'end' && duel) { for (let n = teilen(dt), i = 0; i < n; i++) duel.step(dt / n); world.update(car.s, 1, BACK); pose(dt); effects(dt); foeFx(dt); } else if (mode === 'end' && jagd) { for (let n = teilen(dt), i = 0; i < n; i++) { jagd.halt(dt / n); flow.step(car, dt / n, null); } world.update(car.s, 1, BACK); pose(dt); effects(dt); if (foe) foeFx(dt); } else if (mode === 'end') { park.step(dt); world.update(car.s, 1, BACK); pose(dt); effects(dt); if (park.done) { if (document.body.dataset.mode === 'arrive') finish(); lights(dt); } }
      burnout(dt); exhaust(dt); fires(dt); puffs.update(dt); blaze.update(dt); bursts.update(dt); camera(dt); if (api.kamera) { api.kamera(cam, car, track); settle(); } pyro.u.uNear.value = api.kamera || mode !== 'drive' ? 1 : riding() && view > 1 ? .95 : 2.1; pyro.update(dt, cam); air(dt); flashed(dt); rain.u.uC.value.copy(cam.position); rain.u.uV.value.set(-Math.sin(car.phi) * car.v, 0, Math.cos(car.phi) * car.v); hud();
      const live = mode === 'drive' || mode === 'count' || (mode === 'end' && !blown && (car.v > 2 || (!!park && !park.done))); const ct = Math.ceil(count) - count; engines(dt, live);
      ink.draw(dt, bild !== 'pixel' || hoch > .3 ? 0 : mode === 'drive' ? clamp((car.v - 18) / 28, 0, 1) * .85 + (car.boost > 0 ? .4 : 0) + launch * .9 : mode === 'count' ? Math.max(0, 1 - ct * 2.6) * .9 + (count < 1 ? ct * .5 : 0) : opening ? clamp(car.v / 30, 0, 1) * .5 + (opening.t > NAME ? Math.exp(-(opening.t - NAME) * 5) * .9 : 0) : 0, W() / 2, Hh() * (opening ? .55 : .36));
      // Hinter offenen Einstellungen reichen zwei Bilder pro Sekunde, sonst bremst das Zeichnen jeden Tipp. In der Garage in Realistic jedes zweite Bild
      const zu = !!document.body.dataset.panel && mode !== 'drive'; malT -= dt; if (mode === 'count' || (mode === 'garage' && !zu && performance.now() - getippt > 1500)) vorladen(); if (zu ? malT <= 0 && maleNoch > 0 : !(echt && mode === 'garage' && held === null && !opening && !photo && (halb = !halb))) { draw(); malT = .4; maleNoch = zu ? maleNoch - 1 : 2; }
      if (warte) { if (mode === 'count') bereitet(roh); else if (mode !== 'pause') { warte = null; document.body.classList.remove('laden'); } } warnen(); sirenen();
      if (zu) return; if (mode === 'drive') regeln(roh);
    } else { engines(0, false); if (photo) frozen(dt); else if (leer) draw(); } // Handy in der Pause gedreht
  }
  const api = { cam, bot: null, kamera: null, brennen: () => ignite(), knall: () => explode(), stich: (k) => pops(k), feuer: () => fire, get state() { return { photo, view, inside: !!dressed, real, get stufe() { return level(); }, era: ERAS[era].year, leap, cool, mode, car, model, run, foe, jagd, duel, track, world, flow, rains, info: gl.info.render }; } }; window.nightpass = api;
  for (const t of ['resize', 'orientationchange', 'pageshow']) addEventListener(t, () => { neu = true; }); if (window.ResizeObserver) new ResizeObserver(() => { neu = true; }).observe($('mass')); window.visualViewport?.addEventListener('resize', () => { neu = true; }); resize(); garage(); open(); for (const t of ['pointerdown', 'touchstart']) $('op').addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); skip(); }, { passive: false }); requestAnimationFrame(frame);
}
// Lichtkegel des Gegners auf der Strasse
function headlight() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 118, 6, 64, 118, 118); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath(); x.moveTo(46, 128); x.lineTo(0, 0); x.lineTo(128, 0); x.lineTo(82, 128); x.fill();
  const q = new THREE.PlaneGeometry(7, 16); q.rotateX(-Math.PI / 2); q.translate(0, .06, -10); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x5c5636, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 2; return m;
}
try { boot(); } catch (e) { console.error(e); document.body.dataset.mode = 'fail'; }
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window) {
  // Neue Version: sobald sie gespeichert ist, lädt das Spiel sie von selbst, aber nur in der Garage und wenn gerade niemand tippt
  const V = document.documentElement.dataset.v; let t = 0, hatte = !!navigator.serviceWorker.controller; for (const e of ['touchstart', 'pointerdown', 'keydown']) addEventListener(e, () => { t = performance.now(); }, true);
  navigator.serviceWorker.register('sw.js').then((r) => { r.update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', async () => { if (!hatte) { hatte = true; return; } await new Promise((f) => setTimeout(f, 3000)); /* erst dann ist der alte Speicher gelöscht */ try { if (sessionStorage.getItem('neu') === V || (await (await caches.match('./')).text()).includes('data-v="' + V + '"')) return; } catch { return; }
    const w = setInterval(() => { const b = document.body; if (b.dataset.mode !== 'garage' || b.dataset.panel || b.classList.contains('photo') || performance.now() - t < 2500) return; clearInterval(w); sessionStorage.setItem('neu', V); location.reload(); }, 500); });
}
