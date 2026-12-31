import * as THREE from 'three';
import { LIGHT, REAL, PICK } from './realglsl.js';
const leer = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); t.needsUpdate = true; return { value: t }; };
export const NATUR = Object.fromEntries(['uBaum', 'uBaumN', 'uBlu', 'uStrA', 'uStrN', 'uGraA', 'uGraN', 'uFelA', 'uFelN', 'uMauA', 'uMauN', 'uPalm', 'uSanA', 'uSanN', 'uFuji', 'uLaub', 'uRinde'].map((k) => [k, leer()]));
// Ein gemeinsames Licht für die ganze Welt: Mond, Scheinwerferkegel, Rücklichtschein, Nebel.
export const U = {
  uCar: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3(0, 0, -1) }, uR: { value: new THREE.Vector3(1, 0, 0) },
  uBox: { value: new THREE.Vector2(.92, 2) }, // eigenes Auto: halbe Breite und Länge für Schatten und Rücklicht
  uCam: { value: new THREE.Vector3() }, uBrake: { value: 0 }, uFire: { value: 0 }, uOn: { value: 1 }, uVorn: { value: 0 }, uSir: { value: new THREE.Vector4() }, uWet: { value: 0 }, uT: { value: 0 }, uBlaze: { value: 0 }, uChar: { value: 0 }, // uBlaze: Feuerschein um das Auto, uChar: verkohlt
  uKlar: { value: 0 }, // klarer Himmel in «Realistic»: 1 am schönen Tag
  uNah: { value: new THREE.Vector2(-2, -1) }, // bis hier und ab hier: 3D-Baum, Bild vom Baum. Negativ: nur Bilder (Pixel)
  uFace: { value: 0 }, // 1 im Fotomodus: Bilder von Bäumen und Schildern drehen sich zur Kamera
  uRetro: { value: 0 }, uGrit: { value: new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1) }, // 2000er-Look: retro.js schaltet um und liefert die Kachel mit den Mustern
  uDay: { value: 0 }, // 0 Nacht, 1 Tag, dazwischen Abend
  // «Realistic» (real.js): HDRI A und B überblendet, Himmelslicht als Kugelfunktionen, Hauptlicht, Schattenkarte. uBeam: Stärke von Scheinwerfer, Rücklicht, Laterne, Leuchtreklame
  uReal: { value: 0 }, uEnvA: { value: null }, uEnvB: { value: null }, uEnvMix: { value: 0 }, uAir: { value: 1 }, uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3() }, uGround: { value: new THREE.Vector3() }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowK: { value: new THREE.Vector4() }, uBeam: { value: new THREE.Vector4(3, .5, 0, 1) }, uDach: { value: new THREE.Vector4() }, uScreen: { value: new THREE.Vector2(1, 1) }, uDeep: { value: null },
  ...NATUR, // echte Bäume und Oberflächen (natur.js)
  uFog: { value: new THREE.Color(0x0c1630) }, uHaze: { value: 1 }, // uHaze: Dichte des Nebels, im Sandsturm höher
};
// Was beim Wechsel des Looks ausgetauscht wird (Bilder, Konturen). Spät erzeugte Teile bekommen gleich den aktuellen Stand
export const skins = []; export const skin = (f) => { skins.push(f); if (skins.on) f(true); };
const common = `
uniform float uRetro; uniform sampler2D uGrit;
uniform vec3 uCar,uF,uR,uCam,uFog; uniform vec2 uBox; uniform vec4 uSir; uniform float uVorn,uBrake,uFire,uOn,uWet,uT,uBlaze,uChar,uHaze,uDay; varying vec3 vP;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float sq(float a){return a*a;}
// Rundumlicht: zwei Strahlen, die sich gegenläufig drehen. uSir: Ort auf dem Dach, w an
float drehlicht(vec3 q){float a=atan(q.x,q.z),t=uT*8.8;return pow(max(0.,cos(a-t)),10.)+pow(max(0.,cos(a+t+1.6)),10.);}
// Ring eines Regentropfens im Feld um q: xy Abstand zur Mitte, z Alter 0..1, w Endradius. Ort, Grösse und Pause sind jedes Mal andere, sonst liegen die Ringe in Reihen
vec4 ring(vec2 q,float k){vec2 i=floor(q);float a=uT*1.4+h1(i+k*17.3)*9.,n=mod(floor(a),97.),R=.14+.26*h1(i+n*1.3+5.);vec2 z=vec2(h1(i+n*1.7+3.1),h1(i.yx+n*2.3+11.7));return vec4(fract(q)-mix(vec2(R),vec2(1.-R),z),h1(i+n*.71+k)<.62?fract(a):1.,R);}
float ringe(vec2 p){float o=0.;p=mat2(.83,.56,-.56,.83)*p;for(int i=0;i<2;i++){vec4 g=ring(p,float(i));o+=smoothstep(.05,.0,abs(length(g.xy)-g.z*g.w))*(1.-g.z)*(1.-g.z);p=mat2(.62,-.78,.78,.62)*p*1.37+3.1;}return o;}
float lamp(vec3 p){vec3 L=p-uCar;float z=dot(L,uF),x=dot(L,uR);float s=1.+max(z,0.)*.27;
 float c=exp(-sq((x-.55-z*.05)/s)*2.2)+exp(-sq((x+.55+z*.05)/s)*2.2);
 return uOn*min(1.25,c)*smoothstep(mix(2.4,1.7,uVorn),mix(8.,3.4,uVorn),z)*exp(-max(z-8.,0.)/24.)*smoothstep(7.,1.5,abs(L.y+z*.055));}
float band(float l){if(uRetro>.5)return l;float s=l*4.,f=fract(s);return (floor(s)+smoothstep(.35,.65,f))/4.;}
vec3 litN(vec3 c,vec3 p,float n){float l=band(clamp(lamp(p)+(n-.5)*.14,0.,1.25))*(1.-.42*uRetro);
 vec3 L=p-uCar;float z=max(2.-uBox.y-dot(L,uF),0.),x=dot(L,uR);
 float r=uOn*smoothstep(1.7,4.4,z)*exp(-max(z-2.,0.)/(2.8+uBrake*1.6))*exp(-x*x/(2.+z*.8))*smoothstep(3.,.0,abs(L.y));
 c+=c*vec3(3.4,3.2,1.9)*l+vec3(.34,.32,.15)*l*l;
 if(uBlaze>.01)c+=(c*2.4+.05)*vec3(1.,.5,.14)*(1.-.68*uRetro)*band(min(1.25,uBlaze*exp(-dot(L,L)/48.)));
 return c+(vec3(.40,.026,.032)+c*vec3(1.5,.1,.1))*band(r)*(.6+uBrake*.7)+vec3(1.,.42,.07)*band(r)*uFire*.8+(uSir.w>.01?(c*vec3(1.35,.08,.07)+vec3(.12,.006,.006))*band(min(.85,drehlicht(p-uSir.xyz)*uSir.w*exp(-length(p.xz-uSir.xz)*.075)))*(1.-.75*uDay):vec3(0.));}
// Am Tag: die dunkel gemalten Farben im Sonnenlicht, Grün wärmer, zu Helles wird weiss
vec3 sunny(vec3 c){if(uRetro>.5)return min(c*vec3(2.2,2.14,2.04),1.)*(1.-.2*uWet);float g=clamp((c.g-max(c.r,c.b)*1.05)/max(c.g,.02)*5.,0.,1.);vec3 x=c*mix(vec3(2.4,2.3,2.15),vec3(2.9,2.65,1.4),g);float m=max(x.r,max(x.g,x.b));x/=max(1.,m);return mix(x,vec3(1.),clamp((m-1.7)*.16,0.,.55))*(1.-.2*uWet);}
// Schatten des eigenen Autos und Schein von Bremslicht und Feuer am Tag
vec3 sunlit(vec3 c,vec3 p){vec3 L=p-uCar;vec2 q=L.xz-vec2(.34,-.24);float z=dot(q,uF.xz),x=dot(q,uR.xz),e=max(abs(x)-uBox.x,abs(z)-uBox.y);c*=1.-.58*smoothstep(.16,-.02,e)*step(L.y,.25)*smoothstep(7.,0.,-L.y);
 float b=max(2.-uBox.y-dot(L,uF),0.);c+=vec3(.5,.03,.03)*uBrake*smoothstep(1.9,2.8,b)*exp(-max(b-2.,0.)/3.)*exp(-dot(L.xz,uR.xz)*dot(L.xz,uR.xz)/3.)*smoothstep(1.,0.,abs(L.y))*.5;
 if(uOn>.01){float l=band(clamp(lamp(p),0.,1.25));c+=(c*vec3(.34,.31,.16)+vec3(.13,.12,.05))*l;c+=vec3(.42,.03,.03)*uOn*smoothstep(1.9,2.8,b)*exp(-max(b-2.,0.)/2.2)*exp(-dot(L.xz,uR.xz)*dot(L.xz,uR.xz)/2.5)*smoothstep(1.,0.,abs(L.y))*.4;} // Licht von Hand eingeschaltet
 if(uBlaze>.01)c+=vec3(1.,.5,.14)*.35*min(1.25,uBlaze*exp(-dot(L,L)/48.));return c*mix(vec3(1.),vec3(1.1,.8,.68),4.*uDay*(1.-uDay));} // am Abend golden
vec3 lit(vec3 c,vec3 p,float n){if(uDay<.002)return litN(c,p,n);vec3 d=sunlit(sunny(c),p);return uDay>.998?d:mix(litN(c,p,n),d,uDay);}
vec3 raw(vec3 c,vec3 p){if(uDay>.998)return sunlit(c*(1.-.16*uWet),p);return mix(litN(c*vec3(.31,.38,.56),p,.5),sunlit(c,p),uDay);} // für hell gemalte Tagesbilder
vec3 fog(vec3 c,vec3 p){float d=distance(p,uCam);return mix(c,mix(uFog,vec3(dot(uFog,vec3(.3,.59,.11))),uRetro*uDay*.6),1.-exp(-pow(d*mix(.0058,.0082,uWet)*uHaze,1.6)));}
`;
const NAH = 'float nah(vec2 p){return 1.-smoothstep(uNah.x,uNah.y,distance(p,uCam.xz));}\n', WECHSEL = 'fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))'; // gleiches Muster für beide, so ergänzen sie sich beim Überblenden
const vs = `attribute vec3 color; attribute vec2 side; uniform float uFace; uniform vec3 uCam; varying vec3 vP,vQ,vC,vN; varying vec2 vU;
#ifdef TWIN
uniform vec2 uNah;varying float vF;${NAH}#endif
void main(){
#ifdef TWIN
vF=nah(position.xz-side);
#endif
vec3 p=position;float l=length(side);if(uFace>.5&&l>.01){vec2 c=p.xz-side,d=c-uCam.xz;float e=max(.01,length(d));d/=e;vec2 r=vec2(-d.y,d.x);p.xz=c+r*l*(dot(r,side)<0.?-1.:1.);if(e<2.4)p.y-=99.;}
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vQ=vP-uCam;vC=color;vN=normalize(mat3(modelMatrix)*normal);vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`; // nicht über w: weit weg vom Start wäre das zu ungenau, Scheiben und Blech flackern
const mat = (frag, o = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...o.uniforms }, vertexShader: (o.twin ? '#define TWIN\n' : '') + (o.vs ?? vs), side: o.side ?? THREE.DoubleSide,
  fragmentShader: `precision highp float;${common} varying vec3 vQ,vC,vN; varying vec2 vU; ${o.head || ''}
#ifdef REAL
${LIGHT}
#endif
void main(){
#ifdef REAL
${o.real ?? REAL.plain('vec3 c=vC;')}
#else
${frag}
#endif
}` }); m.userData.real = true; m.userData.leaf = !!o.cut; m.userData.art = o.art ?? 0; m.userData.twin = !!o.twin; return m; };
// Look umschalten: die Materialien werden mit oder ohne REAL neu übersetzt. Fertige Bilder und Lichter von three.js kommen danach in echte Helligkeit
THREE.ShaderChunk.colorspace_fragment += '\n#ifdef REAL\n#ifndef ARC\ngl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.2))*1.5;\n#endif\n#endif\n';
let on = false; export function realize(o) { o.traverse((q) => { for (const m of Array.isArray(q.material) ? q.material : q.material ? [q.material] : []) { if (!!m.defines?.REAL === on) continue; m.defines ??= {}; if (on) m.defines.REAL = 1; else delete m.defines.REAL; if (m.isShaderMaterial && !m.userData.real) { m.userData.real = true; m.fragmentShader = m.fragmentShader.replace(/}\s*$/, '\n#ifdef REAL\ngl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.2))*1.5;\n#endif\n}'); } m.needsUpdate = true; } }); }
// Was es nur in «Realistic» gibt: hohes Gras am Strassenrand
const nur = [], ohne = []; export const gemalt = (m) => { m.visible = !on; ohne.push(m); return m; }; // gemalt: nur in den anderen Looks
export const echtNur = (m) => { m.visible = on; nur.push(m); return m; };
export const wildMat = () => echtNur(spriteMat(new THREE.Texture(), null, 3));
// Palmen am Strand: Wedel mit durchscheinendem Licht, unten im Bild die Rinde
export const palmMat = () => echtNur(mat('discard;', { cut: true, uniforms: { tMap: NATUR.uPalm }, head: 'uniform sampler2D tMap;', real: `vec4 t=texture2D(tMap,vU,-.5);float D=dist();bool holz=vU.y<.2185;if(!holz&&t.a<mix(.42,.22,smoothstep(12.,90.,D)))discard;start();vec3 c=t.rgb*vC;if(holz){float l=dot(t.rgb,vec3(.333));gR=.92;c*=1.12;bump(l*.018,smoothstep(22.,3.,D));}else{gR=.46;gT=.62;gA=.62+.38*smoothstep(.0,.5,vU.x);c*=vec3(1.10,1.02,.82);}gl_FragColor=vec4(haze(pbr(lin(min(c,vec3(.9))),vP),vP),1.);` }));
// Wolkenmeer im Geheimlevel, nur «Realistic»: der Blick läuft in 20 Schritten durch eine 24 m dicke Schicht aus aufgetürmten Wolken (uW), der Mond beleuchtet sie von oben, die Stadt schimmert von unten durch
export const meerMat = (tex) => { const m = mat('discard;', { side: THREE.BackSide, uniforms: { uW: { value: tex }, uB: { value: 0 } }, head: 'uniform sampler2D uW;uniform float uB;uniform mat4 projectionMatrix;uniform highp sampler2D uDeep;uniform vec2 uScreen;', real: `
 vec3 d=normalize(vP-uCam);float lo=uB-7.,y=uCam.y-lo,ta=-y/d.y,tb=(24.-y)/d.y,t0=max(0.,min(ta,tb)),t1=max(ta,tb);if(t1<=0.||t0>640.)discard;float deep=texture2D(uDeep,gl_FragCoord.xy*uScreen).g;if(deep<1.)deep=1e4;t1=min(min(t1,t0+46.+t0*.55),deep);if(t1<=t0)discard;
 float st=(t1-t0)/20.,j=h1(gl_FragCoord.xy+fract(uT)*61.),a=0.,hit=t1;vec3 c=vec3(0.);bool in_=y>0.&&y<24.;vec3 A=amb(vec3(0.,1.,0.));vec2 wind=vec2(uT*.9,uT*.35);
 for(int i=0;i<20;i++){float t=t0+(float(i)+j)*st;vec3 p=uCam+d*t;float h=p.y-lo;vec2 q=p.xz+wind;vec4 n=textureLod(uW,q*.0047,0.),e=textureLod(uW,q*.021+.3,0.);float H=4.+20.*n.r*(.72+.4*e.g),un=5.*e.r,de=smoothstep(0.,4.5,H-h+(e.g-.5)*2.5)*smoothstep(un-2.,un+3.,h);if(in_)de*=smoothstep(4.,34.,t);if(de<.01)continue;
  float H2=4.+20.*textureLod(uW,(q+uSunDir.xz*13.)*.0047,1.).r*(.72+.4*e.g),li=smoothstep(-6.,7.,h+4.-H2+(h-H)*.5),k=h/24.,x=1.-exp(-de*st*.16);
  vec3 o=A*(.30+.95*k*k+.25*e.g)*1.1+uSunCol*.3183*li*(1.1+2.6*k)*1.9+vec3(1.,.52,.22)*.075*smoothstep(.45,.75,n.g)*exp(-k*5.)+vec3(.45,.75,1.)*.30*uOn*exp(-distance(p,uCar)*.13);
  c+=haze(o*vec3(.50,.54,.64),p)*x*(1.-a);if(a<.06)hit=t;a+=x*(1.-a);if(a>.985)break;}
 a*=smoothstep(640.,420.,t0);if(a<.01)discard;float vz=(viewMatrix*vec4(d,0.)).z*hit;gl_FragDepth=clamp(.5*(projectionMatrix[2][2]*vz+projectionMatrix[3][2])/-vz+.5,0.,1.);gl_FragColor=vec4(c/max(a,.01),a);` }); m.transparent = true; m.depthWrite = false; m.visible = on; nur.push(m); return m; };
