import json; from PIL import Image, ImageDraw, ImageFilter, ImageChops
H=json.load(open('head.json')); R=600; out={}
for id,h in H.items():
    im=Image.open(f'../view/L_{id}.png').convert('RGB'); st=[]
    for i,(y0,y1) in enumerate(h['crop']):
        t=round((1.2-y1)*R)+i*720; b=round((1.2-y0)*R)+i*720; c=im.crop((0,t,1260,b)); W,HH=c.size; px=lambda x:(x+1.05)*R; py=lambda y:(y1-y)*R
        if i==1 and id in('r32','kaze','delo'):
            m=Image.new('L',c.size,0); d=ImageDraw.Draw(m)
            if id=='r32':
                # vier runde rote Gläser, die Rückfahrlampen dazwischen bleiben hell
                for x,y in [(-.612,.69),(-.392,.69),(.612,.69),(.392,.69)]:
                    r=.08; d.ellipse([px(x-r),py(y+r),px(x+r),py(y-r)],fill=255)
            elif id=='delo':
                for s in(-1,1): d.rectangle(sorted([px(s*.36),px(s*.72)])[:1]+[py(.73)]+sorted([px(s*.36),px(s*.72)])[1:]+[py(.60)],fill=255)
            else:
                for s in(-1,1):
                    for x,y in [(.58,.73),(.457,.733)]:
                        r=.048; d.ellipse([px(s*x-r),py(y+r),px(s*x+r),py(y-r)],fill=255)
            g=c.convert('L'); g=g.point(lambda v:min(255,int(60+v*.85)) if id=='kaze' else (0 if v<70 else min(255,v+60)) if id=='delo' else v); red=Image.merge('RGB',(g.point(lambda v:min(255,int(70+v*.72))),g.point(lambda v:int(max(0,v-90)*.35)),g.point(lambda v:int(max(0,v-90)*.35)))); c=Image.composite(red,c,m.filter(ImageFilter.GaussianBlur(1.2)))
        st.append(c.resize((840,round(HH*840/W)),Image.LANCZOS))
    a=Image.new('RGB',(840,sum(s.size[1] for s in st))); y=0
    for s in st: a.paste(s,(0,y)); y+=s.size[1]
    a.save(f'lamp_{id}.webp',quality=80,method=6); a.save(f'lamp_{id}.png'); out[id]=[s.size[1] for s in st]
json.dump(out,open('lamps.json','w')); print(out)
W=Image.new('RGB',(1680,1500)); y=[0,0]
for k,id in enumerate(H): a=Image.open(f'lamp_{id}.png'); c=k%2; W.paste(a,(840*c,y[c])); y[c]+=a.size[1]+8
W.save('lamps.png')
