/**
 * Pinball solver. Units are inches and seconds, measured on the inclined playfield:
 * x runs left to right, y runs up the table, z is height above the wood.
 *
 * The world advances in 240 Hz ticks. Every tick is split into 4 substeps (960 Hz), and
 * ball speed is capped so a ball can never travel more than half its own radius past a
 * wall between checks: that is what makes tunnelling impossible.
 *
 * There is no aim assistance anywhere in this file, on purpose.
 */
export const TICK = 1 / 240;
export const SUB = 4;
export const H = TICK / SUB;
export const BALL_R = 0.53;
/** Gravity along a 6.5 degree playfield for a rolling solid sphere, slightly steepened. */
export const G_TABLE = 40;
/** Gravity felt when climbing a ramp. */
export const G_CLIMB = 210;
export const MAX_SPEED = 250;
/** height of raised secondary playfields */
export const DECK_Z = 3.2;

export type BallState = 'free' | 'rail' | 'held' | 'dead';

export interface Ball {
  id: number;
  x: number; y: number; z: number;
  px: number; py: number;
  vx: number; vy: number; vz: number;
  /** spin about the vertical axis, rad/s */
  w: number;
  layer: number;
  state: BallState;
  rail: Rail | null; s: number; sv: number; lat: number;
  /** last time the ball moved a meaningful distance (ball search) */
  still: number; sx: number; sy: number;
  ghost: number; ghostOf: unknown;
  safeX: number; safeY: number; safeLayer: number;
  /** seconds since launched/spawned */
  age: number;
  fake?: boolean;
}

export interface Collider {
  kind: 0 | 1; // 0 capsule segment, 1 circle
  ax: number; ay: number; bx: number; by: number; r: number;
  e: number; mu: number; layer: number; on: boolean;
  /** one-way gates only stop balls moving against this normal */
  gate?: [number, number];
  /** kinematic motion of the surface */
  moving?: boolean; vx: number; vy: number; w: number; cx: number; cy: number;
  /** extra outward speed added by a coil (bumpers, slingshots) above a trigger speed */
  kick: number; trig: number;
  owner?: unknown;
  hit?: (b: Ball, impact: number, nx: number, ny: number) => void;
  sound?: 'wall' | 'rubber' | 'metal' | 'none';
}

export interface Rail {
  id: string;
  pts: Float64Array; // x,y,z triples
  cum: Float64Array;
  n: number; L: number;
  layerFrom: number; layerTo: number;
  hw: number;
  on: boolean;
  powered: number;
  /** speed multiplier when the ball is handed back to the playfield */
  exitK: number;
  enter?: (b: Ball) => void;
  exit?: (b: Ball) => boolean | void; // return true when the callback has taken the ball
  back?: (b: Ball) => void;
  made?: (b: Ball) => void;
  owner?: unknown;
}

export interface Flipper {
  x: number; y: number; len: number; r0: number; r1: number;
  side: -1 | 1; // -1 left, 1 right
  rest: number; up: number; // radians, measured for the actual side
  a: number; w: number;
  pressed: boolean; layer: number; on: boolean;
  power: number;
  owner?: unknown;
}

export interface Field { on: boolean; layer: number; force: (b: Ball, h: number) => void; owner?: unknown }

export function seg(ax: number, ay: number, bx: number, by: number, r = 0.12, o: Partial<Collider> = {}): Collider {
  return { kind: 0, ax, ay, bx, by, r, e: 0.42, mu: 0.12, layer: 0, on: true, vx: 0, vy: 0, w: 0, cx: 0, cy: 0, kick: 0, trig: 0, ...o };
}
export function circ(x: number, y: number, r: number, o: Partial<Collider> = {}): Collider {
  return { kind: 1, ax: x, ay: y, bx: x, by: y, r, e: 0.42, mu: 0.12, layer: 0, on: true, vx: 0, vy: 0, w: 0, cx: 0, cy: 0, kick: 0, trig: 0, ...o };
}