export function looks(real, scene) { if (on !== real) { on = real; U.uReal.value = +real; for (const m of nur) m.visible = real; for (const m of ohne) m.visible = !real; } realize(scene); }

// uv.x = quer, uv.y = Strecke in Metern
export const roadMat = () => mat(`
 float d=vU.x,s=vU.y; float n=vn(vec2(d*7.,s*.16)),m=vn(vec2(d*19.,s*.5));
 vec3 c=mix(mix(vec3(.115,.135,.195),vec3(.17,.19,.25),vn(vec2(d*.8,s*.05))),mix(vec3(.17,.185,.225),vec3(.205,.22,.262),vn(vec2(d*.8,s*.05))),uDay);
 c*=mix(1.,.55,smoothstep(.70,.78,n)); c*=mix(1.,.74,smoothstep(.76,.8,m)); c+=.035*smoothstep(.72,.8,vn(vec2(d*11.+40.,s*.2)));
 float wr=.75+.25*step(.3,vn(vec2(d*30.,s*1.3)));
 if(uRetro>.5){vec4 g=texture2D(uGrit,vec2(d,s)*.42),g2=texture2D(uGrit,vec2(d*.13+.3,s*.045)),g3=texture2D(uGrit,vec2(d,s)*.11); // Asphalt mit Körnung, Flecken, dunklen Fahrspuren und Rissen
  c=mix(vec3(.150,.162,.195),vec3(.278,.285,.294),uDay)*(.58+.84*g.r)*(.76+.48*g2.a); c*=1.-.20*exp(-sq((abs(abs(d)-2.7)-.82)/.34)); c*=1.-.32*smoothstep(.86,.97,g3.b)*smoothstep(.45,.7,g2.a); c*=1.-.25*smoothstep(4.9,6.2,abs(d)+g3.a*.8); n=.5; wr=.62+.5*g.r-.35*smoothstep(.55,.8,g3.a);}
 float w=.012*distance(vP,uCam)*.12+.01, wear=wr;
 float y=smoothstep(.13+w,.13,abs(d)); c=mix(c,vec3(.66,.42,.12)*wear,y);
 float e=smoothstep(.1+w,.1,abs(abs(d)-5.3)); c=mix(c,vec3(.72,.75,.8)*wear,e);
 vec3 nass=vec3(0.); if(uWet>.01){ // nass: dunkler Asphalt, darauf der Himmel als weicher Glanz, der gegen den Horizont zunimmt, in Senken etwas stärker. Er kommt nach dem Licht dazu
  vec3 V=uCam-vP;float D=length(V),fr=1.-V.y/D;fr*=fr;fr*=fr;float pu=smoothstep(.36,.78,vn(vec2(d*.42+9.,s*.10))*.7+vn(vec2(d*1.5,s*.5+4.))*.3),la=lamp(vP),kn=vn(vec2(d*9.,s*2.2));
  nass=mix(uFog*1.15+vec3(.012,.018,.035),vec3(.46,.50,.54),uDay)*(.15+.95*fr)*(.40+.60*pu)*(.86+.28*kn); // Himmel
  nass+=vec3(.62,.56,.38)*la*(.05+.13*pu)*(.55+.9*kn); // eigenes Licht glitzert fein
  vec3 Q=vP-uCar;float hz=2.-uBox.y-dot(Q,uF),hx=(abs(dot(Q,uR))-.58)/(.17+max(hz-2.,0.)*.05); nass+=vec3(.95,.07,.05)*max(uOn*.38,uBrake*.72)*exp(-hx*hx)*smoothstep(1.3,2.,hz)*exp(-max(hz-2.,0.)/2.6)*(.30+.35*pu+.55*kn); // Rücklichter spiegeln sich als Streifen
  nass+=mix(.20,.26,uDay)*ringe(vec2(d,s)*1.9)*smoothstep(24.,7.,D)*(.35+.65*pu);
  nass*=uWet;c*=1.-uWet*mix(.40,.34,uDay)*(.8+.35*pu);}
 float L=vC.b-1.; if(L>.5){ // Stadt: Zebrastreifen, Zielfeld, Laternenlicht
  if(vC.g>2.5)c=mix(c,vec3(.74,.76,.8)*wear,step(.5,fract(d*.8))*step(abs(d),5.2));
  else if(vC.g>1.5)c=mix(vec3(.03,.035,.05),vec3(.95,.94,.9),mod(floor(d)+floor(s),2.));
  float q=mod(s,20.)-10.; c+=(1.-uDay)*(c*2.+.03)*vec3(1.,.82,.5)*band(exp(-q*q/34.-sq(abs(d)-4.6)/9.));}
 if(uDay>.01){float t=smoothstep(.5,.56,vn(vec2(d*.42+3.,s*.13)))*smoothstep(1.5,5.,abs(d)-vn(vec2(s*.06,4.))*2.);c*=1.-.26*t*uDay*(1.-uWet);} // Schatten der Bäume
 if(vC.r>1.5){ // Kirschblüten auf der Strasse, am Rand dichter
  float D=distance(vP,uCam),dn=mix(.08,.75,smoothstep(2.,5.9,abs(d)))*(.35+.9*vn(vec2(d*.7,s*.22))); vec2 g=vec2(d,s)*4.6,id=floor(g),f=fract(g)-.5-(vec2(h1(id+7.),h1(id+3.))-.5)*.5; float a=h1(id)*6.3;
  f=vec2(f.x*cos(a)-f.y*sin(a),f.x*sin(a)+f.y*cos(a)); float k=step(h1(id+1.),dn)*smoothstep(.3,.22,length(f*vec2(1.,1.7))); c=mix(c,vec3(.8,.5,.64)*(.75+.4*h1(id+5.)),mix(k,dn*.32,smoothstep(14.,40.,D)));}
 if(vC.r<.99){ // Ödland: Risse, vom Rand her verwehter Sand
  float k=1.-vC.r,cr=abs(vn(vec2(d*1.1,s*.35))*2.-1.),sm=smoothstep(.34,.72,vn(vec2(d*.32+s*.05,s*.11))*.62+smoothstep(1.5,5.8,abs(d))*.62),rp=.86+.14*step(.5,fract(s*1.3+vn(vec2(d,s)*.7)*2.));
  c=mix(c,c*vec3(1.35,1.05,.82),k); c*=1.-.6*k*smoothstep(.07,.03,cr); c=mix(c,vec3(.36,.215,.115)*rp,sm*k*.94);}
 gl_FragColor=vec4(fog(lit(c,vP,n)+nass,vP),1.);`, { real: REAL.road });
