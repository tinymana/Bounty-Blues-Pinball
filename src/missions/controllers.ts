import type { Ball } from '../core/physics';
import type { PlayfieldManager } from '../playfield/PlayfieldManager';
import type { RampController } from '../playfield/EnvironmentManager';
import type { Attack, Bounty, Stage, Step } from './types';

/**
 * BountyAI: the fugitive's lead. It creeps up with time, drops when the player lands lit shots, and jumps
 * when shots miss. 0 means you are on their bumper, 100 means they are gone from this area.
 */
export class BountyAI {
  lead = 50; slips = 0; mood: 'calm' | 'nervous' | 'gloating' = 'calm';
  constructor(public pace: number) {}
  arrive() { this.lead = Math.max(30, Math.min(60, this.lead)); }
  /** returns true when the fugitive shakes the pursuit */
  tick(dt: number, paused: boolean): boolean {
    if (paused) return false;
    this.lead = Math.min(100, this.lead + this.pace * dt);
    this.mood = this.lead < 30 ? 'nervous' : this.lead > 70 ? 'gloating' : 'calm';
    return this.lead >= 100;
  }
  hit(k = 1) { this.lead = Math.max(0, this.lead - 7 * k); }
  progress() { this.lead = Math.max(0, this.lead - 12); }
  miss(k = 1) { this.lead = Math.min(99, this.lead + 4 * k); }
}

/** ChaseRouteManager: accuracy decides where the hunt goes next. */
export class ChaseRouteManager {
  path: string[] = []; secretCount = 0; secretOpen = false; longest = 0;
  constructor(public bounty: Bounty) { this.longest = this.length(bounty.start, new Set()); }
  private length(id: string | undefined, seen: Set<string>): number {
    if (!id || seen.has(id)) return 0; seen.add(id); const s = this.bounty.stages[id];
    return s ? 1 + this.length(s.next, seen) : 0;
  }
  remaining(id: string): number { return this.length(id, new Set()); }
  choose(stage: Stage, lead: number, viaSecret: boolean): { id?: string; kind: 'normal' | 'short' | 'secret' } {
    if (viaSecret && stage.secret) return { id: stage.secret, kind: 'secret' };
    if (stage.short && lead <= 34) return { id: stage.short, kind: 'short' };
    return { id: stage.next, kind: 'normal' };
  }
}

/** BossController: things the target does to the machine itself. */
export class BossController {
  timer = 0; active: NonNullable<Step['boss']> | null = null; hp: Record<string, number> = {}; max: Record<string, number> = {};
  phase = 0; private dash = 0; private wrecked: { id: string; t: number }[] = []; private droneIds: string[] = [];
  constructor(private pf: PlayfieldManager, private ramps: RampController, private emit: (kind: Attack, info: string) => void) {}
  begin(step: Step) {
    this.hp = { ...(step.hp ?? {}) }; this.max = { ...this.hp }; this.active = step.boss ?? null; this.timer = step.boss ? step.boss.every * 0.7 : 0; this.phase = 0;
    for (const tag of Object.keys(this.hp)) this.setPart(tag, true);
  }
  clear() { this.active = null; this.hp = {}; this.max = {}; this.wrecked.forEach(w => this.pf.device(w.id)?.setDeployed(true)); this.wrecked = []; this.drones(false); for (const d of this.movers()) d.speedK = 1; }
  private movers() { return this.pf.devices.filter(d => d.spec.t === 'mover'); }
  setPart(tag: string, on: boolean) { for (const d of this.pf.devices) if (d.spec.t === 'mover' || d.spec.t === 'rotor') { const parts = d.spec.t === 'mover' ? d.spec.parts : d.spec.segs; if (parts.some(p => p.tag === tag)) { d.off[tag] = !on; d.sync(); } } }
  /** returns true when that hit broke the part */
  damage(tag: string): boolean {
    if (!(tag in this.hp) || this.hp[tag] <= 0) return false;
    this.hp[tag]--;
    if (this.hp[tag] === 0) { if (tag.startsWith('shield') || tag.startsWith('engine') || tag.startsWith('armor')) this.setPart(tag, false); this.phase++; return true; }
    return false;
  }
  get health() { const m = Object.values(this.max).reduce((a, b) => a + b, 0); return m ? Object.values(this.hp).reduce((a, b) => a + Math.max(0, b), 0) / m : 0; }
  private drones(on: boolean) { for (const d of this.pf.devices) if (d.spec.look === 'drone' && d.spec.hidden) d.setDeployed(on); this.droneIds = on ? ['drone'] : []; }
  tick(dt: number, paused: boolean) {
    for (let i = this.wrecked.length - 1; i >= 0; i--) { const w = this.wrecked[i]; w.t -= dt; if (w.t <= 0) { this.pf.device(w.id)?.setDeployed(true); this.wrecked.splice(i, 1); } }
    if (this.dash > 0) { this.dash -= dt; if (this.dash <= 0) for (const d of this.movers()) d.speedK = 1; }
    if (!this.active || paused) return;
    this.timer -= dt; if (this.timer > 0) return;
    this.timer = this.active.every * (0.8 + this.pf.world.rand() * 0.4) * (this.phase > 1 ? 0.8 : 1);
    const a = this.active.attacks[Math.floor(this.pf.world.rand() * this.active.attacks.length)];
    let info = '';
    if (a === 'fire') { if (this.pf.world.balls.filter(b => b.fake).length > 2) return; const m = this.movers()[0]; const x = m ? m.x : 0, y = Math.min(m ? m.y - 2.4 : 26, 26); const b: Ball = this.pf.world.spawn(x, y, (this.pf.world.rand() - 0.5) * 30, -26); b.fake = true; }
    if (a === 'block') { const id = this.ramps.block(null, 9); if (!id) return; info = id; }
    if (a === 'dash') { for (const d of this.movers()) d.speedK = 2.1; this.dash = 3.5; }
    if (a === 'shield') { const tag = Object.keys(this.max).find(k => k.startsWith('shield') && this.hp[k] <= 0); if (!tag || this.phase < 1 || this.health < 0.2) return; this.setPart(tag, true); this.pf.after(6, () => this.setPart(tag, false)); }
    if (a === 'wreck') { const c = this.pf.devices.filter(d => (d.spec.t === 'bumper' || d.spec.t === 'target') && d.want === 1 && !this.active!.name.includes(d.spec.id) && !(d.spec.id in this.max)); const d = c[Math.floor(this.pf.world.rand() * c.length)]; if (!d || this.wrecked.length > 1) return; d.setDeployed(false); this.wrecked.push({ id: d.spec.id, t: 9 }); info = d.spec.id; }
    if (a === 'drones') { if (this.droneIds.length) return; this.drones(true); this.pf.after(14, () => this.drones(false)); }
    this.emit(a, info);
  }
}
