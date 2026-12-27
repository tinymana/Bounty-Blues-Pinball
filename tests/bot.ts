/** Headless player. It sees only what a person sees (ball position and speed) and presses flippers. */
import { PlayfieldManager } from '../src/playfield/PlayfieldManager';
import type { Ball } from '../src/core/physics';
import type { EnvDef } from '../src/playfield/types';

export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Bot {
  hold = [0, 0]; aim = [0, 0];
  /** probability of cradling to take a controlled shot */
  constructor(public t: PlayfieldManager, public r = Math.random, public skill = 0.6) { this.pick(0); this.pick(1); }
  pick(i: number) { this.aim[i] = -0.2 + this.r() * 1.5; }
  tick() {
    const t = this.t;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      if (this.hold[i] > 0) { this.hold[i] -= 1 / 240; if (this.hold[i] <= 0) { t.flip(side, false); this.pick(i); } continue; }
      for (const f of t.world.flippers) {
        if (f.side !== side || !f.on) continue;
        const b = t.world.balls.find((b: Ball) => {
          if (b.state !== 'free' || b.layer !== f.layer) return false;
          // position along the resting flipper: 0 pivot, 1 tip
          const u = ((b.x - f.x) * -side) / (f.len * 0.87), dy = b.y - (f.y - u * f.len * 0.5);
          return u > this.aim[i] && u < 1.35 && dy > -0.2 && dy < 1.9 && b.vy < 14;
        });
        if (b) { t.flip(side, true); this.hold[i] = 0.12 + this.r() * 0.12; break; }
      }
    }
    const l = t.inLane(); if (l && l.still > 0.3) t.launch(0.35 + this.r() * 0.65);
  }
}

export interface Aim { side: -1 | 1; delay: number; t: number; layer: number }

/** everything open, with the first n guard banks (nearest first) already knocked down */
function openAll(t: PlayfieldManager, down: number) {
  const banks = t.devices.filter(d => d.spec.t === 'drops').sort((a, b) => (a.spec as { a: number[] }).a[1] - (b.spec as { a: number[] }).a[1]);
  banks.forEach((d, i) => { if (i < down) { d.down.fill(true); d.sync(); } });
  t.devices.forEach(d => { const s = d.spec; if (s.t === 'door' || s.t === 'scoop' || s.t === 'ramp') d.setOpen(true); if (s.hidden) { d.dep = d.want = 1; d.solid = true; d.sync(); } });
  return banks.length;
}

const cache = new Map<string, Record<string, Aim[]>>();
/** From a dead cradle, release the flipper and flip after a delay: which shots does each delay make? */
export function shotMap(envs: Record<string, EnvDef>, id: string): Record<string, Aim[]> {
  const hit = cache.get(id); if (hit) return hit;
  const out: Record<string, Aim[]> = {}, nb = envs[id].devices.filter(d => d.t === 'drops').length, minis = envs[id].devices.some(d => d.t === 'minis');
  for (const layer of minis ? [0, 1] : [0]) for (let down = 0; down <= nb; down++) for (const side of [-1, 1] as const) for (let delay = layer ? 0.02 : 0.36; delay < (layer ? 0.66 : 1.0); delay += 0.0125) {
    const t = new PlayfieldManager(envs); t.world.rand = rng(5); t.load(id); openAll(t, down);
    const f = t.world.flippers.find(f => f.layer === layer && f.side === side)!;
    t.flip(side, true); for (let i = 0; i < 40; i++) t.tick();
    const b = t.world.spawn(layer ? f.x - side * 0.4 : side * 2.6, f.y + 2.2, 0, 0, layer); for (let i = 0; i < 420; i++) t.tick();
    if (b.layer !== layer) continue;
    const t0 = t.world.time;
    t.ev.shot = sid => { if (/^(inlane|outlane|sling|o[LR][12])/.test(sid) || t.world.time - t0 > 3.2) return; const L = (out[sid] ??= []); if (!L.some(a => a.side === side && a.delay === delay && a.layer === layer)) L.push({ side, delay, t: t.world.time - t0, layer }); };
    t.flip(side, false); const n = Math.round(delay * 240);
    for (let i = 0; i < 820; i++) { if (i === n) t.flip(side, true); if (i === n + 40) t.flip(side, false); t.tick(); if (!t.world.balls.length) break; }
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => a.t - a.delay - (b.t - b.delay));
  cache.set(id, out);
  return out;
}

