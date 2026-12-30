import * as THREE from 'three';
import { lerp } from './carparts.js';
import { U, skin } from './shader.js';
// Rauch, Funken, Reifenspuren, Rücklichtbahnen, Regen
// Jedes Teilchen ist eine kleine Bildfläche zur Kamera (keine Punkte: die kappt das iPhone bei 511 Pixeln, grosse Feuerbälle blieben klein).
// spark: 0..0.5 Rauch (je höher, desto dunkler), 1 Funke, 2 Feuer, 3 Trümmer, 4 Lichtschein, 5 Druckwelle. Schein und Welle hellen nur auf (Alpha 0)
export class Puffs {
  constructor(scene, n = 170) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('p', this.P); g.setAttribute('a', this.A);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uS: { value: 500 }, uRetro: U.uRetro, uDay: U.uDay, uSH: U.uSH, uSunCol: U.uSunCol, uDeep: U.uDeep, uScreen: U.uScreen, uBrake: U.uBrake },
      vertexShader: `uniform float uRetro;attribute vec3 p;attribute vec4 a;varying vec4 v;varying vec2 q;varying float vD;void main(){v=a;q=vec2(position.x,-position.y);vec4 c=modelViewMatrix*vec4(p,1.);vD=length(c.xyz);if(a.x<=0.||c.z>-.35){gl_Position=vec4(2.,2.,2.,1.);return;}
        gl_Position=projectionMatrix*c;float b=a.w>3.5?a.x*.6+1.:a.w>1.5&&a.w<2.5?a.x*.35:a.w<.5&&uRetro>.5?a.x*.7:0.;if(b>0.){vec4 k=projectionMatrix*vec4(c.xy,min(c.z+b,-.35),1.);gl_Position.z=k.z/k.w*gl_Position.w;} // Feuer und Schein etwas nach vorn, sonst schneidet die Strasse sie gerade ab
        gl_Position.xy+=position.xy*a.x*(a.w<.5&&uRetro>.5?2.5:1.6)*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);}`,
      fragmentShader: `uniform float uRetro,uDay;varying vec4 v;varying vec2 q;varying float vD;
#ifdef REAL
uniform vec3 uSH[9],uSunCol;uniform highp sampler2D uDeep;uniform vec2 uScreen;uniform float uBrake;
#endif
        float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void paint(){vec2 p=q;float r=length(p),t=v.y;
        if(v.w>5.5){float k=v.z+floor(t*7.)*2.1;p=vec2(cos(k)*p.x-sin(k)*p.y,sin(k)*p.x+cos(k)*p.y);float w=(vn(vec2(p.x*11.+k*5.,k))-.5)*.34*(1.-4.*p.x*p.x),b=max(0.,1.-abs(p.y-w)*26.)*step(abs(p.x),.47)+pow(max(0.,1.-r*2.),3.)*.35;gl_FragColor=vec4(mix(vec3(.2,.55,1.),vec3(.92,.98,1.),b)*b*t,0.);return;} // Blitz der Zeitmaschine
        if(v.w>4.5){float d=abs(r*2.-.84);gl_FragColor=vec4(vec3(1.,.72,.42)*smoothstep(.13,0.,d)*t*t*.55,0.);return;}
        if(v.w>3.5){float g=pow(max(0.,1.-r*2.),2.2);gl_FragColor=vec4(mix(vec3(1.,.36,.07),vec3(1.,.86,.56),t*t)*g*t*.95,0.);return;}
        if(v.w>2.5){float k=v.z+t*9.;p=vec2(cos(k)*p.x-sin(k)*p.y,sin(k)*p.x+cos(k)*p.y);if(max(abs(p.x)*1.5,abs(p.y))>.34)discard;gl_FragColor=vec4(mix(vec3(.05,.055,.08),vec3(1.,.4,.08),step(.2,p.x+p.y)*t),1.);return;}
        if(v.w>1.5){ // Feuer: züngelt nach oben, reisst mit dem Alter auf; Glut in Stufen von Weiss bis Russ
          float s=v.z*7.,a=1.-t,up=max(0.,-p.y);p.y-=.05;p.x*=1.+up*1.3;p.y*=p.y<0.?.86:1.25;
          float f=.8+.32*min(v.x,4.5); // grosse Bälle bekommen mehr Einzelheiten
          vec2 w=q*f+vec2(vn(q*5.*f+s+a*3.),vn(q*5.*f-s+a*2.))*.22; // verwirbelt
          float n=abs(vn(w*vec2(8.,5.)+vec2(s,s*1.7+a*7.*f))*2.-1.)*.5+abs(vn(w*vec2(17.,11.)+vec2(9.-s,s+a*13.*f))*2.-1.)*.32+vn(w*vec2(36.,24.)+vec2(s,a*22.*f))*.22;
          float e=1.-length(p)*2.2-(n-.2)*(.95+1.05*a)-(1.-smoothstep(0.,.4,t))*.45;if(e<0.)discard;float k=e*(.7+1.15*t);
          vec3 c=k>.72?vec3(1.,.98,.84):k>.47?vec3(1.,.86,.34):k>.27?vec3(1.,.6,.11):k>.13?vec3(.98,.33,.05):k>.045?vec3(.74,.13,.05):vec3(.34,.05,.05);gl_FragColor=vec4(c,1.);return;}
        if(v.w>.5){if(r>.5*(1.-smoothstep(.0,.5,abs(p.y))*.3))discard;gl_FragColor=vec4(mix(vec3(1.,.36,.08),vec3(1.,.9,.6),t)*t,t);return;}
        if(uRetro>.5){float k=v.z*3.;vec2 w=vec2(cos(k)*p.x-sin(k)*p.y,sin(k)*p.x+cos(k)*p.y);float n=vn(w*5.+k)*.6+vn(w*12.-k)*.4,b=smoothstep(0.,.62,1.-r*2.+(n-.5)*.75*(1.-r*1.6)),l=(.70+.3*n-p.y*.38)*mix(.56,1.02,uDay)*(1.-v.w*1.9),o=b*min(1.,t*1.15)*smoothstep(.5,.38,r); // weicher Reifenrauch
          gl_FragColor=vec4(vec3(l*.985,l*.99,l)*o,o);return;}
        float a=atan(p.y,p.x)+v.z,e=.36+.085*abs(sin(a*3.5+v.z))+.03*abs(sin(a*6.+v.z*3.));if(r>e)discard;float s=step(.36,length(p+vec2(.1,.16)));
        vec3 c=mix(vec3(.66,.7,.8),vec3(.40,.44,.56),s)*(1.-v.w*2.);if(r>e-.018)c=vec3(.24,.27,.38)*(1.-v.w*1.8);gl_FragColor=vec4(c*t,t);}
        void main(){
#ifdef REAL
        float soft=clamp((texture2D(uDeep,gl_FragCoord.xy*uScreen).g-vD+.05)/(v.w<.5||v.w>1.5&&v.w<2.5?.55:.12),0.,1.); // vor einer Fläche weich auslaufen
        if(v.w<.5){vec2 p=q;float r=length(p),t=v.y,k=v.z*3.;vec2 w=vec2(cos(k)*p.x-sin(k)*p.y,sin(k)*p.x+cos(k)*p.y);float n=vn(w*3.+k+t)*.50+vn(w*8.-k-t*2.)*.31+vn(w*19.+k)*.19,b=smoothstep(.06,1.05,1.-r*2.+(n-.5)*1.75*(1.-r*1.2)),o=b*min(1.,t*1.5)*smoothstep(.5,.34,r)*soft*(v.w>.2?.75:.36)*smoothstep(.8,4.6,vD);
          vec3 N=normalize(vec3(p.x*2.,-p.y*2.+.2,.7)),l=(uSH[0]*1.05+uSunCol*.3183*(.42+.5*max(N.y,0.)+.25*n))*mix(.80,.16,clamp(v.w*2.2,0.,1.))*(.54+.50*n);l+=vec3(1.,.05,.03)*uBrake*.05;gl_FragColor=vec4(l*o,o);return;}
        if(v.w>6.5){float k=v.z+v.y*9.;vec2 p=vec2(cos(k)*q.x-sin(k)*q.y,sin(k)*q.x+cos(k)*q.y);p.x*=1.7+abs(sin(k*1.7))*2.5;float e=length(p*vec2(1.,.8))-.34+.05*abs(p.y);if(e>0.)discard;vec3 c=mix(vec3(.10,.16,.03),vec3(.30,.13,.025),fract(v.z*7.3));gl_FragColor=vec4(c*(uSH[0]+uSunCol*.3183*.7)*soft,soft);return;} // Blatt
        paint();gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.2))*(v.w>1.5?3.2:7.)*soft;gl_FragColor.a*=soft;
#else
        paint();
#endif
        }` }); this.m.userData.real = true;
    const p = new THREE.Mesh(g, this.m); p.frustumCulled = false; p.renderOrder = 5; scene.add(p);
  }
  clear() { for (const p of this.d) p.life = 0; }
  // wait: erst nach so vielen Sekunden sichtbar, drag: Luftwiderstand (schnell auseinander, dann langsam)
  emit(x, y, z, o) { const p = this.d[this.i++ % this.n]; Object.assign(p, { x, y, z, vx: 0, vy: .6, vz: 0, size: 1, grow: 1.5, max: .8, spark: 0, g: 0, wait: 0, drag: 0, floor: -1e9, rot: Math.random() * 6 }, o); p.life = p.max; }
  update(dt) {
    const { P, A } = this;
    this.d.forEach((p, i) => { if (p.life > 0 && (p.wait -= dt) <= 0) { p.life -= dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy = p.vy * f + (p.spark > 6 ? 0 : (1 - f) * 1.4); p.vz *= f; p.grow *= f; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.floor) { p.y = p.floor; p.vy = p.vx = p.vz = 0; p.drag = 0; } p.size += p.grow * dt; const t = Math.max(0, p.life / p.max); P.setXYZ(i, p.x, p.y, p.z); A.setXYZW(i, p.size, p.spark >= 1 ? t : Math.min(.5, t * .7), p.rot, p.spark); } else A.setX(i, 0); });
    P.needsUpdate = A.needsUpdate = true;
  }
}
// Schein eigener Scheinwerfer, wenn man von vorn hineinschaut: heller Kern, warmer Hof, feine Strahlen wie im Auge oder in der Kamera
export class Flare {
  constructor(scene, deep = false, n = deep ? 64 : 4) { // k unter 0: roter Schein der Rücklichter. deep: was davor steht, verdeckt den Schein
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('a', this.a);
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: deep, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: 'attribute vec4 a;varying vec2 q;varying float k;void main(){k=a.w;q=position.xy*2.;vec4 c=modelViewMatrix*vec4(a.xyz,1.);c.xy+=position.xy*(k<0.?1.5:2.+1.4*k);gl_Position=projectionMatrix*c;' + (deep ? 'vec4 z=projectionMatrix*vec4(c.xy,min(c.z+1.5,-.35),1.);gl_Position.z=z.z/z.w*gl_Position.w;' : '') + '}', // etwas nach vorn, sonst schneiden Blech und Strasse den Schein ab
      fragmentShader: `varying vec2 q;varying float k;void main(){float d=length(q),a=atan(q.y,q.x),f=smoothstep(1.,.35,d);
        float ray=pow(abs(cos(a*3.+.35)),70.)*.5+pow(abs(cos(a*7.+1.1)),40.)*.22,core=exp(-d*d*210.),halo=.085/(.05+d*d*14.),st=exp(-abs(q.y)*70.)*exp(-abs(q.x)*3.4);
        vec3 c=vec3(1.,.98,.9)*core*1.3+vec3(1.,.85,.55)*halo*.34*f+vec3(1.,.9,.68)*ray*exp(-d*7.5)*.55+vec3(.75,.85,1.)*st*.2*f;if(k<0.)c=vec3(1.,.10,.08)*halo*.42*f+vec3(1.,.5,.4)*core*.5;gl_FragColor=vec4(c*abs(k),0.);}` })); this.o.frustumCulled = false; this.o.renderOrder = 8; scene.add(this.o);
  }
  set(l) { l.length = Math.min(l.length, this.a.count); l.forEach(([p, k], i) => this.a.setXYZW(i, p.x, p.y, p.z, k)); this.a.needsUpdate = true; this.g.instanceCount = l.length; this.o.visible = l.length > 0; }
}
export class Ribbon { // Leuchtbahn hinter einem Rücklicht
  constructor(scene, n = 34, w = .1) {
    this.n = n; this.w = w; this.h = []; const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ forceSinglePass: true, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.o = m; skin((on) => { this.w = on ? w * .5 : w; this.soft = on ? .45 : 1; });
  }
  clear() { this.h = []; }
  update(p, rx, rz, k) {
    this.h.unshift({ x: p.x, y: p.y, z: p.z, rx, rz, k }); if (this.h.length > this.n) this.h.pop();
    const P = this.g.attributes.position, C = this.g.attributes.color;
    for (let i = 0; i < this.n; i++) { const e = this.h[Math.min(i, this.h.length - 1)], f = Math.pow(1 - i / (this.n - 1), 1.3) * e.k * (this.soft ?? 1), w = this.w;
      P.setXYZ(i * 2, e.x - e.rx * w, e.y, e.z - e.rz * w); P.setXYZ(i * 2 + 1, e.x + e.rx * w, e.y + .06, e.z + e.rz * w); C.setXYZ(i * 2, f, f * .1, f * .12); C.setXYZ(i * 2 + 1, f, f * .16, f * .16); }
    P.needsUpdate = C.needsUpdate = true;
  }
}
// Reifenabdruck für den 2000er-Look: drei Streifen mit Profil, am Rand weich
function tread() { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); for (const [a, w, o] of [[4, 56, .28], [8, 13, .75], [25, 14, .75], [43, 13, .75]]) { x.fillStyle = `rgba(16,16,18,${o})`; x.fillRect(a, 0, w, 64); } x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 64; y += 8) x.fillRect(0, y, 64, 3); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
export class Skids {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.last = [null, null, null, null]; const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
    const ix = []; for (let i = 0; i < n; i++) { const k = i * 4; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(ix); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0, 1, 0, 0, 1, 1, 1]).flat(), 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ forceSinglePass: true, color: 0x05070d, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
    skin((on) => { if (on) m.material.map ??= this.tread ??= tread(); else m.material.map = null; m.material.opacity = on ? .8 : .62; m.material.color.setHex(on ? 0xffffff : 0x05070d); m.material.needsUpdate = true; });
  }
  clear() { this.g.attributes.position.array.fill(0); this.g.attributes.position.needsUpdate = true; this.last = [null, null, null, null]; }
  add(k, p, rx, rz) {
    if (!p) { this.last[k] = null; return; } const l = this.last[k], c = [p.x - rx * .1, p.y, p.z - rz * .1, p.x + rx * .1, p.y, p.z + rz * .1];
    if (l) { if (Math.hypot(l[0] - c[0], l[2] - c[2]) < .5) return; const a = this.g.attributes.position; a.array.set([...l, ...c], (this.i++ % this.n) * 12); a.needsUpdate = true; } this.last[k] = c;
  }
}
// Scheinwerfer des Gegenverkehrs: zwei Lichtpunkte, die schon von weitem auffallen
export class Glow {
  constructor() {
    const c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64;
    g.addColorStop(0, '#fffdf0'); g.addColorStop(.2, '#fff3c0'); g.addColorStop(.24, '#7d7048'); g.addColorStop(.55, '#2b2618'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; this.o = new THREE.Group(); this.o.visible = false;
    for (let i = 0; i < 2; i++) this.o.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
  }
  // m: Lage des Autos, x/y/z: Lampe rechts im Auto, far: Abstand zur Kamera
  set(m, x, y, z, far) { this.o.children.forEach((s, i) => { s.position.set(i ? x : -x, y, z - .12).applyMatrix4(m); s.scale.setScalar(.9 + Math.min(far, 200) * .012); }); }
}
export class Rain {
  constructor(scene, n = 750) {
    this.u = { uK: { value: 1 }, uN: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() } }; const p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.o = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute float e;uniform float uT,uN;uniform vec3 uC,uV;varying float v,w,f;void main(){vec3 B=vec3(30.,14.,30.);vec3 p=position*B;float h=fract(position.x*91.7+position.z*37.3);p.y-=uT*(13.+8.*h);p=mod(p-uC,B)-B*.5+uC;p+=e*(.55+.75*h)*(vec3(0.,.55,0.)+uV*.018);v=e;f=.45+.75*h;vec4 q=viewMatrix*vec4(p,1.);w=step(uN,-q.z);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'uniform float uK;varying float v,w,f;void main(){if(w<.99)discard;gl_FragColor=vec4(.72,.8,1.,.42*uK*f*(1.-v*.8));}' })); this.o.frustumCulled = false; this.o.renderOrder = 6; scene.add(this.o);
  }
}

