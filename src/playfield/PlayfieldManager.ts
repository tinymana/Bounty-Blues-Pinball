import { DECK_Z, BALL_R, Ball, Collider, TICK, World, circ, seg } from '../core/physics';
import { Device, TableHost, mkFlipper } from './devices';
import type { EnvDef, P, Spec } from './types';

export const ARCH = { x: 0.75, y: 31.2, r: 10.25 };
export const LANE_X = 10.25;
export const FLIP = { x: 3.58, y: 6.3, len: 3.15 };

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): P[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as P; });
export { arc };

/** The lower third never changes: the player always has a dependable place to stand. */
export const BASE: Spec[] = [
  { t: 'wall', id: 'outer', mat: 'wood', h: 1.5, pts: [[11, 1.6], ...arc(ARCH.x, ARCH.y, ARCH.r, 0, 180, 40), [-9.5, 18.8], [-8.45, 15.6], [-9.5, 14.0], [-9.5, 4.2], [-1.9, 0.1]] },
  { t: 'wall', id: 'divider', mat: 'wood', h: 1.5, pts: [[1.9, 0.1], [9.5, 4.2], [9.5, 30.6]] },
  { t: 'wall', id: 'returnR', mat: 'wood', h: 1.5, pts: [[9.5, 18.8], [8.45, 15.6], [9.5, 14.0]] },
  { t: 'wall', id: 'laneFloor', mat: 'metal', pts: [[9.5, 1.6], [11, 1.6]] },
  { t: 'gate', id: 'laneGate', a: [9.5, 30.6], b: [11, 33.4], n: [-0.88, 0.47] },
  { t: 'wall', id: 'guideL', mat: 'metal', pts: [[-8.05, 12.4], [-8.05, 9.15], [-4.25, 6.96]] },
  { t: 'wall', id: 'guideR', mat: 'metal', pts: [[8.05, 12.4], [8.05, 9.15], [4.25, 6.96]] },
  { t: 'block', id: 'slingL', pts: [[-6.45, 12.6], [-6.45, 10.1], [-4.0, 8.68], [-3.92, 9.0], [-6.2, 12.75]] },
  { t: 'block', id: 'slingR', pts: [[6.45, 12.6], [6.45, 10.1], [4.0, 8.68], [3.92, 9.0], [6.2, 12.75]] },
  { t: 'post', id: 'centerPost', x: 0, y: 3.05, r: 0.3 },
  { t: 'lane', id: 'inlaneL', x: -7.25, y: 11, r: 0.6 },
  { t: 'lane', id: 'inlaneR', x: 7.25, y: 11, r: 0.6 },
  { t: 'lane', id: 'outlaneL', x: -8.8, y: 9.5, r: 0.7 },
  { t: 'lane', id: 'outlaneR', x: 8.8, y: 9.5, r: 0.7 },
];

export interface TableEvents {
  shot?: (id: string, ball: Ball | null, dev?: Device) => void;
  coil?: (kind: string, x: number, y: number, power?: number) => void;
  drain?: (b: Ball) => void;
  tilt?: (level: number) => void;
}

/** DynamicColliderManager: the world's collision set is always rebuilt from what is bolted down right now. */
export class DynamicColliderManager {
  constructor(private world: World) {}
  private groups = new Map<Device, true>();
  add(d: Device) { this.groups.set(d, true); this.rebuild(); }
  remove(d: Device) { this.groups.delete(d); this.rebuild(); }
  rebuild() {
    const w = this.world; w.colliders = []; w.rails = []; w.fields = []; w.flippers = w.flippers.filter(f => f.owner === 'base');
    for (const d of this.groups.keys()) { w.colliders.push(...d.cols); w.rails.push(...d.rails); w.fields.push(...d.fields); w.flippers.push(...d.flippers); }
  }
}

export class PlayfieldManager implements TableHost {
  world = new World();
  colliders = new DynamicColliderManager(this.world);
  base: Device[] = [];
  devices: Device[] = [];
  /** retracting hardware from the previous environment, still visible until stowed */
  leaving: Device[] = [];
  env!: EnvDef;
  ev: TableEvents = {};
  left = mkFlipper(-FLIP.x, FLIP.y, FLIP.len, -1, 0, 'base');
  right = mkFlipper(FLIP.x, FLIP.y, FLIP.len, 1, 0, 'base');
  /** kickback coils that are armed, left and right */
  kick = [false, false];
  kickFlash = [0, 0];
  tiltLevel = 0; tilted = false;
  charge = 0; charging = false;
  private queue: { t: number; fn: () => void }[] = [];
  outlanePegs = 0;