/** Catmull-Rom sampled rail from control points. */
export function makeRail(id: string, ctrl: number[][], o: Partial<Rail> = {}): Rail {
  const P: number[][] = [];
  const N = ctrl.length;
  for (let i = 0; i < N - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(N - 1, i + 2)];
    const d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]);
    const m = Math.max(2, Math.ceil(d / 0.5));
    for (let k = 0; k < m; k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t;
      P.push([0, 1, 2].map(c =>
        0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  P.push(ctrl[N - 1].slice());
  const n = P.length, pts = new Float64Array(n * 3), cum = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    pts[i * 3] = P[i][0]; pts[i * 3 + 1] = P[i][1]; pts[i * 3 + 2] = Math.max(0, P[i][2]);
    if (i) cum[i] = cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
  }
  levelRail(pts, n);
  return { id, pts, cum, n, L: cum[n - 1], layerFrom: 0, layerTo: 0, hw: 0.95, on: true, powered: 0, exitK: 0.55, ...o };
}

/**
 * A rail may climb to one crest and must then run downhill all the way home, otherwise a ball could
 * settle in a dip. Lowers any stretch after the crest that would hold a ball.
 */
export function levelRail(pts: Float64Array, n: number) {
  const U = (i: number) => G_TABLE * pts[i * 3 + 1] + G_CLIMB * pts[i * 3 + 2];
  let crest = 0; for (let i = 1; i < n; i++) if (U(i) > U(crest) + 1e-6) crest = i;
  for (let i = 1; i < crest; i++) if (U(i) < U(i - 1)) pts[i * 3 + 2] = (U(i - 1) + 1 - G_TABLE * pts[i * 3 + 1]) / G_CLIMB;
  for (let i = crest + 1; i < n; i++) if (U(i) > U(i - 1) - 3) pts[i * 3 + 2] = Math.max(0.6, (U(i - 1) - 3 - G_TABLE * pts[i * 3 + 1]) / G_CLIMB);
}

export function railAt(r: Rail, s: number): { x: number; y: number; z: number; tx: number; ty: number; tz: number } {
  let lo = 0, hi = r.n - 1;
  s = Math.max(0, Math.min(r.L, s));
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= s) lo = m; else hi = m; }
  const d = r.cum[hi] - r.cum[lo] || 1, t = (s - r.cum[lo]) / d, p = r.pts, a = lo * 3, b = hi * 3;
  return {
    x: p[a] + (p[b] - p[a]) * t, y: p[a + 1] + (p[b + 1] - p[a + 1]) * t, z: p[a + 2] + (p[b + 2] - p[a + 2]) * t,
    tx: (p[b] - p[a]) / d, ty: (p[b + 1] - p[a + 1]) / d, tz: (p[b + 2] - p[a + 2]) / d,
  };
}

export interface WorldEvents {
  impact?: (b: Ball, c: Collider | Flipper, speed: number) => void;
  drain?: (b: Ball) => void;
  search?: (b: Ball) => void;
}

export class World {
  balls: Ball[] = [];
  colliders: Collider[] = [];
  flippers: Flipper[] = [];
  rails: Rail[] = [];
  fields: Field[] = [];
  ev: WorldEvents = {};
  time = 0;
  /** table tilt in x and pull in y; gravity anomalies change these openly */
  gx = 0; gy = -G_TABLE;
  /** true when the ball left the legal area (should never happen; tests assert it) */
  escapes = 0;
  inside: (x: number, y: number) => boolean = () => true;
  rand: () => number = Math.random;
  private nextId = 1;
  private act: Collider[] = [];

  spawn(x: number, y: number, vx = 0, vy = 0, layer = 0): Ball {
    const b: Ball = {
      id: this.nextId++, x, y, z: BALL_R, px: x, py: y, vx, vy, vz: 0, w: 0, layer, state: 'free',
      rail: null, s: 0, sv: 0, lat: 0, still: 0, sx: x, sy: y, ghost: 0, ghostOf: null,
      safeX: x, safeY: y, safeLayer: layer, age: 0,
    };
    this.balls.push(b);
    return b;
  }

  /** Balls the player is responsible for right now. */
  live(): Ball[] { return this.balls.filter(b => b.state !== 'dead'); }

  release(b: Ball, x: number, y: number, vx: number, vy: number, layer = b.layer) {
    b.x = b.px = x; b.y = b.py = y; b.vx = vx; b.vy = vy; b.layer = layer; b.state = 'free'; b.rail = null; b.w = 0;
    b.still = 0; b.sx = x; b.sy = y; b.safeX = x; b.safeY = y; b.safeLayer = layer;
  }

