// Feuer und Explosionen: weiche Flammenzungen, Feuerbälle, die zu Rauch abkühlen, Funken, Staub und Lichtschein
import * as THREE from 'three';
import { U } from './shader.js';

export const FIRES = ['Petrol', 'Oil', 'Whitehot'], BANGS = ['Fireball', 'Shockwave', 'Chain'];
const LICK = 1, BALL = 2, SPARK = 3, GLOW = 4, RING = 5;
const R = Math.random, r = () => Math.random() - .5;

export class Fire {
  constructor(scene, n = 560) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ life: 0 })); this.u = { uT: { value: 0 }, uDay: U.uDay, uPix: { value: 0 }, uNear: { value: 1 } }; // uPix: im Pixel-Look weniger Schein, sonst wird der Himmel rosa
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    this.A = ['p', 'a', 'b', 'x'].map((k) => { const s = k === 'p' || k === 'x' ? 3 : 4, q = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); return q; });
    // a: Grösse, Leben 1..0, Drehung, Art. b: Streckung, Zufall, Hitze, Stil (0 Benzin, 1 Öl, 2 weissglühend, 3 gezeichnet). x: Achse, der die Flamme oder der Funke folgt
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 p,x;attribute vec4 a,b;uniform float uNear;varying vec2 q;varying vec4 v,w;varying float fa;
      void main(){q=position.xy;v=a;w=b;vec3 P=(viewMatrix*vec4(p,1.)).xyz;float s=a.x;fa=a.w>3.5?1.:smoothstep((.9+s)*uNear,(2.4+s*1.2)*uNear,-P.z); // dicht vor der Kamera durchsichtig, sonst sieht man die Strasse nicht

       if(a.w>4.5){P=(viewMatrix*vec4(p+vec3(q.x,0.,q.y)*s,1.)).xyz;}
       else if(a.w<1.5||(a.w>2.5&&a.w<3.5)){vec3 X=normalize((viewMatrix*vec4(x,0.)).xyz),S=normalize(cross(X,-normalize(P)));P+=a.w<1.5?X*(q.y*.5+.42)*s*b.x+S*q.x*s*.62:X*q.y*s*b.x+S*q.x*s;}
       else{float c=cos(a.z),d=sin(a.z);P.xy+=q*s;q=vec2(c*q.x-d*q.y,d*q.x+c*q.y);}
       gl_Position=projectionMatrix*vec4(P,1.);if(P.z>-.35)gl_Position=vec4(2.,2.,2.,1.);
       float n=a.w>4.5?.3:a.w>2.5&&a.w<3.5?.1:min(s*.55,1.6);vec4 k=projectionMatrix*vec4(P.xy,min(P.z+n,-.35),1.);gl_Position.z=k.z/k.w*gl_Position.w;}`, // etwas nach vorn, sonst schneidet die Strasse gerade Kanten hinein
      fragmentShader: `precision highp float;uniform float uT,uDay,uPix;varying vec2 q;varying vec4 v,w;varying float fa;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.5;}return s*1.07;}
      // Farbe der Glut: Dunkelrot, Orange, Gelb, fast weiss
      vec3 glut(float k){vec3 c=mix(vec3(.30,.02,.0),vec3(.93,.20,.02),smoothstep(.0,.30,k));c=mix(c,vec3(1.,.50,.06),smoothstep(.24,.52,k));c=mix(c,vec3(1.,.80,.30),smoothstep(.48,.76,k));return mix(c,vec3(1.,.97,.82),smoothstep(.74,1.02,k));}
      void main(){float t=v.y,s=w.y*17.,st=w.w;
       if(st>2.5&&v.w<1.5){ // gezeichnete Flamme: mehrere spitze Zungen in klaren Farbflächen mit dunklem Rand, zwölf Bilder in der Sekunde
        float T=floor(uT*12.)/12.,y=q.y*.5+.5,L=smoothstep(0.,.3,t)*smoothstep(1.,.8,t),x=q.x+(.20*sin(y*4.6-T*7.+s)+.10*sin(y*9.-T*11.+s*2.))*y,p=x*2.3+s,i0=floor(p),z=fract(p)-.5,h0=.45+.55*h(vec2(i0,floor(uT*3.+h(vec2(i0,s))*3.)+s)),k=.5+.5*sin(T*5.+i0*2.4+s);
        float P=(1.-pow(abs(q.x),2.2))*(.30+.70*h0*(.75+.25*k)*pow(max(0.,1.-abs(z)*2.),.62))*L,f=P-y*1.04;if(f<0.||y<.03)discard;float g=f+.16*(1.-abs(q.x))-.04;vec3 c=g>.52?vec3(1.,.97,.78):g>.31?vec3(1.,.81,.23):g>.13?vec3(1.,.49,.06):f>.035?vec3(.88,.17,.04):vec3(.26,.03,.04);gl_FragColor=vec4(c,1.)*step(.04,fa);return;}
       if(st>2.5&&v.w<2.5){ // gezeichneter Rauch und Feuerball: runde Wülste, zwei Töne, dunkler Rand; am Schluss zieht er sich zusammen
        float r=length(q),A=1.-t,a0=atan(q.y,q.x),e=(.84+.09*abs(sin(a0*3.+s))+.03*sin(a0*2.+s*3.))*smoothstep(-.05,.45,t)-r;if(e<0.)discard;float c0=cos(v.z),s0=sin(v.z);vec2 g=vec2(c0*q.x+s0*q.y,-s0*q.x+c0*q.y);float H=w.z-A*1.5,l=step(length(g-vec2(-.18,.22)),.52+.07*sin(a0*6.+s));
        vec3 c=H>.45?(l>.5?vec3(1.,.93,.62):vec3(1.,.70,.16)):H>.12?(l>.5?vec3(1.,.58,.10):vec3(.90,.24,.05)):mix(l>.5?vec3(.36,.38,.48):vec3(.21,.22,.30),l>.5?vec3(.66,.67,.73):vec3(.46,.47,.54),uDay);if(e<.045)c=H>.12?vec3(.45,.07,.04):vec3(.08,.08,.13);gl_FragColor=vec4(c,1.)*step(.04,fa);return;}
       if(v.w<1.5){ // Flammenzunge: unten breit, oben zerrissen, das Muster steigt nach oben
        float y=q.y*.5+.5,x=q.x,T=uT*(st>1.5?1.5:1.)+s;vec2 o=vec2(x*.8,y*w.x*.55-T*1.25)+s;x+=(fb(o*1.5)-.5)*(.12+1.75*y);float n=fb(vec2(x*2.3,y*w.x*1.05-T*2.3)+s*1.7),n2=fb(vec2(x*5.2+n*1.6,y*w.x*2.3-T*3.6)+s);
        float W=mix(.74,.10,pow(y,.75))*smoothstep(-.02,.13,y),e=1.-abs(x)/max(W,.01),L=smoothstep(0.,.22,t)*smoothstep(1.,.86,t),f=min(e,1.)*.80+(n-.5)*1.9+(n2-.5)*.75-y*y*.85-(1.-L)*.9;
        float a=smoothstep(.0,.20,f)*smoothstep(1.,.86,abs(q.x))*smoothstep(1.,.9,y);if(a<.01)discard;float k=clamp(f*(1.12-.38*y)*w.z+.05,0.,1.1);vec3 c=glut(st>.5&&st<1.5?k*.76:st>1.5?k*1.12+.08:k);
        if(st>1.5){float b=smoothstep(.36,.0,y)*(1.-smoothstep(.5,.95,k));c=mix(c,mix(vec3(.05,.16,.95),vec3(.35,.62,1.),k),b*.9);}
        float o2=a*mix(.55,.95,smoothstep(.1,.6,k));gl_FragColor=vec4(c*max(a*smoothstep(-.05,.3,k),o2*.9),o2*mix(.72,.9,uDay))*fa;return;}
       if(v.w<2.5){ // Ball: aussen quellend, die Glut reisst auf und kühlt zu Rauch ab. Unten vom Feuer, oben vom Himmel beleuchtet
        float r=length(q),A=1.-t;vec2 u=q*1.35+s;float n=fb(u*1.15-vec2(0.,A*.7)),m=fb(u*2.5+n*1.9+A*.6),e=.60+(n-.5)*.72+(m-.5)*.30-r;if(e<=0.||r>1.)discard;
        float d=smoothstep(0.,.17,e)*smoothstep(1.,.88,r),H=w.z*(1.-smoothstep(0.,.62,A)),k=H*1.42-.30+(m-.5)*1.5+(e-.2)*.55*H-(1.-w.z)*.5;
        float c0=cos(v.z),s0=sin(v.z);vec2 g=vec2(c0*q.x+s0*q.y,-s0*q.x+c0*q.y)/max(.01,.78);float up=clamp(.5+.62*g.y+(m-.5)*1.35,0.,1.);
        vec3 S=mix(vec3(.030,.030,.040),vec3(.115,.120,.150),up);S=mix(S,mix(vec3(.10,.095,.10),vec3(.42,.41,.43),up),uDay);if(st>.5&&st<1.5)S*=.52;if(st>1.5)S=mix(S,S*2.1+.05,.8);S+=vec3(.95,.30,.05)*(1.-up)*max(0.,w.z*.62-A*.85)*.9;
        float f=smoothstep(.0,.26,k);vec3 c=mix(S,glut(clamp(k*(st>.5&&st<1.5?.86:1.),0.,1.05)),f);float a=d*mix(smoothstep(0.,.36,t)*.93,1.,f*.8)*smoothstep(0.,.10,t)*smoothstep(1.,.965,t);gl_FragColor=vec4(c*a,a)*fa;return;}
       if(v.w<3.5){float d=length(vec2(q.x,max(0.,abs(q.y)-.55)/.45)),k=exp(-d*d*5.)*smoothstep(1.,.75,d);vec3 c=glut(.35+.7*t);gl_FragColor=vec4(c*k*min(1.,t*2.5)*1.25,k*t*.35)*fa;return;}
       if(v.w<4.5){float d=length(q),g=pow(max(0.,1.-d),2.4);vec3 c=mix(vec3(1.,.30,.05),vec3(1.,.80,.46),w.z);gl_FragColor=vec4(c*g*t*w.z*mix(1.,.6,uDay)*mix(1.,.38*smoothstep(.75,.35,d),uPix),0.);return;}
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
// Ein brennendes Auto, jeden Augenblick aufrufen. c: { m Matrix der Karosserie, vx, vz Fahrt, hood Mitte der Motorhaube (z), top Höhe, all ganz in Flammen, k Stärke 0..1, floor Höhe der Strasse }
export function burn(F, style, dt, c) {
  const S = F.s ??= {}, every = (n, hz, f) => { S[n] = (S[n] ?? 0) + dt * hz * Math.min(1, .25 + c.k); while (S[n] >= 1) { S[n]--; f(); } }, V = F.v ??= new THREE.Vector3(), speed = Math.hypot(c.vx, c.vz);
  const lean = Math.min(1.5, speed * .055), lx = -c.vx / (speed || 1) * lean, lz = -c.vz / (speed || 1) * lean, l = Math.hypot(lx, 1, lz), ax = { ax: lx / l, ay: 1 / l, az: lz / l }; // Fahrtwind legt die Flammen nach hinten
  const spot = () => (c.all && R() < .72 ? [r() * 1.25, c.top - .08 + R() * .22 + (R() < .3 ? .3 : 0), c.hood + .3 + R() * 2.9] : [r() * 1.2, c.top + r() * .1, c.hood + r() * .95]), world = ([x, y, z]) => V.set(x, y, z).applyMatrix4(c.m), big = c.all ? 1.25 : 1, wind = { vx: c.vx * .62, vz: c.vz * .62 };
  const lick = (h, w, o = {}) => { const at = o.at ?? spot(); F.emit(LICK, 0, 0, 0, { m: c.m, at, size: w * (.75 + R() * .5) * big, long: h * (.7 + R() * .6), max: .45 + R() * .45, style, ...ax, ...o }); };
  const smoke = (size, max, heat, o = {}) => { const p = world(spot()); F.emit(BALL, p.x + lx * .5, p.y + .45, p.z + lz * .5, { size: size * (.7 + R() * .6) * big, grow: size * 1.15, max: max * (.7 + R() * .6), heat, vy: 1.9 + R() * 1.3, rise: 1.5, drag: .5, ...wind, style, ...o }); };
  const ember = (n, v) => { const p = world(spot()); F.sparks(n, p.x, p.y + .3, p.z, v, { vx: c.vx * .5, vz: c.vz * .5, vy: 2.2 }); };
  if (style === 0) { every('a', c.all ? 40 : 24, () => lick(2.5, .74)); every('b', 11, () => lick(1.7, .42, { heat: 1.15 })); every('s', c.all ? 16 : 17, () => smoke(.50, 1.7, .26)); every('e', 14, () => ember(1, 3.2)); }
  if (style === 1) { every('a', c.all ? 24 : 15, () => lick(1.75, .82, { heat: .95 })); every('f', c.all ? 17 : 11, () => smoke(.50, 1.15, .74, { vy: 1.5 + R(), drag: .9 })); every('s', c.all ? 19 : 14, () => smoke(.72, 2.9, .22, { vy: 2.7 + R() * 1.2, rise: 2.3 })); every('e', 6, () => ember(1, 2.4)); }
  if (style === 2) { every('a', c.all ? 36 : 24, () => lick(3.3, .50, { heat: 1.15 })); every('j', c.all ? 22 : 15, () => { const g = r() < 0 ? -1 : 1, a = [g * (.55 + R() * .25), .55 + R() * .2, c.hood + .1 + r() * 1.1], p = V.set(g, .9, 0).transformDirection(c.m); lick(2.4, .32, { at: a, max: .22 + R() * .22, heat: 1.25, ax: p.x + lx * .7, ay: p.y, az: p.z + lz * .7 }); }); every('s', 13, () => smoke(.40, 1.1, .08, { vy: 3 })); every('e', c.all ? 85 : 60, () => ember(1, 6.5)); }
  if (style >= 3) return more(F, style - 3, c, { every, lick, smoke, ember, world, V, lx, lz, speed, wind });
  every('g', 12, () => { const p = world([r() * .5, c.top + .5, c.hood + (c.all ? 1.3 : .2)]); F.glow(p.x, p.y, p.z, (c.all ? 5.5 : 4) * (.8 + R() * .4), .3, style === 1 ? .32 : style === 2 ? .62 : .46, wind); });
}
// Weitere Feuer: 0 aus dem Motorraum, 1 Feuerschweif, 2 gezeichnet wie im Anime
function more(F, k, c, { every, lick, smoke, ember, world, V, lx, lz, speed, wind }) {
  const dir = (x, y, z) => { const p = V.set(x, y, z).transformDirection(c.m); return [p.x, p.y, p.z]; }, tilt = (d, w = 1) => ({ ax: d[0] + lx * w, ay: d[1], az: d[2] + lz * w }), side = () => (R() < .5 ? -1 : 1), front = c.hood - .82, glow = (s, h) => { const p = world([r() * .4, c.top + .3, c.hood]); F.glow(p.x, p.y, p.z, s * (.8 + R() * .4), .3, h, wind); };
  if (k === 0) { // Flammen schlagen aus den Fugen der Haube, dem Grill und den Radkästen
    every('n', 26, () => { const g = side(), a = R() < .55 ? [g * (.52 + R() * .14), c.top + .01, c.hood - .75 + R() * 1.3] : [r() * 1.15, c.top + .05, c.hood + .62 + R() * .12]; lick(2.1, .27 + R() * .12, { at: a, style: 0, max: .3 + R() * .35, ...tilt(dir(g * .35, 1, 0), .7) }); });
    every('q', 15, () => lick(1.9, .24, { at: [r() * 1.1, .44 + R() * .16, front - .04], style: 0, max: .22 + R() * .25, ...tilt(dir(r() * .5, .9, -.35), .5) })); every('w', 13, () => { const g = side(); lick(1.8, .25, { at: [g * .8, .52 + R() * .15, c.hood + .15 + r() * .6], style: 0, max: .25 + R() * .25, ...tilt(dir(g * .6, 1, 0), .8) }); });
    every('s', 15, () => smoke(.34, 1.5, .06, { style: 2 })); every('s2', 6, () => smoke(.4, 1.7, .2, { style: 0 })); every('e', 16, () => ember(1, 2.8)); every('g', 12, () => glow(2.7, .42)); return; }
  if (k === 1) { // die Flammen laufen über das ganze Auto nach hinten und reissen dort ab
    const L = Math.max(1, speed * .16), over = (y) => { const d = dir(0, y, 1); return { ax: d[0] * Math.min(1, speed / 12) + lx * .3, ay: d[1] + .25 + (speed < 5 ? 1 : 0), az: d[2] * Math.min(1, speed / 12) + lz * .3 }; };
    every('h', 24, () => lick(2.9, .50, { at: [r() * 1.3, c.top + .02 + R() * .1, c.hood - .5 + R() * .8], style: 0, ...over(.42) })); every('d', 22, () => lick(2.8, .46, { at: [r() * 1.2, 1.24 + R() * .1, .1 + R() * .9], style: 0, max: .35 + R() * .3, ...over(.24) })); every('i', 20, () => { const g = side(); lick(2.8, .36, { at: [g * .86, .5 + R() * .45, -1 + R() * 2.4], style: 0, max: .3 + R() * .3, ...over(.16) }); });
    every('t', 13 * L, () => { const p = world([r() * 1.3, .8 + R() * .5, 1.9 + R() * .5]); F.emit(BALL, p.x, p.y, p.z, { size: .45 + R() * .3, grow: 1.1, max: .6 + R() * .5, heat: .95, vy: .9 + R() * .8, rise: 1.4, drag: 1.7, vx: c.vx * .72, vz: c.vz * .72 }); }); every('s', 9, () => { const p = world([r(), 1.3, 2.2]); F.emit(BALL, p.x, p.y, p.z, { size: .5, grow: 1.1, max: 1.6, heat: .12, vy: 1.6, rise: 1.6, drag: .9, vx: c.vx * .45, vz: c.vz * .45 }); });
    every('e', 38, () => { const p = world([r() * 1.4, .9 + R() * .5, 1.5]); F.sparks(1, p.x, p.y, p.z, 2.6, { vx: c.vx * .55, vz: c.vz * .55, vy: 1.2 }); }); every('g', 12, () => { const p = world([0, 1, .9]); F.glow(p.x, p.y, p.z, 5 * (.8 + R() * .4), .3, .5, wind); }); return; }
  const up = { ax: lx * .55, ay: 1, az: lz * .55, style: 3 }; every('n', c.all ? 15 : 8, () => lick(1.15, .86, { ...up, max: .55 + R() * .4 })); every('m', c.all ? 18 : 11, () => lick(1.2, .46, { ...up, max: .35 + R() * .3 })); every('s', 9, () => smoke(.40, 1.5, .0, { style: 3 })); every('e', 9, () => ember(1, 3)); every('g', 10, () => glow(3, .3));
}
// Benzin brennt am Boden: x, z in der Welt, y Höhe der Strasse
export function puddle(F, style, x, y, z, s) { F.emit(LICK, x, y - .05, z, { size: s * (.5 + R() * .3), long: 1.3 + R() * .9, max: .4 + R() * .4, style, heat: style === 2 ? 1.1 : .95 }); }
// Explosion. k: Grösse, vx/vz: Schwung, calm: ohne grellen Blitz, floor: Höhe der Strasse. Gibt zurück, wie stark und wann es nochmals knallt: [Sekunden, Stärke]
export function bang(F, style, x, y, z, { k = 1, vx = 0, vz = 0, calm = false, floor = y - .7, lite = false } = {}) { // lite: weniger Teilchen, wenn viele Autos auf einmal explodieren
  const put = (n, f) => { for (let i = 0; i < Math.round(n); i++) f(i); };
  const flash = (s, max, heat, wait = 0) => { if (!calm || heat < .7) F.glow(x, y + .4, z, s * k, max, heat, { wait, vx: vx * .4, vz: vz * .4 }); };
  // quellender Feuerball: Bälle schiessen auseinander, bremsen ab und steigen
  const ball = (n, v, s, max, wait = 0, o = {}) => put(n, () => { const a = R() * 6.28, b = R(), h = v * (.35 + R() * .75) * k; F.emit(BALL, x + r() * .7 * k, y + R() * .5 * k, z + r() * .7 * k, { size: s * (.6 + R() * .6) * k, grow: s * 2.6 * k, max: max * (.7 + R() * .6), wait: wait + R() * .06, heat: .8 + R() * .22, drag: 3, rise: 2.3 * k, vx: vx * .5 + Math.cos(a) * h * Math.sqrt(1 - b * b * .7), vy: b * h * .95 + 1.2, vz: vz * .5 + Math.sin(a) * h * Math.sqrt(1 - b * b * .7), ...o }); });
  const soot = (n, s, max, wait, up = 2.6) => put(n, () => F.emit(BALL, x + r() * 1.7 * k, y + .5 + R() * 1.5 * k, z + r() * 1.7 * k, { size: s * (.7 + R() * .6) * k, grow: s * 1.0, max: max * (.7 + R() * .6), wait: wait + R() * .5, heat: .16, vy: up + R() * 1.6, rise: up * .6, drag: .5, vx: vx * .2 + r() * 1.3, vz: vz * .2 + r() * 1.3, style: style === 0 ? 1 : style }));
  const comet = (n, v, tail, o = {}) => put(n, (i) => { const a = i / n * 6.28 + r() * .7, up = .45 + R() * .75, s = v * (.75 + R() * .5); F.emit(SPARK, x, y + .2, z, { size: .07 * k, max: .85 + R() * .7, g: 9.5, drag: .35, vx: vx * .3 + Math.cos(a) * s, vy: s * up, vz: vz * .3 + Math.sin(a) * s, tail: tail * k, floor, ...o }); });
  if (style === 0) { // Benzin: grosser rollender Feuerball, wird ein schwarzer Pilz
    flash(13, .2, 1); flash(8, .9, .7); ball(20, 7.5, .95, 1.35); ball(9, 3.2, 1.1, 1.9, .05, { rise: 5.2 * k, vy: 7.5 * k }); soot(13, 1.15, 3.1, .45, 3.1); comet(6, 10 * k, .24, { style: 1 }); F.sparks(46 * k, x, y, z, 15 * k, { vx: vx * .4, vz: vz * .4, floor }); F.emit(RING, x, floor + .12, z, { size: 1.2 * k, grow: 21 * k, max: .5, heat: .45 }); return []; }
  if (style === 1) { // Detonation: greller Blitz, Druckwelle fegt Staub über die Strasse, Trümmer ziehen Rauchfahnen
    flash(20, .14, 1); flash(9, .45, .85); ball(13, 12, .62, .62, 0, { drag: 4.6, style: 2 }); F.emit(RING, x, floor + .14, z, { size: 1 * k, grow: 34 * k, max: .85, heat: 1.15 }); F.emit(RING, x, floor + .1, z, { size: .6 * k, grow: 17 * k, max: 1.25, heat: .9, wait: .04 });
    comet(11, 11.5 * k, .34, { style: 2 }); put(30, () => { const a = R() * 6.28, s = (5 + R() * 13) * k; F.emit(BALL, x + Math.cos(a), floor + .3, z + Math.sin(a), { size: (.3 + R() * .25) * k, grow: 2 * k, max: 1.3 + R() * .8, heat: .05, drag: 2.6, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: .7, rise: .5, style: 2, wait: .03 }); }); soot(9, .9, 2, .25, 2.2); F.sparks(80 * k, x, y, z, 24 * k, { vx: vx * .4, vz: vz * .4, floor }); return []; }
  if (lite) { flash(12, .18, 1); ball(9, 6.4, .9, 1.15); put(8, (i) => F.emit(BALL, x + r() * .7 * k, y + .3, z + r() * .7 * k, { size: (.6 + R() * .4) * k, grow: 1.3 * k, max: .8 + R() * .6, wait: .1 + i * .03, heat: 1, drag: 1.5, rise: 3 * k, vy: (12 - i * .7) * k, vx: vx * .3 + r() * 1.6, vz: vz * .3 + r() * 1.6 })); flash(9, .3, .8, .22); ball(5, 7.5, .6, .8, .22); comet(3, 9 * k, .22); soot(5, 1, 1.9, .45, 3); F.sparks(16, x, y, z, 14 * k, { vx: vx * .4, vz: vz * .4, floor }); F.emit(RING, x, floor + .12, z, { size: 1.2 * k, grow: 22 * k, max: .5, heat: .6 }); return []; }
  // Kettenexplosion: erst der Motor, dann der Tank mit einer Feuersäule, am Schluss regnet Glut
  flash(9, .16, .9); ball(9, 5.2, .62, .9); F.sparks(24 * k, x, y, z, 11 * k, { floor }); const second = .22, third = .52; // die ersten 0,4 s laufen in Zeitlupe
  flash(17, .2, 1, second); flash(9, 1, .7, second); ball(17, 7.2, .95, 1.3, second); put(20, (i) => F.emit(BALL, x + r() * .8 * k, y + .3, z + r() * .8 * k, { size: (.62 + R() * .4) * k, grow: 1.35 * k, max: 1 + R() * .7, wait: second + i * .026, heat: 1.05, drag: 1.5, rise: 3.2 * k, vy: (15 - i * .38) * k, vx: r() * 1.6, vz: r() * 1.6 })); F.emit(RING, x, floor + .12, z, { size: 1.2 * k, grow: 25 * k, max: .6, heat: .7, wait: second });
  ball(8, 9, .6, .8, third, { vy: 6 }); comet(8, 9 * k, .26, { wait: second }); soot(13, 1.05, 2.9, second + .5, 3.4); put(70, () => F.emit(SPARK, x + r() * 7 * k, y + (4.5 + R() * 4) * k, z + r() * 7 * k, { size: .026 + R() * .032, max: 1.3 + R() * 1.4, wait: second + .35 + R() * .9, g: 1.7, drag: .8, vx: r() * 3, vy: r() * 2, vz: r() * 3, floor }));
  return [[second, 1], [third, .55]];
}
