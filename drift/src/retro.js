// 2000er-Look wie bei den Rennspielen im Automaten: Fototexturen statt Tusche, glänzender Lack, weicher Rauch,
// dazu ein Nachbild mit leichtem Leuchten, Bewegungsunschärfe am Rand und matten Farben. Die Welt selbst malt shader.js (uRetro)
import * as THREE from 'three';
import { U, skins } from './shader.js';

// Kachel mit vier Mustern: R Körnung (Asphalt), G Natursteinmauer, B Fels, A weiche Flecken (Wolken, Schmutz, Wiese). Alles nahtlos wiederholbar
export function grit(N = 512) {
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, noise = (n) => { const g = Float32Array.from({ length: n * n }, rnd); return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), f = X - i, e = Y - j, u = f * f * (3 - 2 * f), v = e * e * (3 - 2 * e), at = (a, b) => g[((b % n) + n) % n * n + ((a % n) + n) % n]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
  const L = [4, 8, 16, 32, 64, 128].map(noise), fine = noise(N), mid = noise(N / 2), C = 11, cell = Array.from({ length: C * C }, () => [rnd(), rnd(), rnd()]), D = new Uint8Array(N * N * 4), clip = (v) => Math.max(0, Math.min(255, v * 255)) | 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, q = L.map((f) => f(u, v)), fbm = q[0] * .4 + q[1] * .27 + q[2] * .17 + q[3] * .1 + q[4] * .06, k = (y * N + x) * 4;
    // Steine: Abstand zu den zwei nächsten Mitten, dazwischen dunkle Fugen
    let a = 9, b = 9, id = 0; const X = u * C + (q[3] - .5) * .35, Y = v * C + (q[4] - .5) * .3, ci = Math.floor(X), cj = Math.floor(Y); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const m = ((cj + j + C) % C) * C + ((ci + i + C) % C), p = cell[m], d = Math.hypot(ci + i + .15 + p[0] * .7 - X, (cj + j + .15 + p[1] * .7 - Y) * 1.15); if (d < a) { b = a; a = d; id = p[2]; } else if (d < b) b = d; }
    const joint = Math.min(1, Math.max(0, (b - a - .03) / .14)), ridge = (f) => 1 - Math.abs(f * 2 - 1);
    D[k] = clip(.5 + (fine(u, v) - .5) * .55 + (mid(u, v) - .5) * .35 + (q[5] - .5) * .25);
    D[k + 1] = clip((.16 + joint * (.42 + id * .28)) * (.72 + q[4] * .3 + q[5] * .26));
    D[k + 2] = clip(Math.pow(ridge(q[1]) * .3 + ridge(q[2]) * .3 + ridge(q[3]) * .22 + ridge(q[4]) * .18, 1.5) * 1.15 - .08 + (fine(u, v) - .5) * .16);
    D[k + 3] = clip((fbm - .5) * 1.7 + .5);
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
let made = null;
export function retro(on, real = false) { skins.real = real; if (on) U.uGrit.value = made ??= grit(); U.uRetro.value = on ? 1 : 0; skins.on = on; for (const f of skins) f(on); }

