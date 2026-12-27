import { Ball, BALL_R, Collider, Field, Flipper, Rail, TICK, World, circ, makeRail, railAt, seg } from '../core/physics';
import type { P, Part, Spec } from './types';

export interface TableHost {
  world: World;
  shot(id: string, ball: Ball | null, dev?: Device): void;
  /** a mechanism fired; used for sound and light */
  coil(kind: string, x: number, y: number, power?: number): void;
  device(id: string): Device | undefined;
}

/** Kick-outs are set up the way an operator sets them: the ball comes back to a flipper, not down the middle. */
export function feedFlipper(x: number, y: number, vx: number, vy: number, g: number): number {
  const d = y - 7; if (d < 3 || vy > 5) return vx;
  const t = (vy + Math.sqrt(vy * vy + 2 * g * d)) / g, land = x + vx * t; // vy is negative on the way down
  if (Math.abs(land) > 1.9 && Math.abs(land) < 3.1) return vx;
  return ((land < 0 ? -2.45 : 2.45) - x) / t;
}

export const insidePoly = (pts: P[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

export type LampState = 0 | 1 | 2; // off, on, flashing

/** Something bolted to the playfield. Owns its colliders and knows how to put them away. */
export class Device {
  cols: Collider[] = [];
  rails: Rail[] = [];
  fields: Field[] = [];
  private grip = 0; private letGo = 0;
  flippers: Flipper[] = [];
  /** 0 stowed .. 1 deployed */
  dep = 1;
  want = 1;
  delay = 0;
  rate = 1.1;
  solid = true;
  waiting = false;
  /** light flash after a hit, decays */
  flash = 0;
  lamp: LampState = 0;
  /** open for business (scoops, ramps, doors) */
  open = true;
  // live state read by the renderer
  ang = 0; x = 0; y = 0; spin = 0; count = 0;
  down: boolean[] = [];
  held: Ball | null = null; timer = 0;
  off: Record<string, boolean> = {};
  private cool = 0;
  private reset = -1;
  private seqAt = 0; private seqT = 0;
  /** coil protection: a bumper fired too fast rests for a moment, which also frees a ball caught in a loop */
  heat = 0; rest = 0;
  phase = 0; dir = 1; speedK = 1; frozen = 0;
  /** set by whoever takes custody of a held ball */
  keep = false;

  constructor(public spec: Spec, public host: TableHost, public base = false) {
    const L = spec.layer ?? 0;
    const hitShot = (id = spec.id) => (b: Ball, imp: number) => {
      if (imp < 3 || this.cool > 0) return;
      this.cool = 0.12; this.flash = 1; host.shot(id, b, this);
    };
    switch (spec.t) {
      case 'wall': case 'block': {
        const pts = spec.pts, n = pts.length, loop = spec.t === 'block' || spec.loop;
        const rub = spec.t === 'wall' && spec.mat === 'rubber';
        for (let i = 0; i < (loop ? n : n - 1); i++) {
          const a = pts[i], b = pts[(i + 1) % n];
          this.cols.push(seg(a[0], a[1], b[0], b[1], (spec.t === 'wall' && spec.r) || 0.12,
            { layer: L, e: spec.e ?? (rub ? 0.72 : 0.4), sound: rub ? 'rubber' : spec.t === 'wall' && spec.mat !== 'wood' ? 'metal' : 'wall' }));
        }
        break;
      }
      case 'post':
        this.cols.push(circ(spec.x, spec.y, spec.r ?? 0.25, { layer: L, e: 0.68, sound: 'rubber' })); break;
      case 'bumper':
        this.x = spec.x; this.y = spec.y;
        this.cols.push(circ(spec.x, spec.y, spec.r ?? 1.15, {
          layer: L, e: 0.5, kick: spec.kick ?? 42, trig: 4, sound: 'none',
          hit: (b, imp) => { if (imp > 4) { this.flash = 1; this.heat += 1; this.count++; host.coil('bumper', spec.x, spec.y); host.shot(spec.id, b, this); if (this.heat > 9) { this.cols[0].kick = 0; this.rest = 1.4; } } },
        }));
        break;
      case 'drops': {
        const { a, b, n } = spec;
        for (let i = 0; i < n; i++) {
          const f0 = (i + 0.06) / n, f1 = (i + 0.94) / n;
          this.down.push(false);
          this.cols.push(seg(a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0, a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1, 0.14, {
            layer: L, e: 0.22, sound: 'none',
            hit: (ball, imp) => {
              if (this.down[i] || imp < 5) return;
              this.down[i] = true; this.sync(); this.flash = 1; host.coil('drop', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
              host.shot(spec.id, ball, this);
              if (this.down.every(Boolean)) { host.shot(spec.id + ':all', ball, this); if (!spec.hold) this.reset = 1.4; }
            },
          }));
        }
        break;
      }
      case 'target': {
        const a = (spec.ang * Math.PI) / 180, w = (spec.w ?? 1.5) / 2, tx = -Math.sin(a) * w, ty = Math.cos(a) * w;
        this.cols.push(seg(spec.x - tx, spec.y - ty, spec.x + tx, spec.y + ty, 0.16, {
          layer: L, e: 0.28, sound: 'none',
          hit: (b, imp) => { if (imp > 3 && this.cool <= 0) { host.coil('target', spec.x, spec.y); hitShot()(b, imp); } },
        }));
        break;
      }
      case 'path': case 'prop': break;
      case 'spinner': case 'lane': this.x = spec.x; this.y = spec.y; break;
      case 'ramp': {
        const r = makeRail(spec.id, spec.path, { layerFrom: L, layerTo: spec.to ?? 0, hw: spec.hw ?? 0.95, powered: spec.powered ?? 0, exitK: spec.exitK ?? 0.5, owner: this });
        this.open = spec.open !== false;
        r.enter = b => { host.coil('rampIn', b.x, b.y); };
        r.made = b => { this.flash = 1; host.shot(spec.id, b, this); };
        r.back = () => host.shot(spec.id + ':miss', null, this);
        r.exit = b => {
          if (spec.hold) { this.grab(b); host.shot(spec.id + ':end', b, this); return true; }
          host.coil('rampOut', b.x, b.y); host.shot(spec.id + ':end', b, this); return false;
        };
        this.rails.push(r);
        if (!spec.noWalls) this.cols.push(...rampWalls(r, L));
        break;
      }
      case 'scoop': case 'hole': this.x = spec.x; this.y = spec.y; if (spec.t === 'scoop') this.open = !spec.closed; break;
      case 'magnet':
        this.x = spec.x; this.y = spec.y; this.open = !spec.off;
        this.fields.push({
          on: true, layer: L, owner: this, force: (b, h) => {
            if (!this.open || this.letGo > 0) { this.letGo -= h; return; }
            const dx = spec.x - b.x, dy = spec.y - b.y, d = Math.hypot(dx, dy);
            if (spec.grab && d < 0.6 && (this.grip += h) > 1) { this.grip = 0; this.letGo = 1.6; b.vx += (this.host.world.rand() - 0.5) * 18; b.vy -= 10; return; } // the crane drops what it catches
            if (d > spec.r || d < 0.05) return;
            const k = spec.str * (1 - d / spec.r) * h; b.vx += dx / d * k; b.vy += dy / d * k;
            if (spec.grab) { b.vx *= 1 - 5 * h; b.vy *= 1 - 5 * h; }
          },
        });
        break;
      case 'rotor':
        this.x = spec.x; this.y = spec.y;
        for (const p of spec.segs) this.addPart(p, L, hitShot);
        this.place(0); break;
      case 'mover':
        this.phase = spec.phase ?? 0;
        for (const p of spec.parts) { this.addPart(p, L, hitShot); if (p.off) this.off[p.tag] = true; }
        this.moveAlong(0); break;
      case 'disc':
        this.x = spec.x; this.y = spec.y;
        this.fields.push({
          on: true, layer: L, owner: this, force: (b, h) => {
            const dx = b.x - spec.x, dy = b.y - spec.y; if (dx * dx + dy * dy > spec.r * spec.r) return;
            const w = spec.w * this.speedK, ex = -w * dy - b.vx, ey = w * dx - b.vy, m = Math.hypot(ex, ey) || 1, a = Math.min(m / h, 24) * h;
            b.vx += ex / m * a; b.vy += ey / m * a;
          },
        });
        break;
      case 'door':
        this.open = !!spec.open;
        this.cols.push(seg(spec.a[0], spec.a[1], spec.b[0], spec.b[1], spec.r ?? 0.2, { layer: L, e: 0.35, sound: 'metal', hit: hitShot() }));
        break;
      case 'gate':
        this.cols.push(seg(spec.a[0], spec.a[1], spec.b[0], spec.b[1], 0.08, { layer: L, e: 0.25, gate: spec.n, sound: 'none' })); break;
      case 'minis': {
        const len = spec.len ?? 2.2, d = spec.gap / 2 + len * Math.cos(0.5) + 0.2;
        for (const s of [-1, 1] as const) this.flippers.push(mkFlipper(spec.x + s * d, spec.y, len, s, L, this));
        break;
      }
    }
    for (const c of this.cols) c.owner ??= this;
    this.sync();
  }

  private addPart(p: Part, L: number, hitShot: (id: string) => (b: Ball, i: number) => void) {
    const o: Partial<Collider> = { layer: L, e: p.e ?? 0.45, kick: p.kick ?? 0, trig: 4, moving: true, owner: this, sound: 'metal', hit: p.tag ? hitShot(p.tag) : undefined };
    const c = p.bx === undefined ? circ(0, 0, p.r, o) : seg(0, 0, 0, 0, p.r, o);
    this.cols.push(c);
  }

  /** positions moving colliders and gives them true surface velocities */
  private place(dt: number, vx = 0, vy = 0, w = 0) {
    const parts = (this.spec as { segs?: Part[]; parts?: Part[] }).segs ?? (this.spec as { parts: Part[] }).parts;
    const c = Math.cos(this.ang), s = Math.sin(this.ang);
    parts.forEach((p, i) => {
      const k = this.cols[i];
      k.ax = this.x + p.ax * c - p.ay * s; k.ay = this.y + p.ax * s + p.ay * c;
      const bx = p.bx ?? p.ax, by = p.by ?? p.ay;
      k.bx = this.x + bx * c - by * s; k.by = this.y + bx * s + by * c;
      k.vx = vx; k.vy = vy; k.w = w; k.cx = this.x; k.cy = this.y;
    });
    void dt;
  }

  private moveAlong(dt: number) {
    const sp = this.spec as Extract<Spec, { t: 'mover' }>;
    const pts = sp.path, n = pts.length, segs: number[] = []; let L = 0;
    for (let i = 0; i < (sp.loop ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push(d); L += d; }
    const v = this.frozen > 0 ? 0 : sp.speed * this.speedK;
    let u: number;
    if (sp.loop) { this.phase = (this.phase + (v * dt) / L + 1) % 1; u = this.phase * L; }
    else { this.phase = (this.phase + (v * dt) / (2 * L)) % 1; u = (0.5 - 0.5 * Math.cos(this.phase * Math.PI * 2)) * L; }
    let i = 0; while (i < segs.length - 1 && u > segs[i]) { u -= segs[i]; i++; }
    const a = pts[i], b = pts[(i + 1) % n], t = Math.min(1, u / (segs[i] || 1));
    const ox = this.x, oy = this.y; this.x = a[0] + (b[0] - a[0]) * t; this.y = a[1] + (b[1] - a[1]) * t;
    if (sp.face) this.ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const vx = dt ? (this.x - ox) / dt : 0, vy = dt ? (this.y - oy) / dt : 0;
    const lim = Math.hypot(vx, vy) > 60 ? 0 : 1;
    this.place(dt, vx * lim, vy * lim, 0);
  }

  grab(b: Ball) { this.held = b; b.state = 'held'; b.rail = null; b.vx = b.vy = 0; this.timer = 0; this.keep = false; }

  /** true if a ball is where this device needs to be */
  blocked(): boolean {
    const L = this.spec.layer ?? 0;
    for (const b of this.host.world.balls) {
      if (b.state !== 'free' || b.layer !== L) continue;
      if (this.spec.t === 'block' && insidePoly(this.spec.pts, b.x, b.y)) return true;
      if (this.spec.t === 'drops' && this.spec.zone && insidePoly(this.spec.zone, b.x, b.y)) return true;
      for (const c of this.cols) {
        const ex = c.bx - c.ax, ey = c.by - c.ay, L2 = ex * ex + ey * ey || 1;
        let t = ((b.x - c.ax) * ex + (b.y - c.ay) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        if (Math.hypot(b.x - c.ax - ex * t, b.y - c.ay - ey * t) < c.r + BALL_R + 0.05) return true;
      }
      if (this.spec.t === 'ramp') for (const r of this.rails) {
        const q = railAt(r, 1.6); if (Math.hypot(b.x - q.x, b.y - q.y) < r.hw + 0.9) return true;
      }
    }
    return false;
  }

  setDeployed(on: boolean, delay = 0) { this.want = on ? 1 : 0; this.delay = delay; if (!on && !delay) { this.solid = false; this.sync(); } }

  raise() { this.down.fill(false); this.reset = -1; this.sync(); }

  setOpen(o: boolean) { if (this.open !== o) { this.open = o; this.host.coil('door', this.x, this.y); } this.sync(); }

  /** collision geometry always follows the mechanical state */
  sync() {
    const t = this.spec.t;
    this.cols.forEach((c, i) => {
      c.on = this.solid && !this.down[i];
      if (t === 'door') c.on = this.solid && !this.open;
      if (t === 'mover' || t === 'rotor') { const p = (this.spec as { segs?: Part[]; parts?: Part[] }).segs ?? (this.spec as { parts: Part[] }).parts; if (this.off[p[i].tag]) c.on = false; }
    });
    for (const r of this.rails) r.on = this.solid && this.open;
    for (const f of this.fields) f.on = this.solid;
    for (const f of this.flippers) f.on = this.solid;
  }

  /** Runs once per 240 Hz tick. */
  update() {
    const dt = TICK, sp = this.spec, w = this.host.world, L = sp.layer ?? 0;
    this.flash = Math.max(0, this.flash - dt * 3.2);
    this.cool = Math.max(0, this.cool - dt);
    this.frozen = Math.max(0, this.frozen - dt);
    if (this.delay > 0) { this.delay -= dt; if (this.delay <= 0 && this.want === 0) { this.solid = false; this.sync(); } }
    else if (this.dep !== this.want) {
      const d = Math.sign(this.want - this.dep);
      this.dep += d * dt * this.rate;
      if ((this.want - this.dep) * d <= 0) this.dep = this.want;
      this.waiting = false;
      if (this.want === 1 && this.dep >= 0.9 && !this.solid) {
        // The last bit of travel, and the collision, waits until no ball is in the way.
        if (this.blocked()) { this.dep = 0.9; this.waiting = true; }
        else { this.solid = true; this.sync(); this.host.coil('latch', this.x, this.y, 0.4); }
      }
    } else if (this.want === 1 && !this.solid) { if (!this.blocked()) { this.solid = true; this.sync(); } }

    if (sp.t === 'bumper') { this.heat = Math.max(0, this.heat - dt * 2.4); if (this.rest > 0 && (this.rest -= dt) <= 0) { this.cols[0].kick = sp.kick ?? 42; this.heat = 0; } }
    if (sp.t === 'mover') this.moveAlong(dt);
    if (sp.t === 'rotor') {
      const v = this.frozen > 0 ? 0 : sp.w * this.speedK;
      if (sp.swing) { this.phase += dt * v; const a = Math.sin(this.phase) * sp.swing, av = (a - this.ang) / dt; this.ang = a; this.place(dt, 0, 0, av); }
      else { this.ang += v * dt; this.place(dt, 0, 0, v); }
    }
    if (sp.t === 'disc') this.ang += sp.w * this.speedK * dt;
    if (!this.solid) return;

    if (this.reset > 0) {
      this.reset -= dt;
      if (this.reset <= 0) { if (this.blockedDrops()) this.reset = 0.2; else { this.raise(); this.host.coil('reset', this.x, this.y); } }
    }
    if (sp.t === 'spinner') {
      if (Math.abs(this.spin) > 2.5) {
        const before = Math.floor(this.ang / Math.PI); this.ang += this.spin * dt; this.spin *= 1 - 1.5 * dt;
        if (Math.floor(this.ang / Math.PI) !== before) { this.flash = 1; this.host.shot(sp.id, null, this); }
      } else this.spin = 0;
      for (const b of w.balls) {
        if (b.state !== 'free' || b.layer !== L) continue;
        const hw = sp.w ?? 0.95;
        if (Math.abs(b.x - sp.x) < hw && Math.abs(b.y - sp.y) < 0.6 && Math.abs(b.vy) > 6 && this.cool <= 0) { this.spin = b.vy * 0.55; b.vy *= 0.97; this.cool = 0.15; }
      }
    }
    if (sp.t === 'lane') for (const b of w.balls)
      if (b.state === 'free' && b.layer === L && this.cool <= 0 && Math.hypot(b.x - sp.x, b.y - sp.y) < (sp.r ?? 0.8)) { this.cool = 0.35; this.flash = 1; this.host.shot(sp.id, b, this); }
    if (sp.t === 'path') { this.seqT += dt; if (this.seqAt && this.seqT > (sp.within ?? 1.6)) this.seqAt = 0; }
    if (sp.t === 'scoop') {
      if (this.held) {
        this.timer += dt; const b = this.held;
        b.x += (sp.x - b.x) * Math.min(1, dt * 18); b.y += (sp.y - b.y) * Math.min(1, dt * 18); b.z += (-0.5 - b.z) * Math.min(1, dt * 14);
        if (!this.keep && this.timer > (sp.hold ?? 0.75)) this.eject();
      } else if (this.open && this.cool <= 0) for (const b of w.balls)
        if (b.state === 'free' && b.layer === L && b.z < 1.2 && Math.hypot(b.x - sp.x, b.y - sp.y) < (sp.r ?? 0.7)) {
          this.grab(b); this.flash = 1; this.host.coil('scoop', sp.x, sp.y); this.host.shot(sp.id, b, this); break;
        }
    }
    if (sp.t === 'ramp' && sp.hold && this.held && !this.keep) {
      this.timer += dt;
      if (this.timer > 0.8) { const b = this.held; this.held = null; const q = railAt(this.rails[0], this.rails[0].L); w.release(b, q.x, q.y, q.tx * 14, q.ty * 14, sp.to ?? 0); }
    }
    if (sp.t === 'hole') for (const b of w.balls)
      if (b.state === 'free' && b.layer === L && Math.hypot(b.x - sp.x, b.y - sp.y) < (sp.r ?? 0.75)) {
        w.release(b, sp.to[0], sp.to[1], 0, -8, sp.tl ?? 0); b.z = 3.6; this.flash = 1; this.host.coil('holeDrop', sp.x, sp.y); this.host.shot(sp.id, b, this);
      }
  }

  eject(k = 1) {
    const sp = this.spec as Extract<Spec, { t: 'scoop' }>, b = this.held; if (!b) return;
    this.held = null; this.keep = false; this.cool = 0.9;
    const o = sp.at2 ?? [sp.x, sp.y];
    this.host.world.release(b, o[0], o[1], (sp.layer ? sp.out[0] : feedFlipper(o[0], o[1], sp.out[0], sp.out[1], -this.host.world.gy)) * k + (this.host.world.rand() - 0.5) * 2.4, sp.out[1] * k * (0.94 + this.host.world.rand() * 0.12), sp.layer ?? 0); b.z = BALL_R;
    this.host.coil('eject', sp.x, sp.y);
  }

  private blockedDrops() { return this.blocked(); }

  /** progress a path shot; called by the table for every sensor event */
  feed(id: string, b: Ball | null) {
    if (this.spec.t !== 'path' || !this.solid) return;
    const q = this.spec.seq;
    if (id === q[this.seqAt] && (this.seqAt === 0 || this.seqT <= (this.spec.within ?? 1.6))) {
      this.seqAt++; this.seqT = 0;
      if (this.seqAt === q.length) { this.seqAt = 0; this.flash = 1; this.host.shot(this.spec.id, b, this); }
    } else if (id === q[0]) { this.seqAt = 1; this.seqT = 0; }
  }
}

export function mkFlipper(x: number, y: number, len: number, side: -1 | 1, layer = 0, owner?: unknown): Flipper {
  const rest = side < 0 ? -0.52 : Math.PI + 0.52, up = side < 0 ? 0.5 : Math.PI - 0.5;
  return { x, y, len, r0: len > 2.6 ? 0.42 : 0.34, r1: len > 2.6 ? 0.27 : 0.22, side, rest, up, a: rest, w: 0, pressed: false, layer, on: true, power: len > 2.6 ? 1 : 1.05, owner };
}

/** RampController geometry: side walls until the ramp clears a ball, a flared mouth and a sloped rear cap. */
export function rampWalls(r: Rail, layer: number): Collider[] {
  const out: Collider[] = [], w = r.hw + 0.12, L: P[] = [], R: P[] = [];
  let s = 0, end = 0;
  for (; s <= r.L; s += 0.4) {
    const q = railAt(r, s), m = Math.hypot(q.tx, q.ty) || 1, nx = -q.ty / m, ny = q.tx / m;
    L.push([q.x + nx * w, q.y + ny * w]); R.push([q.x - nx * w, q.y - ny * w]); end = s;
    if (q.z > 1.15) break;
  }
  const o = { layer, e: 0.35, sound: 'metal' as const };
  for (const S of [L, R]) for (let i = 1; i < S.length; i++) out.push(seg(S[i - 1][0], S[i - 1][1], S[i][0], S[i][1], 0.1, o));
  const q = railAt(r, end), m = Math.hypot(q.tx, q.ty) || 1, ax = q.x + q.tx / m * 1.0, ay = q.y + q.ty / m * 1.0;
  const l = L[L.length - 1], rr = R[R.length - 1];
  out.push(seg(l[0], l[1], ax, ay, 0.1, o), seg(rr[0], rr[1], ax, ay, 0.1, o));
  return out;
}
