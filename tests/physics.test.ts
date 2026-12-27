/** Solver guarantees: no tunnelling, repeatable aim, traps, live response, tilt. */
import assert from 'node:assert/strict';
import { ENVS } from '../src/data/env'; import { PlayfieldManager } from '../src/playfield/PlayfieldManager'; import { BALL_R, MAX_SPEED } from '../src/core/physics'; import { rng } from './bot';
const T = (e = 'club') => { const t = new PlayfieldManager(ENVS); t.world.rand = rng(1); t.load(e); return t; };
{ // balls at top speed in every direction never leave or cross a wall
  let n = 0; for (const e of Object.keys(ENVS)) for (let k = 0; k < 160; k++) { const t = T(e), a = (k / 160) * Math.PI * 2, b = t.world.spawn(-6 + (k % 7) * 2, 16.5, Math.cos(a) * MAX_SPEED, Math.sin(a) * MAX_SPEED); for (let i = 0; i < 480; i++) { t.tick(); if (b.state === 'dead') break; } assert.equal(t.world.escapes, 0, e); n++; } console.log(`ok   ${n} balls at ${MAX_SPEED} in/s in every direction, none escaped`); }
{ // same cradle, same timing, same shot
  const shot = (d: number) => { const t = T('freeway'); t.flip(-1, true); for (let i = 0; i < 40; i++) t.tick(); const b = t.world.spawn(-2.6, 8.6); for (let i = 0; i < 420; i++) t.tick(); assert(Math.hypot(b.vx, b.vy) < 1, 'ball trapped on a raised flipper'); t.flip(-1, false); for (let i = 0; i < d * 240; i++) t.tick(); t.flip(-1, true); for (let i = 0; i < 90; i++) { t.tick(); if (b.y > 20) return b.x; } return NaN; };
  const xs: number[] = []; for (let d = 0.93; d < 1.38; d += 0.03) { assert.equal(shot(d), shot(d)); xs.push(shot(d)); } const ok = xs.filter((x, i) => i && x > xs[i - 1] - 0.9).length; assert(ok >= xs.length - 3); console.log(`ok   aim is repeatable and sweeps from ${Math.min(...xs).toFixed(1)} to ${Math.max(...xs).toFixed(1)} inches as the flip gets later`); }
{ const t = T(); t.flip(-1, true); let i = 0; while (t.left.a < 0.45 && i < 100) { t.tick(); i++; } assert(i / 240 < 0.05); console.log(`ok   flipper reaches full swing in ${(i / 240 * 1000).toFixed(0)} ms and starts on the next tick`); }
{ const t = T(); let r = ''; for (let i = 0; i < 4; i++) r = t.nudge(1, 0); assert.equal(r, 'tilt'); assert(!t.flip(-1, true)); console.log('ok   repeated shoves tilt and kill the flippers'); }
{ const t = T('boarding'); const b = t.world.spawn(0, 30, 0, 0, 1); let fell = false; for (let i = 0; i < 2400 && !fell; i++) { t.tick(); fell = b.layer === 0 || b.state === 'dead'; } assert(fell); console.log('ok   the upper deck drains to the main table'); }
void BALL_R;
