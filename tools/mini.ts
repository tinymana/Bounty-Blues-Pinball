import { ENVS } from '../src/data/env'; import { PlayfieldManager } from '../src/playfield/PlayfieldManager'; import { rng } from '../tests/bot';
const id = process.argv[2] ?? 'boarding';
for (let d = 0.02; d < 0.75; d += 0.03) {
  const t = new PlayfieldManager(ENVS); t.world.rand = rng(1); t.load(id); t.devices.forEach(q => { if (q.spec.t === 'drops') { q.down.fill(true); q.sync(); } });
  const f = t.world.flippers.find(f => f.layer === 1 && f.side === -1)!;
  t.flip(-1, true); for (let i = 0; i < 40; i++) t.tick();
  const b = t.world.spawn(f.x + 0.5, f.y + 2.2, 0, 0, 1); for (let i = 0; i < 300; i++) t.tick();
  const p0 = [b.x, b.y]; const got: string[] = []; t.ev.shot = s => got.push(s);
  t.flip(-1, false); for (let i = 0; i < d * 240; i++) t.tick(); t.flip(-1, true);
  let x30 = 0, v = 0, ym = 0; for (let i = 0; i < 300; i++) { const y = b.y; t.tick(); if (b.layer !== 1) break; if (i === 14) v = Math.hypot(b.vx, b.vy); if (y < 31 && b.y >= 31 && !x30) x30 = b.x; ym = Math.max(ym, b.y); }
  console.log(d.toFixed(2), p0.map(n => n.toFixed(1)).join(','), 'v', v.toFixed(0), 'x@31', x30.toFixed(1), 'ymax', ym.toFixed(1), got.join(' '));
}