  constructor(private envs: Record<string, EnvDef>) {
    const w = this.world;
    w.flippers.push(this.left, this.right);
    for (const s of BASE) { const d = new Device(s, this, true); this.base.push(d); this.colliders.add(d); }
    // slingshot rubbers
    for (const id of ['slingL', 'slingR']) {
      const d = this.base.find(b => b.spec.id === id)!, c: Collider = d.cols[3];
      Object.assign(c, { e: 0.7, kick: 40, trig: 9, sound: 'rubber', hit: (b: Ball, imp: number) => { if (imp > 9) { d.flash = 1; this.coil('sling', b.x, b.y); this.shot(id, b, d); } } });
    }
    w.inside = (x, y) => x > -10 && x < 11.5 && y > -2 && (y < ARCH.y || Math.hypot(x - ARCH.x, y - ARCH.y) < ARCH.r + 0.3);
    w.ev.drain = b => this.ev.drain?.(b);
  }

  device(id: string) { return this.devices.find(d => d.spec.id === id) ?? this.base.find(d => d.spec.id === id); }

  shot(id: string, b: Ball | null, dev?: Device) {
    for (const d of this.devices) if (d.spec.t === 'path') d.feed(id, b);
    if (id === 'outlaneL' || id === 'outlaneR') this.tryKick(id === 'outlaneL' ? 0 : 1, b);
    this.ev.shot?.(id, b, dev);
  }
  coil(kind: string, x: number, y: number, power = 1) { this.ev.coil?.(kind, x, y, power); }

  private tryKick(i: 0 | 1, b: Ball | null) {
    if (!this.kick[i] || !b) return;
    this.kick[i] = false; this.kickFlash[i] = 1;
    this.after(0.22, () => {
      if (b.state !== 'free' || Math.abs(b.x) < 7.9) return;
      this.world.release(b, i ? 8.8 : -8.8, Math.max(5, b.y), 0, 108); this.coil('kickback', b.x, b.y); this.ev.shot?.('kickback', b);
    });
  }

  after(t: number, fn: () => void) { this.queue.push({ t, fn }); }
  clearQueue() { this.queue.length = 0; }

  /** Outlane protection: a real rubber peg narrows the outlane mouth, the way an operator would do it. */
  setOutlanePegs(level: number) {
    this.outlanePegs = level;
    for (const id of ['pegL', 'pegR']) { const d = this.base.find(b => b.spec.id === id); if (d) { this.colliders.remove(d); this.base.splice(this.base.indexOf(d), 1); } }
    if (level > 0) for (const s of [-1, 1]) {
      const d = new Device({ t: 'post', id: s < 0 ? 'pegL' : 'pegR', x: s * 8.05, y: 12.6, r: 0.12 + level * 0.045 /* the gap always stays wider than a ball */ }, this, true);
      this.base.push(d); this.colliders.add(d);
    }
  }

  /** model of the fugitive's own ship, set per stage */
  shipLook = 'pirate';
  build(env: EnvDef): Device[] { return env.devices.map(s => new Device(s.id === 'ship' ? { ...s, look: this.shipLook } : s, this)); }

  /** Put an environment in place instantly (start of a mission, tests, developer tools). */
  load(id: string) {
    const env = this.envs[id]; if (!env) throw new Error('Unknown environment ' + id);
    for (const d of [...this.devices, ...this.leaving]) { if (d.held) { d.held.state = 'free'; d.held = null; } this.colliders.remove(d); }
    this.leaving = []; this.env = env; this.devices = this.build(env);
    for (const d of this.devices) { if (d.spec.hidden) { d.dep = d.want = 0; d.solid = false; d.sync(); } this.colliders.add(d); }
    this.applyGravity();
  }
  applyGravity() { const g = this.env.gravity ?? [0, -40]; this.world.gx = g[0]; this.world.gy = g[1]; }
  envDef(id: string) { return this.envs[id]; }

  flip(side: -1 | 1, on: boolean): boolean {
    if (this.tilted) on = false;
    let changed = false;
    for (const f of this.world.flippers) if (f.side === side) { changed ||= f.pressed !== on; f.pressed = on; }
    if (changed) this.coil(on ? 'flipUp' : 'flipDown', side * 3.7, 6.3);
    return changed;
  }

