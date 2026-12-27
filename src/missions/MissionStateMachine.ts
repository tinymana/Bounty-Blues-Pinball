import type { Ball } from '../core/physics';
import type { GameSession } from './GameSession';
import type { Action, Bounty, Stage, Step } from './types';

/** Runs one hunt: stages, objectives, exits, detours, shortcuts, capture and extraction. */
export class MissionStateMachine {
  id = ''; stage!: Stage; stepI = 0; prog = 0; done = new Set<string>(); last = ''; timeLeft = 0;
  state: 'steps' | 'exit' | 'moving' | 'extraction' | 'finished' = 'steps';
  dead = false; secured = false; ambushed = false; bonus = 0; stagesDone = 0; reward = 1;
  extraction = 0; extractionShots = 0;
  secretProg = 0; secretOpen = false; usedSecret = false; usedShort = false;
  insuredMultiball = false; private insuredT = 0;
  private pending: { id: string; kind: string } | null = null; private slipT = 0;
  steps: Step[] = [];
  constructor(private s: GameSession, public bounty: Bounty) {}

  get step(): Step | undefined { return this.state === 'steps' ? this.steps[this.stepI] : undefined; }
  get busy() { return this.state === 'moving' || this.state === 'finished' || !!this.pending; }
  get progress() { const left = this.s.routes!.remaining(this.id); const total = Math.max(this.stagesDone + left, 1); return (this.stagesDone + (this.state === 'exit' ? 0.9 : this.stepI / Math.max(1, this.steps.length))) / total; }
  get goal() { const st = this.step; if (!st) return 0; if (st.hp) return Object.values(this.s.boss.max).reduce((a, b) => a + b, 0); if (st.mode === 'each') return st.need.length; return st.n; }
  get count() { const st = this.step; if (!st) return 0; if (st.hp) return this.goal - Object.values(this.s.boss.hp).reduce((a, b) => a + Math.max(0, b), 0); return st.mode === 'each' ? this.done.size : this.prog; }

  text(): string {
    if (this.state === 'extraction') return 'Every shot pays. Get out rich.';
    if (this.state === 'exit') return this.stage.exitText;
    return this.step?.text ?? '';
  }

  enter(id: string, instant = false) {
    this.id = id; this.stage = this.bounty.stages[id]; this.stepI = 0; this.state = 'moving';
    this.s.routes!.path.push(id); this.secretProg = 0; this.secretOpen = false;
    this.steps = this.stage.steps.map(st => this.tune(st));
    if (instant) this.arrived();
  }
  private tune(st: Step): Step {
    const m = this.s.mods, out: Step = { ...st, need: [...st.need] };
    if (this.dead) { out.n = Math.max(1, Math.ceil(st.n / 2)); if (st.hp) out.hp = Object.fromEntries(Object.keys(st.hp).map(k => [k, 1])); }
    if (st.time) out.time = Math.round(st.time * m.timer);
    if (m.drops && st.need.some(n => this.s.pf.envDef(this.stage.env).devices.some(d => d.id === n && d.t === 'drops')) && out.n > 2 && !st.done?.length) out.n -= m.drops;
    return out;
  }

  arrived() {
    if (this.state === 'finished' || this.state === 'extraction') return;
    this.state = 'steps'; this.s.ai.arrive(); if (this.stagesDone) { this.s.save = Math.max(this.s.save, 12); this.s.saveUsed = false; this.s.pf.kick = [this.s.mods.kickback > 0, this.s.mods.kickback > 1]; }
    this.s.emit('music', ({ 1: 'investigation', 2: 'pursuit', 3: 'combat', 4: 'capture', 5: 'extraction' } as const)[this.stage.phase]);
    if (this.stage.quote) this.s.emit('quote', { who: 'fugitive', text: this.stage.quote });
    if (this.s.mods.hidden && this.stage.secretHint) this.s.pf.after(5, () => this.s.emit('quote', { who: 'crew', text: this.stage.secretHint! }));
    this.beginStep();
  }

  private beginStep() {
    const st = this.step; if (!st) { this.openExit(); return; }
    this.prog = 0; this.done.clear(); this.last = ''; this.timeLeft = st.survive ?? st.time ?? 0;
    if (st.hp || st.boss) this.s.boss.begin(st);
    for (const d of this.s.pf.devices) if (d.spec.t === 'drops' && st.need.includes(d.spec.id) && !d.blocked()) d.raise();
    this.run(st.start);
    this.s.emit('say', { text: st.text, voice: st.say ?? st.text }); this.s.emit('step', null); this.s.relight();
  }

