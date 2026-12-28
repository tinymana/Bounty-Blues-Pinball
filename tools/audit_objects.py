"""Lists every object on every stage of every bounty that is still drawn by code instead of painted art. Needs the dev server on port 5199."""
import json
from playwright.sync_api import sync_playwright
JS="""async()=>{
 const {BOUNTIES,generate}=await import('/src/data/bounties/index.ts'); const {ENVS}=await import('/src/data/env/index.ts'); const {RIVALS}=await import('/src/data/cast.ts').catch(()=>({}));
 const rows={}, stages=[]; const pf=s.pf;
 const look=(bid,sid,env,ship)=>{ pf.shipLook=ship; pf.load(env); for(let i=0;i<3;i++){s.tick();} R.frame(.016);
   for(const d of pf.devices){ const v=R.views.get(d); if(!v)continue; let art=[],ink=0; v.group.traverse(m=>{const mt=m.material; if(!mt)return; const u=mt.uniforms; const t=(u&&u.map&&u.map.value)||mt.map; if(t){art.push((t.image?.src||'').split('/').pop().replace('.webp',''))} else ink++;});
     const sp=d.spec, ps=(sp.parts||sp.segs||[]).map(p=>p.look).filter(Boolean); const key=[env,sp.t,sp.id,sp.look||'',[...new Set(ps)].join('+')].join('|'); (rows[key]??={art:[...new Set(art)],ink,used:new Set()}).used.add(bid); } };
 let n=0; for(const b of BOUNTIES) for(const [sid,st] of Object.entries(b.stages)){ look(b.id,sid,st.env,st.ship??'pirate'); n++; }
 let g=0; const seen=new Set(); for(let q=0;q<400;q++){const b=generate(q*7919+3,1+q%5); for(const [sid,st] of Object.entries(b.stages)){ const k=st.env+(st.env==='orbit'?st.ship:''); if(seen.has(k))continue; seen.add(k); look('open contract',sid,st.env,st.ship??'pirate'); g++; }}
 for(const e of Object.keys(ENVS)) look('practice',e,e,'pirate');
 return {n,g,envs:Object.keys(ENVS),rows:Object.entries(rows).map(([k,v])=>[k,v.art,v.ink,[...v.used]])};}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_context(viewport={'width':300,'height':600}).new_page(); g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    g.goto('http://127.0.0.1:5199/play/lab.html?env=club'); g.wait_for_function('window.ready===true',timeout=60000); g.set_default_timeout(600000)
    r=g.evaluate(JS); json.dump(r,open('/tmp/audit.json','w')); b.close()
print(r['n'],'bounty stages,',r['g'],'open-contract variants,',len(r['envs']),'tables,',len(r['rows']),'distinct objects')
from collections import defaultdict
hw=defaultdict(int)
for k,art,ink,used in sorted(r['rows']):
    env,t,i,look,ps=k.split('|')
    if art: continue
    if t in('wall','lane','post','ramp','gate','hole','magnet','minis','door','spinner','scoop','target') or (t=='block' and i.startswith('sling')): hw[(t,look)]+=1; continue
    print(f'{env:11}{t:8}{i:12}{look:12}{ps:22} used by {len(used)}: {",".join(used)[:70]}')
print('\nhardware:',dict((f'{a}/{b}',n) for (a,b),n in hw.items()))
print('\npainted:',sum(1 for x in r['rows'] if x[1]))
