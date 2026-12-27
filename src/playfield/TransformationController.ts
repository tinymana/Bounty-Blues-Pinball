import { Ball, TICK } from '../core/physics';
import { BallContinuityManager } from './BallContinuityManager';
import { feedFlipper } from './devices';
import type { PlayfieldManager } from './PlayfieldManager';
import type { EnvDef } from './types';

export const TRANSFORM_TIME = 4.6;

/**
 * Rebuilds the middle and upper playfield while the machine keeps running. Old hardware loses its
 * collision the moment it starts to move; new hardware only becomes solid once it has latched and no
 * ball is in its footprint. The flippers never stop working, so other balls stay in play throughout.
 */
export class TransformationController {
  active = false; t = 0;
  from!: EnvDef; to!: EnvDef;
  swapped = false;
  private done?: () => void;
  /** the reveal waits while the player is making a choice */
  wait: () => boolean = () => false;
  on: { start?: (from: EnvDef, to: EnvDef) => void; swap?: (to: EnvDef) => void; end?: (to: EnvDef) => void } = {};
  constructor(private pf: PlayfieldManager, private ballCtl: BallContinuityManager) {}

  begin(id: string, carrier: Ball | null, done?: () => void) {
    if (this.active) return false;
    const pf = this.pf;
    this.active = true; this.t = 0; this.swapped = false; this.done = done; this.from = pf.env; this.to = pf.envDef(id);
    if (carrier) this.ballCtl.capture(carrier);
    for (const b of pf.world.balls) {
      if (b === carrier || b.state === 'dead') continue;
      // balls on parts that are about to move drop to the main playfield and stay in play
      if (b.state === 'rail' || (b.state === 'held' && !this.ballCtl.carries.some(c => c.ball === b))) { const z = b.z; for (const d of pf.devices) if (d.held === b) d.held = null; pf.world.release(b, Math.max(-6, Math.min(6, b.x)), Math.min(b.y, 33), 0, -10, 0); b.z = Math.max(1, z); }
      else if (b.state === 'free' && b.layer !== 0) { pf.world.release(b, Math.max(-6, Math.min(6, b.x)), b.y, b.vx, b.vy, 0); b.z = 3.6; }
    }
    const old = pf.devices; pf.devices = [];
    for (const d of old) { d.rate = 1.0; const s = d.spec.anim; d.setDeployed(false, 0); d.delay = (s ? 0.15 : 0) + (d.spec.at ?? 0.3) * 0.5; d.solid = false; d.sync(); pf.leaving.push(d); }
    pf.coil('transform', 0, 25);
    this.on.start?.(this.from, this.to);
    return true;
  }

  tick() {
    if (!this.active) return;
    this.t += TICK; const pf = this.pf;
    if (!this.swapped && this.t > 1.25) {
      this.swapped = true;
      pf.env = this.to; pf.applyGravity();
      const list = pf.build(this.to);
      for (const d of list) {
        d.dep = 0; d.solid = false; d.want = d.spec.hidden ? 0 : 1; d.delay = 0.1 + (d.spec.at ?? (Math.abs(d.x) * 0.02 + 0.25)) * 1.3; d.rate = 0.85; d.sync();
        pf.colliders.add(d);
      }
      pf.devices = list;
      this.on.swap?.(this.to);
    }
    if (this.t >= TRANSFORM_TIME && !this.wait()) {
      this.active = false;
      const e = this.to.entry, c = this.ballCtl.carries.filter(c => c.phase !== 'drop');
      c.forEach((k, i) => this.ballCtl.drop(k, e.x, e.y - i * 1.2, (e.layer ? e.vx : feedFlipper(e.x, e.y, e.vx, e.vy, -(this.to.gravity?.[1] ?? -40))) * (i % 2 ? -1 : 1), e.vy, e.layer ?? 0));
      this.on.end?.(this.to);
      const d = this.done; this.done = undefined; d?.();
    }
  }

  /** 0..1 for the floor-panel wave */
  get progress() { return this.active ? Math.min(1, this.t / TRANSFORM_TIME) : 1; }
}
