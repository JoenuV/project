// «Realistic»: Bild in echter Helligkeit (HDR) und die Schritte danach. Reihenfolge:
// Schattenkarte, Szene, Verdeckung in Ecken (ao), Spiegelungen auf Nassem (ssr), Licht in der Luft (vol), Zusammenbau, Leuchten (bloom), Bewegungsunschärfe und Film-Finish
import * as THREE from 'three';
import { U, NATUR, looks } from './shader.js';
import { PICK } from './realglsl.js';
import { natur } from './natur.js';
import tag from './hdri/tag.webp';
import grau from './hdri/grau.webp';
import abend from './hdri/abend.webp';
import nacht from './hdri/nacht.webp';
import neon from './hdri/neon.webp';

// HDRI von Poly Haven (CC0). dir: hellste Stelle, sun: ihre Farbe und Stärke, max: hellster Wert im Bild (tools/hdri/env.py). gain: Helligkeit im Spiel, key: Hauptlicht gegenüber dem Himmel
const SKY = {
  tag: { src: tag, dreh: 624, dir: [0.5496, 0.614, 0.5665], sun: [3.10, 2.86, 2.44], max: 53.056, gain: 1.4, key: 2.35 },
  grau: { src: grau, dir: [.4058, .3926, -.8254], sun: [.9, .95, 1], max: 5.467, gain: .55, key: .6 },
  abend: { src: abend, dir: [.4334, .1876, -.8815], sun: [5.2, 2.9, 1.5], max: 8.276, gain: .42, key: 1 },
  nacht: { src: nacht, dir: [.2157, .8723, -.4387], sun: [.72, .86, 1.1], max: 19.507, gain: .15, key: 6 },
  neon: { src: neon, dir: [.2157, .8723, -.4387], sun: [.72, .86, 1.1], max: 266.358, gain: .12, key: 3 },
};
const EW = 512, EH = 256, BACKDROP = 480; // Umgebung für Spiegelungen, Radius der Himmelskugel
const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
// Ein Himmel ist zweigeteilt gespeichert (tools/hdri/himmel.py): oben die Wolken als Abweichung in Grau, dreifach verstärkt, darunter der Verlauf, achtmal kleiner, Rot, Grün und Blau nebeneinander.
// Zusammengesetzt wird feiner als mit 8 Bit, sonst sieht man in weichen Verläufen Stufen und Klötzchen. rgb: Bild für die Grafikkarte, klein: 512 breit für Licht und Spiegelung
// dreh: um so viele von 2048 Spalten wird der Himmel gedreht. Am Tag steht die Sonne schräg hinter dem Auto, vorne ist der Himmel blau
function unpack(im, dreh = 0) {
  const W = im.width, H = im.height * .8, w = W >> 3, hh = H >> 3, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = im.height; x.drawImage(im, 0, 0); const q = x.getImageData(0, 0, W, im.height).data, rgb = new Uint32Array(W * H), n = W >> 2, klein = new Float32Array(n * (H >> 2) * 4), v = [0, 0, 0], K = [.06, .25, .38, .25, .06], D = new Float32Array(W * H), Z = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const o = y * W; let s = 0; for (let e = -2; e < 3; e++) s += q[(o + (i + e + W) % W) * 4 + 1] * K[e + 2]; Z[o + i] = s; } for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { let s = 0; for (let e = -2; e < 3; e++) s += Z[Math.min(H - 1, Math.max(0, y + e)) * W + i] * K[e + 2]; D[y * W + i] = (s / 255 - .5) / 3; }
  const B = new Float32Array(w * hh * 3); for (let k = 0; k < 3; k++) for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const o = (((H + j * 2) * W + (k * w + i) * 2) * 4) + 1; B[(j * w + i) * 3 + k] = (q[o] + q[o + 4] + q[o + W * 4] + q[o + W * 4 + 4]) / 1020; }
  for (let y = 0; y < H; y++) { const g = Math.min(hh - 1.001, Math.max(0, (y - 4) / 8)), j = g | 0, f = g - j; for (let i = 0; i < W; i++) { const u = (i - 4) / 8 + w, a = Math.floor(u), e = u - a, l = (j * w + a % w) * 3, r = (j * w + (a + 1) % w) * 3, m = w * 3; let top = 1e-4; for (let k = 0; k < 3; k++) { v[k] = (B[l + k] * (1 - e) + B[r + k] * e) * (1 - f) + (B[l + m + k] * (1 - e) + B[r + m + k] * e) * f; if (v[k] > top) top = v[k]; }
    const s = Math.max(0, 1 + D[y * W + i] / top), I = (i + dreh) % W, o = ((y >> 2) * n + (I >> 2)) * 4, z = Math.random() - .5; let hi = 0; for (let k = 0; k < 3; k++) { v[k] = Math.min(1, v[k] * s); klein[o + k] += v[k] * 255 / 16; if (v[k] > hi) hi = v[k]; }
    const p = hi < 2 ** -15 ? 0 : Math.min(16, Math.max(0, Math.floor(Math.log2(hi)) + 16)), t = 2 ** (24 - p); let b = p << 27; for (let k = 0; k < 3; k++) b |= Math.min(511, Math.max(0, Math.round(v[k] * t + z))) << (9 * k); rgb[y * W + I] = b >>> 0; } } // RGB9E5
  return { W, H, rgb, klein };
}
function load(name, done) {
  const S = SKY[name], bild = new Image(); bild.onload = () => { const full = name === 'neon', P = full ? null : unpack(bild, S.dreh), im = bild;
    const c = document.createElement('canvas'), x = full && c.getContext('2d', { willReadFrequently: true }), rows = full ? EH : Math.round(EH * 576 / 1024); if (full) { c.width = EW; c.height = rows; x.drawImage(im, 0, 0, EW, rows); }
    const q = full ? x.getImageData(0, 0, EW, rows).data : Uint8Array.from(P.klein, (v) => v + .5), k = Math.log2(1 + S.max * 4), dec = Float32Array.from({ length: 256 }, (_, i) => (2 ** (i / 255 * k) - 1) / 4 * S.gain), D = new Uint16Array(EW * EH * 4), sh = Array.from({ length: 9 }, () => [0, 0, 0]), sum = [0, 0, 0], h = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < EH / 2; y++) for (let i = 0; i < EW; i++) for (let k = 0; k < 3; k++) sum[k] += dec[q[(y * EW + i) * 4 + k]] / (EW * EH / 2);
    const low = sum.map((v, k) => v * [.17, .17, .13][k]); // Boden unter dem Horizont: was er vom Himmel zurückwirft
    for (let y = 0; y < EH; y++) { const th = (y + .5) / EH * Math.PI, dw = Math.sin(th) * (Math.PI / EH) * (2 * Math.PI / EW), f = full ? 0 : Math.min(1, Math.max(0, (y / EH - .497) / .02)); for (let i = 0; i < EW; i++) { const o = (y * EW + i) * 4, a = ((i + .5) / EW - .5) * 2 * Math.PI, d = [Math.sin(a) * Math.sin(th), Math.cos(th), -Math.cos(a) * Math.sin(th)], Y = [.282095, .488603 * d[1], .488603 * d[2], .488603 * d[0], 1.092548 * d[0] * d[1], 1.092548 * d[1] * d[2], .315392 * (3 * d[2] * d[2] - 1), 1.092548 * d[0] * d[2], .546274 * (d[0] * d[0] - d[1] * d[1])]; for (let k = 0; k < 3; k++) { const v = f >= 1 ? low[k] : dec[q[o + k]] * (1 - f) + low[k] * f; D[o + k] = h(v); for (let m = 0; m < 9; m++) sh[m][k] += v * Y[m] * dw; } D[o + 3] = h(1); } }
    const B = [.282095, .325735, .325735, .325735, .273137, .273137, .078848, .273137, .136569]; S.sh = sh.map((c, m) => new THREE.Vector3(...c.map((v) => v * B[m])));
    const t = S.env = new THREE.DataTexture(D, EW, EH, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    const b = S.back = full ? new THREE.Texture(im) : new THREE.DataTexture(P.rgb, P.W, P.H, THREE.RGBFormat, THREE.UnsignedInt5999Type); b.magFilter = THREE.LinearFilter; b.wrapS = THREE.RepeatWrapping; b.minFilter = THREE.LinearFilter; b.generateMipmaps = false; b.flipY = false; b.needsUpdate = true; S.top = full ? 1 : 576 / 1024; S.k = k; done?.(); }; bild.src = S.src;
}