  run(a?: Action[]) {
    const s = this.s, pf = s.pf; if (!a) return;
    for (const x of a) {
      const ds = (id: string) => pf.devices.filter(d => d.spec.id === id);
      if ('open' in x) ds(x.open).forEach(d => d.setOpen(true));
      if ('close' in x) ds(x.close).forEach(d => d.setOpen(false));
      if ('raise' in x) ds(x.raise).forEach(d => { if (!d.blocked()) d.raise(); });
      if ('deploy' in x) ds(x.deploy).forEach(d => d.setDeployed(true));
      if ('stow' in x) ds(x.stow).forEach(d => d.setDeployed(false));
      if ('balls' in x) { s.addBalls(x.balls); s.save = Math.max(s.save, 12); s.saveUsed = false; this.insuredMultiball = true; this.insuredT = 18; s.emit('music', 'multiball'); }
      if ('gravity' in x) s.env.base = [...x.gravity];
      if ('drift' in x) s.env.drift = x.drift;
      if ('dust' in x) s.env.dust = x.dust;
      if ('speed' in x) ds(x.speed[0]).forEach(d => { d.speedK = x.speed[1]; });
      if ('part' in x) ds(x.part[0]).forEach(d => { d.off[x.part[1]] = !x.part[2]; d.sync(); });
      if ('magnet' in x) ds(x.magnet[0]).forEach(d => d.setOpen(x.magnet[1]));
      if ('say' in x) s.emit('say', { text: x.say, voice: x.say });
      if ('quote' in x) s.emit('quote', { who: 'fugitive', text: x.quote });
      if ('nova' in x) s.emit('quote', { who: 'nova', text: x.nova });
    }
  }

  private finishStep() {
    const st = this.step!; this.run(st.done); this.s.boss.clear(); this.s.addScore(10000 * this.stage.phase, 0, 25, 'OBJECTIVE'); this.s.ai.progress(); this.s.emit('react', 'happy');
    this.stepI++; if (this.stepI >= this.steps.length) this.openExit(); else this.beginStep();
  }

  get exitShot() { return this.stage.exit ?? this.s.pf.env.exit; }
  private openExit() {
    this.state = 'exit'; const pf = this.s.pf, id = this.exitShot;
    // the way out can never stay locked behind something
    for (const d of pf.devices) {
      if (d.spec.id === id) { d.setOpen(true); if (d.want === 0) d.setDeployed(true); }
      if (d.spec.t === 'door') d.setOpen(true);
      if (d.spec.t === 'drops' && d.spec.hold) { d.down.fill(true); d.sync(); }
    }
    this.s.emit('say', { text: this.stage.exitText, voice: this.stage.exitText, big: true }); this.s.emit('step', null); this.s.relight();
  }

  shot(id: string, b: Ball | null, _lit: boolean) {
    if (this.state === 'moving' || this.state === 'finished') return;
    const s = this.s, base = id.replace(/:all$/, '');
    if (this.state === 'extraction') { if (s.lit.has(id) && this.extractionShots < 12) { this.extractionShots++; const v = Math.round(this.bounty.reward * 0.025 * s.mods.jackpot); this.bonus += v; s.addScore(20000, 0, 26, `+${v.toLocaleString()} cr`); } return; }
    // hidden route
    const sn = this.stage.secretNeed;
    if (sn && !this.secretOpen && this.stage.secret && id === sn.shot) {
      this.secretProg += id === 'spinner' ? s.mods.hack : 1;
      if (this.secretProg >= Math.ceil(sn.n * (s.mods.scanner > 1 ? 0.6 : 1))) { this.secretOpen = true; const sec = s.pf.env.secret!; s.pf.devices.filter(d => d.spec.id === sec).forEach(d => { d.setOpen(true); if (d.want === 0) d.setDeployed(true); }); s.emit('say', { text: 'HIDDEN ROUTE', sub: `${s.label(sec)} is open`, big: true, voice: 'Hidden route open.' }); }
    }
    if (this.secretOpen && id === s.pf.env.secret && b) { this.leave(b, true); return; }
    if (this.state === 'exit') { if (id === this.exitShot && b) this.leave(b, false); return; }

    const st = this.step!; if (st.survive && !st.need.length) return;
    const mode = st.mode ?? 'any'; let ok = false;
    if (st.hp) { if (id in st.hp && (s.boss.hp[id] ?? 0) > 0) { ok = true; const broke = s.boss.damage(id); s.emit('quote', { who: 'fugitive', text: this.line(broke ? 'hurt' : 'hurt') }); if (broke) { s.addScore(15000, b?.x ?? 0, b?.y ?? 28, 'DESTROYED'); s.emit('react', 'fierce'); } } }
    else if (mode === 'any') { if (st.need.includes(id)) { ok = true; this.prog += id === 'spinner' ? s.mods.hack : 1; } }
    else if (mode === 'each') { if (st.need.includes(id) && !this.done.has(id)) { ok = true; this.done.add(id); } }
    else if (mode === 'alt') { if (st.need.includes(id) && id !== this.last) { ok = true; this.last = id; this.prog++; } }
    else if (mode === 'seq') { if (st.need[Math.floor(this.prog) % st.need.length] === id) { ok = true; this.prog++; } }
    void base;
    if (!ok) return;
    s.ai.hit(id === 'spinner' || s.pf.device(id)?.spec.t === 'bumper' ? 0.15 : 1); s.emit('step', null);
    const full = st.hp ? Object.values(s.boss.hp).every(v => v <= 0) : this.count >= this.goal;
    if (full && !(st.survive && this.timeLeft > 0)) this.finishStep();
  }

