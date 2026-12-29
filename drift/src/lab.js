import * as THREE from 'three';
// Dunkelkammer für den Fotomodus: Unschärfe hinter dem Auto und Farben, in allen drei Looks. Läuft nur, wenn etwas verstellt ist
export const FILTER = ['None', 'Vivid', 'Noir', 'Sepia', 'Faded', 'Teal', 'VHS'], FRAME = [['Full', 0], ['1:1', 1], ['4:5', .8], ['9:16', .5625], ['16:9', 1.7778], ['21:9', 2.3333]];
// Regler: Name, Grundwert, Anzeige. Alle laufen von 0 bis 1
const pro = (v) => (v > 0 ? '+' : '') + Math.round(v * 100), mitte = (v) => pro((v - .5) * 2);
export const REGLER = {
  time: ['Time', 0, (v) => (v < .25 ? 'Night' : v < .75 ? 'Dusk' : 'Day')], zoom: ['Zoom', .4, (v) => (2 ** ((v - .4) * 2.6)).toFixed(1) + 'x'], tilt: ['Tilt', .5, (v) => Math.round((v - .5) * 90) + '°'], blur: ['Blur', 0, (v) => pro(v)], light: ['Light', .5, mitte],
  contrast: ['Contrast', .5, mitte], color: ['Color', .5, mitte], warm: ['Warmth', .5, mitte], edge: ['Edges', 0, (v) => pro(v)], grain: ['Grain', 0, (v) => pro(v)],
  rain: ['Rain', 0, (v) => pro(v)], wheels: ['Wheels', .5, (v) => Math.round((v - .5) * 80) + '°'], filter: ['Filter', 0, (v) => FILTER[stufe(v, FILTER.length)]], frame: ['Frame', 0, (v) => FRAME[stufe(v, FRAME.length)][0]],
};
// Was ein Look fürs Fahren ist: nur Farben und Körnung, keine Unschärfe und keine Kamera
export const FARBEN = ['light', 'contrast', 'color', 'warm', 'edge', 'grain', 'filter'], glatt = () => ({ blur: 0, ...Object.fromEntries(FARBEN.map((k) => [k, REGLER[k][1]])) });
export const stufe = (v, n) => Math.min(n - 1, Math.round(v * (n - 1)));
export class Lab {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.out = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const u = this.u = { t: { value: null }, z: { value: null }, P: { value: new THREE.Vector2() }, a: { value: 1 }, F: { value: 8 }, blur: { value: 0 }, N: { value: 40 }, light: { value: 0 }, contrast: { value: 0 }, color: { value: 0 }, warm: { value: 0 }, edge: { value: 0 }, grain: { value: 0 }, f: { value: 0 }, H: { value: 400 }, S: { value: 3 } };
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;uniform sampler2D t;uniform highp sampler2D z;uniform vec2 P;uniform float a,F,blur,light,contrast,color,warm,edge,grain,H,S;uniform int N,f;
      float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float weit(vec2 q){return P.y/(texture2D(z,q).r*2.-1.+P.x);} // Meter bis zur Kamera
      float kreis(float d){return clamp(max(abs(d-F)-2.4,0.)/max(d,.3)*1.5,0.,1.);} // 2.4 m um den Punkt bleibt alles scharf
      vec3 roh(vec2 q){if(f!=6)return texture2D(t,q).rgb;float w=.0035;return vec3(texture2D(t,q+vec2(w,0.)).r,texture2D(t,q).g,texture2D(t,q-vec2(w,0.)).b);}
      void main(){vec3 c=roh(u);
        if(blur>.001){float R=blur*.030,d=weit(u),k=kreis(d)*R,n=1.;c=c*c;float dreh=h1(gl_FragCoord.xy)*6.283;for(int i=1;i<160;i++){if(i>=N)break;float r=sqrt(float(i)/float(N))*R,w=float(i)*2.39996+dreh;vec2 q=u+vec2(cos(w)/a,sin(w))*r;float e=weit(q),s=kreis(e)*R;if(e>d)s=min(s,k*2.);vec3 g=roh(q);float m=smoothstep(r-.0012,r+.0012,s);c+=mix(c/n,g*g,m);n+=1.;}c=sqrt(c/n);}
        c*=exp2(light*1.6);c=(c-.42)*(1.+contrast*(contrast>0.?1.1:.65))+.42;float l=dot(max(c,0.),vec3(.3,.59,.11));c=mix(vec3(l),c,1.+color*(color>0.?1.2:1.));c*=vec3(1.+.20*warm,1.+.02*warm,1.-.24*warm);l=dot(max(c,0.),vec3(.3,.59,.11));
        if(f==1){c=mix(vec3(l),c,1.45);c=mix(c,c*c*(3.-2.*c),.4);}else if(f==2){l=clamp(l,0.,1.);c=vec3(mix(l,l*l*(3.-2.*l),.8));}else if(f==3)c=mix(c,vec3(1.10,.88,.62)*(l*.95+.04),.85);else if(f==4)c=mix(vec3(l),c,.62)*.80+vec3(.13,.12,.13);else if(f==5){float s=smoothstep(.10,.75,l);c=mix(c,c*mix(vec3(.62,1.02,1.14),vec3(1.18,1.,.78),s),.85);}
        else if(f==6){c=mix(vec3(l),c,1.15)*vec3(1.03,1.,.96)+.035;c*=.90+.10*sin(u.y*H*.9);c+=(h1(vec2(floor(u.y*H*.5),4.+S))-.5)*.05;}
        vec2 e=(u-.5)*vec2(min(a,1.25),min(1./a,1.25));c*=1.-edge*.95*smoothstep(.10,.62,dot(e,e)*2.2);c+=(h1(floor(u*vec2(H*a,H)*.75)+S)-.5)*(grain*.34+(f==6?.07:f==2?.05:0.));gl_FragColor=vec4(clamp(c,0.,1.),1.);}` });
    this.scene = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false; this.scene.add(q); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  // w: Werte aller Regler. Ist überhaupt etwas zu tun?
  an(w) { return !!w && ['blur', 'light', 'contrast', 'color', 'warm', 'edge', 'grain', 'filter'].some((k) => Math.abs(w[k] - REGLER[k][1]) > .004); }
  // bild, tiefe: Texturen. ziel: null = Bildschirm
  entwickle(gl, bild, tiefe, cam, w, focus, fein, ziel, b, h, korn = 0) {
    const u = this.u, e = cam.projectionMatrix.elements, s = (k) => (w[k] - .5) * 2, on = (v) => (Math.abs(v) < .01 ? 0 : v); u.t.value = bild; u.z.value = tiefe; u.P.value.set(e[10], e[14]); u.a.value = b / h; u.F.value = focus; u.blur.value = tiefe ? w.blur : 0; u.N.value = fein ? 150 : 44; u.H.value = Math.min(h, 900); u.S.value = 3 + korn;
    for (const k of ['light', 'contrast', 'color', 'warm']) u[k].value = on(s(k)); u.edge.value = w.edge; u.grain.value = w.grain; u.f.value = stufe(w.filter, FILTER.length); gl.setRenderTarget(ziel); gl.render(this.scene, this.cam);
  }
}
// Zeichenziel mit lesbarer Tiefe, nur solange die Unschärfe sie braucht
export function tiefe(rt, on) { if (!!rt.depthTexture === on) return; rt.dispose(); rt.depthTexture = on ? new THREE.DepthTexture(rt.width, rt.height, THREE.UnsignedIntType) : null; }