// Für die Schattenkarte zählt nur die Tiefe: ein leeres Material statt der ganzen Lichtrechnung, Blätter mit Ausschnitt
const bare = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
const cutOut = (m) => (m.userData.cut ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { tMap: m.uniforms.tMap, uBaum: NATUR.uBaum, uBaumN: NATUR.uBaumN, uBlu: NATUR.uBlu }, vertexShader: 'attribute vec3 color;varying vec2 u;varying vec3 c;void main(){u=uv;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tMap;varying vec2 u;varying vec3 c;\n#define ART ${m.userData.art ?? 0}\n${PICK}\nvoid main(){vec3 n;float e;if(pick(u,c,n,e).a<.4)discard;gl_FragColor=vec4(1.);}` }));
function casters(scene) {
  const l = [], walk = (o) => { if (!o.visible) return; const m = o.material; if (m) { if (m.userData?.schatten) { l.push([o, m, o.geometry.drawRange.count]); o.material = m.userData.schatten; o.geometry.drawRange.count = o.userData.voll[0]; } else if (m.userData?.twin) { l.push([o, null]); o.visible = false; } /* nah wirft der 3D-Baum den Schatten */ else if (o.isMesh && !o.isInstancedMesh && !Array.isArray(m) && m.depthWrite && m.visible && !m.transparent && !o.geometry.isInstancedBufferGeometry) { l.push([o, m]); o.material = m.userData.leaf ? cutOut(m) : bare; } else { l.push([o, null]); o.visible = false; } } for (const c of o.children) walk(c); };
  for (const c of scene.children) walk(c); return () => { for (const [o, m, n] of l) if (m) { o.material = m; if (n) o.geometry.drawRange.count = n; } else o.visible = true; };
}
const quad = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const REC = `precision highp float;varying vec2 u;uniform highp sampler2D tZ;uniform mat4 uInv;uniform vec3 uCam;
 vec3 rel(vec2 q,float z){vec4 h=uInv*vec4(q*2.-1.,z*2.-1.,1.);return h.xyz/h.w;} vec3 at(vec2 q){return rel(q,texture2D(tZ,q).r);}
 float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
`;
const phone = () => matchMedia('(pointer: coarse)').matches;
export class Real {
  constructor(gl) {
    this.gl = gl; this.ready = false; natur(); this.ok = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float'); /* ohne das kann das Gerät keine Bilder in echter Helligkeit zeichnen, dann bleibt der 2000er-Weg */ this.off = {}; let n = 0; const got = () => { if (++n === 5) this.ready = true; }; for (const k in SKY) if (SKY[k].env) got(); else load(k, got);
    const rt = (o) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    const small = this.small = phone(); this.main = rt({ depthBuffer: true, samples: small ? 2 : 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.comp = rt(); this.ao = rt(); this.ao2 = rt(); this.ssr = rt(); this.vol = rt(); this.vol2 = rt(); this.g1 = rt(); this.g2 = rt(); this.g3 = rt(); this.g4 = rt();
    const s = this.res = small ? 1536 : 2048; this.sun = new THREE.WebGLRenderTarget(s, s, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const d = this.sun.depthTexture = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; U.uShadow.value = d; const e = this.leer = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat }); e.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); e.depthTexture.compareFunction = THREE.LessEqualCompare; gl.setRenderTarget(e); gl.clear(); gl.setRenderTarget(null); /* Platzhalter, solange die Schattenkarte selbst gezeichnet wird */ this.light = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260);
    { const M = s / 8, n = s + 2 * M, karte = () => { const r = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); r.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); r.depthTexture.minFilter = r.depthTexture.magFilter = THREE.NearestFilter; return r; };
      this.fix = { rand: M, maps: [karte(), karte()], cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260), da: null, job: null, ruhig: 0 };
      this.mCopy = new THREE.ShaderMaterial({ depthFunc: THREE.AlwaysDepth, colorWrite: false, uniforms: { t: { value: null }, o: { value: new THREE.Vector2() } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;uniform highp sampler2D t;uniform vec2 o;void main(){gl_FragDepth=texelFetch(t,ivec2(gl_FragCoord.xy)+ivec2(o),0).r;gl_FragColor=vec4(0.);}' }); }
    const V = THREE.Vector3, M = THREE.Matrix4, C = this.c = { uInv: { value: new M() }, uVP: { value: new M() }, uPrev: { value: new M() }, uMove: { value: new V() }, uCam: U.uCam, tZ: { value: this.main.depthTexture }, px: { value: new THREE.Vector2() }, uT: U.uT };
    const mat = (o, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...C, ...o }, vertexShader: quad, fragmentShader: REC + f }), T = (r) => ({ value: r.texture });
    this.mAo = mat({ uScale: { value: 1 } }, `uniform float uScale;uniform vec2 px;void main(){float z=texture2D(tZ,u).r;if(z>.99999){gl_FragColor=vec4(1.,999.,0.,1.);return;}vec3 P=rel(u,z),a=at(u+vec2(px.x,0.)),b=at(u-vec2(px.x,0.)),c=at(u+vec2(0.,px.y)),e=at(u-vec2(0.,px.y));vec3 dx=abs(length(a)-length(P))<abs(length(b)-length(P))?a-P:P-b,dy=abs(length(c)-length(P))<abs(length(e)-length(P))?c-P:P-e;vec3 N=normalize(cross(dx,dy));if(dot(N,P)>0.)N=-N;
      float D=length(P),r=.75,s=min(uScale*r/D,.16),o=0.,j=ign(gl_FragCoord.xy)*6.2832;for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,t=j+float(i)*2.39996;vec2 q=u+vec2(cos(t),sin(t))*vec2(px.x/px.y,1.)*s*sqrt(f);vec3 v=at(q)-P;float l=dot(v,v);o+=max(dot(v,N)-.012-.0016*D,0.)/(l+.02)*smoothstep(r*r*1.4,0.,l);}
      gl_FragColor=vec4(clamp(1.-o*.30,0.,1.),D,0.,1.);}`);
    this.mBlur = mat({ t: T(this.ao), d: { value: new THREE.Vector2() } }, `uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,u);float s=c.r,w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec4 q=texture2D(t,u+d*float(i));float k=exp(-float(i*i)*.09)*step(abs(q.g-c.g),.04*c.g+.08);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
    this.mSsr = mat({ uN: { value: 24 }, t: T(this.main), uVP2: C.uVP }, `uniform sampler2D t;uniform mat4 uVP;uniform float uT;uniform int uN;uniform vec2 px;void main(){float a=texture2D(t,u).a;if(a>.96){gl_FragColor=vec4(0.);return;}vec3 P=at(u),V=normalize(P),w=P+uCam;float D=length(P);vec3 N=normalize(vec3((vn(w.xz*3.+uT*.8)-.5)*.035,1.,(vn(w.xz*3.-uT*.7+9.)-.5)*.035));vec3 G=normalize(cross(at(u+vec2(px.x,0.))-P,at(u+vec2(0.,px.y))-P));if(dot(G,P)>0.)G=-G;bool wand=abs(G.y)<.6;if(wand)N=G;vec3 R=reflect(V,N);if(!wand&&R.y<.0)R.y=.01;float F=.03+.97*pow(1.-clamp(-dot(V,N),0.,1.),5.);if(wand)F=min(1.,F*1.6+.05);
      float s=.25+D*.02,l=s*(.5+ign(gl_FragCoord.xy)),pl=0.;vec4 hit=vec4(0.);for(int i=0;i<uN;i++){vec3 q=P+R*l;vec4 h=uVP*vec4(q,1.);vec2 e=h.xy/h.w*.5+.5;if(h.w<0.||e.x<0.||e.x>1.||e.y<0.||e.y>1.)break;float zz=texture2D(tZ,e).r;float dq=length(rel(e,zz)),dd=length(q)-dq;if(dd>0.&&dd<.6+l*.35&&zz<.99999){float lo=pl,hi=l;for(int k=0;k<4;k++){float m=(lo+hi)*.5;vec3 q2=P+R*m;h=uVP*vec4(q2,1.);e=h.xy/h.w*.5+.5;if(length(q2)>length(at(e)))hi=m;else lo=m;}vec2 f=smoothstep(0.,.10,min(e,1.-e));hit=vec4(min(texture2D(t,e).rgb,vec3(5.)),1.)*f.x*smoothstep(0.,.06,1.-e.y)*smoothstep(70.,30.,l);break;}pl=l;s*=1.17;l+=s;}gl_FragColor=hit*F;}`);
    this.mVol = mat({ uN: { value: 14 }, uShadow: U.uShadow, uShadowM: U.uShadowM, uShadowK: U.uShadowK, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uCar: U.uCar, uF: U.uF, uR: U.uR, uOn: U.uOn, uFog2: { value: new THREE.Vector4(1, 1, 1, 1) } }, `uniform highp sampler2DShadow uShadow;uniform mat4 uShadowM;uniform vec4 uShadowK,uFog2;uniform vec3 uSunDir,uSunCol,uCar,uF,uR;uniform float uOn,uT;uniform int uN;float sq(float a){return a*a;}
      void main(){vec3 P=at(u);float D=min(length(P),58.);vec3 d=normalize(P);float g=.62,c=dot(d,uSunDir),ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796+.03,j=ign(gl_FragCoord.xy);vec3 o=vec3(0.);float st=D/float(uN);for(int i=0;i<uN;i++){float l=(float(i)+j)*st;vec3 w=uCam+d*l;float n=.35+1.3*vn(w.xz*.11+vec2(uT*.10,w.y*.25-uT*.04))*vn(w.zy*.17+vec2(uT*.07,3.))*1.6;n*=exp(-max(w.y-uCam.y,0.)*.05);
        vec3 s=(uShadowM*vec4(w,1.)).xyz;float sh=max(abs(s.x-.5),abs(s.y-.5))<.5?texture(uShadow,s):1.;o+=uSunCol*ph*sh*n*st*uFog2.x;
        if(uOn>.01){vec3 L=w-uCar;float z=dot(L,uF),x=dot(L,uR),y=L.y-.62+z*.035,k=1.+max(z-2.,0.)*.16;float b=exp(-sq((x-.55-z*.03)/(k*.42))*1.6-sq(y/(k*.30))*1.5)+exp(-sq((x+.55+z*.03)/(k*.42))*1.6-sq(y/(k*.30))*1.5);o+=vec3(1.,.93,.80)*b*uOn*smoothstep(1.9,2.6,z)*exp(-max(z-2.,0.)/11.)*n*st*uFog2.y*(.35+max(dot(-d,uF),0.)*1.6);}}
        gl_FragColor=vec4(o,1.);}`);
    this.mSoft = mat({ t: T(this.vol), d: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,u)*.227;c+=(texture2D(t,u+d*1.385)+texture2D(t,u-d*1.385))*.316;c+=(texture2D(t,u+d*3.231)+texture2D(t,u-d*3.231))*.0703;gl_FragColor=c;}');
    this.mComp = mat({ t: T(this.main), tA: T(this.ao), tS: T(this.ssr), tV: T(this.vol), uOnly: { value: new THREE.Vector4(1, 1, 1, 1) } }, `uniform sampler2D t,tA,tS,tV;uniform vec2 px;uniform vec4 uOnly;void main(){vec4 c=texture2D(t,u);vec3 o=min(c.rgb,vec3(60.));float l=max(o.r,max(o.g,o.b)),a=mix(1.,texture2D(tA,u).r,uOnly.x);o*=mix(a,1.,smoothstep(1.2,3.,l)*.8);
      float k=clamp((1.-c.a)/.95,0.,1.)*uOnly.y;if(k>.04){vec4 s=vec4(0.);float r=mix(6.,2.,smoothstep(.3,.9,k));for(int i=0;i<12;i++){float q=float(i)*2.39996;s+=texture2D(tS,u+vec2(cos(q),sin(q)*1.8)*px*r*sqrt((float(i)+.5)/12.)*2.);}s/=12.;o=mix(o,o*(1.-s.a)+s.rgb*1.05,smoothstep(.04,.3,k));}
      o+=texture2D(tV,u).rgb*uOnly.z;gl_FragColor=vec4(o,1.);}`);
    this.mPick = mat({ t: T(this.comp) }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.)*px;vec3 c=min(texture2D(t,u+o).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(.9,2.4,l)/(1.+l*.25);}gl_FragColor=vec4(s*.25,1.);}');
    const box = this.box = { uObj: { value: Array.from({ length: 6 }, () => new M()) }, uObjP: { value: Array.from({ length: 6 }, () => new M()) }, uSize: { value: Array.from({ length: 6 }, () => new V(0, 0, 0)) } };
    this.mOut = mat({ uN: { value: 13 }, t: T(this.comp), tB: T(this.g1), tB2: T(this.g3), ...box, uBlur: { value: 0 }, uTone: { value: new THREE.Vector4(1, 1, 0, 1) }, uAsp: { value: 1 } }, `uniform sampler2D t,tB,tB2;uniform mat4 uPrev,uObj[6],uObjP[6];uniform vec3 uMove,uSize[6];uniform float uBlur,uT,uAsp;uniform int uN;uniform vec4 uTone;uniform vec2 px;
      vec3 film(vec3 x){x*=uTone.x;const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(B*x,0.,1.);}
      void main(){vec3 c;float z=texture2D(tZ,u).r;vec2 v=vec2(0.);if(uBlur>.001){vec3 P=rel(u,z),Q=P+uMove;for(int i=0;i<6;i++){if(uSize[i].x<=0.)continue;vec3 b=(uObj[i]*vec4(P,1.)).xyz;if(b.y>.085&&all(lessThan(abs(b-vec3(0.,.75,0.)),uSize[i]))){Q=(uObjP[i]*vec4(P,1.)).xyz;break;}}vec4 h=uPrev*vec4(Q,1.);if(h.w>0.){v=(u-(h.xy/h.w*.5+.5))*uBlur;float l=length(v*vec2(uAsp,1.));v*=min(1.,.030/max(l,1e-5));}}
        if(dot(v,v)>1.5e-6){float j=h1(gl_FragCoord.xy+fract(uT)*91.)-.5,w=0.,D=length(rel(u,z));c=vec3(0.);vec4 h0=uInv*vec4(u*2.-1.,-1.,1.),hv=uInv[0]*(v.x*2.)+uInv[1]*(v.y*2.),hz=uInv[2]*2.;float nn=1./float(uN-1);for(int i=0;i<uN;i++){float ff=(float(i)+j*.7)*nn-.5;vec2 q=clamp(u+v*ff,vec2(.001),vec2(.999));vec4 hq=h0+hv*ff+hz*texture2D(tZ,q).r;float dz=length(hq.xyz/hq.w),k=i==uN/2?1.:step(D*.72,dz)+.02;c+=min(texture2D(t,q).rgb,vec3(20.))*k;w+=k;}c/=w;}else c=texture2D(t,u).rgb;
        c+=(texture2D(tB,u).rgb*.10+texture2D(tB2,u).rgb*.16)*uTone.w;vec2 e=(u-.5)*vec2(min(uAsp,1.3),min(1./uAsp,1.3));c*=1.-.32*smoothstep(.12,.70,dot(e,e)*1.6);
        c=film(c);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),uTone.y*mix(.26,.42,uTone.z));float l=dot(c,vec3(.3,.59,.11));c+=mix(mix(vec3(-.010,.002,.022),vec3(-.004,.004,.016),uTone.z),vec3(.016,.006,-.018),smoothstep(.15,.75,l))*(1.-l*.5);c=mix(vec3(l),c,mix(1.05,1.10,uTone.z));c*=mix(vec3(1.),vec3(.998,1.,1.004),uTone.z*uTone.y);
        float n=h1(gl_FragCoord.xy+fract(uT*7.13)*173.)-.5;c+=n*.030*(1.-.6*l)+(h1(gl_FragCoord.yx+31.)-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(BACKDROP, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, ka: { value: new V() }, kb: { value: new V() }, m: { value: 0 }, uGrit: U.uGrit, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uEnvA: U.uEnvA, uEnvB: U.uEnvB, uEnvMix: U.uEnvMix, uAir: U.uAir, uT: U.uT, uKlar: U.uKlar, uFuji: NATUR.uFuji, night: { value: 0 }, far: { value: 1 } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.9999999;}', // ganz hinten
      fragmentShader: `precision highp float;varying vec3 d;uniform sampler2D a,b,uGrit;uniform highp sampler2D uEnvA,uEnvB;uniform vec3 ka,kb,uSunDir,uSunCol;uniform sampler2D uFuji;uniform float uKlar,m,uEnvMix,uAir,night,far,uT;float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
        vec3 klar(vec3 n,vec3 s){float y=max(n.y,0.),g=max(dot(n,s),0.);return mix(vec3(.56,.76,1.02),vec3(.09,.25,.72),pow(y,.40))*1.12+vec3(1.,.92,.78)*(pow(g,14.)*.30+pow(g,90.)*.55);}
        vec3 pick(sampler2D t,vec3 k,vec2 u){return (exp2(texture2D(t,vec2(u.x,min(u.y/k.y,.997))).rgb*k.x)-1.)*.25*k.z;}
        void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.x,-n.z)*.1591549+.5,acos(clamp(n.y,-1.,1.))*.3183099);vec3 c=pick(a,ka,u);if(m>.003)c=mix(c,pick(b,kb,u),m);vec2 q=vec2(u.x,min(u.y,.485));vec3 f=mix(textureLod(uEnvA,q,5.).rgb,textureLod(uEnvB,q,5.).rgb,m)*uAir;
          float s=max(dot(n,uSunDir),0.);c+=uSunCol*(smoothstep(.99985,.99996,s)*12.+pow(s,900.)*.10);float y=n.y,tagd=1.-night;float hl=dot(c,vec3(.25,.6,.15));c=mix(c,mix(vec3(hl),c,1.05)*mix(vec3(1.5,1.9,2.4),vec3(.70,.77,.86),smoothstep(.15,1.9,hl)),tagd);c=mix(c,klar(n,uSunDir),uKlar*.60);c=mix(c,f,smoothstep(.22,-.02,y)*mix(.0,.40,tagd));c=mix(c,f,smoothstep(.07,-.01,y)*.8);
          if(y<.2&&far>.5){float q=(u.x-.425)*6.2832; // der Fuji (natur/fuji.webp, tools/natur/fuji.py): R Licht, G Schnee
            if(abs(q)<.62&&y>-.01){vec4 F=texture2D(uFuji,vec2(.5+q*sign(uSunDir.x+.001)*-.806,clamp(y/.178,.004,.996)),-.5);vec3 fu=mix(vec3(.12,.16,.23),vec3(.86,.90,.97),F.g)*(uSunCol*(.02+.20*F.r)+f*.45);float dn=.16+.26*(1.-tagd)+.62*smoothstep(.085,.0,y);c=mix(c,mix(fu,f*1.02,clamp(dn,0.,1.)),F.a);}}
          if(y<.16&&far>.5)for(int i=0;i<3;i++){float k=float(i),h=(.085-.024*k)*(.30+texture2D(uGrit,vec2(u.x*(2.+k*2.),.13+k*.3)).a+texture2D(uGrit,vec2(u.x*(17.+k*9.),.7+k*.1)).a*.10)-.012*k,w=texture2D(uGrit,vec2(u.x*(34.+k*20.),y*(5.+k*2.))).b;vec3 g=mix(vec3(.030,.045,.022)*(.6+w)*(uSunCol*.25+f*1.3),f*mix(vec3(1.),vec3(1.38,1.45,1.55),tagd),mix(.80-.17*k,.90-.13*k,tagd));
            if(night>.01&&i==2){vec2 l=vec2(u.x*900.,y*640.),id=floor(l),o=fract(l)-.5;float r=h1(id),cl=smoothstep(.50,.72,texture2D(uGrit,vec2(u.x*5.,.41)).a);g+=mix(vec3(1.,.55,.22),vec3(.75,.88,1.),step(.72,h1(id+9.)))*step(.80,r)*cl*smoothstep(.42,.05,length(o))*(.7+.3*sin(uT*(1.+r*3.)+r*40.))*night*1.1*smoothstep(-.06,-.02,y);}
            c=mix(c,g,smoothstep(h+.0022,h-.0022,y));}
          gl_FragColor=vec4(c,1.);}` })); this.sky.frustumCulled = false; this.sky.renderOrder = 100; /* zuletzt: nur dort rechnen, wo nichts davor steht */ this.sky.visible = false; this.sky.userData.real = true;
    this.scene = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mOut); this.q.frustumCulled = false; this.scene.add(this.q); this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.objs = new Map(); this.prev = new M(); this.was = new V(); this.v = new M(); this.p = new V(); this.f = new V();
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.main.setSize(w, h); this.comp.setSize(w, h); const s = (l, k) => { for (const r of l) r.setSize(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))); }; s([this.ao, this.ao2, this.ssr], 2); s([this.vol, this.vol2, this.g1, this.g2], 4); s([this.g3, this.g4], 12); this.fresh = true;
  }
  // Stufe 0: alles. Je höher, desto weniger Proben, zuletzt fallen ganze Schritte weg. Die Auflösung regelt main.js (STUFEN)
  stufe(l) {
    if (this.level === l) return; this.level = l; this.mOut.uniforms.uN.value = [13, 9, 9, 7, 5, 5][l]; this.mVol.uniforms.uN.value = [14, 12, 9, 8, 6, 6][l]; this.mSsr.uniforms.uN.value = [24, 22, 18, 16, 16, 16][l];
    this.spar = { spiegel: l > 3, ao: l > 3, bewegung: l > 4, luft: l > 4 }; const n = this.small ? 2 : l > 3 ? 0 : 4; /* am Handy kostet die Glättung fast nichts, ohne sie werden die Kanten treppig */ if (this.main.samples !== n) { this.main.dispose(); this.main.samples = n; }
  }
  pass(m, to, k = 1) { this.c.px.value.set(k / this.w, k / this.h); this.q.material = m; this.gl.setRenderTarget(to); this.gl.render(this.scene, this.ortho); }
  // Welcher Himmel gerade gilt: day 0..1, wet 0..1, city 0..1. Zwei HDRI werden ineinander geblendet
  weather(day, wet, city) {
    let A, B, m; if (day <= 0) [A, B, m] = ['nacht', 'neon', city]; else if (day >= 1) [A, B, m] = ['tag', 'grau', wet]; else if (day < .5) [A, B, m] = [city > .5 ? 'neon' : 'nacht', 'abend', day * 2]; else [A, B, m] = ['abend', wet > .5 ? 'grau' : 'tag', day * 2 - 1];
    const a = SKY[A], b = SKY[B], mix = (x, y) => x + (y - x) * m, S = this.sky.material.uniforms; U.uEnvA.value = a.env; U.uEnvB.value = b.env; U.uEnvMix.value = m; const auf = 1 + .35 * Math.max(0, day * 2 - 1) * (1 - wet); a.sh.forEach((v, i) => U.uSH.value[i].copy(v).lerp(b.sh[i], m).multiplyScalar(auf)); // am klaren Tag sind Schatten heller
    U.uSunDir.value.set(...a.dir.map((v, i) => mix(v, b.dir[i]))).normalize(); U.uKlar.value = Math.max(0, day * 2 - 1) * (1 - wet); U.uSunCol.value.set(...a.sun.map((v, i) => mix(v * a.gain * a.key, b.sun[i] * b.gain * b.key)));
    const sk = A === 'nacht' && B === 'neon' ? 0 : m; S.a.value = (A === 'neon' ? SKY.nacht : a).back; S.b.value = b.back; S.m.value = sk; const na = A === 'neon' ? SKY.nacht : a; S.ka.value.set(na.k, na.top, na.gain); S.kb.value.set(b.k, b.top, b.gain); S.night.value = Math.max(0, 1 - day * 2); this.day = day; this.wet = wet;
  }
  // o: {dt, still, day, wet, city, boxes: [{id, m (Matrix), size}], hide: [], look}
  render(gl, scene, cam, o) {
    const C = this.c, only = this.only, on = (k) => (only ? only === k : !this.off[k] && !this.spar?.[k]); if (!this.sky.parent) scene.add(this.sky); this.weather(o.day, o.wet, o.city);
    cam.updateMatrixWorld(); const night = 1 - o.day; { const n = Math.min(1, Math.max(0, (night - .3) / .4)), k = n * n * (3 - 2 * n); U.uBeam.value.set(1.6 + 5.9 * k, .3 + .4 * k, .60 * night, .9 + .1 * k); } U.uAir.value = .62 + .38 * (1 - o.day) + .2 * o.wet * o.day; U.uReal.value = 1;
    // Kamera ohne Ort: weit weg vom Start wäre es sonst zu ungenau
    this.v.copy(cam.matrixWorldInverse).setPosition(0, 0, 0); C.uVP.value.multiplyMatrices(cam.projectionMatrix, this.v); C.uInv.value.copy(C.uVP.value).invert(); const jump = this.fresh || cam.position.distanceTo(this.was) > 12; if (jump) { this.prev.copy(C.uVP.value); this.was.copy(cam.position); this.objs.clear(); } C.uPrev.value.copy(this.prev); C.uMove.value.copy(cam.position).sub(this.was); this.fresh = false;
    const hid = []; for (const q of o.hide) if (q?.visible) { q.visible = false; hid.push(q); }
    // 1. Schatten: scharf dort, wo die Kamera hinschaut, in ganzen Bildpunkten verschoben, damit die Ränder nicht flimmern
    this.sky.visible = false; if (on('schatten')) this.shade(gl, scene, cam, o); else U.uShadowK.value.w = 0;
    // 2. Szene
    this.sky.visible = true; this.sky.position.copy(cam.position); this.sky.material.uniforms.far.value = o.near ? 0 : 1; U.uScreen.value.set(1 / this.w, 1 / this.h); gl.setRenderTarget(this.main); scene.matrixWorldAutoUpdate = !on('schatten'); /* die Schatten haben alle Lagen schon gerechnet */ gl.render(scene, cam); scene.matrixWorldAutoUpdate = true; this.sky.visible = false; for (const q of hid) q.visible = true;
    // 3. bis 5.
    const only4 = this.mComp.uniforms.uOnly.value; only4.set(+on('ao'), +(on('spiegel') && o.mirror), +on('luft'), 0);
    if (only4.x) { this.mAo.uniforms.uScale.value = cam.projectionMatrix.elements[5] * .5; this.pass(this.mAo, this.ao, 2); const B = this.mBlur.uniforms; B.t.value = this.ao.texture; B.d.value.set(2 / this.w, 0); this.pass(this.mBlur, this.ao2, 2); B.t.value = this.ao2.texture; B.d.value.set(0, 2 / this.h); this.pass(this.mBlur, this.ao, 2); }
    if (only4.y) this.pass(this.mSsr, this.ssr, 2);
    if (only4.z) { const f = this.mVol.uniforms.uFog2.value; f.set((.0013 * o.day + .016 * (1 - o.day)) * (1 + 1.6 * o.wet), .050 * (1 + 1.6 * o.wet) * (.25 + .75 * Math.min(1, Math.max(0, (night - .3) / .4))), 0, 0); this.pass(this.mVol, this.vol, 4); this.soft(this.vol, this.vol2, 4); }
    this.pass(this.mComp, this.comp, 2);
    if (on('leuchten')) { this.pass(this.mPick, this.g1, 1.5); this.soft(this.g1, this.g2, 4); this.mSoft.uniforms.t.value = this.g1.texture; this.mSoft.uniforms.d.value.set(0, 0); this.pass(this.mSoft, this.g3, 4); this.soft(this.g3, this.g4, 12); this.soft(this.g3, this.g4, 12); }
    // 6. Unschärfe: eine Filmkamera belichtet das halbe Bild (1/48 s). Autos bewegen sich mit ihrer eigenen Bewegung
    const X = this.mOut.uniforms; X.uBlur.value = o.still || jump || !on('bewegung') ? 0 : Math.min(2, .36 * (1 / 48) / Math.max(o.dt, 1 / 240)); let i = 0; for (const b of o.boxes) { if (i > 5) break; const q = this.objs.get(b.id) ?? { m: b.m.clone(), at: this.was.clone() }, now = this.box.uObj.value[i], pv = this.box.uObjP.value[i]; now.makeTranslation(cam.position.x, cam.position.y, cam.position.z).premultiply(this.v.copy(b.m).invert()); pv.copy(q.m).multiply(now).premultiply(this.v.makeTranslation(-this.was.x, -this.was.y, -this.was.z)); this.box.uSize.value[i].set(...b.size); q.m.copy(b.m); this.objs.set(b.id, q); i++; } for (; i < 6; i++) this.box.uSize.value[i].set(0, 0, 0);
    X.uTone.value.set((.90 * o.day + 2.5 * (1 - o.day)) * (o.gain ?? 1), on('film') ? 1 : 0, o.day, on('leuchten') ? 1 : 0); X.uAsp.value = this.w / this.h; this.pass(this.mOut, o.ziel ?? null, 1); this.prev.copy(C.uVP.value); this.was.copy(cam.position);
  }
  // Sonnenkamera: x, y in ganzen Bildpunkten der Schattenkarte, z in Metern entlang dem Licht
  aim(L, half, x, y, z, t) { L.left = L.bottom = -half; L.right = L.top = half; L.up.set(0, 1, 0); L.position.copy(U.uSunDir.value).multiplyScalar(120); L.lookAt(0, 0, 0); L.updateMatrixWorld(); const m = this.v.copy(L.matrixWorld).setPosition(0, 0, 0); L.position.add(this.f.set(x * t, y * t, z).applyMatrix4(m)); L.updateMatrixWorld(); L.updateProjectionMatrix(); }
  // Schatten. Bäume, Mauern und Häuser stehen still: ihre Tiefen kommen aus einer grösseren gespeicherten Karte (fix), die mit der Kamera um ganze Bildpunkte mitgeschoben wird.
  // Die nächste Karte entsteht nebenher, ein Streckenabschnitt pro Bild. Nur was sich bewegt, wird jedes Bild gezeichnet. Dreht sich die Sonne oder passt die Karte nicht, wird alles direkt gezeichnet
  shade(gl, scene, cam, o) {
    const L = this.light, R = o.close ? 15 : 30, t = 2 * R / this.res, D = U.uSunDir.value, key = `${D.x},${D.y},${D.z},${R}`, F = this.fix, chunks = o.chunks ? [...o.chunks] : [];
    cam.getWorldDirection(this.f); this.f.y = 0; this.f.normalize(); this.p.copy(cam.position).addScaledVector(this.f, R * .72); if (o.tief !== undefined) this.p.y = Math.min(this.p.y, o.tief + 5); /* hohe Kamera: der Schatten gehört dorthin, wo sie hinschaut, auf den Boden */ this.aim(L, R, 0, 0, 0, t); this.p.applyMatrix4(this.v.copy(L.matrixWorld).setPosition(0, 0, 0).transpose());
    const x = Math.round(this.p.x / t), y = Math.round(this.p.y / t), z = this.p.z;
    const mitte = cam.position.clone().addScaledVector(this.f.copy(cam.getWorldDirection(this.f)).setY(0).normalize(), R * .72), nah = (g, r) => { const d = g.userData.mid ??= new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()); return Math.hypot(d.center.x - mitte.x, d.center.z - mitte.z) <= d.radius + r; };
    const vx = x - (F.x ?? x), vy = y - (F.y ?? y); F.x = x; F.y = y; const still = F.key === key; F.key = key; F.ruhig = still ? F.ruhig + 1 : 0; if (!still) { F.da = F.job = null; }
    const ac = gl.autoClear, M = F.rand, cache = F.ruhig > 20 && chunks.length, near = cache ? chunks.filter((g) => nah(g, R * 1.5)) : null; let da = F.da;
    if (da && !(Math.abs(x - da.x) <= M && Math.abs(y - da.y) <= M && Math.abs(z - da.z) < 40 && near?.every((g) => da.set.has(g)))) da = null;
    // Nächste Karte vorbereiten, in Fahrtrichtung vorausgesetzt
    if (cache) {
      const A = F.da; if (!F.job && (!da || Math.max(Math.abs(x - A.x), Math.abs(y - A.y)) > M * .3)) { const vor = (v) => Math.round(Math.max(-1, Math.min(1, v / 14)) * M * .85); F.job = { x: x + vor(vx), y: y + vor(vy), z, set: new Set(), todo: chunks.filter((g) => nah(g, R * 1.5 + M * t * 2)), neu: true, to: F.maps[F.da?.to === F.maps[0] ? 1 : 0] }; }
      const J = F.job; if (J) { gl.autoClear = false; gl.setRenderTarget(J.to); if (J.neu) { gl.clear(); J.neu = false; } this.aim(F.cam, R + M * t, J.x, J.y, J.z, t); const g = J.todo.shift(); if (g?.parent) { const back = casters(g); gl.render(g, F.cam); back(); J.set.add(g); } if (!J.todo.length) { F.da = J; F.job = null; } if (Math.max(Math.abs(x - J.x), Math.abs(y - J.y)) > M && F.job) F.job = null; gl.autoClear = ac; }
    }
    U.uShadow.value = this.leer.depthTexture; const cold = [], weg = (g) => { if (g.visible) { g.visible = false; cold.push(g); } }; for (const g of chunks) if (da || !nah(g, R * 1.5)) weg(g);
    this.aim(L, R, x, y, da ? da.z : z, t); gl.setRenderTarget(this.sun);
    if (da) { gl.autoClear = false; const m = this.mCopy; m.uniforms.t.value = da.to.depthTexture; m.uniforms.o.value.set(x - da.x + M, y - da.y + M); this.q.material = m; gl.render(this.scene, this.ortho); } else gl.autoClear = true;
    const back = casters(scene); gl.render(scene, L); back(); for (const g of cold) g.visible = true; gl.autoClear = ac;
    U.uShadow.value = this.sun.depthTexture; U.uShadowM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(L.projectionMatrix).multiply(L.matrixWorldInverse); U.uShadowK.value.set(1 / this.res, t * 1.6 + .012, .9 / 259, 1); this.treffer = (this.treffer ?? 0) + !!da; this.alle = (this.alle ?? 0) + 1;
  }
  soft(a, b, k) { const s = this.mSoft.uniforms; s.t.value = a.texture; s.d.value.set(k / this.w, 0); this.pass(this.mSoft, b, k); s.t.value = b.texture; s.d.value.set(0, k / this.h); this.pass(this.mSoft, a, k); }
}
export { looks };