  putOnRail(b: Ball, r: Rail, s: number, sv: number) {
    b.state = 'rail'; b.rail = r; b.s = s; b.sv = sv; b.lat = 0; b.still = 0;
  }

  /** One 240 Hz tick. */
  tick() {
    const act = this.act; act.length = 0;
    for (const c of this.colliders) if (c.on) act.push(c);
    for (let i = 0; i < SUB; i++) this.substep(act);
    for (const b of this.balls) {
      if (b.state === 'dead') continue;
      b.age += TICK;
      if (b.state !== 'free') { b.still = 0; b.sx = b.x; b.sy = b.y; continue; }
      const dx = b.x - b.sx, dy = b.y - b.sy;
      if (dx * dx + dy * dy > 1.2) { b.sx = b.x; b.sy = b.y; b.still = 0; } else b.still += TICK;
      if (b.layer === 0 && b.x < 9.4 && b.y < Math.max(0.7, 0.54 * (Math.abs(b.x) - 1.9) - 0.1) && b.y < 3.6) { b.state = 'dead'; this.ev.drain?.(b); continue; }
      if (!Number.isFinite(b.x + b.y + b.vx + b.vy) || !this.inside(b.x, b.y)) {
        this.escapes++;
        this.release(b, b.safeX, b.safeY, 0, 0, b.safeLayer);
      } else if (b.age % 0.5 < TICK) { b.safeX = b.x; b.safeY = b.y; b.safeLayer = b.layer; }
    }
    for (let i = this.balls.length - 1; i >= 0; i--) if (this.balls[i].state === 'dead') this.balls.splice(i, 1);
    this.time += TICK;
  }

