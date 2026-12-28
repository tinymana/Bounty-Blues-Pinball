from playwright.sync_api import sync_playwright
from PIL import Image
S=["TITLE","menu()","hub()","go('window')","go('cockpit')","go('comms')","go('kitchen')","garage('Table')","quick()","DOSSIER","EPI","COMIC","CUT","GAME","GAME2","BOARD","RECEIPT","PAUSE"]
import sys
W,H=386,540
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2,has_touch=True,is_mobile=True).new_page(); g.on('pageerror',lambda e:print('ERR',str(e)[:200]))
    shots=[]; sh=lambda n:(g.screenshot(path=f'/tmp/z{len(shots)}.png'),shots.append(n))
    g.goto('http://127.0.0.1:5199/play/'); g.wait_for_selector('.press',timeout=90000); g.wait_for_timeout(1500); sh('title')
    g.evaluate("__bb.save.tutorial=true;void __bb.act.newcareer()"); g.wait_for_selector('.comic'); g.wait_for_timeout(8500); sh('comic'); g.evaluate("document.querySelector('.skip').click();Object.assign(__bb.save.career,{credits:58632,chapter:2,rep:100,crew:['gasket','marlowe','pixel']})"); g.wait_for_timeout(400)
    for k in ["menu()","hub()","go('window')","go('cockpit')","go('comms')","garage('Ship')"]: g.evaluate("void __bb.act."+k); g.wait_for_timeout(600); sh(k)
    g.evaluate("void __bb.act.solo('undertaker')"); g.wait_for_timeout(500); sh('dossier'); g.evaluate("document.querySelector('.dossier .btn').click()"); g.wait_for_selector('.epi'); g.wait_for_timeout(1200); sh('epi'); g.evaluate("document.querySelector('.epi').click()"); g.wait_for_selector('.skip'); g.wait_for_timeout(5500); sh('intro comic'); g.evaluate("document.querySelector('.skip').click()")
    g.wait_for_function("__bb.game.running",timeout=30000); g.wait_for_timeout(1500); sh('game start'); g.wait_for_timeout(4500); g.evaluate("__bb.game.s.pf.launch(.8)"); g.wait_for_timeout(1500); sh('playing')
    g.evaluate("document.querySelector('#pz').click()"); g.wait_for_timeout(400); sh('pause'); g.evaluate("document.querySelector('[data-m=go]').click()")
    g.evaluate("__bb.game.s.finish(true)"); g.wait_for_selector('.cutaway.hit',timeout=30000); g.wait_for_timeout(600); sh('captured'); g.wait_for_selector('.comic',timeout=9000); g.wait_for_timeout(4000); sh('capture comic'); g.evaluate("document.querySelector('.skip').click()"); g.wait_for_selector('.stamp'); g.wait_for_timeout(1300); sh('receipt'); b.close()
n=len(shots);C=6;S=Image.new('RGB',(C*392,-(-n//C)*546),'#444')
for i in range(n): S.paste(Image.open(f'/tmp/z{i}.png').convert('RGB').resize((W,H)),(i%C*392,i//C*546))
S.save('/tmp/m.png'); print(list(enumerate(shots)))