// Wüstensand mit Windrippen; Sonnenseite und Schatten nach der Neigung
export const sandMat = () => mat(`
 vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; if(N.y<0.)N=-N; float m=vn(vP.xz*.09),D=distance(vP,uCam),w=vn(vP.xz*.3)*5.,rp=step(.55,fract(dot(vP.xz,vec2(.42,.9))*.55+w*.22)),n=vn(vP.xz*2.3);
 vec3 c=mix(vec3(.33,.185,.1),vec3(.43,.255,.135),m)*vC; c*=mix(1.,.84,rp*smoothstep(70.,20.,D)); c*=mix(.74,1.12,step(.86,dot(N,normalize(vec3(-.3,.93,.2))))); c*=1.-.3*step(.83,n)*smoothstep(40.,10.,D);
 gl_FragColor=vec4(fog(lit(c,vP,n)*.72+c*.34,vP),1.);`, { real: REAL.plain('if(gN.y<0.)gN=-gN;vec3 c=mix(vec3(.62,.42,.26),vec3(.74,.54,.34),vn(vP.xz*.09))*vC*(.72+.35*g.r+.2*g2.a);gR=.95;float rp=sin(dot(vP.xz,vec2(.42,.9))*9.+vn(vP.xz*.3)*8.);bump(rp*.010+g.r*.006+f.r*.002,smoothstep(34.,4.,D));') });
// Reisfeld: Wasser spiegelt Himmel und Mond, dazwischen Dämme; uv = quer, Strecke in Metern
export const riceMat = () => mat(`
 float a=abs(vU.x)-7.4,s=vU.y; vec3 V=vP-uCam; float D=length(V),fr=pow(1.-abs(V.y)/D,2.5),n=vn(vec2(vU.x*1.3,s*1.3+uT*.5)),m=vn(vec2(vU.x*.35+uT*.12,s*.35));
 vec3 c=mix(vec3(.03,.07,.16),vec3(.27,.42,.74),fr*(.72+.28*step(.45,m))); c+=vec3(.10,.14,.2)*step(.74,n)*smoothstep(50.,10.,D);
 float q=max(dot(normalize(V.xz),vec2(.441,-.897)),0.); c+=vec3(.95,.92,.72)*exp(-(1.-q)*2600.)*step(.42,vn(vec2(vU.x*2.,s*2.+uT)))*.9;
 float row=abs(fract(a/1.15)-.5),col=abs(fract(s*2.5)-.5),g=smoothstep(.24,.12,row)*smoothstep(.42,.2,col); c=mix(c,vec3(.17,.27,.10),mix(g,.3,smoothstep(14.,34.,D))*(h1(floor(vec2((a-5.4)/12.,(s+15.)/30.)))<.5?.18:.95)*step(5.4,a));
 vec2 st=floor(vec2(vU.x,s)*1.4); c+=vec3(.8,.85,1.)*step(.988,h1(st))*step(.35,sin(uT*2.+h1(st+4.)*40.))*smoothstep(.3,.1,length(fract(vec2(vU.x,s)*1.4)-.5))*smoothstep(45.,20.,D);
 float w=.02+D*.004,dk=min(abs(mod(s+15.,30.)-15.),abs(mod(a+.6,12.)-.6)); dk=smoothstep(.55+w,.5,dk); c=mix(c,mix(vec3(.035,.075,.05),vec3(.08,.14,.08),n),dk);
 vec3 o=lit(c,vP,n);
 if(uDay>.002){vec3 w=mix(vec3(.24,.52,.60),vec3(.72,.92,1.),fr*(.75+.25*step(.45,m)))+vec3(.22)*step(.74,n)*smoothstep(50.,10.,D)+vec3(1.,.97,.8)*exp(-(1.-q)*500.)*step(.42,vn(vec2(vU.x*2.,s*2.+uT)))*.7;
  w=mix(w,mix(vec3(.36,.66,.16),vec3(.62,.86,.28),n),mix(g,.45,smoothstep(14.,34.,D))*(h1(floor(vec2((a-5.4)/12.,(s+15.)/30.)))<.5?.35:.95)*step(5.4,a)); w=mix(w,mix(vec3(.34,.50,.16),vec3(.55,.68,.24),n),dk); o=mix(o,w*(1.-.18*uWet),uDay);}
 if(uRetro>.5){float y=dot(o,vec3(.3,.59,.11));o=mix(vec3(y),o,.52)*mix(vec3(1.),vec3(.86,.84,.70),uDay)*(.72+.5*texture2D(uGrit,vP.xz*.12).a);}
 gl_FragColor=vec4(fog(o,vP),1.);`, { real: REAL.water.replace('WAVE', '.35') + `float a=abs(vU.x)-7.4,s=vU.y;vec4 g=texture2D(uGrit,vP.xz*.4),f=texture2D(uGrit,vP.xz*1.7);float row=abs(fract(a/1.15)-.5),col=abs(fract(s*2.5)-.5),k=smoothstep(.24,.12,row)*smoothstep(.42,.2,col),far=smoothstep(14.,38.,D),pl=mix(k,.80,far)*(h1(floor(vec2((a-5.4)/12.,(s+15.)/30.)))<.5?.35:.95)*step(5.4,a),dk=min(abs(mod(s+15.,30.)-15.),abs(mod(a+.6,12.)-.6));dk=smoothstep(.57+D*.004,.5,dk);
  vec3 c=mix(vec3(.10,.10,.075),mix(vec3(.22,.36,.08),vec3(.38,.52,.15),f.r),pl);c=mix(c,vec3(.34,.40,.18)*(.6+.7*g.r),dk);float land=max(pl,dk);if(land>.3){gN=normalize(mix(gN,vec3((f.r-.5)*.8,1.,(g.r-.5)*.8),land));}gR=mix(gR,.85,land);gT=.6*pl;gl_FragColor=vec4(haze(pbr(lin(c),vP),vP),mix(.05,1.,max(land,smoothstep(60.,95.,D))));` });
