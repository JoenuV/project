# streife_bild.py: Lampenbild des Streifenwagens (vorn oben, hinten unten), 1260 breit = 2.1 m. Ausschnitt aus head.json (pack.mjs)
import json,math
from PIL import Image,ImageDraw,ImageFont,ImageFilter
h=json.load(open('head.json'))['streife'];crop=h['crop'];K=.955;SS=3;PX=600*SS;HW=1.05;W=int(2.1*PX);H=[int((c[1]-c[0])*PX) for c in crop];print(crop,h['crop'])
im=Image.new('RGB',(W,sum(H)),(14,15,19));d=ImageDraw.Draw(im)
def P(x,y,f):
    x*=K;y*=K;return(((x if f else -x)+HW)*PX,(H[0] if f else 0)+(crop[f][1]-y)*PX)
def box(x0,y0,x1,y1,f):
    a=P(x0,y0,f);b=P(x1,y1,f);return[min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1])]
def kreis(x,y,r,f,c): q=P(x,y,f);r*=K*PX;d.ellipse([q[0]-r,q[1]-r,q[0]+r,q[1]+r],fill=c)
F='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
def schild(y0,y1,w,f):
    b=box(-w,y0,w,y1,f);d.rectangle(b,fill=(236,238,234));d.rectangle([b[0]+4,b[1]+4,b[2]-4,b[3]-4],outline=(190,194,190),width=4);g=(18,70,48);hh=b[3]-b[1];ww=b[2]-b[0];o=ImageFont.truetype(F,int(hh*.27));d.text((b[0]+ww*.5,b[1]+hh*.20),'品川 88',font=o,fill=g,anchor='mm',stroke_width=2,stroke_fill=g);n=ImageFont.truetype(F,int(hh*.60));d.text((b[0]+ww*.57,b[1]+hh*.65),'31-31',font=n,fill=g,anchor='mm',stroke_width=7,stroke_fill=g);s=ImageFont.truetype(F,int(hh*.22));d.text((b[0]+ww*.10,b[1]+hh*.66),'に',font=s,fill=g,anchor='mm',stroke_width=2,stroke_fill=g)
    for x in(.22,.78):
        c=(b[0]+ww*x,b[1]+hh*.12);d.ellipse([c[0]-6,c[1]-6,c[0]+6,c[1]+6],fill=(150,150,150))
# --- vorn
for s in(-1,1):
    b=box(s*.372,.558,s*.80,.700,0);n=int(b[3]-b[1])
    for i in range(n):
        t=i/n;v=int(150+85*math.sin(t*3.1)**1.2);d.line([b[0],b[1]+i,b[2],b[1]+i],fill=(v-12,v-4,v+4))
    # Reflektoren mit Linsen
    for x,r in((.625,.052),(.500,.048)):
        q=box(s*(x-.056),.567,s*(x+.056),.691,0);d.rounded_rectangle(q,24,fill=(118,126,138));kreis(s*x,.629,r+.006,0,(60,66,76));kreis(s*x,.629,r,0,(196,206,216));kreis(s*x,.629,r*.72,0,(120,130,142));kreis(s*x,.629,r*.45,0,(240,246,250));kreis(s*(x+.008),.642,r*.16,0,(255,255,255))
    q=box(s*.378,.567,s*.436,.691,0);d.rounded_rectangle(q,14,fill=(172,182,192))
    for i in range(7):
        x=.382+i*.008;d.line([*P(s*x,.568,0),*P(s*x,.690,0)],fill=(120,130,140),width=3)
    # Ecke: Standlicht mit Riffelung
    q=box(s*.700,.562,s*.80,.696,0);d.rectangle(q,fill=(160,168,178))
    for i in range(12):
        x=.704+i*.0085;d.line([*P(s*x,.562,0),*P(s*x,.696,0)],fill=(120,128,138),width=4)
    d.line([*P(s*.697,.558,0),*P(s*.697,.700,0)],fill=(40,43,50),width=7);d.rectangle(b,outline=(20,21,26),width=11)
    # Blinker, Nebellampe
    q=box(s*.44,.392,s*.62,.440,0);d.rectangle(q,fill=(214,98,22))
    for i in range(15):
        x=.445+i*.012;d.line([*P(s*x,.392,0),*P(s*x,.440,0)],fill=(236,134,44),width=5)
    d.rectangle(q,outline=(120,48,10),width=7);q=box(s*.268,.276,s*.402,.334,0);d.rectangle(q,fill=(196,160,24))
    for i in range(11):
        x=.274+i*.0125;d.line([*P(s*x,.276,0),*P(s*x,.334,0)],fill=(226,196,62),width=6)
    d.rectangle(q,outline=(70,58,14),width=8)
# Grill: Waben
b=box(-.368,.558,.368,.700,0);g=Image.new('RGB',(int(b[2]-b[0]),int(b[3]-b[1])),(9,10,12));e=ImageDraw.Draw(g);r=.0135*K*PX;dx=r*math.sqrt(3);j=0;y=0
while y<g.height+r*2:
    x=(j%2)*dx/2
    while x<g.width+dx:
        p=[(x+r*1.02*math.cos(math.pi/6+k*math.pi/3),y+r*1.02*math.sin(math.pi/6+k*math.pi/3)) for k in range(7)];e.line(p,fill=(66,71,80),width=9,joint='curve');e.line([(a+2,c+3) for a,c in p],fill=(30,32,38),width=3);x+=dx
    y+=r*1.5;j+=1
im.paste(g,(int(b[0]),int(b[1])));d.rectangle(b,outline=(88,94,104),width=9);schild(.262,.427,.165,0)
# --- hinten
b=box(-.775,.612,.775,.815,1);d.rectangle(b,fill=(20,21,25))
for i in range(14):
    y=.628+i*.0125;d.line([*P(-.235,y,1),*P(.235,y,1)],fill=(33,35,41),width=9)
for s in(-1,1):
    q=box(s*.245,.618,s*.758,.810,1);d.rounded_rectangle(q,16,fill=(46,12,15));d.rounded_rectangle(q,16,outline=(10,10,12),width=10)
    for x in(.392,.612):
        kreis(s*x,.735,.082,1,(12,10,12));kreis(s*x,.735,.076,1,(150,16,20))
        for k,(rr,c) in enumerate(((.070,(196,24,26)),(.056,(158,16,20)),(.052,(206,28,28)),(.030,(120,12,16)),(.026,(232,48,42)),(.012,(255,120,104)))): kreis(s*x,.735,rr,1,c)
        for a in range(24):
            q1=P(s*x+math.cos(a/24*6.283)*.058*(1),.735+math.sin(a/24*6.283)*.058,1);q2=P(s*x+math.cos(a/24*6.283)*.069,.735+math.sin(a/24*6.283)*.069,1);d.line([*q1,*q2],fill=(140,14,18),width=4)
    q=box(s*.500,.624,s*.752,.650,1);d.rectangle(q,fill=(206,96,24));q=box(s*.300,.624,s*.492,.650,1);d.rectangle(q,fill=(206,212,218))
    for i in range(34):
        x=.302+i*.0134;d.line([*P(s*x,.624,1),*P(s*x,.650,1)],fill=(90,60,40) if x>.5 else (150,156,164),width=3)
schild(.640,.790,.165,1)
im=im.resize((W//SS,im.height//SS),Image.LANCZOS);im.save('streife.webp',quality=82,method=6);im.save('../n1.png');print(im.size)