const quad = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Film {
  constructor() {
    const rt = (o) => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); this.rt = rt({ samples: 4 }); this.a = rt({ depthBuffer: false }); this.b = rt({ depthBuffer: false });
    const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: quad, fragmentShader: 'precision highp float;varying vec2 u;uniform sampler2D t;' + fragmentShader });
    this.pick = mat({ t: { value: this.rt.texture }, d: { value: new THREE.Vector2() } }, 'uniform vec2 d;void main(){vec3 c=(texture2D(t,u+d).rgb+texture2D(t,u-d).rgb+texture2D(t,u+vec2(d.x,-d.y)).rgb+texture2D(t,u-vec2(d.x,-d.y)).rgb)*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.,l),1.);}');
    this.soft = mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
    this.out = mat({ t: { value: this.rt.texture }, g: { value: this.a.texture }, v: { value: 0 }, day: { value: 0 }, r: { value: 1 } }, `uniform sampler2D g;uniform float v,day,r;
      void main(){vec2 d=u-vec2(.5,.52);float e=length(d*vec2(min(r,1.6),max(1.,.75/r)));vec2 w=d*smoothstep(.25,.85,e)*v*.055;vec3 c=texture2D(t,u).rgb; // Rand zieht bei Tempo nach aussen
        if(v>.02){for(int i=1;i<7;i++)c+=texture2D(t,u-w*float(i)/6.).rgb;c/=7.;}
        c+=texture2D(g,u).rgb*mix(.75,.30,day); float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(.86,.74,day)); // matte Farben
        c=mix(c,c*c*(3.-2.*c),.22)*mix(vec3(.98,1.,1.04),vec3(1.02,1.02,1.),day); c*=1.-.24*smoothstep(.45,1.05,e); gl_FragColor=vec4(c,1.);}`);
    this.scene = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.q.frustumCulled = false; this.scene.add(this.q); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  size(w, h) { this.rt.setSize(w, h); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.a.setSize(a, b); this.b.setSize(a, b); this.d = [1 / a, 1 / b]; this.pick.uniforms.d.value.set(1 / w, 1 / h); this.out.uniforms.r.value = w / h; }
  pass(gl, m, to) { this.q.material = m; gl.setRenderTarget(to); gl.render(this.scene, this.cam); }
  render(gl, scene, cam, v, day, ziel = null) {
    gl.setRenderTarget(this.rt); gl.render(scene, cam); const s = this.soft.uniforms; this.pass(gl, this.pick, this.a);
    for (const k of [1, 2]) { s.t.value = this.a.texture; s.d.value.set(this.d[0] * k, 0); this.pass(gl, this.soft, this.b); s.t.value = this.b.texture; s.d.value.set(0, this.d[1] * k); this.pass(gl, this.soft, this.a); }
    this.out.uniforms.v.value = v; this.out.uniforms.day.value = day; this.pass(gl, this.out, ziel);
  }
}