// Bambuszaun: senkrechte Rohre, drei Querstangen; uv = Höhe, Strecke
export const fenceMat = () => mat(`
 float h=vU.x,s=vU.y,D=distance(vP,uCam),k=floor(s*8.),q=fract(s*8.)-.5,f=smoothstep(34.,9.,D); vec3 c=mix(vec3(.30,.34,.15),vec3(.44,.40,.21),h1(vec2(k,3.)));
 c*=mix(.62,.25+.85*sqrt(max(0.,1.-4.*q*q)),f); float o=fract(h*1.3+h1(vec2(k,9.))); c*=1.-.5*f*smoothstep(.05,.02,abs(o-.5));
 float b=min(min(abs(h-.28),abs(h-.82)),abs(h-1.3)); c=mix(c,vec3(.03,.035,.03),smoothstep(.085,.075,b)); c=mix(c,vec3(.55,.50,.27)*(.8+.3*step(.0,q)),smoothstep(.058,.05,b));
 c*=mix(.3,1.,smoothstep(.0,.03,1.5-h)); if(uRetro>.5){vec4 g=texture2D(uGrit,vec2(s*.5,h*.12));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.7)*(.42+.5*g.r+.3*g.a);} gl_FragColor=vec4(fog(lit(c,vP,.5),vP),1.);`, { real: `start();float h=vU.x,s=vU.y,D=dist(),k=floor(s*8.),q=fract(s*8.)-.5,f=smoothstep(34.,9.,D);vec4 g=texture2D(uGrit,vec2(s*.5,h*.12));vec3 c=mix(vec3(.52,.48,.31),vec3(.68,.60,.42),h1(vec2(k,3.)))*(.55+.4*g.r+.3*g.a);float o=fract(h*1.3+h1(vec2(k,9.)));c*=1.-.32*f*smoothstep(.016,.006,abs(o-.5));c*=1.+.16*f*smoothstep(.03,.0,abs(o-.53));float qs=min(abs(h-.28),abs(h-1.25));c=mix(c,vec3(.40,.35,.24)*(.7+.5*g.r),smoothstep(.040,.034,qs)*.9);c*=1.-.35*f*smoothstep(.07,.04,qs)*step(.036,qs);vec3 X=normalize(cross(vec3(0.,1.,0.),gN));gN=normalize(gN+X*q*1.7*f);gA=mix(1.,smoothstep(.5,.30,abs(q)),f*.7);gR=.45+.2*g.a;gT=.15;gl_FragColor=vec4(haze(pbr(lin(c),vP),vP),1.);` });
// Häuser: helle Farben im Bild leuchten selbst, dunkle bekommen Licht von der Strasse
// pale: 0 Vorstadt, 1 Stadt, 2 Fassaden aus Fotos (houses.js)
// Licht unter dem Dach der Tankstelle (li): Ecken mit Blau 0 sind Boden (Rot hell, Grün Licht), ab 1.9 beleuchtete Teile mit vierfacher Farbe
export const cityMat = (map, pale = 0) => mat(`
 vec3 vc=vC;float li=0.;if(uPale>1.5){if(vC.b<.01){li=vC.g;vc=vec3(vC.r);}else if(vC.g>1.9){li=1.;vc=vC*.25;}}
 vec4 t=texture2D(tMap,vU,uRetro*1.1); if(uRetro>.5){vec4 g=texture2D(uGrit,(abs(vN.y)>.7?vP.xz:vec2(vP.x+vP.z,vP.y))*.16),g2=texture2D(uGrit,vec2(vP.x-vP.z,vP.y*.4)*.05);t.rgb=min(vec3(1.),t.rgb*(.74+.3*g.r+.22*g2.a)+.012);} float l=max(t.r,max(t.g,t.b)); vec3 c=t.rgb*vc,o=lit(c,vP,.5),e=mix(fog(o,vP),mix(o,fog(c,vP),.45),smoothstep(.62,.8,l));e+=c*li*vec3(.52,.47,.38)*(1.-uDay);
 if(uDay>.002){float w=step(.93,t.r)*step(.74,t.g)*step(.16,t.g-t.b)*step(.42,t.b),y=step(.5,fract((vP.x+vP.z)*.22+vP.y*.3)); // am Tag spiegeln die Fenster den Himmel
  vec3 d=mix(mix(sunny(c),min(vec3(1.),sunny(c)*1.25+vec3(.17,.165,.15)*smoothstep(.03,.12,l)),uPale),min(c,1.),smoothstep(.62,.8,l)); // die dunkle Stadt wird am Tag heller
  if(uPale>1.5){d=min(c*mix(vec3(1.62,1.58,1.50),vec3(.86,.83,.78),smoothstep(.60,.78,l)),1.);float k=LAMP;d=mix(d,mix(vec3(.22,.30,.36),vec3(.52,.64,.70),y*.6+.4*t.b)*(l*1.2-.2),k*.92);} // echte Fassadenfotos: im Bild auf .66 gedämpft
  d=mix(d,mix(vec3(.38,.64,.80),vec3(.72,.90,.98),y),w*(uPale>1.5?.0:1.)); e=mix(e,fog(d,vP),uDay);}
 gl_FragColor=vec4(e,1.);`, { real: REAL.city, uniforms: { tMap: { value: map }, uPale: { value: pale } }, head: 'uniform sampler2D tMap;uniform float uPale;\n#define LAMP smoothstep(.98,.78,t.a)\n' });
export const wallMat = () => mat(`
 float s=vU.y,h=vU.x; float n=vn(vec2(s*.5,h*7.)); vec3 c=mix(vec3(.17,.19,.23),vec3(.27,.29,.33),smoothstep(.2,2.6,h));
 c*=mix(1.,.6,smoothstep(.66,.74,n)); c*=mix(1.,.72,smoothstep(.6,.7,vn(vec2(s*3.,h*.6)))*step(1.2,h));
 float j=abs(fract(s/8.)-.5)*8.; c*=mix(.35,1.,smoothstep(.03,.08,abs(j-4.))); c*=mix(.3,1.,smoothstep(.02,.07,abs(h-2.45)));
 if(uRetro>.5){vec4 g=texture2D(uGrit,vec2(s,h)*.21),g2=texture2D(uGrit,vec2(s,h)*.05+.4); c=mix(vec3(.20,.21,.25),vec3(.235,.23,.215),uDay)*(.22+1.25*g.g); c=mix(c,vec3(.085,.105,.05)*(.5+g.r),.65*smoothstep(.52,.8,g2.a+h*.06-.05)); c*=mix(.45,1.,smoothstep(.0,.35,2.62-h)); if(h>2.601)c=vec3(.24)*(.55+.8*texture2D(uGrit,vP.xz*.4).r); n=.5;}
 gl_FragColor=vec4(fog(lit(c,vP,n),vP),1.);`, { real: REAL.wall });