  private substep(act: Collider[]) {
    for (const f of this.flippers) this.moveFlipper(f);
    const bs = this.balls;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i];
      if (b.state === 'rail') { this.stepRail(b); continue; }
      if (b.state !== 'free') continue;
      this.stepFree(b, act);
    }
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) this.ballBall(bs[i], bs[j]);
  }

  private moveFlipper(f: Flipper) {
    if (!f.on) { f.w = 0; return; }
    const target = f.pressed ? f.up : f.rest, dir = Math.sign(target - f.a);
    if (!dir) { f.w = 0; return; }
    // Coil: near-instant pull-in on the way up, spring return on the way down.
    const acc = f.pressed ? 7000 * f.power : 1500, max = f.pressed ? 38 * f.power : 20;
    if (Math.sign(f.w) !== dir) f.w = 0;
    f.w += dir * acc * H;
    if (Math.abs(f.w) > max) f.w = dir * max;
    const na = f.a + f.w * H;
    if ((target - na) * dir <= 0) { f.a = target; f.w = 0; } else f.a = na;
  }

  private stepRail(b: Ball) {
    const r = b.rail!;
    const p = railAt(r, b.s);
    if (r.powered) b.sv += (r.powered - b.sv) * Math.min(1, 6 * H);
    else {
      b.sv += (-G_TABLE * p.ty - G_CLIMB * p.tz) * H;
      b.sv -= b.sv * 0.12 * H + Math.sign(b.sv) * 1.5 * H;
    }
    const was = b.s;
    b.s += b.sv * H;
    b.lat *= 1 - 7 * H;
    const half = r.L * 0.55;
    if (was < half && b.s >= half) r.made?.(b);
    if (b.s <= 0 && b.sv <= 0) {
      const q = railAt(r, 0), m = Math.hypot(q.tx, q.ty) || 1, tx = q.tx / m, ty = q.ty / m;
      this.release(b, q.x - tx * 0.06 - ty * b.lat, q.y - ty * 0.06 + tx * b.lat, tx * b.sv, ty * b.sv, r.layerFrom);
      r.back?.(b);
      return;
    }
    if (b.s >= r.L) {
      const q = railAt(r, r.L), m = Math.hypot(q.tx, q.ty) || 1;
      const v = Math.min(60, Math.abs(b.sv)) * r.exitK;
      b.x = q.x; b.y = q.y; b.z = q.z + BALL_R;
      const z = Math.max(BALL_R, b.z - (r.layerTo ? DECK_Z : 0));
      this.release(b, q.x, q.y, q.tx / m * v, q.ty / m * v, r.layerTo);
      b.z = z; b.vz = 0;
      r.exit?.(b);
      return;
    }
    const q = railAt(r, b.s), m = Math.hypot(q.tx, q.ty) || 1;
    b.px = b.x; b.py = b.y;
    b.x = q.x - q.ty / m * b.lat; b.y = q.y + q.tx / m * b.lat; b.z = q.z + BALL_R;
    b.vx = q.tx * b.sv; b.vy = q.ty * b.sv;
  }

  private stepFree(b: Ball, act: Collider[]) {
    b.vx += this.gx * H; b.vy += this.gy * H;
    for (const f of this.fields) if (f.on && f.layer === b.layer) f.force(b, H);
    // rolling resistance
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 0) {
      const d = Math.max(0, 1 - (0.055 + 0.6 / Math.max(sp, 1)) * H);
      b.vx *= d; b.vy *= d;
      if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }
    }
    b.w *= 1 - 0.8 * H;
    b.px = b.x; b.py = b.y;
    b.x += b.vx * H; b.y += b.vy * H;
    if (b.z > BALL_R) { b.vz -= 386 * H; b.z += b.vz * H; if (b.z <= BALL_R) { b.z = BALL_R; b.vz = b.vz < -30 ? -b.vz * 0.3 : 0; if (b.vz) b.z += 0.001; } }

    for (const r of this.rails) {
      if (!r.on || r.layerFrom !== b.layer) continue;
      const p = r.pts, mx = p[0], my = p[1];
      const dx = b.x - mx, dy = b.y - my;
      if (dx * dx + dy * dy > 4) continue;
      let tx = p[3] - p[0], ty = p[4] - p[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
      const now = dx * tx + dy * ty, prev = (b.px - mx) * tx + (b.py - my) * ty, lat = -dx * ty + dy * tx;
      const vt = b.vx * tx + b.vy * ty;
      if (prev < 0 && now >= 0 && vt > 0 && Math.abs(lat) < r.hw) {
        b.state = 'rail'; b.rail = r; b.s = now + 0.001; b.sv = vt; b.lat = lat; b.w = 0;
        r.enter?.(b);
        return;
      }
    }

    let hitStatic = false, hitMoving: Collider | null = null, sx = 0, sy = 0, mx = 0, my = 0;
    for (let i = 0; i < act.length; i++) {
      const c = act[i];
      if (c.layer !== b.layer || !c.on) continue;
      if (b.ghost > this.time && c.moving && b.ghostOf === c.owner) continue;
      let qx: number, qy: number;
      if (c.kind === 0) {
        const R = c.r + BALL_R;
        if (b.x < Math.min(c.ax, c.bx) - R || b.x > Math.max(c.ax, c.bx) + R || b.y < Math.min(c.ay, c.by) - R || b.y > Math.max(c.ay, c.by) + R) continue;
        const ex = c.bx - c.ax, ey = c.by - c.ay, L2 = ex * ex + ey * ey || 1;
        let t = ((b.x - c.ax) * ex + (b.y - c.ay) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        qx = c.ax + ex * t; qy = c.ay + ey * t;
      } else { qx = c.ax; qy = c.ay; }
      let nx = b.x - qx, ny = b.y - qy;
      const d2 = nx * nx + ny * ny, R = c.r + BALL_R;
      if (d2 >= R * R) continue;
      if (c.gate) {
        // Stop the ball only if it is on the closed side and moving into the gate.
        if (b.vx * c.gate[0] + b.vy * c.gate[1] > 0 || nx * c.gate[0] + ny * c.gate[1] < 0) continue;
      }
      let d = Math.sqrt(d2);
      if (d < 1e-6) { nx = 0; ny = 1; d = 1; } else { nx /= d; ny /= d; }
      const dep = R - d;
      b.x += nx * dep; b.y += ny * dep;
      let svx = c.vx, svy = c.vy;
      if (c.w) { svx -= c.w * (qy + ny * c.r - c.cy); svy += c.w * (qx + nx * c.r - c.cx); }
      const imp = this.bounce(b, nx, ny, svx, svy, c.e, c.mu);
      if (c.moving) { hitMoving = c; mx = nx; my = ny; } else { hitStatic = true; sx = nx; sy = ny; }
      if (imp > 0) {
        if (c.kick && imp > c.trig) {
          // coils are never perfectly repeatable; this also breaks up endless ricochet loops
          const a = (this.rand() - 0.5) * 0.12, k = c.kick * (0.95 + this.rand() * 0.1), ca = Math.cos(a), sa = Math.sin(a);
          b.vx += (nx * ca - ny * sa) * k; b.vy += (nx * sa + ny * ca) * k;
        }
        c.hit?.(b, imp, nx, ny);
        if (b.state !== 'free') return;
        if (imp > 4) this.ev.impact?.(b, c, imp);
      }
    }
    // A moving part may never pin a ball against something solid: it passes through instead.
    if (hitMoving && hitStatic && mx * sx + my * sy < -0.2) { b.ghost = this.time + 0.6; b.ghostOf = hitMoving.owner; }

    for (const f of this.flippers) {
      if (!f.on || f.layer !== b.layer) continue;
      const dx = Math.cos(f.a), dy = Math.sin(f.a), rx = b.x - f.x, ry = b.y - f.y;
      if (rx * rx + ry * ry > (f.len + 1.5) ** 2) continue;
      let t = (rx * dx + ry * dy) / f.len; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = f.x + dx * f.len * t, qy = f.y + dy * f.len * t, rr = f.r0 + (f.r1 - f.r0) * t, R = rr + BALL_R;
      let nx = b.x - qx, ny = b.y - qy; const d2 = nx * nx + ny * ny;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1; nx /= d; ny /= d;
      b.x += nx * (R - d); b.y += ny * (R - d);
      const cx = qx + nx * rr - f.x, cy = qy + ny * rr - f.y;
      const imp = this.bounce(b, nx, ny, -f.w * cy, f.w * cx, f.w ? 0.42 : 0.5, 0.22);
      if (imp > 5) this.ev.impact?.(b, f, imp);
    }
  }

  /** Impulse response for a solid sphere against a surface moving at (svx, svy). Returns impact speed. */
  private bounce(b: Ball, nx: number, ny: number, svx: number, svy: number, e: number, mu: number): number {
    const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn >= 0) return 0;
    const v = -vn;
    // Rubber and steel both lose bounce at high speed and go dead at a crawl.
    const er = v < 2 ? 0 : e * (v < 8 ? (v - 2) / 6 : 1) / (1 + v * 0.0022);
    const jn = v * (1 + er);
    b.vx += nx * jn; b.vy += ny * jn;
    const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty + b.w * BALL_R;
    // effective tangential mass of a solid sphere: 1/(1 + 5/2)
    let jt = -vt / 3.5; const lim = mu * jn;
    jt = jt > lim ? lim : jt < -lim ? -lim : jt;
    b.vx += tx * jt; b.vy += ty * jt; b.w += jt * 2.5 / BALL_R;
    return v;
  }

  private ballBall(a: Ball, b: Ball) {
    if (a.state === 'rail' && b.state === 'rail' && a.rail === b.rail) {
      const d = b.s - a.s;
      if (Math.abs(d) < BALL_R * 2 && (b.sv - a.sv) * d < 0) { const t = a.sv; a.sv = b.sv * 0.95; b.sv = t * 0.95; }
      return;
    }
    if (a.state !== 'free' || b.state !== 'free' || a.layer !== b.layer) return;
    let nx = b.x - a.x, ny = b.y - a.y; const d2 = nx * nx + ny * ny;
    if (d2 >= BALL_R * BALL_R * 4 || d2 < 1e-9) return;
    const d = Math.sqrt(d2), o = (BALL_R * 2 - d) / 2; nx /= d; ny /= d;
    a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn >= 0) return;
    const j = -vn * 0.96;
    a.vx -= nx * j; a.vy -= ny * j; b.vx += nx * j; b.vy += ny * j;
  }

  /** Shove the cabinet. Moves the ball the way a real nudge does; it has no idea where the targets are. */
  nudge(dx: number, dy: number) {
    for (const b of this.balls) if (b.state === 'free' && b.y > 1) { b.vx += dx; b.vy += dy; }
  }
}
