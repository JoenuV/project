// «Realistic»: Lichtrechnung für alle Materialien der Welt. Farben linear und in echter Helligkeit, das Bild dazu macht real.js
// gN Normale, gR Rauheit, gM Metall, gT Durchlicht (Blätter), gA Verdeckung in Fugen, gE zusätzliches Licht (Laternen)
// Welches Bild auf welche Tafel kommt. Aus zwei Bäumen und einem Busch im alten Bild werden sechs Bäume und zwei Büsche: die Farbe der Tafel würfelt
export const PICK = `
uniform sampler2D uBaum,uBaumN,uBlu;float pickH(float a){return fract(sin(floor(a*400.+.5)*12.9898)*43758.5453);}
vec4 pick(vec2 u,vec3 col,out vec3 nr,out float echt){nr=vec3(.5,.5,1.);echt=0.;
#if ART==1
 float k=floor(u.x*4.);if(k<2.5){float h=pickH(col.r),n=k>1.5?(h<.5?3.:7.):k<.5?floor(h*2.999):h<.42?4.:h<.84?5.:h<.90?6.:2.;if(u.y>1.5){n=floor(u.y*.5)-1.;u.y-=2.*(n+1.);} // steht schon fest: das Bild zum 3D-Baum
 vec2 l=vec2((mod(n,4.)+fract(u.x*4.))*.25,(n<3.5?.5:0.)+u.y*.5);nr=texture2D(uBaumN,l).rgb;echt=1.;return texture2D(uBaum,l,-.4);}
#elif ART==2
 vec2 p=vec2(u.x*2048.,(1.-u.y)*1024.);vec2 q=vec2(-1.);if(p.x<1536.){echt=p.y<512.&&p.x<1024.?2.:1.;q=p;}else if(p.y>640.&&p.y<800.){echt=1.;q=vec2(p.x,p.y-640.);}else if(p.y>=512.&&p.y<=640.){echt=1.;q=p;}else if(p.x>1792.&&p.y<512.){echt=1.;q=vec2(p.x-256.,640.+p.y*.75);}
 if(q.x>=0.)return texture2D(uBlu,vec2(q.x/2048.,1.-q.y/1024.),-.4);
#elif ART==3
 echt=1.;return texture2D(uBlu,vec2(u.x,u.y*.5+.5),-.4);
#endif
 return texture2D(tMap,u);}
`;
export const LIGHT = `
uniform highp sampler2D uEnvA,uEnvB; uniform float uEnvMix,uAir; uniform vec3 uSH[9],uSunDir,uSunCol,uGround; uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowK; uniform float uKlar;uniform vec4 uBeam,uDach; // uDach: Licht unter dem Dach der Tankstelle [Ort, Stärke]
vec3 gN,gE; float gR,gM,gT,gA,gW;
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec2 dirUV(vec3 d){return vec2(atan(d.x,-d.z)*.1591549+.5,acos(clamp(d.y,-1.,1.))*.3183099);}
// Klarer blauer Sommerhimmel, bei schönem Wetter über den fotografierten gelegt (uKlar)
vec3 klar(vec3 n,vec3 s){float y=max(n.y,0.),g=max(dot(n,s),0.);return mix(vec3(.56,.76,1.02),vec3(.09,.25,.72),pow(y,.40))*1.12+vec3(1.,.92,.78)*(pow(g,14.)*.30+pow(g,90.)*.55);}
vec3 env(vec3 d,float lod){d=normalize(d);vec2 u=dirUV(d);vec3 c=textureLod(uEnvA,u,lod).rgb;if(uEnvMix>.003)c=mix(c,textureLod(uEnvB,u,lod).rgb,uEnvMix);if(uKlar>.01)c=mix(c,klar(d,uSunDir)*(d.y<0.?.55:1.),uKlar*.62*smoothstep(-.12,.04,d.y));return c;}
vec3 amb(vec3 n){return uSunCol*max(uSunDir.y,0.)*vec3(.098,.092,.080)*(1.-n.y)+max(vec3(0.),uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y));}
// Schatten: vier weite Proben fragen, ob das Hindernis weit weg ist. Nah: scharf, weit weg: weich
float shadow(vec3 p,vec3 n){if(uShadowK.w<.5)return 1.;vec3 s=(uShadowM*vec4(p+n*uShadowK.y,1.)).xyz;vec2 e=abs(s.xy-.5);float rim=smoothstep(.5,.43,max(e.x,e.y));if(rim<=0.||s.z>1.)return 1.;
 float t=uShadowK.x,w=t*5.,e4=texture(uShadow,s)+texture(uShadow,vec3(s.xy+vec2(w,w*.6),s.z))+texture(uShadow,vec3(s.xy+vec2(-w*.6,w),s.z))+texture(uShadow,vec3(s.xy+vec2(-w*.2,-w),s.z));
 if(e4>3.999)return 1.;if(e4<.001)return 1.-rim; // ringsum gleich: fertig, nur am Rand des Schattens wird genau gerechnet
 float far=0.;for(int i=0;i<4;i++){float a=float(i)*1.5708+.6;far+=1.-texture(uShadow,vec3(s.xy+vec2(cos(a),sin(a))*w,s.z-uShadowK.z));}far*=.25;
 float r=mix(t*.75,t*4.6,far),o=0.;for(int i=0;i<9;i++){float f=float(i)+.5,a=f*2.39996,q=sqrt(f/9.);o+=texture(uShadow,vec3(s.xy+vec2(cos(a),sin(a))*q*r,s.z));}return mix(1.,o/9.,rim);}
// feine Unebenheiten aus einer Höhe h (Meter), weiter weg blenden sie aus, damit nichts flimmert.
// Steigungen aus vQ (Ort ab Kamera): vP ist Kilometer vom Start weg so grob gerundet, dass zwei Bildpunkte nah an der Kamera denselben Ort haben. Dann ist alles null und normalize ergibt kaputte, weisse Punkte
void bump(float h,float fade){vec3 a=dFdx(vQ),b=dFdy(vQ),r1=cross(b,gN),r2=cross(gN,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*fade,n=abs(d)*gN-g;float l=dot(n,n);if(l>1e-30)gN=n*inversesqrt(l);}
// Relief aus einem echten Oberflächenbild: t.xy Normale, uv dieselben Koordinaten wie beim Lesen
uniform sampler2D uStrA,uStrN,uGraA,uGraN,uFelA,uFelN,uMauA,uMauN;
void relief(vec4 t,vec2 uv,float k){vec3 a=dFdx(vQ),b=dFdy(vQ);vec2 p=dFdx(uv),q=dFdy(uv);vec3 r1=cross(b,gN),r2=cross(gN,a),T=r1*p.x+r2*q.x,B=r1*p.y+r2*q.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));vec2 n=(t.xy*2.-1.)*k;gN=normalize(gN+(T*n.x+B*n.y)*m);}
void start(){gN=normalize(vN);vec3 v=uCam-vP;if(dot(gN,v)<0.)gN=-gN;gR=.85;gM=0.;gT=0.;gA=1.;gE=vec3(0.);gW=0.;}
vec2 brdf(float r,float nv){vec4 a=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float b=min(a.x*a.x,exp2(-9.28*nv))*a.x+a.y;return vec2(-1.04,1.04)*b+a.zw;}
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),a=max(r*r,.002),q=nh*nh*(a*a-1.)+1.,D=a*a/(3.14159*q*q),vh=max(dot(V,H),.05);return D/(4.*vh*vh*(r+.5));}
vec3 head(vec3 p,out vec3 L){vec3 o=uCar+uF*1.7+vec3(0.,.68,0.);L=o-p;L/=max(length(L),.01);return vec3(1.,.93,.80)*lamp(p)*uBeam.x;}
vec3 pbr(vec3 alb,vec3 p){
 vec3 V=normalize(uCam-p),N=gN;float nv=max(dot(N,V),.02),nl=dot(N,uSunDir),r=clamp(gR,.03,1.),sh=nl>-.2||gT>0.?shadow(p,gN):0.;if(gT>.35)sh=mix(sh,1.,.30);vec3 f0=mix(vec3(.04),alb,gM),dif=alb*(1.-gM);
 float w=gT*.6,wr=max(0.,(nl+w)/(1.+w));vec3 sun=uSunCol*.3183;
 vec3 c=dif*(amb(N)*gA+sun*wr*sh+gE);
 if(gT>0.)c+=dif*vec3(1.25,1.2,.7)*gT*(sun*sh*(pow(max(dot(-V,uSunDir),0.),4.)*1.6+.35*max(-nl,0.))+amb(-N)*.3);
 vec3 R=reflect(-V,N);vec2 ab=brdf(r,nv);vec3 F=f0*ab.x+ab.y;float hz=clamp(1.+1.4*R.y,.25,1.);float bl=gT>.05?.22:1.;/* Laub: viele kleine Flächen in alle Richtungen, als ein Spiegel gerechnet würde es bei Regen grau */c+=env(R,r*(1.7-.7*r)*6.5)*F*gA*bl*mix(1.,hz,step(.3,r));c+=uSunCol*max(nl,0.)*sh*min(ggx(N,V,uSunDir,r),30.)*F/max(ab.x+ab.y,.05)*.9*vec3(1.);
 if(uOn>.01){vec3 L,h=head(p,L);float k=max(dot(N,L),0.);k=mix(k,(k+.35)/1.35,gT);k=.16*step(0.,dot(N,L))+.84*sqrt(k);c+=dif*h*k+h*k*min(ggx(N,V,L,max(r,.12)),6.)*F*.25*bl;
  vec3 q=p-uCar;float z=max(2.-uBox.y-dot(q,uF),0.),x=dot(q,uR);c+=dif*vec3(1.,.05,.03)*uOn*uBeam.y*(.5+1.6*uBrake)*smoothstep(1.9,2.8,z)*exp(-max(z-2.,0.)/(2.2+uBrake*2.))*exp(-x*x/(2.+z*.8))*smoothstep(3.,0.,abs(q.y));}
 else if(uBrake>.01){vec3 q=p-uCar;float z=max(2.-uBox.y-dot(q,uF),0.),x=dot(q,uR);c+=dif*vec3(1.,.05,.03)*uBeam.y*uBrake*smoothstep(1.9,2.8,z)*exp(-max(z-2.,0.)/3.)*exp(-x*x/(2.+z*.8))*smoothstep(3.,0.,abs(q.y));}
 if(uFire>.01){vec3 q=p-uCar+uF*2.35-vec3(0.,.35,0.);float e=dot(q,q);c+=dif*vec3(1.,.44,.13)*uFire*5.*(.25+.75*max(dot(N,-q)/sqrt(e+.01),0.))/(.35+e*1.5)*smoothstep(26.,4.,e);} // Schein der Auspuffflamme
 if(uSir.w>.01){vec3 q=p-uSir.xyz;float e=dot(q,q);c+=dif*vec3(1.,.035,.025)*uSir.w*drehlicht(q)*(.25+.75*max(dot(N,-q)/sqrt(e+.01),0.))*4.2/(1.+e*.035)*(uBeam.z*1.4+.10);} // roter Schein der Sirene auf Strasse und Häusern
 if(uBlaze>.01){vec3 q=p-uCar;c+=dif*vec3(1.,.42,.10)*3.*uBlaze*(.2+.8*max(dot(N,normalize(uF*1.4+vec3(0.,1.1,0.)-q)),0.))*exp(-dot(q,q)/30.);}
 return c;}
// Dunst: die Farbe kommt aus dem Himmel in dieser Richtung, gegen die Sonne heller
// Himmel mit dunkler Baumreihe am Horizont: das spiegelt sich in Lack und Scheiben
vec3 umg(vec3 d,float l){vec3 c=env(d,l);float h=.05+.22*texture2D(uGrit,vec2(atan(d.x,-d.z)*1.2,.37)).a;return mix(c,(amb(vec3(0.,.3,0.))+uSunCol*.12)*vec3(.050,.056,.036),smoothstep(h+.018,h-.018,d.y)*smoothstep(-.06,.0,d.y)*.90);}
vec3 haze(vec3 c,vec3 p){c=min(max(vec3(0.),c),vec3(400.));/* fängt ungültige Zahlen ab, sonst macht der Schein daraus weisse Flecken */vec3 d=p-uCam;float l=length(d),k=1.-exp(-pow(l*mix(mix(.0040,.0020,uDay),.0062,uWet)*(uHaze*.9+.1),1.5));if(k<.0015)return c;d/=l;vec3 f=env(vec3(d.x,max(d.y,.03)+.02,d.z),5.)*uAir;f+=uSunCol*mix(.02,.010,uKlar)*pow(max(dot(d,uSunDir),0.),6.);return mix(c,f,k);}
float dist(){return distance(vP,uCam);}
`;
const GRASS = `vec4 g=texture2D(uGrit,vP.xz*.36),g2=texture2D(uGrit,vP.xz*.055),g3=texture2D(uGrit,vP.xz*1.9),r=texture2D(uGrit,vec2(vP.x+vP.z,vP.y*1.5)*.085),q=texture2D(uGrit,vec2(vP.x-vP.z,vP.y*1.3)*.31+.2);`;
export const REAL = {
  // Asphalt: Körner von wenigen Millimetern, glatter gefahrene Spuren, Risse, bei Nässe Pfützen mit Ringen der Regentropfen
  road: `start();gN=normalize(vN);if(gN.y<0.)gN=-gN;float d=vU.x,s=vU.y,D=dist(),fine=smoothstep(26.,3.,D);vec4 g=texture2D(uGrit,vec2(d,s)*.42),f=texture2D(uGrit,vec2(d,s)*1.6),g2=texture2D(uGrit,vec2(d*.13+.3,s*.045)),g3=texture2D(uGrit,vec2(d,s)*.11);
   float tr=exp(-sq((abs(abs(d)-2.7)-.82)/.36)),crack=smoothstep(.86,.97,g3.b)*smoothstep(.45,.7,g2.a),old=smoothstep(.52,.66,vn(vec2(d*.35,s*.03)));
   vec2 ru=vec2(d,s)/3.4,rv=vec2(s,d)/7.9+.37;vec3 ta=texture2D(uStrA,ru).rgb,tb=texture2D(uStrA,rv).rgb;vec4 tn=texture2D(uStrN,ru);{vec3 av=texture2D(uStrA,ru,5.).rgb;ta=mix(max(ta,av*.74),ta,smoothstep(.56,.68,vn(vec2(d*.22+4.,s*.035))));}vec3 c=mix(ta,tb,.25+.35*smoothstep(.35,.65,g2.a))*mix(vec3(1.06,1.08,1.14),vec3(1.03,1.03,1.03),uDay)*(.70+.60*g2.a);c+=(smoothstep(.62,.9,f.r)*.10-smoothstep(.40,.15,f.r)*.05)*fine;c*=1.-.26*tr*(.6+.6*g2.a);c*=1.-.12*exp(-sq((abs(d)-2.7)/.5))*g3.a;c*=mix(1.,.80,old);
   float wr=smoothstep(.12,.42,g.r*.7+g2.a*.5-.12),w=.012*D*.12+.01,y=smoothstep(.085+w,.085,abs(d))*wr,e=smoothstep(.07+w,.07,abs(abs(d)-5.3))*wr,ln=max(y,e);c=mix(c,vec3(.74,.53,.20)*(.75+.35*g.r),y*.86);c=mix(c,vec3(.74,.73,.69)*(.78+.3*g.r),e*.82);
   float L=vC.b-1.;if(L>.5){if(vC.g>2.5){float k=step(.5,fract(d*.8))*step(abs(d),5.2)*wr;c=mix(c,vec3(.80,.81,.80),k);ln=max(ln,k);}else if(vC.g>1.5)c=mix(vec3(.08),vec3(.9),mod(floor(d)+floor(s),2.));}
   if(vC.r>1.5){float dn=mix(.08,.75,smoothstep(2.,5.9,abs(d)))*(.35+.9*vn(vec2(d*.7,s*.22)));vec2 q=vec2(d,s)*8.5,id=floor(q),fr=fract(q)-.5-(vec2(h1(id+7.),h1(id+3.))-.5)*.5;float a=h1(id)*6.3;fr=vec2(fr.x*cos(a)-fr.y*sin(a),fr.x*sin(a)+fr.y*cos(a));float k=step(h1(id+1.),dn*1.15+.05)*smoothstep(.3,.22,length(fr*vec2(1.,1.7)));c=mix(c,vec3(.93,.70,.78)*(.8+.25*h1(id+5.)),mix(k,dn*.32,smoothstep(14.,40.,D)));}
   if(vC.r<.99){float k=1.-vC.r,sm=smoothstep(.34,.72,vn(vec2(d*.32+s*.05,s*.11))*.62+smoothstep(1.5,5.8,abs(d))*.62);c=mix(c,vec3(.62,.44,.28)*(.8+.4*g.r),sm*k*.94);}
   gR=clamp(tn.b*1.08-.16*tr-.08*g2.a-.24*ln,.3,1.);float edge=smoothstep(4.6,6.,abs(d));gA=1.;
   float pu=0.;if(uWet>.01){pu=smoothstep(.42,.74,vn(vec2(d*.45+9.,s*.09))*.62+.24*vn(vec2(d*.9,s*.4))+.14*vn(vec2(d*3.1,s*1.3))+tr*.05-old*.03+(g2.a-.5)*.10)*uWet;float damp=uWet*(1.-.35*g2.a);c*=1.-.46*damp;gR=mix(gR,.36+.2*f.r,damp);gR=mix(gR,.05,pu);}
   relief(tn,ru,1.7*(1.-.6*ln)*(1.-pu));bump(f.r*.0016*(1.-pu),fine);
   if(pu>.01){vec2 q=vec2(d,s)*2.4;for(int i=0;i<2;i++){vec4 o=ring(q,float(i));float r=length(o.xy),l=r-o.z*o.w;gN.xz+=normalize(o.xy+.001)*sin(l*42.)*smoothstep(.07,0.,abs(l))*(1.-o.z)*.12*pu*smoothstep(30.,6.,D);q=mat2(.62,-.78,.78,.62)*q*1.37+3.1;}gN.xz+=(vec2(vn(vP.xz*3.+uT*.8),vn(vP.xz*3.-uT*.7+9.))-.5)*.012*pu;gN=normalize(gN);}
   if(L>.5){float q=mod(s,20.)-10.;gE=vec3(1.,.72,.40)*uBeam.z*exp(-q*q/34.-sq(abs(d)-4.6)/9.);}
   {vec3 L=vP-uCar;float e=max(abs(dot(L,uR))-uBox.x,abs(dot(L,uF))-uBox.y);gA*=1.-.80*smoothstep(.45,-.20,e)*smoothstep(1.2,.2,abs(L.y));}
   vec3 o=pbr(lin(c),vP);float refl=max(pu,uWet*.35);gl_FragColor=vec4(haze(o,vP),1.-.95*refl*smoothstep(90.,40.,D));`,
  wall: `start();float s=vU.y,h=vU.x,D=dist(),fine=smoothstep(40.,5.,D);vec4 g=texture2D(uGrit,vec2(s,h)*.21),g2=texture2D(uGrit,vec2(s,h)*.05+.4),f=texture2D(uGrit,vec2(s,h)*1.3);vec2 mu=vec2(s,h)/2.3;vec4 mn=texture2D(uMauN,mu);vec3 c=texture2D(uMauA,mu).rgb*(.80+.45*g2.a);float moss=smoothstep(.52,.80,g2.a+h*.06-.05);c=mix(c,vec3(.23,.27,.13)*(.55+.9*g.r),.55*moss);c*=mix(.72,1.,smoothstep(0.,.5,2.62-h));
   if(h>2.601)c=vec3(.52)*(.6+.6*texture2D(uGrit,vP.xz*.4).r);gR=mn.b;if(uWet>.01){float k=uWet*(.5+.5*g2.a);c*=1.-.35*k;gR=mix(gR,.42,k);}if(h<=2.601)relief(mn,mu,1.25);bump(f.r*.002,fine);gT=moss*.15;gl_FragColor=vec4(haze(pbr(lin(c),vP),vP),1.);`,
  // Leitplanken, Masten, Balken: verzinktes Blech ist glatter, Holz und Beton rau
  solid: `start();vec3 k=vC;if(abs(k.g-.025)<.003&&abs(k.b-.05)<.004)k=vec3(.42,.45,.50);float m=max(k.r,max(k.g,k.b)),D=dist();bool zinc=k.b>k.r*1.25&&m<.8;vec2 q=abs(gN.y)>.7?vP.xz:vec2(vP.x+vP.z,vP.y);vec4 g=texture2D(uGrit,q*.32),f=texture2D(uGrit,q*1.7);vec3 c=zinc?mix(vec3(dot(k,vec3(.333))),k,.22)*mix(1.25,.92,uDay):k*1.35;c=min(c,vec3(.92))*(.78+.26*g.r+.2*g.a);gR=zinc?.38+.35*g.a+.12*f.r:.82+.12*f.r;gM=zinc?.55:0.;if(uWet>.01){gR=mix(gR,gR*.45,uWet*.8);c*=1.-.2*uWet;}bump(f.r*.0012+g.r*.0015,smoothstep(20.,3.,D));vec3 o=pbr(lin(c),vP);if(m>1.3)o+=lin(min(k,vec3(3.)))*uBeam.w;gl_FragColor=vec4(haze(o,vP),1.);`,
  ground: `start();if(gN.y<0.)gN=-gN;float D=dist();${GRASS}vec2 gu=vP.xz/2.7,fu=vec2(vP.x*.8+vP.z*.6,vP.y*1.05)/6.5;vec4 gn=texture2D(uGraN,gu),fn=texture2D(uFelN,fu);vec3 e=mix(texture2D(uGraA,gu).rgb,texture2D(uGraA,vP.zx/9.1+.3).rgb,.35)*mix(vec3(.42,.64,.27),vec3(.62,.74,.34),smoothstep(.34,.74,g2.a+(g.a-.5)*.5))*(.80+.40*g.r)*mix(vec3(1.),vC,.06),f=mix(texture2D(uFelA,fu).rgb,texture2D(uFelA,fu.yx*.37+.6).rgb,.3)*(.72+.5*g2.a);
   if(vC.r<.5)e*=vec3(.50,.46,.40);f=mix(f,vec3(.25,.29,.13)*(.6+.8*g.r),.6*smoothstep(.52,.76,g2.a+gN.y*.28));float k=smoothstep(.62,.80,gN.y+(g.a-.5)*.30+(fn.b-.8)*.4);e=mix(f,e,k);gT=.30*k;gR=mix(fn.b,min(1.,gn.b*1.25),k);if(uWet>.01){e*=1.-.32*uWet;gR=mix(gR,gR*.62,uWet*.7);}gA=.78+.22*g.r;if(k>.5)relief(gn,gu,1.5);else relief(fn,fu,1.9);gl_FragColor=vec4(haze(pbr(lin(min(e,vec3(.9))),vP),vP),1.);`,
  // Bäume und Büsche sind Bilder: die Normale wird wie bei einer Kugel gewölbt, Licht scheint durch die Blätter
  sprite: `vec3 nr;float echt;vec4 t=pick(vU,vC,nr,echt);float D=dist();if(t.a<mix(.46,.28,smoothstep(12.,90.,D)))discard;start();vec3 c=t.rgb*min(vC,vec3(1.35));float m=max(t.r,max(t.g,t.b)),pink=echt>1.5?smoothstep(.02,.10,min(t.r-t.g,t.b-t.g*.98)):0.,grn=max(smoothstep(0.,.05,t.g-max(t.r,t.b)*.92),pink);vec2 dx=dFdx(vU),q=fract(vU*vec2(4.,2.))-.5;vec3 X=normalize(dFdx(vQ)*dFdy(vU).y-dFdy(vQ)*dx.y+vec3(1e-6)),V=normalize(uCam-vP),up=vec3(0.,1.,0.);if(dot(X,cross(up,V))<0.)X=-X;float hf=texture2D(uGrit,vU*7.).r;
   if(echt>.5){vec2 n=nr.xy*2.-1.;
#if ART>1
     n=vec2(hf-.5,texture2D(uGrit,vU*9.+.3).r-.5)*1.3;nr.b=.55+.45*smoothstep(.1,.7,m);
#endif
     gN=normalize(X*(n.x*.8+q.x*1.1)+up*(n.y*.6+.45+q.y*.35)+V*.6);gT=max(.12,.42*grn);gR=mix(.88,.55,grn);gA=nr.b;c*=mix(vec3(1.),mix(vec3(.84,.92,.62),vec3(1.02,.95,.97),pink),grn);if(pink>.4)gT=mix(1.,.6,uKlar);if(echt>1.5)c=mix(c,max(mix(vec3(dot(c,vec3(.333))),c,1.9),0.)*vec3(.70,.63,.66),uKlar);}
   else if(grn>.3){gN=normalize(V*.55+vec3(0.,.55+q.y*.5,0.)+X*q.x*1.3+(hf-.5)*.7);gT=.75;gR=.62+.2*hf;gA=.55+.45*smoothstep(.02,.35,m);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.88)*vec3(1.18,1.08,.82)*1.5;}else{gR=.55;c*=1.1;}if(uWet>.01)gR=mix(gR,.32,uWet*.7);gl_FragColor=vec4(haze(pbr(lin(min(c,vec3(.95))),vP),vP),1.);`,
  // Häuser: Wände rau, Scheiben glatt und spiegelnd, Leuchtreklame leuchtet
  city: `start();vec2 gq=abs(gN.y)>.7?vP.xz:vec2(vP.x+vP.z,vP.y);vec4 t=texture2D(tMap,vU,.3);float D=dist();vec4 g=texture2D(uGrit,gq*.16),f=texture2D(uGrit,gq*1.1),g2=texture2D(uGrit,vec2(vP.x-vP.z,vP.y*.4)*.05);float l=max(t.r,max(t.g,t.b)),sat=l-min(t.r,min(t.g,t.b)),glow=smoothstep(.62,.82,l)*mix(.55,1.,smoothstep(.1,.35,sat)),pane=smoothstep(.05,.09,t.b-t.r)*smoothstep(.62,.45,l);
   vec3 vc=vC;if(uPale>1.5){float li=0.;if(vC.b<.01){li=vC.g;vc=vec3(vC.r);}else if(vC.g>1.9){li=1.;vc=vC*.25;}gE=vec3(1.,.90,.72)*uBeam.z*2.2*li*(.55+.45*gN.y);}vec3 c=t.rgb*vc*(uPale>1.5?1.75:mix(1.75,1.25,uPale))+.02;if(uPale>1.5&&uDay>.01){float k=LAMP*uDay;c=mix(c,vec3(.16,.20,.23)*(l*1.2-.2),k);glow*=(1.-.93*k)*(1.-.65*uDay);pane=max(pane,k*.8);}if(uPale>.5&&uPale<1.5&&uDay>.01){float k=uDay*step(.5,vU.y)*smoothstep(.45,.62,l);c=mix(c,vec3(.15,.19,.23),k);glow*=1.-k;pane=max(pane,k*.9);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.9,1.85,1.75)+.05,uDay*step(.5,vU.y)*(1.-pane)*.8);}if(uPale<.5){float gr=smoothstep(.02,.10,t.g-max(t.r,t.b)*1.02)*smoothstep(.55,.40,l);c=mix(c,vec3(.34,.44,.20)*(l*2.6)*(.5+f.r),gr);gT=.4*gr;}c*=(.74+.3*g.r+.22*g2.a);gR=.86-.18*g2.a;gR=mix(gR,.10,pane);if(uWet>.01)gR=mix(gR,gR*.6,uWet*.6);if(uPale>1.5){float hl=dot(texture2D(tMap,vU,-.5).rgb,vec3(.4,.5,.1));gR=clamp(gR+(.32-hl)*.45,.35,1.);float dach=smoothstep(.2,.4,abs(gN.y));gR=mix(gR,.46+.25*g2.a,dach*.8);gM=.25*dach;bump(hl*.055,smoothstep(34.,6.,D)*(1.-pane));}bump(f.r*.002+g.r*.004,smoothstep(22.,4.,D)*(1.-pane));gE*=1.-.85*glow;vec3 o=pbr(lin(min(c,vec3(.9)))*(1.-.6*glow),vP);o+=lin(min(t.rgb*vc,vec3(1.1)))*glow*uBeam.w;gl_FragColor=vec4(haze(o,vP),1.-.5*pane*smoothstep(60.,30.,D));`,
  water: `start();gN=vec3(0.,1.,0.);float D=dist();vec2 p=vP.xz;gN.xz+=((vec2(vn(p*.9+uT*.5),vn(p*.9-uT*.45+7.))-.5)*.10+(vec2(vn(p*3.1+uT*1.1),vn(p*3.1-uT*.9+3.))-.5)*.05*smoothstep(40.,5.,D))*WAVE;gN=normalize(gN);gR=.05+.10*smoothstep(20.,160.,D);`,
  carpaint: `if(!gl_FrontFacing){gl_FragColor=vec4(.0015,.002,.003,1.);return;}start();if(uDach.w>.01){vec3 q=uDach.xyz-vP;gE=vec3(1.,.90,.72)*uDach.w*exp(-dot(q.xz,q.xz)/70.)*(.45+.55*vN.y);}gN=normalize(vN);float D=dist(),k=vU.x;vec4 f=texture2D(uGrit,vec2(vP.x+vP.y,vP.z-vP.y)*.9),g=texture2D(uGrit,vec2(vP.x+vP.y*.7,vP.z+vP.y*.7)*.23);vec3 c=lin(vC)*mix(1.,.80,smoothstep(.45,.85,min(vC.r,min(vC.g,vC.b)))),V=normalize(uCam-vP);float sm=.06*smoothstep(.5,.8,g.a);
   if(uLack<-.8){if(k>3.5){gR=.05;gM=1.;c=vec3(.86);}else if(k>2.5){gR=.30;gM=.9;}else if(k>1.5)gR=.90;else gR=k<.5?.40:.62;if(k<3.5)c=pow(c,vec3(.78))*1.22;gE+=amb(vec3(0.,1.,0.))*.75+vec3(.10,.11,.135);/* gestreutes Licht im Innenraum, nachts der Schein der Instrumente *//* Cockpit: ohne Körnung, sie würde bei Tempo wandern */}else if(k>.5&&k<1.5){gR=.58+.18*f.r;c*=1.15;bump(f.r*.0006,smoothstep(7.,1.5,D));}else if(uLack<-.3||k>1.5&&k<2.5){gR=.92-.1*g.a;c*=1.5;bump(f.r*.0010,smoothstep(7.,1.5,D));}else if(k>2.5){gR=.22+.22*g.a;gM=.92;c=c*.9+.03;}else{gR=.34;gM=.30;}
   if(uWet>.01)gR=mix(gR,gR*.55,uWet);gA=.55+.45*smoothstep(-.9,.1,gN.y);vec3 o=pbr(c,vP);if(k<.5&&uLack>-.3){float nv=max(dot(gN,V),.02),F=.075+.925*pow(1.-nv,4.4),r=.018+sm*.6;vec3 R=reflect(-V,gN);o=o*(1.-F)+umg(R,r*7.)*F*gA+uSunCol*max(dot(gN,uSunDir),0.)*shadow(vP,gN)*min(ggx(gN,V,uSunDir,.06),80.)*.06;}
   if(uLack<-.8&&k>3.5){vec3 R=reflect(-V,gN);float az=atan(R.x,R.z),h=.030*texture2D(uGrit,vec2(az*.9,.3)).a+.014*texture2D(uGrit,vec2(az*4.,.6)).b-.075;vec3 u=amb(vec3(0.,1.,0.)),sk=env(normalize(vec3(R.x,.22+abs(R.y+.07)*1.2,R.z)),2.),bo=mix(u*vec3(.26,.30,.24),u*.46,smoothstep(.35,.12,abs(az)-.1));o=mix(bo+vec3(.004),sk*.85,smoothstep(h-.004,h+.004,R.y));}/* Spiegel: Himmel, Hügel, Strasse. Die echte Umgebung hinten wäre nur ein dunkler Rand */
   if(uChar>.01)o=mix(o,vec3(.004)+vec3(.8,.2,.03)*uBlaze*.2,uChar*.95*smoothstep(3.1,2.3,distance(vP.xz,uCar.xz)));gl_FragColor=vec4(haze(o,vP),1.);`,
  plain: (alb, extra = '') => `start();float D=dist();vec4 g=texture2D(uGrit,vP.xz*.4),f=texture2D(uGrit,vP.xz*1.7),g2=texture2D(uGrit,vP.xz*.07);${alb}${extra}gl_FragColor=vec4(haze(pbr(lin(min(c,vec3(.95))),vP),vP),1.);`,
};