export const solidMat = () => mat(`
 vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; float l=dot(N,normalize(vec3(-.45,.8,.3)));
 float b=.5+.28*step(-.05,l)+.27*step(.5,l); float n=vn(vP.xz*2.+vP.y*3.);
 if(uRetro>.5){vec4 g=texture2D(uGrit,(abs(N.y)>.7?vP.xz:vec2(vP.x+vP.z,vP.y))*.32);b=(.50+.46*max(l,0.)+.10*N.y)*(.78+.26*g.r+.2*g.a);n=.5;}
 vec3 k=vC; if(uRetro>.5&&abs(k.g-.025)<.003&&abs(k.b-.05)<.004)k=vec3(.33,.37,.45); // Tuscherand der Leitplanke wird Blech
 gl_FragColor=vec4(fog(lit(k*b,vP,n),vP),1.);`, { real: REAL.solid });
export const groundMat = () => mat(`
 float n=vn(vP.xz*1.7),m=vn(vP.xz*.4); vec3 c=mix(vec3(.02,.05,.055),vec3(.05,.105,.085),m)*vC; c*=mix(1.,.4,step(.6,n));
 if(uRetro>.5){vec3 N=normalize(vN);if(N.y<0.)N=-N;vec4 g=texture2D(uGrit,vP.xz*.36),g2=texture2D(uGrit,vP.xz*.055),r=texture2D(uGrit,vec2(vP.x+vP.z,vP.y*1.5)*.085),q=texture2D(uGrit,vec2(vP.x-vP.z,vP.y*1.3)*.31+.2); // Wiese, an steilen Stellen Fels
  vec3 e=mix(vec3(.21,.245,.085),vec3(.34,.315,.15),smoothstep(.3,.75,g2.a+(g.a-.5)*.5))*(.42+.62*g.r+.5*g.b), f=mix(vec3(.30,.295,.28),vec3(.42,.40,.36),g2.a)*(.22+1.05*r.b+.45*q.b); f=mix(f,vec3(.17,.20,.08),.7*smoothstep(.55,.75,g2.a+N.y*.25)); e=mix(f,e,smoothstep(.66,.84,N.y+(g.a-.5)*.25));
  vec3 a=lit(e*vec3(.24,.30,.42)*vC,vP,.5); gl_FragColor=vec4(fog(uDay<.002?a:mix(a,sunlit(e*mix(vec3(1.),vC,vC.r<.5?.8:.25)*1.45*(1.-.18*uWet),vP),uDay),vP),1.);return;}
 vec3 o=lit(c,vP,n); if(uDay>.002){vec3 g=mix(vec3(.30,.56,.15),vec3(.54,.78,.24),m)*(vC.r<.5?.5:1.);o=mix(o,sunlit(g*mix(1.,.84,step(.6,n))*(1.-.18*uWet),vP),uDay);}
 gl_FragColor=vec4(fog(o,vP),1.);`, { real: REAL.ground });
// Blätterdach der fernen Hänge von Akina: runde Kronen von etwa 7 m, jede etwas anders grün, dazwischen dunkel
const KRONE = `vec2 kg=vP.xz/5.2+vec2(vn(vP.xz*.55),vn(vP.xz*.55+9.))*.55+vec2(vn(vP.xz*1.7+3.),vn(vP.xz*1.7+21.))*.22,ki=floor(kg),kf=fract(kg),ko=vec2(0.);float kb=9.,kd=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=vec2(float(x),float(y)),p=n+.5+(vec2(h1(ki+n),h1(ki+n+57.))-.5)*.85-kf;float q=dot(p,p)*(.75+.5*h1(ki+n+31.));if(q<kb){kb=q;ko=-p;kd=h1(ki+n+9.);}}
 float kn=smoothstep(420.,60.,distance(vP,uCam)),kk=mix(.62,(1.-smoothstep(.02,.75,kb))*(.72+.5*vn(vP.xz*2.3)),kn);`;
export const kronenMat = () => mat(`${KRONE}
 vec3 N=normalize(vN+vec3(ko.x,0.,ko.y)*1.2*kn);float s=.5+.5*dot(N,normalize(vec3(-.5,.75,.3)));vec3 g=mix(vec3(.17,.33,.10),vec3(.36,.52,.17),kd*.7+.3*vn(vP.xz*.02))*(.42+.70*kk)*(.55+.6*s); if(uRetro>.5){vec4 q=texture2D(uGrit,vP.xz*.31);g=mix(vec3(dot(g,vec3(.33))),g,.72)*(.62+.45*q.r+.3*q.b);}
 vec3 o=lit(g*vec3(.12,.21,.27),vP,.5);if(uDay>.002)o=mix(o,sunlit(g*(1.-.18*uWet),vP),uDay); gl_FragColor=vec4(fog(o,vP),1.);`, { real: `start();if(gN.y<0.)gN=-gN;${KRONE}vec4 q=texture2D(uGrit,vP.xz*.31),q2=texture2D(uGrit,vP.xz*.93);gN=normalize(gN+vec3(ko.x+(q.r-.5)*.8*kn,.15,ko.y+(q.b-.5)*.8*kn)*1.25*mix(.35,1.,kn));vec3 c=mix(vec3(.135,.20,.065),vec3(.27,.34,.12),kd*.65+.35*vn(vP.xz*.02))*(.70+.35*q.r+.25*q2.r);gA=mix(.30,1.,kk);c*=mix(.55,1.05,kk);gR=.8;gT=.30;if(uWet>.01)c*=1.-.25*uWet;gl_FragColor=vec4(haze(pbr(lin(c),vP),vP),1.);` });
// soft: zweites Bild für den 2000er-Look, wird erst beim ersten Einschalten gemalt
const pair = (m, map, soft) => { if (soft) skin((on) => { m.uniforms.tMap.value = on ? (m.soft ??= soft()) : map; }); return m; };
// art: 1 Wald (Baum, Baum, Busch, Pfeile), 2 Blüten und Gräser. In «Realistic» stehen dort echte Bäume (PICK in realglsl.js)
// twin: das Bild eines Baums, der nah als 3D-Baum dasteht (baum3d.js). Im 2000er-Look ist es dann auch das Foto statt des gemalten Baums
export const spriteMat = (map, soft, art = 0, twin = false) => pair(mat(`${twin ? `if(${WECHSEL}<vF)discard;vec4 t;if(uRetro>.5){vec3 nr;float echt;t=pick(vU,vC,nr,echt);}else{vec2 w=vU;if(w.y>1.5)w.y-=2.*floor(w.y*.5);t=texture2D(tMap,w);}` : 'vec4 t=texture2D(tMap,vU);'}
 if(t.a<.42)discard; vec3 c=t.rgb*vC; if(uRetro<.5)c*=mix(vec3(1.),vec3(1.5,1.4,.85),uDay*step(t.r,t.g)*step(t.b*.9,t.g)*(1.-smoothstep(.28,.6,t.g)));${twin ? ` if(uRetro>.5){gl_FragColor=vec4(fog(uDay>.002?mix(lit(c*vec3(.34,.42,.55),vP,.5),sunlit(c*1.12*(1.-.18*uWet),vP),uDay):lit(c*vec3(.34,.42,.55),vP,.5),vP),1.);return;}` : ''} gl_FragColor=vec4(fog(lit(c,vP,.5),vP),1.);`, // am Tag ist das Laub frischer

 { real: (twin ? `if(${WECHSEL}<vF)discard;` : '') + REAL.sprite, cut: true, twin, art, uniforms: { tMap: { value: map } }, head: 'uniform sampler2D tMap;\n#define ART ' + art + (twin ? '\nvarying float vF;\n' + PICK : '\n#ifdef REAL\n' + PICK + '\n#endif\n') }), map, soft);
// 3D-Baum: iP Ort und Höhe, iQ Drehung, Breite, Helligkeit (negativ: Kirschblüte). k: Verdeckung, Art des Laubs in Achteln (0 Holz), Rang. Weiter weg fallen Büschel mit hohem Rang weg
const baumVs = `attribute vec3 k;attribute vec4 iP,iQ;uniform vec3 uCam;uniform vec2 uNah;uniform float uT;varying vec3 vP,vQ,vC,vN,vO;varying vec2 vU;varying vec3 vK;varying float vF;
${NAH}void main(){float d=distance(iP.xyz,uCam),art=floor(k.y*8.+.5);vF=nah(iP.xz);if(vF<=0.||(art>.5&&k.z>mix(1.,.5,smoothstep(24.,48.,d)))){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(art>.5&&iQ.w<0.)art=4.;vK=vec3(k.x,art,k.z);vO=position*iP.w;vec3 p=position*vec3(iQ.z,1.,iQ.z)*iP.w;p.xz=mat2(iQ.x,iQ.y,-iQ.y,iQ.x)*p.xz;if(art>.5)p.xz+=vec2(sin(uT*1.1+iP.x+position.y*7.),cos(uT*.9+iP.z+position.x*9.))*.004*iP.w*position.y;
 vN=normal;vN.xz=mat2(iQ.x,iQ.y,-iQ.y,iQ.x)*normal.xz;vP=iP.xyz+p;vQ=vP-uCam;vC=vec3(abs(iQ.w));vU=uv;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(vP-cameraPosition),1.);}`;
