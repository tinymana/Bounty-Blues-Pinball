import json,sys
from PIL import Image,ImageDraw
d=json.load(open(sys.argv[1]));S=22
im=Image.new('RGB',(int(22*S)*len(d),int(43.5*S)),(18,20,48));g=ImageDraw.Draw(im)
for k,e in enumerate(d):
    ox=(k*22+10.2)*S
    X=lambda x:ox+x*S
    Y=lambda y:(42.6-y)*S
    for h in e['heat']: g.point((X(h[0]),Y(h[1])),fill=(70,90,170) if not h[2] else (150,110,60))
    for c in e['cols']:
        col={0:(252,233,191),1:(255,120,40)}[c['l']]
        if c['k']==1: g.ellipse([X(c['ax']-c['r']),Y(c['ay']+c['r']),X(c['ax']+c['r']),Y(c['ay']-c['r'])],outline=col,width=2)
        else: g.line([X(c['ax']),Y(c['ay']),X(c['bx']),Y(c['by'])],fill=col if not c['mv'] else (90,255,140),width=max(2,int(c['r']*2*S)))
    for r in e['rails']: g.line([(X(p[0]),Y(p[1])) for p in r],fill=(255,210,63),width=2)
    for p in e['pts']: 
        g.ellipse([X(p[1])-6,Y(p[2])-6,X(p[1])+6,Y(p[2])+6],outline=(90,255,240)); g.text((X(p[1])+7,Y(p[2])-5),p[0],fill=(90,255,240))
    for s in e['stuck']: g.text((X(s[0])-3,Y(s[1])-5),'X',fill=(255,40,40))
    g.text((X(-9),Y(42.3)),e['id'],fill=(255,255,255))
im.save(sys.argv[2])
