/** Every shot in every environment must be reachable by physical play; nothing may leak, stick or crush. */
import { ENVS } from '../src/data/env';
import { PlayfieldManager } from '../src/playfield/PlayfieldManager';
import { Bot, rng, shotMap } from './bot';

const only = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2].split(',') : null;
const minutes = Number(process.env.MIN ?? 30);
let bad = 0; const plot: unknown[] = [];
for (const env of Object.values(ENVS)) {
  if (only && !only.includes(env.id)) continue;
  const r = rng(7); 
  const t = new PlayfieldManager(ENVS); t.world.rand = r; t.load(env.id);
  const hits: Record<string, number> = {}; let drains = 0; const stuck: string[] = [];
  t.ev.shot = id => { hits[id] = (hits[id] ?? 0) + 1; if (id.endsWith(':all')) t.after(45, () => t.devices.filter(d => d.spec.id === id.slice(0, -4)).forEach(d => { if (!d.blocked()) d.raise(); })); };
  t.world.ev.search = b => { if (stuck.length < 400) stuck.push(b.sx.toFixed(1) + ',' + b.sy.toFixed(1) + (b.layer ? ' L1' : '')); };
  t.ev.drain = () => { drains++; };
  const bot = new Bot(t, r);
  let doorT = 0; const heat: number[][] = [];
  for (let i = 0; i < minutes * 60 * 240; i++) {
    if (!t.world.balls.length) t.serve();
    // open and close doors/closed scoops so both states get play time
    if (i % 2400 === 0) { doorT ^= 1; t.devices.forEach(d => { const s = d.spec; if (s.t === 'door' || (s.t === 'scoop' && s.closed) || (s.t === 'ramp' && s.open === false)) d.setOpen(!!doorT); if (s.hidden) d.setDeployed(!!doorT); }); }
    bot.tick(); t.tick();
    if (process.env.PLOT && i % 12 === 0 && i < 240 * 600) for (const b of t.world.balls) heat.push([+b.x.toFixed(2), +b.y.toFixed(2), b.layer]);
  }
  if (process.env.PLOT) plot.push({ id: env.id, heat, stuck: stuck.map(s => s.split(/[ ,]/).slice(0, 2).map(Number)), cols: t.world.colliders.map(c => ({ k: c.kind, ax: c.ax, ay: c.ay, bx: c.bx, by: c.by, r: c.r, l: c.layer, mv: !!c.moving })),
    rails: t.world.rails.map(r => Array.from({ length: r.n }, (_, i) => [r.pts[i * 3], r.pts[i * 3 + 1]])), pts: t.devices.filter(d => ['scoop', 'hole', 'lane', 'spinner', 'magnet'].includes(d.spec.t)).map(d => [d.spec.id, d.x, d.y]) });
  const map = shotMap(ENVS, env.id);
  const need = env.shots.filter(s => (hits[s] ?? 0) < Math.max(3, minutes / 6) && !map[s]);
  const st: Record<string, number> = {}; stuck.forEach(s => { st[s] = (st[s] ?? 0) + 1; });
  const noAim = env.shots.filter(s => !map[s]);
  const top = Object.entries(st).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const ok = !need.length && t.world.escapes === 0 && t.searches <= minutes;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${env.id.padEnd(11)} balls ${(minutes * 60 / Math.max(1, drains)).toFixed(0)}s avg, escapes ${t.world.escapes}, searches ${t.searches}` +
    ` | ${env.shots.map(s => s + ':' + (hits[s] ?? 0)).join(' ')}${noAim.length ? ' | not directly aimable: ' + noAim.join(',') : ''}${need.length ? ' | UNREACHED ' + need.join(',') : ''}${top.length && t.searches > 3 ? ' | stuck at ' + top.map(x => x.join('x')).join('  ') : ''}`);
}
if (process.env.PLOT) (await import('node:fs')).writeFileSync(process.env.PLOT, JSON.stringify(plot));
if (bad) { console.error(bad + ' environment(s) failed'); process.exit(1); }