const baumKopf = `uniform sampler2D uLaub,uRinde;varying vec3 vO,vK;varying float vF;
vec4 baum(float b){if(vK.y<.5){vec3 n=abs(vN);vec3 c=mix(texture2D(uRinde,vO.xy*.45).rgb,texture2D(uRinde,vO.zy*.45).rgb,step(n.z,n.x));return vec4(c,1.);}float a=floor(vK.y+.5)-1.;vec2 z=vec2(mod(a,2.),a<1.5?1.:0.);return texture2D(uLaub,(clamp(vU,.004,.996)+z)*.5,b);}
`;
export const baumMat = () => { const m = mat(`if(${WECHSEL}>=vF)discard;vec4 t=baum(-.5);if(t.a<.40)discard;vec3 N=normalize(vN+vec3(1e-3,2e-3,0.));bool holz=vK.y<.5;vec3 c=t.rgb*vC*(holz?vec3(.80,.76,.72):vK.y>3.5?vec3(1.18,.84,.98):vec3(1.12,1.10,.95));float s=.5+.5*dot(N,normalize(vec3(-.5,.75,.3)));
 vec3 n=lit(c*vec3(.34,.42,.55)*mix(.45,1.1,vK.x),vP,.5);if(uDay>.002)n=mix(n,sunlit(c*mix(.42,1.,vK.x)*(.52+.92*s*s)*(1.-.18*uWet),vP),uDay);gl_FragColor=vec4(fog(n,vP),1.);`, { vs: baumVs, cut: true, uniforms: { uLaub: NATUR.uLaub, uRinde: NATUR.uRinde }, head: baumKopf,
 real: `if(${WECHSEL}>=vF)discard;vec4 t=baum(-.6);if(t.a<.40)discard;gN=normalize(vN+vec3(1e-3,2e-3,0.));gE=vec3(0.);bool holz=vK.y<.5;vec3 V=normalize(uCam-vP),c=t.rgb*vC;if(holz){c*=vec3(.74,.70,.66);if(!gl_FrontFacing)gN=-gN;}else c*=vK.y>3.5?vec3(.92,.80,.86):vec3(.98,1.04,.80);if(uWet>.01)c*=1.-.25*uWet;
 vec3 d=lin(c),sun=uSunCol*.3183;float ao=mix(.30,1.,vK.x),nl=dot(gN,uSunDir),sh=shadow(vP,gN),tr=holz?0.:.42,w=holz?.05:.38;vec3 o=d*(amb(gN)*ao+sun*max(0.,(nl+w)/(1.+w))*sh*mix(.45,1.,vK.x));
 if(!holz)o+=d*vec3(1.2,1.15,.62)*tr*ao*(sun*sh*(pow(max(dot(-V,uSunDir),0.),4.)*1.5+.30*max(-nl,0.))+amb(-gN)*.3);
 if(uOn>.01){vec3 L,h=head(vP,L);float q=max(dot(gN,L),0.);q=mix(q,(q+.35)/1.35,tr);o+=d*h*(.14+.86*sqrt(q))*mix(.5,1.,vK.x);}
 if(uBlaze>.01){vec3 q=vP-uCar;o+=d*vec3(1.,.42,.10)*3.*uBlaze*.6*exp(-dot(q,q)/30.);}gl_FragColor=vec4(haze(o,vP),1.);` });
 m.userData.schatten = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uCam: U.uCam, uNah: U.uNah, uT: { value: 0 }, uLaub: NATUR.uLaub, uRinde: NATUR.uRinde }, vertexShader: baumVs.replace('mix(1.,.5,smoothstep(24.,48.,d))', '.5'), fragmentShader: `precision highp float;varying vec3 vN,vP,vC;varying vec2 vU;${baumKopf}void main(){if(baum(0.).a<.4)discard;gl_FragColor=vec4(1.);}` }); return m; };
// Weites Land unter dem Horizont am Tag: Felder, Hecken und Wäldchen, verschwindet im Dunst. Nachts unsichtbar, dort liegen die Lichter der Stadt
export const landMat = () => Object.assign(mat(`
 vec2 q=vP.xz*mat2(.94,-.34,.34,.94),g=q/vec2(34.,22.); g.x+=h1(vec2(floor(g.y),3.))*.8; vec2 i=floor(g),f=fract(g); float D=distance(vP,uCam),h=h1(i),w=vn(q*.021+7.),e=min(min(f.x,1.-f.x)*34.,min(f.y,1.-f.y)*22.);
 vec3 c=h<.3?vec3(.50,.76,.26):h<.55?vec3(.40,.66,.22):h<.75?vec3(.62,.80,.30):h<.9?vec3(.80,.80,.38):vec3(.45,.74,.70); c*=1.-.1*step(.5,fract(q.x*.35+h*7.))*smoothstep(140.,50.,D); c=mix(c,vec3(.24,.46,.18),smoothstep(1.6,1.1,e)*.8);
 c=mix(c,mix(vec3(.17,.38,.17),vec3(.26,.50,.20),step(.5,vn(q*.22))),smoothstep(.60,.64,w+.05*vn(q*.3))); if(uRetro>.5)c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.55)*vec3(.72,.70,.60)*(.7+.6*texture2D(uGrit,q*.02).a); gl_FragColor=vec4(fog(c*(1.-.18*uWet)*mix(vec3(1.),vec3(1.1,.8,.68),4.*uDay*(1.-uDay)),vP),smoothstep(.02,.4,uDay));`, { real: `start();vec2 q=vP.xz*mat2(.94,-.34,.34,.94),g=q/vec2(34.,22.);g.x+=h1(vec2(floor(g.y),3.))*.8;vec2 i=floor(g),f=fract(g);float D=dist(),h=h1(i),w=vn(q*.021+7.),e=min(min(f.x,1.-f.x)*34.,min(f.y,1.-f.y)*22.);vec3 c=h<.3?vec3(.44,.52,.22):h<.55?vec3(.36,.46,.20):h<.75?vec3(.52,.55,.28):h<.9?vec3(.60,.56,.34):vec3(.30,.36,.30);c*=.75+.5*texture2D(uGrit,q*.02).a;c=mix(c,vec3(.17,.25,.12),smoothstep(1.6,1.1,e)*.8);c=mix(c,vec3(.13,.21,.09)*(.7+.7*texture2D(uGrit,q*.09).r),smoothstep(.58,.66,w+.05*vn(q*.3)));gR=.95;gN=vec3(0.,1.,0.);vec3 o=pbr(lin(c),vP);gl_FragColor=vec4(mix(mix(o,vec3(dot(o,vec3(.3,.6,.1)))*vec3(1.02,1.04,.92),.35),haze(o,vP)*1.25,mix(.80,.88,uWet)),1.);` }), { transparent: true, depthWrite: false });
// Strand: Bilder in Tageslichtfarben
// vC um 2: Haus oder Laterne, das Glas leuchtet nachts warm; um 3: Leuchtreklame und Riesenrad, nachts bunt
export const aeroMat = (map, soft) => pair(mat(` vec4 t=texture2D(tMap,vU,uRetro*.7); if(t.a<.42)discard; if(uRetro>.5){vec4 g=texture2D(uGrit,vec2(vP.x+vP.z,vP.y)*.2);t.rgb*=.70+.32*g.r+.14*g.a;} float k=step(1.5,vC.r),n=step(2.5,vC.r); vec3 a=t.rgb*(vC-k-n),c=raw(a,vP);
 if(uDay<.998){float w=k*(1.-n)*smoothstep(.72,.82,t.b)*smoothstep(.45,.55,t.g)*smoothstep(.12,.2,t.b-t.r);c=mix(c,mix(mix(vec3(1.,.74,.36),vec3(1.,.93,.70),smoothstep(.3,.8,t.r)),a*.9,n),max(w,n)*.92*(1.-uDay));}
 gl_FragColor=vec4(fog(c,vP),1.);`, { real: `vec4 t=texture2D(tMap,vU,.3);if(t.a<.42)discard;start();float D=dist(),k=step(1.5,vC.r),n=step(2.5,vC.r);vec4 g=texture2D(uGrit,vec2(vP.x+vP.z,vP.y)*.2),f=texture2D(uGrit,vec2(vP.x+vP.z,vP.y)*1.2);vec3 a=t.rgb*(vC-k-n);float gl=k*(1.-n)*smoothstep(.72,.82,t.b)*smoothstep(.12,.2,t.b-t.r),grn=smoothstep(.0,.08,t.g-max(t.r,t.b));vec3 c=a*(.70+.22*g.r+.14*g.a);gR=mix(.72,.09,gl);gT=.5*grn*(1.-k);if(grn>.4&&k<.5)gN=normalize(normalize(uCam-vP)*.6+vec3(0.,.7,0.));bump(f.r*.0015,smoothstep(18.,3.,D)*(1.-gl));vec3 o=pbr(lin(min(c,vec3(.92)))*(1.-.5*gl),vP);float w=max(gl,n);o+=mix(vec3(1.,.70,.36),lin(a),n)*w*uBeam.z*3.;gl_FragColor=vec4(haze(o,vP),1.);`, cut: true, uniforms: { tMap: { value: map } }, head: 'uniform sampler2D tMap;' }), map, soft);
