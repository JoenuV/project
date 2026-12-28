// «Realistic»: Lichtrechnung für alle Materialien der Welt. Farben linear und in echter Helligkeit, das Bild dazu macht real.js
// gN Normale, gR Rauheit, gM Metall, gT Durchlicht (Blätter), gA Verdeckung in Fugen, gE zusätzliches Licht (Laternen)
export const LIGHT = `
uniform highp sampler2D uEnvA,uEnvB; uniform float uEnvMix,uAir; uniform vec3 uSH[9],uSunDir,uSunCol,uGround; uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowK; uniform vec4 uBeam;
vec3 gN,gE; float gR,gM,gT,gA,gW;
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec2 dirUV(vec3 d){return vec2(atan(d.x,-d.z)*.1591549+.5,acos(clamp(d.y,-1.,1.))*.3183099);}
vec3 env(vec3 d,float lod){vec2 u=dirUV(normalize(d));vec3 c=textureLod(uEnvA,u,lod).rgb;if(uEnvMix>.003)c=mix(c,textureLod(uEnvB,u,lod).rgb,uEnvMix);return c;}
vec3 amb(vec3 n){return max(vec3(0.),uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y));}
// Schatten: vier weite Proben fragen, ob das Hindernis weit weg ist. Nah: scharf, weit weg: weich
float shadow(vec3 p,vec3 n){if(uShadowK.w<.5)return 1.;vec3 s=(uShadowM*vec4(p+n*uShadowK.y,1.)).xyz;vec2 e=abs(s.xy-.5);float rim=smoothstep(.5,.43,max(e.x,e.y));if(rim<=0.||s.z>1.)return 1.;
 float t=uShadowK.x,w=t*5.,e4=texture(uShadow,s)+texture(uShadow,vec3(s.xy+vec2(w,w*.6),s.z))+texture(uShadow,vec3(s.xy+vec2(-w*.6,w),s.z))+texture(uShadow,vec3(s.xy+vec2(-w*.2,-w),s.z));
 if(e4>3.999)return 1.;if(e4<.001)return 1.-rim; // ringsum gleich: fertig, nur am Rand des Schattens wird genau gerechnet
 float far=0.;for(int i=0;i<4;i++){float a=float(i)*1.5708+.6;far+=1.-texture(uShadow,vec3(s.xy+vec2(cos(a),sin(a))*w,s.z-uShadowK.z));}far*=.25;
 float r=mix(t*.75,t*4.6,far),o=0.;for(int i=0;i<9;i++){float f=float(i)+.5,a=f*2.39996,q=sqrt(f/9.);o+=texture(uShadow,vec3(s.xy+vec2(cos(a),sin(a))*q*r,s.z));}return mix(1.,o/9.,rim);}
// feine Unebenheiten aus einer Höhe h (Meter), weiter weg blenden sie aus, damit nichts flimmert
void bump(float h,float fade){vec3 a=dFdx(vP),b=dFdy(vP),r1=cross(b,gN),r2=cross(gN,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*fade;gN=normalize(abs(d)*gN-g);}
void start(){gN=normalize(vN);vec3 v=uCam-vP;if(dot(gN,v)<0.)gN=-gN;gR=.85;gM=0.;gT=0.;gA=1.;gE=vec3(0.);gW=0.;}
vec2 brdf(float r,float nv){vec4 a=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float b=min(a.x*a.x,exp2(-9.28*nv))*a.x+a.y;return vec2(-1.04,1.04)*b+a.zw;}
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),a=max(r*r,.002),q=nh*nh*(a*a-1.)+1.,D=a*a/(3.14159*q*q),vh=max(dot(V,H),.05);return D/(4.*vh*vh*(r+.5));}
vec3 head(vec3 p,out vec3 L){vec3 o=uCar+uF*1.7+vec3(0.,.68,0.);L=o-p;L/=max(length(L),.01);return vec3(1.,.93,.80)*lamp(p)*uBeam.x;}
vec3 pbr(vec3 alb,vec3 p){
 vec3 V=normalize(uCam-p),N=gN;float nv=max(dot(N,V),.02),nl=dot(N,uSunDir),r=clamp(gR,.03,1.),sh=nl>-.2||gT>0.?shadow(p,gN):0.;vec3 f0=mix(vec3(.04),alb,gM),dif=alb*(1.-gM);
 float w=gT*.6,wr=max(0.,(nl+w)/(1.+w));vec3 sun=uSunCol*.3183;
 vec3 c=dif*(amb(N)*gA+sun*wr*sh+gE);
 if(gT>0.)c+=dif*vec3(1.25,1.2,.7)*gT*(sun*sh*(pow(max(dot(-V,uSunDir),0.),4.)*1.6+.35*max(-nl,0.))+amb(-N)*.3);
 vec3 R=reflect(-V,N);vec2 ab=brdf(r,nv);vec3 F=f0*ab.x+ab.y;float hz=clamp(1.+1.4*R.y,.25,1.);c+=env(R,r*(1.7-.7*r)*6.5)*F*gA*mix(1.,hz,step(.3,r));c+=uSunCol*max(nl,0.)*sh*min(ggx(N,V,uSunDir,r),30.)*F/max(ab.x+ab.y,.05)*.9*vec3(1.);
 if(uOn>.01){vec3 L,h=head(p,L);float k=max(dot(N,L),0.);k=mix(k,(k+.35)/1.35,gT);k=.16*step(0.,dot(N,L))+.84*sqrt(k);c+=dif*h*k+h*k*min(ggx(N,V,L,max(r,.12)),6.)*F*.25;
  vec3 q=p-uCar;float z=max(2.-uBox.y-dot(q,uF),0.),x=dot(q,uR);c+=dif*vec3(1.,.05,.03)*uOn*uBeam.y*(.5+1.6*uBrake)*smoothstep(1.9,2.8,z)*exp(-max(z-2.,0.)/(2.2+uBrake*2.))*exp(-x*x/(2.+z*.8))*smoothstep(3.,0.,abs(q.y));}
 else if(uBrake>.01){vec3 q=p-uCar;float z=max(2.-uBox.y-dot(q,uF),0.),x=dot(q,uR);c+=dif*vec3(1.,.05,.03)*uBeam.y*uBrake*smoothstep(1.9,2.8,z)*exp(-max(z-2.,0.)/3.)*exp(-x*x/(2.+z*.8))*smoothstep(3.,0.,abs(q.y));}
 if(uBlaze>.01){vec3 q=p-uCar;c+=dif*vec3(1.,.42,.10)*9.*uBlaze*exp(-dot(q,q)/48.);}
 return c;}
// Dunst: die Farbe kommt aus dem Himmel in dieser Richtung, gegen die Sonne heller
vec3 haze(vec3 c,vec3 p){vec3 d=p-uCam;float l=length(d);d/=l;vec3 f=env(vec3(d.x,max(d.y,.03)+.02,d.z),5.)*uAir;f+=uSunCol*.02*pow(max(dot(d,uSunDir),0.),6.);return mix(c,f,1.-exp(-pow(l*mix(.0040,.0062,uWet)*(uHaze*.9+.1),1.5)));}
float dist(){return distance(vP,uCam);}
`;
const GRASS = `vec4 g=texture2D(uGrit,vP.xz*.36),g2=texture2D(uGrit,vP.xz*.055),g3=texture2D(uGrit,vP.xz*1.9),r=texture2D(uGrit,vec2(vP.x+vP.z,vP.y*1.5)*.085),q=texture2D(uGrit,vec2(vP.x-vP.z,vP.y*1.3)*.31+.2);`;
export const REAL = {
  // Asphalt: Körner von wenigen Millimetern, glatter gefahrene Spuren, Risse, bei Nässe Pfützen mit Ringen der Regentropfen
  road: `start();gN=normalize(vN);if(gN.y<0.)gN=-gN;float d=vU.x,s=vU.y,D=dist(),fine=smoothstep(26.,3.,D);vec4 g=texture2D(uGrit,vec2(d,s)*.42),f=texture2D(uGrit,vec2(d,s)*1.6),g2=texture2D(uGrit,vec2(d*.13+.3,s*.045)),g3=texture2D(uGrit,vec2(d,s)*.11);
   float tr=exp(-sq((abs(abs(d)-2.7)-.82)/.36)),crack=smoothstep(.86,.97,g3.b)*smoothstep(.45,.7,g2.a),old=smoothstep(.52,.66,vn(vec2(d*.35,s*.03)));
   vec3 c=vec3(.33,.335,.345)*(.66+.68*mix(.5,f.r,fine)*.6+.27*g.r)*(.80+.40*g2.a);c*=1.-.16*tr;c*=1.-.45*crack;c*=mix(1.,.82,old);
   float wr=smoothstep(.12,.42,g.r*.7+g2.a*.5-.12),w=.012*D*.12+.01,y=smoothstep(.13+w,.13,abs(d))*wr,e=smoothstep(.1+w,.1,abs(abs(d)-5.3))*wr,ln=max(y,e);c=mix(c,vec3(.80,.55,.16),y*.92);c=mix(c,vec3(.80,.81,.80),e*.9);
   float L=vC.b-1.;if(L>.5){if(vC.g>2.5){float k=step(.5,fract(d*.8))*step(abs(d),5.2)*wr;c=mix(c,vec3(.80,.81,.80),k);ln=max(ln,k);}else if(vC.g>1.5)c=mix(vec3(.08),vec3(.9),mod(floor(d)+floor(s),2.));}
   if(vC.r>1.5){float dn=mix(.08,.75,smoothstep(2.,5.9,abs(d)))*(.35+.9*vn(vec2(d*.7,s*.22)));vec2 q=vec2(d,s)*4.6,id=floor(q),fr=fract(q)-.5-(vec2(h1(id+7.),h1(id+3.))-.5)*.5;float a=h1(id)*6.3;fr=vec2(fr.x*cos(a)-fr.y*sin(a),fr.x*sin(a)+fr.y*cos(a));float k=step(h1(id+1.),dn)*smoothstep(.3,.22,length(fr*vec2(1.,1.7)));c=mix(c,vec3(.93,.70,.78)*(.8+.25*h1(id+5.)),mix(k,dn*.32,smoothstep(14.,40.,D)));}
   if(vC.r<.99){float k=1.-vC.r,sm=smoothstep(.34,.72,vn(vec2(d*.32+s*.05,s*.11))*.62+smoothstep(1.5,5.8,abs(d))*.62);c=mix(c,vec3(.62,.44,.28)*(.8+.4*g.r),sm*k*.94);}
   gR=.90-.20*tr-.10*g2.a+.10*(f.r-.5)-.28*ln;float edge=smoothstep(4.6,6.,abs(d));gA=1.-.25*crack;
   float pu=0.;if(uWet>.01){pu=smoothstep(.50,.60,vn(vec2(d*.45+9.,s*.09))*.72+.28*vn(vec2(d*.9,s*.4))+tr*.05-old*.03)*uWet;float damp=uWet*(1.-.35*g2.a);c*=1.-.46*damp;gR=mix(gR,.36+.2*f.r,damp);gR=mix(gR,.035,pu);}
   bump((f.r*.0022+g.r*.0030)*(1.-.75*ln)*(1.-pu)-crack*.006,fine);
   if(pu>.01){vec2 q=vec2(d,s)*2.4;for(int i=0;i<2;i++){vec2 id=floor(q),o=fract(q)-.5;float t=fract(uT*1.3+h1(id+float(i)*5.)*7.),r=length(o);gN.xz+=normalize(o+.001)*sin((r-t*.5)*42.)*smoothstep(.07,0.,abs(r-t*.5))*(1.-t)*.10*pu*smoothstep(30.,6.,D);q=q*1.37+3.1;}gN.xz+=(vec2(vn(vP.xz*3.+uT*.8),vn(vP.xz*3.-uT*.7+9.))-.5)*.012*pu;gN=normalize(gN);}
   if(L>.5){float q=mod(s,20.)-10.;gE=vec3(1.,.72,.40)*uBeam.z*exp(-q*q/34.-sq(abs(d)-4.6)/9.);}
   vec3 o=pbr(lin(c),vP);float refl=max(pu,uWet*.35);gl_FragColor=vec4(haze(o,vP),1.-.95*refl*smoothstep(90.,40.,D));`,
  wall: `start();float s=vU.y,h=vU.x,D=dist(),fine=smoothstep(40.,5.,D);vec4 g=texture2D(uGrit,vec2(s,h)*.21),g2=texture2D(uGrit,vec2(s,h)*.05+.4),f=texture2D(uGrit,vec2(s,h)*1.3);vec3 c=vec3(.50,.485,.45)*(.45+.95*g.g)*(.8+.35*f.r);float moss=smoothstep(.50,.78,g2.a+h*.06-.05);c=mix(c,vec3(.24,.30,.13)*(.6+.8*g.r),.65*moss);c*=mix(.72,1.,smoothstep(0.,.5,2.62-h));
   if(h>2.601)c=vec3(.52)*(.6+.6*texture2D(uGrit,vP.xz*.4).r);gA=mix(.55,1.,smoothstep(.12,.34,g.g));gR=.93-.12*g2.a;if(uWet>.01){float k=uWet*(.5+.5*g2.a);c*=1.-.35*k;gR=mix(gR,.42,k);}bump(g.g*.045+f.r*.004,fine);gT=moss*.2;gl_FragColor=vec4(haze(pbr(lin(c),vP),vP),1.);`,
  // Leitplanken, Masten, Balken: verzinktes Blech ist glatter, Holz und Beton rau
  solid: `start();vec3 k=vC;if(abs(k.g-.025)<.003&&abs(k.b-.05)<.004)k=vec3(.42,.45,.50);float m=max(k.r,max(k.g,k.b)),D=dist();bool zinc=k.b>k.r*1.25&&m<.8;vec2 q=abs(gN.y)>.7?vP.xz:vec2(vP.x+vP.z,vP.y);vec4 g=texture2D(uGrit,q*.32),f=texture2D(uGrit,q*1.7);vec3 c=zinc?mix(vec3(dot(k,vec3(.333))),k,.35)*1.25:k*1.35;c=min(c,vec3(.92))*(.78+.26*g.r+.2*g.a);gR=zinc?.38+.35*g.a+.12*f.r:.82+.12*f.r;gM=zinc?.55:0.;if(uWet>.01){gR=mix(gR,gR*.45,uWet*.8);c*=1.-.2*uWet;}bump(f.r*.0012+g.r*.0015,smoothstep(20.,3.,D));vec3 o=pbr(lin(c),vP);if(m>1.3)o+=lin(min(k,vec3(3.)))*uBeam.w;gl_FragColor=vec4(haze(o,vP),1.);`,
  ground: `start();if(gN.y<0.)gN=-gN;float D=dist();${GRASS}vec3 e=mix(vec3(.30,.38,.15),vec3(.47,.48,.24),smoothstep(.3,.75,g2.a+(g.a-.5)*.5))*(.50+.62*g.r+.5*g.b)*mix(vec3(1.),vC,.30),f=mix(vec3(.46,.44,.40),vec3(.58,.55,.49),g2.a)*(.30+1.0*r.b+.45*q.b);f=mix(f,vec3(.27,.32,.14),.7*smoothstep(.55,.75,g2.a+gN.y*.25));float k=smoothstep(.66,.84,gN.y+(g.a-.5)*.25);e=mix(f,e,k);gT=.35*k;gR=mix(.88,.97,k)-.1*g2.a;if(uWet>.01){e*=1.-.25*uWet;gR=mix(gR,.6,uWet*.6);}gA=.75+.25*g.r;bump(mix(r.b*.10+q.b*.05,g.b*.05+g3.r*.02,k),smoothstep(38.,4.,D));gl_FragColor=vec4(haze(pbr(lin(min(e,vec3(.9))),vP),vP),1.);`,
  // Bäume und Büsche sind Bilder: die Normale wird wie bei einer Kugel gewölbt, Licht scheint durch die Blätter
  sprite: `vec4 t=texture2D(tMap,vU);float D=dist();if(t.a<mix(.42,.30,smoothstep(20.,120.,D)))discard;start();vec3 c=t.rgb*min(vC,vec3(1.35));float m=max(t.r,max(t.g,t.b)),pink=step(t.g*1.08,t.b)*step(t.b*.98,t.r)*smoothstep(.62,.45,(t.r-t.g)/max(m,.01))*step(.12,m),grn=max(smoothstep(0.,.05,t.g-max(t.r,t.b)*.92),pink);vec2 dx=dFdx(vU),q=fract(vU*vec2(4.,2.))-.5;vec3 X=normalize(dFdx(vP)*dFdy(vU).y-dFdy(vP)*dx.y+vec3(1e-6));vec3 V=normalize(uCam-vP);float hf=texture2D(uGrit,vU*7.).r;
   if(grn>.3){gN=normalize(V*.55+vec3(0.,.55+q.y*.5,0.)+cross(vec3(0.,1.,0.),V)*q.x*1.3+(hf-.5)*.7);gT=.75;gR=.62+.2*hf;gA=.55+.45*smoothstep(.02,.35,m);c=pink>.5?min(c*1.9+vec3(.14,.05,.09),vec3(.96)):mix(vec3(dot(c,vec3(.3,.59,.11))),c,.88)*vec3(1.18,1.08,.82)*1.5;if(pink>.5){gT=1.;gA=.85;}}else{gR=.55;c*=1.1;}if(uWet>.01)gR=mix(gR,.32,uWet*.7);gl_FragColor=vec4(haze(pbr(lin(min(c,vec3(.95))),vP),vP),1.);`,
  // Häuser: Wände rau, Scheiben glatt und spiegelnd, Leuchtreklame leuchtet
  city: `start();vec4 t=texture2D(tMap,vU,.3);float D=dist();vec4 g=texture2D(uGrit,vec2(vP.x+vP.z,vP.y)*.16),f=texture2D(uGrit,vec2(vP.x+vP.z,vP.y)*1.1),g2=texture2D(uGrit,vec2(vP.x-vP.z,vP.y*.4)*.05);float l=max(t.r,max(t.g,t.b)),sat=l-min(t.r,min(t.g,t.b)),glow=smoothstep(.62,.82,l)*mix(.55,1.,smoothstep(.1,.35,sat)),pane=smoothstep(.05,.09,t.b-t.r)*smoothstep(.62,.45,l);
   vec3 c=t.rgb*vC*(uPale>1.5?1.75:mix(1.75,1.25,uPale))+.02;if(uPale>1.5&&uDay>.01){float k=LAMP*uDay;c=mix(c,vec3(.16,.20,.23)*(l*1.2-.2),k);glow*=(1.-.93*k)*(1.-.65*uDay);pane=max(pane,k*.8);}c*=(.74+.3*g.r+.22*g2.a);gR=.86-.18*g2.a;gR=mix(gR,.10,pane);if(uWet>.01)gR=mix(gR,gR*.6,uWet*.6);bump(f.r*.002+g.r*.004,smoothstep(22.,4.,D)*(1.-pane));vec3 o=pbr(lin(min(c,vec3(.9)))*(1.-.6*glow),vP);o+=lin(min(t.rgb*vC,vec3(1.1)))*glow*uBeam.w;gl_FragColor=vec4(haze(o,vP),1.);`,
  water: `start();gN=vec3(0.,1.,0.);float D=dist();vec2 p=vP.xz;gN.xz+=((vec2(vn(p*.9+uT*.5),vn(p*.9-uT*.45+7.))-.5)*.10+(vec2(vn(p*3.1+uT*1.1),vn(p*3.1-uT*.9+3.))-.5)*.05*smoothstep(40.,5.,D))*WAVE;gN=normalize(gN);gR=.05+.10*smoothstep(20.,160.,D);`,
  carpaint: `if(!gl_FrontFacing){gl_FragColor=vec4(.0015,.002,.003,1.);return;}start();gN=normalize(vN);float D=dist(),k=vU.x;vec4 f=texture2D(uGrit,vec2(vP.x+vP.y,vP.z-vP.y)*.9),g=texture2D(uGrit,vec2(vP.x+vP.y*.7,vP.z+vP.y*.7)*.23);vec3 c=lin(vC),V=normalize(uCam-vP);float sm=.06*smoothstep(.5,.8,g.a);
   if(uLack<-.8||k>.5&&k<1.5){gR=.58+.18*f.r;c*=1.15;bump(f.r*.0006,smoothstep(7.,1.5,D));}else if(uLack<-.3||k>1.5&&k<2.5){gR=.92-.1*g.a;c*=1.5;bump(f.r*.0010,smoothstep(7.,1.5,D));}else if(k>2.5){gR=.22+.22*g.a;gM=.92;c=c*.9+.03;}else{gR=.42;gM=.12;}
   if(uWet>.01)gR=mix(gR,gR*.55,uWet);gA=.55+.45*smoothstep(-.9,.1,gN.y);vec3 o=pbr(c,vP);if(k<.5&&uLack>-.3){float nv=max(dot(gN,V),.02),F=.04+.96*pow(1.-nv,5.),r=.035+sm;vec3 R=reflect(-V,gN);o=o*(1.-F)+env(R,r*7.)*F*gA+uSunCol*max(dot(gN,uSunDir),0.)*shadow(vP,gN)*min(ggx(gN,V,uSunDir,.07),60.)*.04*1.;}
   if(uChar>.01)o=mix(o,vec3(.004)+vec3(.8,.2,.03)*uBlaze*.2,uChar*.95*smoothstep(3.1,2.3,distance(vP.xz,uCar.xz)));gl_FragColor=vec4(haze(o,vP),1.);`,
  plain: (alb, extra = '') => `start();float D=dist();vec4 g=texture2D(uGrit,vP.xz*.4),f=texture2D(uGrit,vP.xz*1.7),g2=texture2D(uGrit,vP.xz*.07);${alb}${extra}gl_FragColor=vec4(haze(pbr(lin(min(c,vec3(.95))),vP),vP),1.);`,
};