  // ---- plunger ----
  inLane(): Ball | undefined { return this.world.balls.find(b => b.state === 'free' && b.x > 9.5 && b.y < 4 && Math.abs(b.vy) < 6); }
  serve() { const b = this.world.spawn(LANE_X, 3.2); this.coil('serve', LANE_X, 3); return b; }
  launch(power: number): Ball | undefined {
    const b = this.inLane(); if (!b) return;
    b.vy = 48 + 110 * Math.max(0, Math.min(1, power)); b.age = 0; this.coil('plunge', b.x, b.y, power); return b;
  }
  /** machine-launched ball: ball save, multiball, lock release */
  autoServe(power = 0.8) { const b = this.serve(); b.vy = 48 + 110 * power; this.coil('plunge', b.x, b.y, power); return b; }

  /** Nudge the cabinet. Repeated shoves swing the tilt bob. */
  nudge(dx: number, dy: number, tolerance = 1): 'ok' | 'warn' | 'tilt' {
    if (this.tilted) return 'tilt';
    this.world.nudge(dx * 9, dy * 9);
    const was = this.tiltLevel;
    this.tiltLevel += 0.34 / tolerance;
    this.coil('nudge', 0, 0);
    if (this.tiltLevel >= 1) { this.tilted = true; this.flip(-1, false); this.flip(1, false); this.ev.tilt?.(1); return 'tilt'; }
    if (this.tiltLevel > 0.62 && was <= 0.62) { this.ev.tilt?.(0.5); return 'warn'; }
    return 'ok';
  }

  tick() {
    const w = this.world;
    this.tiltLevel = Math.max(0, this.tiltLevel - TICK * 0.22);
    this.kickFlash = this.kickFlash.map(k => Math.max(0, k - TICK * 2));
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; q.t -= TICK; if (q.t <= 0) { this.queue.splice(i, 1); q.fn(); } }
    for (const d of this.base) d.update();
    for (const d of this.devices) d.update();
    for (let i = this.leaving.length - 1; i >= 0; i--) { const d = this.leaving[i]; d.update(); if (d.dep <= 0 && d.want === 0) { this.colliders.remove(d); this.leaving.splice(i, 1); } }
    w.tick();
    if (this.env.deck) this.liftDeck(this.env.deck);
    // the deck has folded away (or the ball rolled off its lip): it lands on the main table and keeps rolling
    for (const b of w.balls) if (b.layer === 1 && b.state === 'free' && (!this.env.devices.some(d => d.layer === 1) || b.y < 15)) { b.layer = 0; b.z += DECK_Z; b.safeLayer = 0; b.still = 0; }
    for (const b of w.balls) if (b.state === 'free' && b.still > 2.6 && !this.resting(b)) this.ballSearch(b);
  }

  /** The hull closes around whatever was rolling there. Balls over the deck ride up on it; balls in front are pushed clear. */
  private liftDeck(k: NonNullable<EnvDef['deck']>) {
    const hull = this.device(k.hull), floor = this.device(k.floor); if (!hull?.want || !floor) return;
    for (const b of this.world.balls) {
      if (b.layer !== 0 || b.state !== 'free' || Math.abs(b.x) > k.halfW || b.y < k.y0) continue;
      if (b.y > k.y1) { if (floor.solid) { b.layer = 1; b.x = Math.max(-5.4, Math.min(5.4, b.x)); b.y = Math.min(k.top, Math.max(k.y1 + 2, b.y)); b.px = b.x; b.py = b.y; b.vx *= 0.4; b.vy *= 0.4; b.still = 0; } }
      else if (!hull.solid) b.vy -= 300 * TICK;
      else if (b.still > 0.5) { b.x = k.out[0]; b.y = k.out[1]; b.px = b.x; b.py = b.y; b.vx = this.world.rand() * 8 - 4; b.vy = -14; b.still = 0; }
    }
  }

  /** a ball lying on a raised flipper or waiting on the plunger is not stuck */
  private resting(b: Ball) {
    if (b.x > 9.5) return true;
    return this.world.flippers.some(f => f.on && f.layer === b.layer && f.pressed && Math.hypot(b.x - f.x, b.y - f.y) < f.len + 2.5);
  }

  searches = 0;
  /** Real machines pulse every coil when a ball goes quiet. So do we, in a random direction, and we say so. */
  private ballSearch(b: Ball) {
    this.searches++; b.still = 1.6;
    const a = this.world.rand() * Math.PI * 2; b.vx += Math.cos(a) * 26; b.vy += Math.abs(Math.sin(a)) * 26 + 8;
    for (const d of this.devices) if (d.spec.t === 'door' && !d.open && d.blocked()) { d.setOpen(true); this.after(1.2, () => d.setOpen(false)); }
    this.coil('search', b.x, b.y); this.world.ev.search?.(b);
  }
}
void BALL_R; void circ; void seg;