// Sand mit Rippen, gegen das Wasser hin nass (vC.r)
export const beachMat = () => mat(`
 float n=vn(vP.xz*2.6),m=vn(vP.xz*.35),D=distance(vP,uCam),r=step(.62,fract(dot(vP.xz,vec2(.5,.86))*1.1+vn(vP.xz*.5)*2.2)); vec3 c=mix(vec3(.93,.82,.58),vec3(1.,.93,.72),m); c*=1.-.09*r*smoothstep(45.,12.,D); c*=1.-.12*step(.8,n)*smoothstep(30.,8.,D);
 if(uRetro>.5){vec4 g=texture2D(uGrit,vP.xz*.4),g2=texture2D(uGrit,vP.xz*.07);c=vec3(.80,.72,.56)*(.62+.42*g.r+.3*g2.a);} c=mix(c,vec3(.70,.60,.42)*(uRetro>.5?.8:1.),smoothstep(.25,.8,vC.r+(m-.5)*.25)); gl_FragColor=vec4(fog(raw(c,vP),vP),1.);`, { head: 'uniform sampler2D uSanA,uSanN;', real: `start();if(gN.y<0.)gN=-gN;float D=dist();vec2 su=vP.xz/2.6;vec4 sn=texture2D(uSanN,su),g2=texture2D(uGrit,vP.xz*.07),g=texture2D(uGrit,vP.xz*.4);vec3 c=mix(texture2D(uSanA,su).rgb,texture2D(uSanA,vP.zx/8.7+.3).rgb,.45)*vec3(1.62,1.53,1.38)*(.80+.34*g2.a);float tr=smoothstep(.60,.72,vn(vP.xz*2.3+7.))*(1.-vC.r),wt=smoothstep(.30,.85,vC.r+(g2.a-.5)*.22);c*=1.-.16*tr;c*=mix(vec3(1.),vec3(.52,.49,.46),wt);gR=mix(.96,.14,wt*wt);if(uWet>.01){c*=1.-.35*uWet;gR=mix(gR,.4,uWet*.7);}relief(sn,su,1.5*(1.-.85*wt));bump(vn(vP.xz*2.3+7.)*.05*(1.-wt)+g.r*.004,smoothstep(30.,4.,D));gl_FragColor=vec4(haze(pbr(lin(min(c,vec3(.92))),vP),vP),1.);` });
// Meer: nur nach Ort in der Welt gemalt, so passen überlappende Flächen nahtlos zusammen
const water = `vec3 sea(vec3 P,float D){vec3 V=P-uCam;float a=vn(P.xz*.16+uT*vec2(.10,.16)),b=vn(P.xz*.55-uT*vec2(.22,.12)),k=abs(vn(P.xz*.42+uT*.13)-.5);
 vec3 d=mix(vec3(.10,.74,.78),vec3(.05,.47,.82),smoothstep(24.,170.,D)); d=mix(d,d*1.14+.03,step(.55,a)); d+=vec3(.20,.22,.18)*smoothstep(.035,.01,k)*smoothstep(75.,18.,D); d+=vec3(.55)*step(.86,b)*smoothstep(130.,50.,D);
 float q=max(dot(normalize(V.xz),vec2(.441,-.897)),0.); d+=vec3(1.,.96,.8)*exp(-(1.-q)*60.)*step(.6,vn(P.xz*vec2(.9)+uT*.7))*.55;
 vec3 e=vec3(.03,.10,.21)+vec3(.05,.09,.14)*step(.6,a)+vec3(.10,.16,.24)*smoothstep(.035,.01,k)*smoothstep(60.,12.,D)+(vec3(.7,.42,.22)*4.*uDay*(1.-uDay)+vec3(.62,.74,.92)*(1.-uDay))*exp(-(1.-q)*70.)*step(.5,b)*.75; return mix(e,d*(1.-.2*uWet),uDay);}`;
// Wasser in «Realistic»: tief blau, flach türkis, Himmel und Umgebung spiegeln sich
const SEA = REAL.water.replace('WAVE', '1.6') + 'vec3 c=mix(vec3(.10,.38,.40),vec3(.03,.13,.20),smoothstep(24.,150.,D));gT=.25;';
export const seaMat = () => mat(` gl_FragColor=vec4(fog(sea(vP,distance(vP,uCam)),vP),1.);`, { head: water, real: SEA + 'gl_FragColor=vec4(haze(pbr(lin(c),vP),vP),.05+.95*smoothstep(80.,140.,D));' });
// Ufer: uv.x = Meter ab der Wasserlinie, Wellen laufen aus und lassen Schaum zurück
export const shoreMat = () => mat(`
 float x=vU.x,s=vU.y,D=distance(vP,uCam),j=vn(vec2(s*.11,x*.05))*3.,w=sin(uT*.55+vn(vec2(s*.02,1.))*5.)*1.3; vec3 c=sea(vP,D);
 float f=0.; for(int i=0;i<4;i++){float o=float(i)*4.2+w*(1.-float(i)*.2)+j+1.2,g=vn(vec2(s*.7+float(i)*9.,x*.9-uT*.3));f=max(f,smoothstep(1.,.45,abs(x-o)*(1.6+float(i)*.7)+g*.7));} 
 vec3 p=mix(vec3(.62,.93,.86),vec3(.30,.85,.83),smoothstep(0.,9.,x)); c=mix(mix(p*mix(vec3(.12,.16,.26),vec3(1.),uDay),c,smoothstep(3.,20.,x)),mix(vec3(.3,.34,.42),vec3(1.),uDay),f*smoothstep(24.,12.,x));
 gl_FragColor=vec4(fog(c,vP),1.);`, { head: water, real: SEA + `float x=vU.x,s=vU.y,j=vn(vec2(s*.11,x*.05))*3.,w=sin(uT*.55+vn(vec2(s*.02,1.))*5.)*1.3,fo=0.;for(int i=0;i<4;i++){float o=float(i)*4.2+w*(1.-float(i)*.2)+j+1.2,q=vn(vec2(s*.7+float(i)*9.,x*.9-uT*.3));fo=max(fo,smoothstep(1.,.45,abs(x-o)*(1.6+float(i)*.7)+q*.7));}fo*=smoothstep(24.,12.,x)*(.6+.6*texture2D(uGrit,vP.xz*.8).r);c=mix(mix(vec3(.62,.60,.47),c,smoothstep(0.,11.,x)),vec3(.92),fo);gR=mix(gR,.8,fo);gl_FragColor=vec4(haze(pbr(lin(c),vP),vP),mix(.05,1.,fo));` });
// lack = 1: glänzender schwarzer Lack, spiegelt Lichterband am Horizont, Himmel und Kanten
// Innenseite des Blechs ist schwarz: so sieht man durch Spalten nie durch das Auto hindurch
// Rote Hauben von Lichtbalken und Frontlampen: Glas mit sich drehenden Spiegeln dahinter. vU.x: Lage entlang der Haube 0..1, vU.y: Richtung der Oberfläche
export const rotMat = (an) => mat(`
 vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;float t=uT*8.8,g=0.;for(int i=0;i<2;i++){float s=i==0?.28:.74,d=vU.x-s,w=i==0?t:-t+2.1;g+=exp(-d*d*26.)*pow(max(0.,cos(vU.y-w)),5.);}g*=uAn;
 float hl=.5+.5*dot(N,normalize(vec3(-.4,.8,.3))),sp=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.35,.8,-.5)))),40.),ri=.86+.14*step(.5,fract(vU.x*26.));vec3 c=vec3(.50,.030,.035)*(.30+.75*hl)*ri*mix(.55,1.25,uDay)+vec3(1.,.8,.8)*sp*.6+vec3(1.,.09,.06)*g*1.5+vec3(1.,.62,.50)*pow(g,3.)*1.0; gl_FragColor=vec4(c,1.);`, { head: 'uniform float uAn;', uniforms: { uAn: an }, real: `start();vec3 V=normalize(uCam-vP);float t=uT*8.8,g=0.;for(int i=0;i<2;i++){float s=i==0?.28:.74,d=vU.x-s,w=i==0?t:-t+2.1;g+=exp(-d*d*26.)*pow(max(0.,cos(vU.y-w)),5.);}g*=uAn;float ri=.80+.20*step(.5,fract(vU.x*26.));gR=.10;vec3 o=pbr(vec3(.34,.006,.008)*ri,vP)+vec3(.30,.004,.004)*.10*uDay;o+=vec3(9.,.30,.18)*g*(.22+.78*g)*mix(1.,.62,uDay);gl_FragColor=vec4(haze(o,vP),1.);` });