  missed(_ramp: string) { if (this.state === 'steps' || this.state === 'exit') this.s.ai.miss(1); }

  line(kind: 'taunt' | 'hurt') { const l = this.bounty.lines[kind]; return l[Math.floor(this.s.rand() * l.length)]; }

  private leave(b: Ball, secret: boolean) {
    const s = this.s; this.stagesDone++; s.ai.slips = Math.max(0, s.ai.slips - 1); /* a cleared area wins back one slip */ s.addScore(50000, 0, 26, 'STAGE CLEAR');
    if (s.ballsLeft < 4 && s.mode !== 'endless') { s.ballsLeft++; s.emit('say', { text: 'EXTRA BALL', sub: 'Area cleared', big: true, voice: 'Extra ball.' }); }
    const r = s.routes!.choose(this.stage, s.ai.lead, secret);
    if (r.kind === 'secret') { this.usedSecret = true; this.reward += 0.15; }
    if (r.kind === 'short') { this.usedShort = true; this.reward += 0.1; }
    if (!r.id) { this.captured(b); return; }
    this.go(r.id, r.kind, b);
  }

  private go(id: string, kind: string, b: Ball | null) {
    const s = this.s, next = this.bounty.stages[id];
    if (b && !s.trans.active) s.pf.shipLook = next.ship ?? 'pirate';
    if (!b || s.trans.active) { this.pending = { id, kind }; return; }
    this.pending = null;
    if (!s.trans.begin(next.env, b)) { this.pending = { id, kind }; return; }
    this.enter(id);
    const text = kind === 'short' ? 'Clean interception. You cut the corner.' : kind === 'secret' ? 'Hidden route found.' : kind === 'slip' ? 'They shook you. The chase gets longer.' : kind === 'ambush' ? 'The job was bait.' : s.pf.envDef(next.env).tag;
    s.emit('stage', { from: s.trans.from, to: s.trans.to, title: next.title, text, kind });
    if (next.doa && !this.dead) s.ask({
      title: 'Dead or Alive', text: 'Dead: half the objectives, half the pay. Alive: the full hunt, the full reward.', left: 'Dead', right: 'Alive',
      pick: left => { this.dead = left; if (left) this.steps = this.stage.steps.map(st => this.tune(st)); s.emit('say', { text: left ? 'DEAD' : 'ALIVE', big: true, voice: left ? 'Shoot to stop.' : 'Bring them in alive.' }); },
    });
  }

  private captured(b: Ball) {
    const s = this.s;
    if (this.bounty.twist === 'double' && !this.secured && this.bounty.stages.ambush) {
      this.secured = true; s.emit('say', { text: 'DOUBLE CROSS', sub: 'It was a setup', big: true, voice: 'Double cross!' }); this.go('ambush', 'ambush', b); return;
    }
    this.secured = true; this.state = 'extraction'; this.extraction = 26; s.save = 0;
    for (const d of s.pf.devices) if (d.held) { d.timer = -2.2; }
    s.addScore(250000, 0, 28, 'CAPTURED'); s.emit('captured', null); s.emit('music', 'extraction'); s.emit('quote', { who: 'fugitive', text: this.bounty.lines.caught }); s.emit('react', 'cool');
    s.emit('say', { text: 'CAPTURED', sub: 'Extraction: every shot pays until time runs out', big: true, voice: 'Bounty captured. Extraction in progress.' }); s.emit('step', null);
  }

  /** returns true when losing the ball simply ends the extraction */
  ballLost(): boolean {
    if (this.state === 'extraction') { this.state = 'finished'; this.s.finish(true); return true; }
    if (this.secured && this.s.ballsLeft <= 1 && this.s.mods.medic + this.s.mods.extraBall <= 0) { this.ambushed = true; this.state = 'finished'; this.s.finish(true); return true; }
    return false;
  }
  multiballEnded() { this.insuredMultiball = this.insuredMultiball && this.insuredT > 0; this.s.emit('music', 'resume'); }

