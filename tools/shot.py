import sys,json,asyncio
from playwright.async_api import async_playwright
# usage: shot.py out.png WxH url "js" ...
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        out,size,url=sys.argv[1:4]; w,h=map(int,size.split('x'))
        pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=1.5)
        pg.on('console',lambda m:print('console',m.type,m.text[:300]) if m.type in('error','warning') else None); pg.on('pageerror',lambda e:print('ERR',str(e)[:600]))
        await pg.goto(url); await pg.wait_for_function('window.ready===true',timeout=60000)
        for i,js in enumerate(sys.argv[4:] or ['0']):
            r=await pg.evaluate(js); 
            if r not in (None,0): print(r)
            await pg.screenshot(path=out.replace('.png',f'-{i}.png'))
        await b.close()
asyncio.run(main())