// Bäume ohne Tusche: tausende kleine Blätter, Licht von links oben. lo, hi: dunkelste und hellste Farbe
const dab = (x, r, px, py, s, k, lo, hi) => { const j = .86 + r() * .28; k = Math.max(0, Math.min(1, k)); x.fillStyle = `rgb(${lo.map((v, i) => Math.min(255, (v + (hi[i] - v) * k) * j) | 0)})`; x.beginPath(); x.ellipse(px, py, s, s * (.35 + r() * .4), r() * 3.14, 0, 7); x.fill(); };
export function leafy(x, r, ox, oy, bush, lo, hi, bark = '#1f1a16') {
  x.save(); x.beginPath(); x.rect(ox + 4, oy, 504, 512); x.clip(); x.translate(ox, oy);
  if (!bush) { x.lineCap = 'round'; x.strokeStyle = bark; for (const [dx, h, w] of [[0, 180, 17], [-70, 190, 9], [80, 210, 9], [-30, 260, 7], [40, 280, 7]]) { x.lineWidth = w; x.beginPath(); x.moveTo(256, 530); x.quadraticCurveTo(250, 400, 256 + dx, h); x.stroke(); } }
  const n = bush ? 13 : 17, B = Array.from({ length: n }, () => { const t = r() * 6.28, q = Math.sqrt(r()); return [256 + Math.cos(t) * q * 170, (bush ? 345 : 190) + Math.sin(t) * q * (bush ? 85 : 118), 42 + r() * 38]; }).sort((a, b) => a[1] - b[1]);
  for (const [bx, by, br] of B) { for (let i = 0; i < 320; i++) { const t = r() * 6.28, q = Math.sqrt(r()) * br * 1.12; dab(x, r, bx + Math.cos(t) * q, by + Math.sin(t) * q * .85, 5 + r() * 5, .05, lo, hi); }
    for (let i = 0; i < 780; i++) { const t = r() * 6.28, q = Math.sqrt(r()) * br * 1.12, dx = Math.cos(t) * q, dy = Math.sin(t) * q * .85; dab(x, r, bx + dx, by + dy, 1.8 + r() * 3, .34 - dy / br * .5 - dx / br * .28 + (r() - .5) * .5 + (200 - by) * .0009, lo, hi); } }
  if (bush) for (let i = 0; i < 1500; i++) dab(x, r, 70 + r() * 372, 420 + r() * 92, 3 + r() * 5, r() * .3, lo, hi); x.restore();
}
export function cedar(x, r, ox, oy, lo, hi) { // Sicheltanne: schmaler Kegel, Äste hängen
  x.save(); x.beginPath(); x.rect(ox + 4, oy, 504, 512); x.clip(); x.translate(ox, oy); x.fillStyle = '#1c1712'; x.beginPath(); x.moveTo(248, 512); x.lineTo(254, 40); x.lineTo(258, 40); x.lineTo(268, 512); x.fill();
  for (let y = 14; y < 470; y += 9) { const f = (y - 14) / 456, w = 10 + Math.pow(f, .8) * 150 * (.8 + r() * .35), n = 14 + w * .75 | 0; for (let i = 0; i < n; i++) { const t = (r() * 2 - 1), px = 256 + t * w, py = y + t * t * w * .28 + r() * 16; dab(x, r, px, py + 5, 5 + r() * 5, .03, lo, hi); dab(x, r, px, py, 2.2 + r() * 4, .42 - t * .3 + (r() - .5) * .6, lo, hi); dab(x, r, px + r() * 6, py - 3, 1.5 + r() * 2.4, .6 - t * .35 + (r() - .5) * .5, lo, hi); } } x.restore();
}
// Gemaltes Bild ohne Tuscherand: Farben der Nachbarn wachsen in die Linien hinein. ink: [r, g, b]
export function inkless(map, ink, passes = 7) {
  const src = map.image, W = src.width, H = src.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), t = new THREE.CanvasTexture(c); t.anisotropy = map.anisotropy;
  const run = () => {
    x.clearRect(0, 0, W, H); x.drawImage(src, 0, 0); const I = x.getImageData(0, 0, W, H), D = I.data, dark = new Uint8Array(W * H); let l = [];
    for (let i = 0, k = 0; i < W * H; i++, k += 4) if (D[k + 3] > 60 && Math.abs(D[k] - ink[0]) + Math.abs(D[k + 1] - ink[1]) + Math.abs(D[k + 2] - ink[2]) < 70) { dark[i] = 1; l.push(i); }
    for (let p = 0; p < passes && l.length; p++) { const rest = [], done = []; for (const i of l) { let r = 0, g = 0, b = 0, n = 0; for (const o of [-1, 1, -W, W, -W - 1, W + 1, 1 - W, W - 1]) { const j = i + o; if (j < 0 || j >= W * H || dark[j] || D[j * 4 + 3] < 128) continue; r += D[j * 4]; g += D[j * 4 + 1]; b += D[j * 4 + 2]; n++; } if (n) done.push(i, r / n * .97, g / n * .97, b / n * .97); else rest.push(i); }
      for (let q = 0; q < done.length; q += 4) { const i = done[q], k = i * 4; D[k] = done[q + 1]; D[k + 1] = done[q + 2]; D[k + 2] = done[q + 3]; dark[i] = 0; } l = rest; }
    x.putImageData(I, 0, 0); t.needsUpdate = true;
  }; run(); document.fonts?.load('90px Nightpass').then(() => setTimeout(run, 60), () => {}); return t; // die Schriften auf den Schildern kommen erst, wenn die Schrift geladen ist
}
