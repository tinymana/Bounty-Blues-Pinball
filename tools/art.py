"""Prepares the supplied key art for the web. Usage: python3 tools/art.py <uploads dir>"""
import sys, os
from PIL import Image, ImageDraw
U = sys.argv[1]; O = 'public/art'; os.makedirs(O, exist_ok=True)
SRC = dict(title='030bbb34-image.png', club='6fe7fae0-image.png', orbit='2b8278b4-image.png', freeway='8738f54e-image.png', boarding='2d79fd6a-image.png')
im = {k: Image.open(f'{U}/{v}').convert('RGB') for k, v in SRC.items()}
for k, i in im.items():
    i.save(f'{O}/{k}.webp', quality=80, method=6)
    i.resize((836, 470), Image.LANCZOS).save(f'{O}/{k}-s.webp', quality=74, method=6)
logo = Image.open(f'{U}/2c47a804-image.png'); bb = logo.getbbox(); logo = logo.crop(bb); logo.thumbnail((1000, 1000), Image.LANCZOS); logo.save(f'{O}/logo.webp', quality=88, method=6)
def crop(k, box, name, size): im[k].crop(box).resize(size, Image.LANCZOS).save(f'{O}/{name}.webp', quality=82, method=6)
crop('title', (1130, 20, 1610, 500), 'nova-cool', (320, 320))
crop('club', (280, 90, 640, 450), 'nova-happy', (320, 320))
crop('freeway', (900, 60, 1210, 370), 'nova-fierce', (320, 320))
crop('orbit', (330, 440, 570, 680), 'nova-worried', (320, 320))
crop('boarding', (640, 30, 910, 300), 'nova-dash', (320, 320))
# the right side of the title art, clear of the lettering, for playfields and backdrops
sk = im['title'].crop((815, 0, 1672, 941)); sk.save(f'{O}/skyline.webp', quality=80, method=6); sk.resize((428, 470), Image.LANCZOS).save(f'{O}/skyline-s.webp', quality=74, method=6)
# title art without lettering is used full-bleed on phones: a portrait slice centred on Nova
im['title'].crop((1090, 0, 1590, 941)).save(f'{O}/title-p.webp', quality=80, method=6)
b = im['title'].crop((523, 544, 939, 960 if im['title'].height >= 960 else 941)); b2 = Image.new('RGB', (416, 416)); b2.paste(b, (0, 0)); b2.paste(b.crop((0, b.height - 19, 416, b.height)), (0, b.height)); b2.resize((256, 256), Image.LANCZOS).save(f'{O}/ball.webp', quality=88)
crop('club', (610, 215, 920, 455), 'stage', (512, 396))
print({f: os.path.getsize(f'{O}/{f}') // 1024 for f in sorted(os.listdir(O))})
