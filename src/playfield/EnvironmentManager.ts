import type { Device } from './devices';
import type { PlayfieldManager } from './PlayfieldManager';

/** Weather and hostile terrain: all of it is announced and visible, none of it aims the ball. */
export class EnvironmentManager {
  dust = 0; drift = 0; t = 0;
  base: [number, number] = [0, -40];
  constructor(private pf: PlayfieldManager) {}
  reset() { this.dust = 0; this.drift = 0; this.base = this.pf.env.gravity ? [...this.pf.env.gravity] : [0, -40]; this.pf.applyGravity(); }
  tick(dt: number) {
    this.t += dt;
    if (this.dust > 0) this.dust = Math.max(0, this.dust - dt);
    const wind = this.dust > 0 ? Math.sin(this.t * 0.9) * 7 : 0;
    const g = this.drift ? Math.sin(this.t * 0.8) * this.drift : 0;
    this.pf.world.gx = this.base[0] + wind + g;
    this.pf.world.gy = this.base[1] * (this.drift ? 0.82 + 0.18 * Math.cos(this.t * 0.55) : 1);
  }
  all(id: string): Device[] { return this.pf.devices.filter(d => d.spec.id === id); }
}

/** RampController: ramps can be blocked by enemies and always reopen. */
export class RampController {
  private blocks: { d: Device; t: number }[] = [];
  constructor(private pf: PlayfieldManager) {}
  ramps() { return this.pf.devices.filter(d => d.spec.t === 'ramp'); }
  block(id: string | null, secs: number): string | null {
    const r = this.ramps().filter(d => d.open && (!id || d.spec.id === id) && !this.blocks.some(b => b.d === d));
    const d = r[Math.floor(this.pf.world.rand() * r.length)]; if (!d) return null;
    d.setOpen(false); this.blocks.push({ d, t: secs }); return d.spec.id;
  }
  blocked(id: string) { return this.blocks.some(b => b.d.spec.id === id); }
  clear() { for (const b of this.blocks) b.d.setOpen(true); this.blocks = []; }
  tick(dt: number) { for (let i = this.blocks.length - 1; i >= 0; i--) { const b = this.blocks[i]; b.t -= dt; if (b.t <= 0) { b.d.setOpen(true); this.blocks.splice(i, 1); } } }
}