// Was durch die Luft schwebt: Blütenblätter, Bambusblätter, Glühwürmchen. a = Menge 0..1
export class Air {
  constructor(scene, fly = false, n = fly ? 90 : 240) {
    this.a = 0; this.u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uS: { value: 500 }, uCol: { value: new THREE.Color(1, .74, .85) } }; const p = new Float32Array(n * 3), e = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); e[i] = i / n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, blending: fly ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute float e;uniform float uT,uA,uS;uniform vec3 uC;varying float v,w;void main(){vec3 B=vec3(${fly ? '40.,5.,40.' : '30.,11.,30.'});vec3 p=position*B;float k=position.x*40.+e*9.;` + (fly ? 'p+=vec3(sin(uT*.6+k),sin(uT*.9+k*2.)*.4,cos(uT*.5+k));w=smoothstep(.1,.9,sin(uT*1.7+k*3.));vec3 O=uC-vec3(0.,1.4,0.);' : 'p.y-=uT*(.9+e*.6);p.x+=uT*.7+sin(uT*1.3+k)*.6;p.z+=cos(uT*1.1+k)*.5;w=k+uT*(2.+e*2.);vec3 O=uC;') + `p=mod(p-O,B)-B*.5+O;vec4 q=viewMatrix*vec4(p,1.);v=step(e,uA)*smoothstep(2.,4.5,-q.z);gl_Position=projectionMatrix*q;gl_PointSize=v*uS*${fly ? '.34' : '.15'}/max(1.,-q.z);}`,
      fragmentShader: 'uniform vec3 uCol;varying float v,w;void main(){vec2 p=gl_PointCoord-.5;' + (fly ? 'float d=length(p);float g=smoothstep(.5,.0,d);gl_FragColor=vec4(vec3(.75,1.,.35)*g*g*w+vec3(1.,1.,.8)*step(d,.09)*w,g);}' : 'float c=cos(w),s=sin(w);p=vec2(c*p.x-s*p.y,(s*p.x+c*p.y)*(1.6+sin(w*1.7)*.7));float d=length(p);if(d>.46)discard;\n#ifdef REAL\ngl_FragColor=vec4(uCol*vec3(.92,.86,.88)*(.80+.40*p.x+.25*sin(w)),1.);\n#else\ngl_FragColor=vec4(d>.36?uCol*.35:uCol,1.);\n#endif\n}') })); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false; scene.add(this.o);
  }
  update(dt, want, pos, col) { this.a += (want - this.a) * (1 - Math.exp(-dt * 1.4)); this.u.uA.value = this.a; this.u.uT.value += dt; this.u.uC.value.copy(pos); if (col) this.u.uCol.value.lerp(col, 1 - Math.exp(-dt * 3)); this.o.visible = this.a > .01; }
}

// Stichflamme aus dem Auspuff wie bei einem Rennauto: ein kurzer, heisser Stoss. Am Rohr bläulich weiss, dann gelb und orange, an der Spitze dunkelrot und zerrissen.
// Zwei Flächen: eine entlang des Strahls, eine zur Kamera für den Blick genau von hinten. Beide hellen nur auf
export class Flame {
  constructor(scene) {
    const g = new THREE.BufferGeometry(), p = [], n = []; for (const a of [0, 1, 2]) for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(x, y, a); n.push(0, 0, 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.u = { P: { value: new THREE.Vector3() }, A: { value: new THREE.Vector3(0, 0, 1) }, K: { value: 0 }, L: { value: 1 }, R: { value: .1 }, S: { value: 0 }, Z: { value: 0 }, uDay: U.uDay }; this.age = 9; this.last = 0; this.t = 0;
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: this.u,
      vertexShader: `uniform vec3 P,A;uniform float L,R,K;varying vec2 q;varying float a,w;void main(){vec3 c=(viewMatrix*vec4(P,1.)).xyz,d=normalize(mat3(viewMatrix)*A),v=normalize(-c);a=position.z;float f=abs(dot(d,v)),x=position.x,y=position.y;q=vec2(x,y);
        if(a<.5){vec3 s=cross(d,v);s/=max(length(s),.02);c+=d*(y*1.12-.03)*L+s*x*R*3.;w=smoothstep(1.,.80,f);} // Strahl von der Seite
        else if(a<1.5){c+=d*L*.30+vec3(x,y*2.-1.,0.)*R*3.4;w=smoothstep(.55,.97,f);q=vec2(x,y*2.-1.);} // Blick von hinten hinein
        else{c+=d*L*.35+v*.12+vec3(x,y*2.-1.,0.)*(R*5.+L*.75);w=1.;q=vec2(x,y*2.-1.);} // Schein in der Luft
        gl_Position=projectionMatrix*vec4(c,1.);}`,
      fragmentShader: `uniform float K,S,Z,uDay;varying vec2 q;varying float a,w;
        float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fb(vec2 p){return n(p)*.5+n(p*2.1+7.)*.28+n(p*4.4+3.)*.15+n(p*9.+1.)*.07;}
        // Hitze 0..1 zu Farbe, wie ein glühender Körper: dunkelrot, orange, gelb, fast weiss
        vec3 glut(float t){return vec3(smoothstep(.0,.42,t),pow(smoothstep(.16,.86,t),1.35)*.86,pow(smoothstep(.52,1.05,t),2.)*.72)*(.15+1.9*t*t);}
        void main(){vec3 c;if(a>1.5){float r=length(q);c=vec3(1.,.42,.13)*pow(max(0.,1.-r),2.6)*.20*K*mix(1.,.35,uDay);}
          else if(a<.5){float y=q.y,s=S*31.;float ww=(fb(vec2(y*3.2-Z*9.,s))-.5)*(.25+1.5*y),x=q.x*3.+ww*1.5,
              form=mix(.30,1.25,smoothstep(0.,.34,y))*mix(1.,.12,smoothstep(.38,1.,y)), // eng am Rohr, dann bauchig, spitz auslaufend
              riss=fb(vec2(x*1.7+s,y*5.-Z*14.))*1.25-.42,d=abs(x)/max(form,.03),t=1.-d*d*.85-riss*(.25+1.5*y)-smoothstep(.55,1.05,y)*.75;
            t=clamp(t,0.,1.)*smoothstep(.0,.07,y);c=glut(t*(1.08-.42*y));float kern=exp(-x*x*mix(26.,7.,smoothstep(0.,.2,y)))*smoothstep(.34,.02,y)*smoothstep(.0,.03,y);c+=vec3(.42,.60,1.)*kern*1.5+vec3(.10,.22,.95)*exp(-pow((abs(x)-form*.72)*4.,2.))*smoothstep(.30,.0,y)*.55;}
          else{float r=length(q)*1.7,an=atan(q.y,q.x),s=S*17.,z=fb(vec2(cos(an),sin(an))*1.9+s+r*.7-Z*5.);float t=clamp(1.12-r*(1.02+1.3*(z-.32)),0.,1.);c=glut(t)*.95+vec3(.45,.62,1.)*exp(-r*r*16.)*1.1;}
          c*=w*min(1.,K*1.15);
#ifdef REAL
          c=pow(c,vec3(1.6))*7.;
#endif
          gl_FragColor=vec4(c,0.);}` })); this.o.material.userData.real = true; this.o.frustumCulled = false; this.o.renderOrder = 7; this.o.visible = false; scene.add(this.o);
  }
  update(dt, k, pipe, body) { // k: Stärke 0..1.6, pipe: [x, y, z, Grösse]
    this.o.visible = !!pipe && k > .05; if (!this.o.visible) { this.last = 0; return; } const u = this.u, s = pipe[3]; if (k > this.last + .12) { this.age = 0; u.S.value = Math.random(); } this.last = k; this.age += dt; this.t += dt; u.Z.value = this.t % 100;
    if ((this.f = (this.f ?? 0) - dt) <= 0) { this.f = .035; this.j = .78 + Math.random() * .44; u.S.value = (u.S.value + .07 + Math.random() * .1) % 1; } // flackert
    u.P.value.set(pipe[0], pipe[1], pipe[2] + .01).applyMatrix4(body.matrixWorld); u.A.value.set(0, .05, 1).transformDirection(body.matrixWorld); const auf = Math.min(1, .45 + this.age * 14); u.K.value = Math.min(1.3, k * 1.25); u.L.value = s * auf * this.j * (.28 + .62 * Math.min(1.3, k)); u.R.value = s * (.050 + .030 * Math.min(1.2, k)) * (.85 + .3 * this.j);
  }
}
