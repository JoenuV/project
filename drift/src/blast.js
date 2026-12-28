// Feuer und Explosionen: weiche Flammenzungen, Feuerbälle, die zu Rauch abkühlen, Funken, Staub und Lichtschein
import * as THREE from 'three';
import { U } from './shader.js';

const LICK = 1, BALL = 2, SPARK = 3, GLOW = 4, RING = 5;
const R = Math.random, r = () => Math.random() - .5;

export class Fire {
  constructor(scene, n = 560) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ life: 0 })); this.u = { uT: { value: 0 }, uDay: U.uDay, uPix: { value: 0 }, uRetro: U.uRetro, uNear: { value: 1 } }; // uPix: im Pixel-Look weniger Schein, sonst wird der Himmel rosa
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    this.A = ['p', 'a', 'b', 'x'].map((k) => { const s = k === 'p' || k === 'x' ? 3 : 4, q = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); return q; });
    // a: Grösse, Leben 1..0, Drehung, Art. b: Streckung, Zufall, Hitze, Stil (0 Benzin, 1 russig: dunkler). x: Achse, der die Flamme oder der Funke folgt
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 p,x;attribute vec4 a,b;uniform float uNear;varying vec2 q;varying vec4 v,w;varying float fa;
      void main(){q=position.xy;v=a;w=b;vec3 P=(viewMatrix*vec4(p,1.)).xyz;float s=a.x;fa=a.w>3.5?1.:smoothstep((.9+s)*uNear,(2.4+s*1.2)*uNear,-P.z); // dicht vor der Kamera durchsichtig, sonst sieht man die Strasse nicht

       if(a.w>4.5){P=(viewMatrix*vec4(p+vec3(q.x,0.,q.y)*s,1.)).xyz;}
       else if(a.w<1.5||(a.w>2.5&&a.w<3.5)){vec3 X=normalize((viewMatrix*vec4(x,0.)).xyz),S=normalize(cross(X,-normalize(P)));P+=a.w<1.5?X*(q.y*.5+.42)*s*b.x+S*q.x*s*.62:X*q.y*s*b.x+S*q.x*s;}
       else{float c=cos(a.z),d=sin(a.z);P.xy+=q*s;q=vec2(c*q.x-d*q.y,d*q.x+c*q.y);}
       gl_Position=projectionMatrix*vec4(P,1.);if(P.z>-.35)gl_Position=vec4(2.,2.,2.,1.);
       float n=a.w>4.5?.3:a.w>2.5&&a.w<3.5?.1:min(s*.55,1.6);vec4 k=projectionMatrix*vec4(P.xy,min(P.z+n,-.35),1.);gl_Position.z=k.z/k.w*gl_Position.w;}`, // etwas nach vorn, sonst schneidet die Strasse gerade Kanten hinein
      fragmentShader: `precision highp float;uniform float uT,uDay,uPix,uRetro;varying vec2 q;varying vec4 v,w;varying float fa;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.5;}return s*1.07;}
      // Farbe der Glut: Dunkelrot, Orange, Gelb, fast weiss
      vec3 glut(float k){vec3 c=mix(vec3(.30,.02,.0),vec3(.93,.20,.02),smoothstep(.0,.30,k));c=mix(c,vec3(1.,.50,.06),smoothstep(.24,.52,k));c=mix(c,vec3(1.,.80,.30),smoothstep(.48,.76,k));return mix(c,vec3(1.,.97,.82),smoothstep(.74,1.02,k));}
      void main(){float t=v.y,s=w.y*17.,st=w.w;
       if(v.w<1.5){ // Flammenzunge: unten breit, oben zerrissen, das Muster steigt nach oben
        float y=q.y*.5+.5,x=q.x,T=uT+s;vec2 o=vec2(x*.8,y*w.x*.55-T*1.25)+s;x+=(fb(o*1.5)-.5)*(.12+1.75*y);float n=fb(vec2(x*2.3,y*w.x*1.05-T*2.3)+s*1.7),n2=fb(vec2(x*5.2+n*1.6,y*w.x*2.3-T*3.6)+s);
        float W=mix(.74,.10,pow(y,.75))*smoothstep(-.02,.13,y),e=1.-abs(x)/max(W,.01),L=smoothstep(0.,.22,t)*smoothstep(1.,.86,t),f=min(e,1.)*.80+(n-.5)*1.9+(n2-.5)*.75-y*y*.85-(1.-L)*.9;
        float a=smoothstep(.0,.20,f)*smoothstep(1.,.86,abs(q.x))*smoothstep(1.,.9,y);if(a<.01)discard;float k=clamp(f*(1.12-.38*y)*w.z+.05,0.,1.1);vec3 c=glut(k);
        float o2=a*mix(.55,.95,smoothstep(.1,.6,k));gl_FragColor=vec4(c*max(a*smoothstep(-.05,.3,k),o2*.9),o2*mix(.72,.9,uDay))*fa;return;}
       if(v.w<2.5){ // Ball: aussen quellend, die Glut reisst auf und kühlt zu Rauch ab. Unten vom Feuer, oben vom Himmel beleuchtet
        float r=length(q),A=1.-t;vec2 u=q*1.35+s;float n=fb(u*1.15-vec2(0.,A*.7)),m=fb(u*2.5+n*1.9+A*.6),e=.60+(n-.5)*.72+(m-.5)*.30-r;if(e<=0.||r>1.)discard;
        float d=smoothstep(0.,.17,e)*smoothstep(1.,.88,r),H=w.z*(1.-smoothstep(0.,.62,A)),k=H*1.42-.30+(m-.5)*1.5+(e-.2)*.55*H-(1.-w.z)*.5;
        float c0=cos(v.z),s0=sin(v.z);vec2 g=vec2(c0*q.x+s0*q.y,-s0*q.x+c0*q.y)/max(.01,.78);float up=clamp(.5+.62*g.y+(m-.5)*1.35,0.,1.);
        vec3 S=mix(vec3(.030,.030,.040),vec3(.115,.120,.150),up);S=mix(S,mix(vec3(.10,.095,.10),vec3(.42,.41,.43),up),uDay);if(st>.5)S*=.52;S+=vec3(.95,.30,.05)*(1.-up)*max(0.,w.z*.62-A*.85)*.9;
        float f=smoothstep(.0,.26,k);vec3 c=mix(S,glut(clamp(k*(st>.5?.86:1.),0.,1.05)),f);float a=d*mix(smoothstep(0.,.36,t)*.93,1.,f*.8)*smoothstep(0.,.10,t)*smoothstep(1.,.965,t);gl_FragColor=vec4(c*a,a)*fa;return;}
       if(v.w<3.5){float d=length(vec2(q.x,max(0.,abs(q.y)-.55)/.45)),k=exp(-d*d*5.)*smoothstep(1.,.75,d);vec3 c=glut(.35+.7*t);gl_FragColor=vec4(c*k*min(1.,t*2.5)*1.25,k*t*.35)*fa;return;}
       if(v.w<4.5){float d=length(q),g=pow(max(0.,1.-d),2.4);vec3 c=mix(vec3(1.,.30,.05),vec3(1.,.80,.46),w.z);gl_FragColor=vec4(c*g*t*w.z*mix(1.,.6,uDay)*mix(1.,.38*smoothstep(.75,.35,d),uPix)*(1.-.62*uRetro),0.);return;}
       float d=length(q),A=1.-t,n=fb(q*5.+s),n2=fb(q*11.-s),e=smoothstep(.36,.0,abs(d-.80)-(n-.5)*.34)*smoothstep(1.,.93,d),a=e*t*(.35+n2*.7)*w.z,f=smoothstep(.05,.0,abs(d-.94))*t*t; // Staubring mit heller Druckwelle davor
       vec3 c=mix(mix(vec3(.16,.15,.17),vec3(.62,.57,.52),uDay),vec3(1.,.55,.18),max(0.,t*1.6-.75));gl_FragColor=vec4(c*a+vec3(1.,.86,.66)*f*.65,a);}` });
    const o = this.o = new THREE.Mesh(g, this.m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); this.l = [];
  }
  clear() { for (const p of this.d) p.life = 0; this.l = []; }
  // m und at: klebt an einem Auto (Matrix und Ort darin). wait: erscheint später, drag: Luftwiderstand, tail: zieht Funken und Rauch nach
  emit(kind, x, y, z, o = {}) { const p = this.d[this.i++ % this.n]; Object.assign(p, { kind, x, y, z, vx: 0, vy: 0, vz: 0, size: 1, grow: 0, max: 1, rot: R() * 6.28, turn: r() * .7, g: 0, drag: 0, wait: 0, long: 1, heat: 1, style: 0, seed: R(), ax: 0, ay: 1, az: 0, m: null, at: null, tail: 0, floor: null, rise: 0 }, o); p.life = p.max; return p; }
  update(dt, cam) {
    this.u.uT.value += dt; const l = [], c = cam.position, V = this.v ??= new THREE.Vector3();
    for (const p of this.d) {
      if (p.life <= 0 || (p.wait -= dt) > 0) continue; p.life -= dt; if (p.life <= 0) continue;
      if (p.m) { V.set(...p.at).applyMatrix4(p.m); p.x = V.x; p.y = V.y; p.z = V.z; } else { if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f + p.rise * (1 - f); p.grow *= Math.exp(-p.drag * .55 * dt); } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor !== null && p.y < p.floor) { p.y = p.floor; p.vy = Math.abs(p.vy) * .3; p.vx *= .6; p.vz *= .6; } }
      p.size += p.grow * dt; p.rot += p.turn * dt; if (p.kind === SPARK) { const s = Math.hypot(p.vx, p.vy, p.vz) || 1; p.ax = p.vx / s; p.ay = p.vy / s; p.az = p.vz / s; p.len = Math.max(1.3, Math.min(9, s * .55)); }
      if (p.tail && (p.e = (p.e ?? 0) - dt) <= 0) { p.e = .02; const k = p.life / p.max; this.emit(BALL, p.x, p.y, p.z, { size: p.tail * (.5 + .5 * k), grow: p.tail * 1.1, max: .55 + R() * .55, heat: k > .45 ? .85 : .1, vy: .5, vx: p.vx * .12, vz: p.vz * .12, style: p.style }); }
      p.far = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; l.push(p);
    }
    l.sort((a, b) => (b.kind === GLOW) - (a.kind === GLOW) || b.far - a.far); const [P, A, B, X] = this.A;
    l.forEach((p, i) => { P.setXYZ(i, p.x, p.y, p.z); A.setXYZW(i, Math.max(.001, p.size), p.life / p.max, p.rot, p.kind); B.setXYZW(i, p.kind === SPARK ? p.len : p.long, p.seed, p.heat, p.style); X.setXYZ(i, p.ax, p.ay, p.az); });
    for (const q of this.A) q.needsUpdate = true; this.g.instanceCount = l.length; this.o.visible = l.length > 0;
  }
  glow(x, y, z, size, max, heat = 1, o = {}) { this.emit(GLOW, x, y, z, { size, max, heat, ...o }); }
  sparks(n, x, y, z, v, o = {}) { for (let i = 0; i < n; i++) { const a = R() * 6.28, b = Math.acos(1 - R() * 1.15), s = v * (.35 + R() * .75); this.emit(SPARK, x, y, z, { size: .022 + R() * .03, max: .5 + R() * 1.1, g: 7.5, drag: .55, vx: Math.cos(a) * Math.sin(b) * s + (o.vx ?? 0), vy: Math.cos(b) * s + (o.vy ?? 0), vz: Math.sin(a) * Math.sin(b) * s + (o.vz ?? 0), floor: o.floor ?? null }); } }
}
// Wo der Motor sitzt, in Metern am Auto (vorn ist -z): z0 vorn, z1 hinten, y0/y1 Höhe der Haube dort, w halbe Breite.
// Beim DeLorean liegt er im Heck, beim Kei Truck unter der Ladefläche: dort schlagen die Flammen seitlich und hinter der Kabine heraus (under)
export const BAYS = {
  hachi: { z0: -1.8, z1: -.85, y0: .75, y1: .86, w: .6 }, kaze: { z0: -1.8, z1: -1.0, y0: .61, y1: .78, w: .62 }, r32: { z0: -1.85, z1: -1.0, y0: .78, y1: .91, w: .64 },
  oni: { z0: -1.8, z1: -1.0, y0: .7, y1: .85, w: .62 }, yuki: { z0: -1.85, z1: -1.05, y0: .73, y1: .92, w: .62 }, miata: { z0: -1.6, z1: -.75, y0: .7, y1: .88, w: .58 },
  kei: { z0: -.3, z1: .55, y0: .62, y1: .62, w: .7, under: true }, king: { z0: -1.5, z1: -1.0, y0: .8, y1: 1.0, w: .6 }, delo: { z0: 1.25, z1: 1.95, y0: 1.0, y1: .95, w: .6 },
  peel: { z0: 0, z1: .42, y0: .5, y1: .5, w: .56, right: true }, // rechts neben dem Fahrer
  demon: { z0: -1.75, z1: -1.0, y0: 1.12, y1: 1.12, w: .62 }, mad: { z0: -2.6, z1: -1.35, y0: 1.62, y1: 1.7, w: .6 },
};
// Ein Punkt im Motorraum. u: 0 vorn bis 1 hinten
export function inBay(b, u = R(), side = r() * 2) { return b.right ? [b.w + .04, b.y0 + side * .1, b.z0 + (b.z1 - b.z0) * u] : b.under ? (R() < .45 ? [side * .62, .98, b.z0 - .03] : [Math.sign(side) * (b.w + .06), b.y0 + r() * .2, b.z0 + (b.z1 - b.z0) * u]) : [side * b.w, b.y0 + (b.y1 - b.y0) * u + .02, b.z0 + (b.z1 - b.z0) * u]; }
// Ein brennendes Auto, jeden Augenblick aufrufen. c: { m Matrix der Karosserie, vx, vz Fahrt, bay Motorraum (BAYS), k Stärke 0..1, all: Wrack, ganz in Flammen, hood, top: Mitte und Höhe der Haube, box: halbe Länge und Breite }
// Fahrend brennt nur der Motor, der Wind zieht die Flammen als Schweif nach hinten. Das Wrack brennt überall
export function burn(F, dt, c) {
  const S = F.s ??= {}, every = (n, hz, f) => { S[n] = (S[n] ?? 0) + dt * hz * Math.min(1, .25 + c.k); while (S[n] >= 1) { S[n]--; f(); } }, V = F.v ??= new THREE.Vector3(), speed = Math.hypot(c.vx, c.vz), wind = Math.min(1, speed / 12);
  const world = ([x, y, z]) => V.set(x, y, z).applyMatrix4(c.m), lick = (at, long, size, o) => F.emit(LICK, 0, 0, 0, { m: c.m, at, size: size * (.75 + R() * .5), long: long * (.7 + R() * .6), max: .4 + R() * .4, ax: 0, ay: 1, az: 0, ...o }), puff = (at, o) => { const p = world(at); F.emit(BALL, p.x, p.y, p.z, { max: 1, vx: c.vx * .7, vz: c.vz * .7, ...o }); };
  if (c.all) { const [L, W] = c.box, long = Math.max(.35, L * 2 - 1.3);
    const spot = () => (R() < .72 ? [r() * 1.42 * W, c.top - .08 + R() * .22 + (R() < .3 ? .3 : 0), c.hood + .3 + R() * long] : [r() * 1.36 * W, c.top + r() * .1, c.hood + r() * .45 * L]);
    every('a', 40, () => lick(spot(), 2.5, .92)); every('b', 11, () => lick(spot(), 1.7, .52, { heat: 1.15 })); every('s', 16, () => { const [x, y, z] = spot(); puff([x, y + .45, z], { size: .62 * (.7 + R() * .6), grow: .58, max: 1.7 * (.7 + R() * .6), heat: .26, vy: 1.9 + R() * 1.3, rise: 1.5, drag: .5 }); });
    every('e', 14, () => { const p = world(spot()); F.sparks(1, p.x, p.y + .3, p.z, 3.2, { vy: 2.2 }); }); every('g', 12, () => { const p = world([r() * .5, c.top + .5, c.hood + 1.3]); F.glow(p.x, p.y, p.z, 5.5 * (.8 + R() * .4), .3, .46); }); return;
  }
  const n = Math.min(1, .35 + c.box[0] * .31), b = c.bay, mid = (b.z0 + b.z1) / 2, d = (up) => { const p = V.set(0, up, 1).transformDirection(c.m); return { ax: p.x * wind, ay: p.y + (1 - wind) * 1.1, az: p.z * wind }; };
  every('h', 25, () => lick(inBay(b), 2.6, .44 * n, d(b.under || b.right ? .22 : .5))); every('l', 13, () => lick(inBay(b, .55 + R() * .45), 3, .34 * n, { ...d(b.under || b.right ? .15 : .36), max: .3 + R() * .3 })); every('c', 9, () => lick(inBay(b, R() * .5), 1.5, .3 * n, { ...d(.9), heat: 1.12, max: .22 + R() * .25 }));
  // Der Schweif: Feuerbälle reissen hinter dem Motor ab und werden zu Rauch
  every('t', 11 + 9 * wind, () => { const p = inBay(b, .75 + R() * .25, r() * 1.4); puff([p[0], p[1] + .28 + R() * .22, p[2] + .35], { size: (.25 + R() * .17) * n, grow: .95 * n, max: .45 + R() * .45, heat: .92, vy: 1.5 + R(), rise: 1.5, drag: 1.5, vx: c.vx * .74, vz: c.vz * .74 }); });
  every('s', 11, () => { const p = inBay(b, 1, r() * 1.2); puff([p[0], p[1] + .6, p[2] + .6], { size: (.32 + R() * .16) * n, grow: .95 * n, max: 1.2 + R() * .7, heat: .1, vy: 2.1 + R() * .8, rise: 1.8, drag: .9, vx: c.vx * .5, vz: c.vz * .5 }); });
  every('e', 28, () => { const p = world(inBay(b)); F.sparks(1, p.x, p.y + .2, p.z, 2.8, { vx: c.vx * .55, vz: c.vz * .55, vy: 1.7 }); }); every('g', 12, () => { const p = world([0, b.y1 + .4, mid + .3]); F.glow(p.x, p.y, p.z, 3.4 * n * n * (.8 + R() * .4), .3, .46, { vx: c.vx * .8, vz: c.vz * .8 }); });
}
// Benzin brennt am Boden: x, z in der Welt, y Höhe der Strasse
export function puddle(F, x, y, z, s) { F.emit(LICK, x, y - .05, z, { size: s * (.5 + R() * .3), long: 1.3 + R() * .9, max: .4 + R() * .4, heat: .95 }); }
// Kettenexplosion. k: Grösse, vx/vz: Schwung, calm: ohne grellen Blitz, floor: Höhe der Strasse. Gibt zurück, wie stark und wann es nochmals knallt: [Sekunden, Stärke]
export function bang(F, x, y, z, { k = 1, vx = 0, vz = 0, calm = false, floor = y - .7, lite = false } = {}) { // lite: weniger Teilchen, wenn viele Autos auf einmal explodieren
  const put = (n, f) => { for (let i = 0; i < Math.round(n); i++) f(i); };
  const flash = (s, max, heat, wait = 0) => { if (!calm || heat < .7) F.glow(x, y + .4, z, s * k, max, heat, { wait, vx: vx * .4, vz: vz * .4 }); };
  // quellender Feuerball: Bälle schiessen auseinander, bremsen ab und steigen
  const ball = (n, v, s, max, wait = 0, o = {}) => put(n, () => { const a = R() * 6.28, b = R(), h = v * (.35 + R() * .75) * k; F.emit(BALL, x + r() * .7 * k, y + R() * .5 * k, z + r() * .7 * k, { size: s * (.6 + R() * .6) * k, grow: s * 2.6 * k, max: max * (.7 + R() * .6), wait: wait + R() * .06, heat: .8 + R() * .22, drag: 3, rise: 2.3 * k, vx: vx * .5 + Math.cos(a) * h * Math.sqrt(1 - b * b * .7), vy: b * h * .95 + 1.2, vz: vz * .5 + Math.sin(a) * h * Math.sqrt(1 - b * b * .7), ...o }); });
  const soot = (n, s, max, wait, up = 2.6) => put(n, () => F.emit(BALL, x + r() * 1.7 * k, y + .5 + R() * 1.5 * k, z + r() * 1.7 * k, { size: s * (.7 + R() * .6) * k, grow: s * 1.0, max: max * (.7 + R() * .6), wait: wait + R() * .5, heat: .16, vy: up + R() * 1.6, rise: up * .6, drag: .5, vx: vx * .2 + r() * 1.3, vz: vz * .2 + r() * 1.3, style: 1 }));
  const comet = (n, v, tail, o = {}) => put(n, (i) => { const a = i / n * 6.28 + r() * .7, up = .45 + R() * .75, s = v * (.75 + R() * .5); F.emit(SPARK, x, y + .2, z, { size: .07 * k, max: .85 + R() * .7, g: 9.5, drag: .35, vx: vx * .3 + Math.cos(a) * s, vy: s * up, vz: vz * .3 + Math.sin(a) * s, tail: tail * k, floor, ...o }); });
  if (lite) { flash(12, .18, 1); ball(9, 6.4, .9, 1.15); put(8, (i) => F.emit(BALL, x + r() * .7 * k, y + .3, z + r() * .7 * k, { size: (.6 + R() * .4) * k, grow: 1.3 * k, max: .8 + R() * .6, wait: .1 + i * .03, heat: 1, drag: 1.5, rise: 3 * k, vy: (12 - i * .7) * k, vx: vx * .3 + r() * 1.6, vz: vz * .3 + r() * 1.6 })); flash(9, .3, .8, .22); ball(5, 7.5, .6, .8, .22); comet(3, 9 * k, .22); soot(5, 1, 1.9, .45, 3); F.sparks(16, x, y, z, 14 * k, { vx: vx * .4, vz: vz * .4, floor }); F.emit(RING, x, floor + .12, z, { size: 1.2 * k, grow: 22 * k, max: .5, heat: .6 }); return []; }
  // Kettenexplosion: erst der Motor, dann der Tank mit einer Feuersäule, am Schluss regnet Glut
  flash(9, .16, .9); ball(9, 5.2, .62, .9); F.sparks(24 * k, x, y, z, 11 * k, { floor }); const second = .22, third = .52; // die ersten 0,4 s laufen in Zeitlupe
  flash(17, .2, 1, second); flash(9, 1, .7, second); ball(17, 7.2, .95, 1.3, second); put(20, (i) => F.emit(BALL, x + r() * .8 * k, y + .3, z + r() * .8 * k, { size: (.62 + R() * .4) * k, grow: 1.35 * k, max: 1 + R() * .7, wait: second + i * .026, heat: 1.05, drag: 1.5, rise: 3.2 * k, vy: (15 - i * .38) * k, vx: r() * 1.6, vz: r() * 1.6 })); F.emit(RING, x, floor + .12, z, { size: 1.2 * k, grow: 25 * k, max: .6, heat: .7, wait: second });
  ball(8, 9, .6, .8, third, { vy: 6 }); comet(8, 9 * k, .26, { wait: second }); soot(13, 1.05, 2.9, second + .5, 3.4); put(70, () => F.emit(SPARK, x + r() * 7 * k, y + (4.5 + R() * 4) * k, z + r() * 7 * k, { size: .026 + R() * .032, max: 1.3 + R() * 1.4, wait: second + .35 + R() * .9, g: 1.7, drag: .8, vx: r() * 3, vy: r() * 2, vz: r() * 3, floor }));
  return [[second, 1], [third, .55]];
}