/** A patient player: traps the ball, then aims at whatever is lit. Misses like a person does. */
export class AimBot {
  mode: 'play' | 'trap' | 'aim' = 'play'; side: -1 | 1 = -1; layer = 0; clock = 0; quiet = 0; delay = 0; up = [0, 0];
  constructor(public t: PlayfieldManager, public envs: Record<string, EnvDef>, public want: () => string[], public r = Math.random, public wobble = 0.012) {}
  tick() {
    const t = this.t, dt = 1 / 240; this.clock += dt;
    for (let i = 0; i < 2; i++) if (this.up[i] > 0 && (this.up[i] -= dt) <= 0) t.flip(i ? 1 : -1, false);
    const l = t.inLane(); if (l && l.still > 0.3) t.launch(0.45 + this.r() * 0.5);
    const live = t.world.balls.filter(b => b.state === 'free' && b.x < 9.4);
    if (this.mode === 'aim') { if (this.clock >= this.delay) { t.flip(this.side, true); this.up[this.side < 0 ? 0 : 1] = 0.16; this.mode = 'play'; } return; }
    if (this.mode === 'trap') {
      const f = t.world.flippers.find(f => f.layer === this.layer && f.side === this.side); if (!f) { this.mode = 'play'; return; }
      const b = live.find(b => b.layer === this.layer && (b.x - f.x) * -this.side > -1.6 && Math.hypot(b.x - f.x, b.y - f.y) < 4.6);
      if (!b || this.clock > 5) { t.flip(this.side, false); this.mode = 'play'; return; }
      this.quiet = Math.hypot(b.vx, b.vy) < 5 ? this.quiet + dt : 0;
      if (this.quiet > 0.3 && live.length < 3) {
        this.quiet = 0;
        const m = shotMap(this.envs, t.env.id), all = this.want().flatMap(id => m[id] ?? []).filter(a => a.layer === this.layer), opts = all.filter(a => a.side === this.side);
        t.flip(this.side, false); this.mode = 'aim'; this.clock = 0;
        if (opts.length) { const a = opts[Math.floor(this.r() * Math.min(opts.length, 12))]; this.delay = a.delay + (this.r() - 0.5) * 2 * this.wobble; }
        else this.delay = this.layer ? 0.3 + this.r() * 0.25 : all.length ? 0.62 + this.r() * 0.3 : 0.45 + this.r() * 0.5;
      }
      return;
    }
    for (const f of t.world.flippers) {
      if (!f.on || this.up[f.side < 0 ? 0 : 1] > 0) continue;
      for (const b of live) {
        if (b.layer !== f.layer) continue;
        const k = f.len / 3.15, u = ((b.x - f.x) * -f.side) / (f.len * 0.87), dy = b.y - (f.y - u * f.len * 0.5), sp = Math.hypot(b.vx, b.vy);
        if (u > -1.2 && u < 0.75 && dy > 0 && dy < 3.4 * Math.max(0.6, k) && sp < 42 && live.length < 2) { this.mode = 'trap'; this.side = f.side; this.layer = f.layer; this.clock = 0; t.flip(f.side, true); return; }
        if (u > 0.1 && u < 1.35 && dy > -0.3 && dy < 1.7 && b.vy < 12) { t.flip(f.side, true); this.up[f.side < 0 ? 0 : 1] = 0.14; break; }
      }
    }
  }
}