export const carMat = (lack = 0) => mat(`
 if(!gl_FrontFacing){gl_FragColor=vec4(.028,.035,.059,1.);return;}
 vec3 N=normalize(vN); float l=dot(N,normalize(vec3(-.45,.8,.3))); vec3 V=normalize(uCam-vP);
 float b=.46+.26*step(-.1,l)+.3*step(.45,l); float sh=max(vC.r,max(vC.g,vC.b));
 vec3 c=vC*b*vec3(.93,.96,1.06); float sp=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.35,.8,-.5)))),10.);
 c+=vec3(.34,.38,.5)*step(.42,sp)*mix(.42,.75,uWet)*(.4+sh*.6);
 if(uLack>.5){vec3 R=reflect(-V,N); float w=.02*sin(vP.x*3.+vP.z*2.2); c+=vec3(.03,.034,.05)*step(.5,R.y)+vec3(.25,.27,.33)*step(.05+w,R.y)*step(R.y,.17+w)+vec3(.15,.16,.2)*step(.215+w,R.y)*step(R.y,.245+w)+vec3(.09,.1,.13)*step(.8,1.-max(0.,dot(N,V)));}
 if(uDay>.002){float k=.64+.27*step(-.1,l)+.25*step(.45,l),f=1.-max(0.,dot(N,V));vec3 d=min(vC,1.)*k*vec3(1.13,1.1,1.05)+vec3(.95,.98,1.)*step(.5,sp)*.5*(.35+sh*.65)+vec3(.10,.17,.22)*step(.62,f)*step(0.,N.y+.2);if(uLack>.5)d+=c*.9;c=mix(c,d*(1.-.14*uWet),uDay);}
 if(uRetro>.5){vec3 R=reflect(-V,N);float nv=max(0.,dot(N,V)),F=.10+.60*pow(1.-nv,2.8),gl=.30+.70*smoothstep(.04,.30,sh); if(uLack>.5){gl=1.;F+=.10;} if(uLack<-.5)gl=.06; /* innen matt */ // Lack mit Klarlack: Himmel, Horizont und vorbeiziehende Umgebung spiegeln sich
  float q=texture2D(uGrit,R.xz/(abs(R.y)+.45)*.13+vP.xz*.012).a,e=smoothstep(-.06,.05,R.y+(q-.5)*.22);
  vec3 dn=mix(vec3(.20,.20,.19),mix(vec3(.86,.88,.88),vec3(.40,.52,.68),smoothstep(0.,.75,R.y))*(.72+.5*q),e), nn=mix(vec3(.022,.024,.032),mix(vec3(.30,.32,.42),vec3(.05,.07,.14),smoothstep(0.,.45,R.y))*(.5+q),e)+vec3(1.,.82,.55)*.55*smoothstep(.70,.80,q)*smoothstep(.15,.5,R.y);
  float w=clamp(l*.5+.5,0.,1.),s1=pow(max(0.,dot(R,normalize(vec3(-.45,.8,.3)))),70.),s2=pow(max(0.,dot(R,normalize(vec3(-.45,.8,.3)))),9.);
  vec3 d=min(vC,1.)*min(1.,.82/max(sh,.01))*(.30+.80*w*w)*vec3(1.05,1.04,1.)*(1.-F*.5*gl)+dn*F*gl+dn*.16*gl*smoothstep(.45,1.,N.y)+(vec3(1.1)*s1+vec3(.16)*s2)*gl, k=min(vC,1.)*(.30+.62*w*w)*vec3(.86,.92,1.06)+nn*(F*1.35+.05)*gl+(vec3(.75,.8,.9)*s1+vec3(.12,.13,.17)*s2)*gl*(1.+.5*uWet); c=mix(k,d*(1.-.14*uWet),uDay);}
 if(uChar>.01)c=mix(c,vec3(.05,.05,.065)*(.5+b)+vec3(.4,.14,.03)*uBlaze*(1.-b)*.5,uChar*.95*smoothstep(3.1,2.3,distance(vP.xz,uCar.xz))); gl_FragColor=vec4(c,1.);`, { real: REAL.carpaint, head: 'uniform float uLack;', uniforms: { uLack: { value: lack } } });
// Scheiben, Leuchten und Leisten der Autos sind einfache Flächen. Im 2000er-Look bekommen sie Licht wie in den alten Automatenspielen:
// glass: dunkel getönt, nur Himmel und Horizont spiegeln sich, nichts Gemaltes mehr. lamp: Bild hinter gewölbtem Glas. trim: Kunststoff mit Licht und Schatten
const KIND = { glass: 1, lamp: 2, trim: 3, tail: 4 }; // tail: Rücklichter, glühen rot, sobald das Licht an ist. lamp: alles andere (Scheinwerfer, Schild, Blinker)
// flach: Normale der Fläche. Scheiben nehmen die geglättete aus dem Modell, sonst sieht man die Dreiecke. Aus vR (Ort ab Kamera), weit weg vom Start wäre vW zu grob
export function arcade(m, kind) {
  const k = KIND[kind]; m.userData.arcade = kind; m.clone = () => arcade(THREE.MeshBasicMaterial.prototype.clone.call(m), kind === 'trim' ? 'lamp' : kind); /* eigene Kopien gibt es nur für Lichter */ m.customProgramCacheKey = () => 'arcade' + (m.blending === THREE.AdditiveBlending ? 0 : k);
  m.onBeforeCompile = (s) => { if (m.blending === THREE.AdditiveBlending) return; // Lichtstrahlen spiegeln nichts
    for (const u of ['uRetro', 'uGrit', 'uDay', 'uCam', 'uWet']) s.uniforms[u] = U[u];
    for (const u of ['uEnvA', 'uEnvB', 'uEnvMix', 'uSH', 'uSunDir', 'uSunCol', 'uBeam']) s.uniforms[u] = U[u];
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 uCam;varying vec3 vW,vR,vM;void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vR=vW-uCam;vM=mat3(modelMatrix)*normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uRetro,uDay,uWet;uniform sampler2D uGrit;uniform vec3 uCam;varying vec3 vW,vR,vM;vec3 flach(){vec3 n=cross(dFdx(vR),dFdy(vR));float l=dot(n,n),m=dot(vM,vM);return ' + (k === 1 ? 'm>.1?vM*inversesqrt(m):' : '') + 'l>1e-30?n*inversesqrt(l):vec3(0.,1.,0.);}\n#ifdef REAL\n#define ARC\nuniform highp sampler2D uEnvA,uEnvB;uniform float uEnvMix;uniform vec3 uSH[9],uSunDir,uSunCol;uniform vec4 uBeam;vec3 envA(vec3 d,float l){vec2 u=vec2(atan(d.x,-d.z)*.1591549+.5,acos(clamp(d.y,-1.,1.))*.3183099);return mix(textureLod(uEnvA,u,l).rgb,textureLod(uEnvB,u,l).rgb,uEnvMix);}\n#endif\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
#ifdef REAL
      {vec3 V=normalize(uCam-vW),N=flach();if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N);float nv=max(dot(N,V),0.),F=.045+.955*pow(1.-nv,5.);vec3 am=uSH[0]+uSH[1]*N.y+uSH[2]*N.z+uSH[3]*N.x,sun=uSunCol*max(dot(N,uSunDir),0.)*.3183,c=diffuseColor.rgb,al=pow(clamp(c,0.,1.),vec3(2.2)),sp=envA(R,.6)*F+uSunCol*F*pow(max(dot(R,uSunDir),0.),900.)*12.;
      ${k === 1 ? 'diffuseColor.rgb=vec3(.010,.013,.016)*(am+sun)+sp*1.15+envA(R,1.2)*(.06+.80*pow(1.-clamp(dot(N,V),0.,1.),4.));' : k === 2 || k === 4 ? `float gl=smoothstep(1.02,1.5,max(c.r,max(c.g,c.b)))+${k === 4 ? 'smoothstep(.30,.62,(c.r-c.g)/max(c.r,.05))*smoothstep(.10,.32,c.r)*(1.15*uBeam.z+.30)' : 'smoothstep(.75,.9,(c.r-c.g)/max(c.r,.05))*(1.4*uBeam.z+.25)'};vec3 e=pow(max(c,0.),vec3(2.2));diffuseColor.rgb=al*(am+sun)*.9+(e+vec3(.10,0.,0.)*step(c.g*2.4,c.r))*gl*2.6+sp*.8;` : 'diffuseColor.rgb=al*(am+sun)+sp*.35;'}}
#else
      if(uRetro>.5){vec3 V=normalize(uCam-vW),N=flach();if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N);float nv=max(0.,dot(N,V)),l=dot(N,normalize(vec3(-.45,.8,.3))),w=clamp(l*.5+.5,0.,1.);
        float q=texture2D(uGrit,R.xz/(abs(R.y)+.6)*.10+vW.xz*.010).a,e=smoothstep(-.10,.10,R.y+(q-.5)*.18);
        vec3 day=mix(vec3(.17,.18,.17),mix(vec3(.80,.84,.86),vec3(.42,.53,.68),smoothstep(0.,.8,R.y))*(.70+.55*q),e),night=mix(vec3(.015,.017,.024),mix(vec3(.20,.23,.33),vec3(.04,.06,.12),smoothstep(0.,.5,R.y))*(.5+q),e),env=mix(night,day,uDay);
        ${k === 1 ? 'float F=.15+.62*pow(1.-nv,2.4),h=vMapUv.y,sw=smoothstep(.30,.62,vMapUv.x*.55+h*.75+(q-.5)*.35)*smoothstep(1.25,.85,vMapUv.x*.55+h*.75);diffuseColor.rgb=mix(vec3(.016,.020,.030),vec3(.046,.054,.062),uDay)*(.7+.5*w)+env*F*(.55+.95*h)*mix(1.7,1.,uDay)+mix(vec3(.030,.036,.055),vec3(.115,.135,.155),uDay)*sw;' : k === 2 || k === 4 ? 'float F=.05+.5*pow(1.-nv,3.);diffuseColor.rgb=diffuseColor.rgb*mix(1.,.62+.50*w,uDay)+env*F*.8;' : 'float F=.03+.34*pow(1.-nv,3.);diffuseColor.rgb=diffuseColor.rgb*mix(.62+.40*w,.46+.74*w,uDay)+env*F*.55;'}
      }
#endif`);
  }; return m;
}
