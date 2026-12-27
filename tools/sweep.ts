import { PlayfieldManager } from '../src/playfield/PlayfieldManager';
import type { EnvDef } from '../src/playfield/types';
const empty: EnvDef = { id: 'empty', name: '', table: '', tag: '', pal: { floor: '', floor2: '', accent: '', glow: '', line: '' }, art: { key: '', focus: [0, 0, 1] }, entry: { x: 0, y: 30, vx: 0, vy: 0 }, devices: [], labels: {}, shots: [], exit: '' };
for (const side of [-1] as const) {
  console.log(side < 0 ? 'LEFT flipper' : 'RIGHT flipper');
  for (let d = 0.66; d < 0.86; d += 0.01) {
    const t = new PlayfieldManager({ empty }); t.load('empty');
    // cradle, release, then flip after delay
    t.flip(side, true); for (let i = 0; i < 60; i++) t.tick();
    const b = t.world.spawn(side * 2.6, 8.6); for (let i = 0; i < 400; i++) t.tick();
    t.flip(side, false); for (let i = 0; i < Math.round((0.1 + d) * 240); i++) t.tick();
    t.flip(side, true);
    let c20 = 0, c30 = 0, v = 0, ymax = 0;
    for (let i = 0; i < 240; i++) { const y = b.y, x = b.x; t.tick(); if (i > 12 && !v) v = Math.hypot(b.vx, b.vy); if (y < 20 && b.y >= 20 && !c20) c20 = x; if (y < 30 && b.y >= 30 && !c30) c30 = x; ymax = Math.max(ymax, b.y); }
    console.log((0.1 + d).toFixed(2), 'v', v.toFixed(0), 'x@20', c20.toFixed(1), 'x@30', c30.toFixed(1), 'ymax', ymax.toFixed(0));
  }
}
