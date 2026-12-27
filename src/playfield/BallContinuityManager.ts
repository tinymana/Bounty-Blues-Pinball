import { BALL_R, Ball, TICK, railAt } from '../core/physics';
import type { PlayfieldManager } from './PlayfieldManager';

export interface Carry { ball: Ball; t: number; from: [number, number, number]; to: [number, number]; phase: 'lift' | 'hover' | 'drop'; done?: () => void; vx: number; vy: number; layer: number }

/** The same steel ball travels through the whole chase. A magnetic crane lifts it clear while the table rebuilds itself. */
export class BallContinuityManager {
  carries: Carry[] = [];
  static HOVER_Z = 7.5;
  constructor(private pf: PlayfieldManager) {}

  /** Take custody from wherever the ball is: rolling, on a ramp, or sitting in a scoop. */
  capture(ball: Ball): Carry {
    const has = this.carries.find(c => c.ball === ball); if (has) return has;
    for (const d of [...this.pf.devices, ...this.pf.leaving]) if (d.held === ball) { d.held = null; d.keep = false; }
    if (ball.state === 'rail' && ball.rail) { const q = railAt(ball.rail, ball.s); ball.x = q.x; ball.y = q.y; ball.z = q.z + BALL_R; }
    ball.state = 'held'; ball.rail = null; ball.vx = ball.vy = ball.w = 0;
    const c: Carry = { ball, t: 0, from: [ball.x, ball.y, ball.z], to: [0, 25], phase: 'lift', vx: 0, vy: 0, layer: 0 };
    this.carries.push(c); this.pf.coil('magnet', ball.x, ball.y); return c;
  }

  drop(c: Carry, x: number, y: number, vx: number, vy: number, layer = 0, done?: () => void) {
    c.phase = 'drop'; c.t = 0; c.from = [c.ball.x, c.ball.y, c.ball.z]; c.to = [x, y]; c.vx = vx; c.vy = vy; c.layer = layer; c.done = done;
  }

  tick() {
    for (let i = this.carries.length - 1; i >= 0; i--) {
      const c = this.carries[i], b = c.ball; c.t += TICK;
      if (b.state !== 'held') { this.carries.splice(i, 1); continue; }
      const H = BallContinuityManager.HOVER_Z;
      if (c.phase === 'lift') {
        const k = Math.min(1, c.t / 0.9), e = k * k * (3 - 2 * k);
        b.x = c.from[0] + (0 - c.from[0]) * e; b.y = c.from[1] + (25 - c.from[1]) * e; b.z = c.from[2] + (H - c.from[2]) * Math.min(1, e * 1.4);
        if (k >= 1) c.phase = 'hover';
      } else if (c.phase === 'hover') { b.x = Math.sin(c.t * 1.3) * 0.5; b.y = 25 + Math.cos(c.t * 1.7) * 0.3; b.z = H + Math.sin(c.t * 2) * 0.2; }
      else {
        const k = Math.min(1, c.t / 0.7), e = k * k * (3 - 2 * k), z1 = BALL_R + (c.layer ? 3.2 : 0);
        b.x = c.from[0] + (c.to[0] - c.from[0]) * e; b.y = c.from[1] + (c.to[1] - c.from[1]) * e; b.z = c.from[2] + (z1 - c.from[2]) * e * e;
        if (k >= 1) { this.carries.splice(i, 1); this.pf.world.release(b, c.to[0], c.to[1], c.vx, c.vy, c.layer); b.z = BALL_R; this.pf.coil('land', b.x, b.y); c.done?.(); }
      }
    }
  }
}
