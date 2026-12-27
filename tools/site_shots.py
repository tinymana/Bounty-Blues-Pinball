from playwright.sync_api import sync_playwright
import io
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':430,'height':720},device_scale_factor=2); g=c.new_page()
    for e,t in [('club',.42),('streets',1.35),('freeway',.95),('spaceport',.4),('orbit',.5),('boarding',.1),('train',1.2),('scrapyard',.9),('casino',.45),('gates',.8),('mine',1.0),('reef',1.1),('core',.9)]:
        g.goto(f'http://127.0.0.1:5199/play/lab.html?env={e}'); g.wait_for_function('window.ready===true',timeout=60000)
        g.evaluate("(t)=>{R.hudTop=0.0;R.resize(innerWidth,innerHeight,2);step(.3);s.pf.launch(.82);step(t);for(let i=0;i<8;i++){s.tick();s.tick();s.tick();s.tick();R.frame(.016)}}",t)
        im=Image.open(io.BytesIO(g.screenshot())).convert('RGB'); im.resize((720,1206),Image.LANCZOS).save(f'public/art/shot-{e}.webp',quality=80,method=6)
    b.close()