  tick(dt: number, hold: boolean) {
    if (this.state === 'finished') return; const s = this.s;
    if (this.insuredT > 0) this.insuredT -= dt;
    if (this.pending && !s.trans.active && !s.choice) { const b = s.pf.world.balls.find(b => !b.fake && b.x < 9.4 && b.y > 3 && b.state !== 'dead'); if (b) this.go(this.pending.id, this.pending.kind, b); return; }
    if (hold || this.state === 'moving') return;
    if (this.state === 'extraction') { this.extraction -= dt; if (this.extraction <= 0) { this.state = 'finished'; s.finish(true); } return; }
    const st = this.step;
    if (st && this.timeLeft > 0) {
      const was = Math.ceil(this.timeLeft); this.timeLeft -= dt; const now = Math.ceil(this.timeLeft);
      if (now !== was && now <= 5 && now > 0) s.emit('coil', { kind: 'tick', x: 0, y: 0, power: 1 });
      if (this.timeLeft <= 0) {
        if (st.survive) { this.timeLeft = 0; if (!st.need.length || this.count >= this.goal) { this.finishStep(); return; } this.timeLeft = 12; }
        else { s.ai.lead = Math.min(99, s.ai.lead + 10); s.emit('quote', { who: 'fugitive', text: this.line('taunt') }); s.emit('say', { text: 'TOO SLOW', sub: 'The target is pulling away', voice: 'They are pulling away.' }); this.timeLeft = st.time!; s.emit('step', null); }
      }
    }
    // a bank that is still needed never stays down
    if (st) for (const n of st.need) { const ds = s.pf.devices.filter(d => d.spec.id === n && d.spec.t === 'drops' && (d.spec as { hold?: boolean }).hold); if (ds.length && ds.every(d => d.down.every(Boolean) && !d.blocked())) ds.forEach(d => d.raise()); }
    this.slipT -= dt; if (this.slipT <= 0) { this.slipT = 22; if (s.rand() < 0.6 && s.ai.lead > 45) s.emit('quote', { who: 'fugitive', text: this.line('taunt') }); }
    if (s.ai.tick(dt, s.midnight > 0 || !!s.blues)) this.slip();
  }

  private slip() {
    const s = this.s; s.ai.slips++; s.ai.lead = 55; this.reward = Math.max(0.6, this.reward - 0.1); s.emit('react', 'worried');
    if (s.ai.slips >= 3 && !this.secured) { s.emit('quote', { who: 'fugitive', text: this.bounty.lines.escape }); s.emit('say', { text: 'ESCAPED', big: true, voice: 'Target lost.' }); this.state = 'finished'; s.finish(false); return; }
    s.emit('say', { text: 'THEY SLIPPED AWAY', sub: `${3 - s.ai.slips} more and the trail goes cold`, voice: 'Target slipped away.' });
    if (this.stage.slip) { const b = s.pf.world.balls.find(b => !b.fake && b.x < 9.4 && b.y > 3) ?? null; this.go(this.stage.slip, 'slip', b); }
  }

  light(L: Map<string, number>) {
    if (this.state === 'extraction') { for (const x of this.s.pf.env.shots) if (x !== 'spinner' && this.s.pf.device(x)?.spec.t !== 'bumper') L.set(x, 3); return; }
    if (this.state === 'moving' || this.state === 'finished') return;
    if (this.secretOpen) L.set(this.s.pf.env.secret!, 3);
    if (this.state === 'exit') { L.set(this.exitShot, 1); return; }
    const st = this.step; if (!st) return;
    if (st.hp) { for (const k of Object.keys(st.hp)) if ((this.s.boss.hp[k] ?? 0) > 0) { L.set(k, 1); for (const d of this.s.pf.devices) if (d.spec.t === 'mover' && d.spec.parts.some(p => p.tag === k)) L.set(d.spec.id, 1); } }
    else if (st.mode === 'each') { for (const n of st.need) if (!this.done.has(n)) L.set(n, 1); }
    else if (st.mode === 'alt') { for (const n of st.need) if (n !== this.last) L.set(n, 1); }
    else if (st.mode === 'seq') { L.set(st.need[Math.floor(this.prog) % st.need.length], 1); }
    else for (const n of st.need) L.set(n, 1);
    for (const n of [...L.keys()]) for (const d of this.s.pf.devices) if (d.spec.t === 'mover' && d.spec.parts.some(p => p.tag === n)) L.set(d.spec.id, L.get(n)!);
  }

  optionalDone(): string[] {
    const s = this.s, out: string[] = [];
    for (const o of this.bounty.optional) {
      const ok = o.id === 'noDrain' ? s.drains === 0 : o.id === 'combo5' ? s.bestCombo >= 5 : o.id === 'shortcut' ? this.usedShort : o.id === 'secret' ? this.usedSecret : o.id === 'score' ? s.score >= 25_000_000 : o.id === 'spins' ? s.spins >= 60 : s.time < 240;
      if (ok) { out.push(o.id); }
    }
    return out;
  }
}
