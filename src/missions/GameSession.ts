import { Ball, TICK } from '../core/physics';
import { PlayfieldManager } from '../playfield/PlayfieldManager';
import { BallContinuityManager } from '../playfield/BallContinuityManager';
import { TransformationController } from '../playfield/TransformationController';
import { EnvironmentManager, RampController } from '../playfield/EnvironmentManager';
import { BossController, BountyAI, ChaseRouteManager } from './controllers';
import { MissionStateMachine } from './MissionStateMachine';
import type { Bounty } from './types';
import type { EnvDef } from '../playfield/types';
import { comboFor } from '../data/combo';

export interface Mods {
  balls: number; ballSave: number; timer: number; locks: number; scanner: number; pegs: number; kickback: number;
  insurance: number; reward: number; extraBall: number; jackpot: number; hack: number; lead: number; salvage: number; medic: number; tilt: number; hidden: boolean; drops: number;
}
export const BASE_MODS: Mods = { balls: 3, ballSave: 16, timer: 1, locks: 0, scanner: 0, pegs: 0, kickback: 1, insurance: 0, reward: 1, extraBall: 0, jackpot: 1, hack: 1, lead: 1, salvage: 0, medic: 0, tilt: 1, hidden: false, drops: 0 };

export type Mode = 'contract' | 'free' | 'practice' | 'endless' | 'versus';
export type Say = { text: string; sub?: string; big?: boolean; voice?: string };
export interface Result { captured: boolean; score: number; route: string[]; dead: boolean; stages: number; bonus: number; optional: string[]; share: number; best: number; jackpots: number; time: number; ambushed: boolean; rival?: string; drains: number }
export interface Choice { title: string; text: string; left: string; right: string; pick: (left: boolean) => void }
export interface RivalInfo { id: string; name: string; line: string; ally: string; ship: string; style: 'race' | 'trap' | 'ally' | 'duel' }

export interface SessionEvents {
  say: Say; quote: { who: 'fugitive' | 'rival' | 'nova' | 'crew'; text: string }; score: { add: number; x: number; y: number; label: string };
  stage: { from: EnvDef; to: EnvDef; title: string; text: string; kind: string }; stageEnd: EnvDef; combo: { n: number; name: string; mult: number } | null;
  coil: { kind: string; x: number; y: number; power: number }; shot: { id: string; lit: boolean; x: number; y: number }; step: null; ball: { left: number; reason: string };
  choice: Choice; react: 'happy' | 'cool' | 'worried' | 'fierce'; attack: { kind: string; info: string }; captured: null; over: Result; music: string; jackpot: { value: number; name: string }; tilt: number; rival: RivalInfo | null;
  light: 'normal' | 'blues' | 'midnight' | 'wanted';
}
type Handler = <K extends keyof SessionEvents>(k: K, v: SessionEvents[K]) => void;

const MINOR = /^(bumper|sling|inlane|outlane|o[LR]\d|kickback)/;

/** One player's game: score, balls, combos and special modes, wrapped around a hunt. */
export class GameSession {
  pf: PlayfieldManager; carry: BallContinuityManager; trans: TransformationController; env: EnvironmentManager; ramps: RampController; boss: BossController;
  ai: BountyAI; routes: ChaseRouteManager | null = null; mission: MissionStateMachine | null = null;
  score = 0; ballsLeft: number; ballNum = 1; over = false; paused = false;
  combo = 0; comboT = 0; bestCombo = 0; jackpots = 0; drains = 0; time = 0; spins = 0;
  save = 0; saveUsed = false; private charged = false;
  skillT = 0; clock = 0; midnight = 0; private midnightJackpot = 0;
  blues: { t: number; shot: string; done: boolean } | null = null; bluesUsed = false;
  rival: (RivalInfo & { t: number; prog: number; allied: boolean; done: boolean }) | null = null;
  rivalPlan: RivalInfo | null = null; share = 0;
  choice: Choice | null = null;
  /** lit shots, for lamps and arrows: 1 objective, 2 jackpot, 3 bonus/secret */
  lit = new Map<string, number>();
  constructor(envs: Record<string, EnvDef>, public mode: Mode, public bounty: Bounty | null, public mods: Mods, public emit: Handler, startEnv = 'club', public rand: () => number = Math.random) {
    this.pf = new PlayfieldManager(envs); this.pf.world.rand = rand;
    this.carry = new BallContinuityManager(this.pf); this.trans = new TransformationController(this.pf, this.carry);
    this.env = new EnvironmentManager(this.pf); this.ramps = new RampController(this.pf);
    this.boss = new BossController(this.pf, this.ramps, (kind, info) => { emit('attack', { kind, info }); });
    this.ai = new BountyAI((bounty?.pace ?? 0) * mods.lead);
    this.ballsLeft = mods.balls;
    this.pf.ev = {
      shot: (id, b, d) => this.onShot(id, b, b?.x ?? d?.x ?? 0, b?.y ?? d?.y ?? 24),
      coil: (kind, x, y, power = 1) => { if (kind === 'plunge') { this.charged = true; } emit('coil', { kind, x, y, power }); },
      drain: b => this.onDrain(b),
      tilt: l => { emit('tilt', l); if (l >= 1) emit('say', { text: 'TILT', big: true, voice: 'Tilt.' }); },
    };
    this.trans.on = {
      end: e => { this.env.reset(); this.boss.clear(); this.mission?.arrived(); if (!this.mission) { this.freePrep(); this.save = Math.max(this.save, 8); this.saveUsed = false; } emit('stageEnd', e); this.relight(); },
      swap: () => { this.env.reset(); },
      start: () => { this.ramps.clear(); },
    };
    this.trans.wait = () => !!this.choice;
    this.pf.setOutlanePegs(mods.pegs);
    this.pf.kick = [mods.kickback > 0, mods.kickback > 1];
    if (bounty) {
      this.routes = new ChaseRouteManager(bounty);
      this.mission = new MissionStateMachine(this, bounty);
      this.pf.shipLook = bounty.stages[bounty.start].ship ?? 'pirate'; this.pf.load(bounty.stages[bounty.start].env); this.env.reset(); this.mission.enter(bounty.start, true);
    } else { this.pf.load(startEnv); this.env.reset(); this.freePrep(); }
    this.relight();
  }

  start() { this.serve(); this.relight(); }
  private serve() { this.pf.serve(); this.charged = false; this.save = 0; this.saveUsed = false; this.pf.tilted = false; this.pf.tiltLevel = 0; }

  get multiball() { return this.pf.world.balls.filter(b => !b.fake).length > 1; }
  get mult() { return comboFor(this.combo)?.mult ?? 1; }
  label(id: string) { return this.pf.env.labels[id] ?? id; }

  addScore(base: number, x = 0, y = 24, label = '') {
    if (this.pf.tilted) return;
    const v = Math.round(base * this.mult / 10) * 10; this.score += v; if (v >= 1000 || label) this.emit('score', { add: v, x, y, label });
  }

  private onShot(id: string, b: Ball | null, x: number, y: number) {
    if (this.over || b?.fake || this.pf.tilted) return;
    if (id.endsWith(':end')) return;
    if (id.endsWith(':miss')) { this.mission?.missed(id.slice(0, -5)); return; }
    if (/^o[LR]\d/.test(id)) return;
    if (id === 'slingL' || id === 'slingR') { this.addScore(110); return; }
    if (id.startsWith('inlane')) { this.addScore(250); return; }
    if (id.startsWith('outlane')) { this.addScore(1000); this.emit('react', 'worried'); return; }
    if (id === 'kickback') { this.emit('say', { text: 'KICKBACK', voice: 'Not yet.' }); return; }
    const dev = this.pf.device(id), minor = MINOR.test(id) || dev?.spec.t === 'bumper' || id === 'spinner', all = id.endsWith(':all');
    const isLit = this.lit.has(id);
    this.emit('shot', { id, lit: isLit, x, y });
    if (id === 'spinner') { this.spins++; this.addScore(200 * this.mods.hack); }
    else if (all) this.addScore(5000, x, y);
    else if (minor) { this.addScore(300, x, y); this.advanceClock(0.05); }
    else { this.addScore(isLit ? 6000 : 1500, x, y); }

    if (this.skillT > 0 && id === this.pf.env.skill && this.skillT < 7) { this.skillT = 0; this.addScore(25000, x, y, 'SKILL SHOT'); this.emit('say', { text: 'SKILL SHOT', voice: 'Skill shot!' }); }

    if (!minor && !all) {
      this.combo++; this.comboT = 7.5; this.bestCombo = Math.max(this.bestCombo, this.combo);
      const c = comboFor(this.combo);
      if (c && c.n === this.combo) { this.emit('combo', { n: this.combo, name: c.name, mult: c.mult }); this.advanceClock(1); if (c.n >= 5) this.emit('react', 'cool'); }
      else if (c) this.emit('combo', { n: this.combo, name: c.name, mult: c.mult });
    }
    if (this.blues && !this.blues.done && id === this.blues.shot) {
      this.blues.done = true; this.blues = null; this.ballsLeft++; this.emit('light', 'normal'); this.emit('music', 'resume'); this.emit('say', { text: 'ONE MORE CHORUS', sub: 'Extra ball', big: true, voice: 'One more chorus! Extra ball.' }); this.relight();
    }
    if (this.midnight > 0 && !minor && !all) {
      this.midnightJackpot = Math.min(80000, this.midnightJackpot + 5000); this.jackpots++; const v = this.midnightJackpot * this.mods.jackpot; this.addScore(v, x, y, 'JACKPOT'); this.emit('jackpot', { value: v, name: 'Midnight jackpot' });
    }
    this.mission?.shot(id, b, isLit);
    if (this.rival && !this.rival.done && !minor && !all) this.rivalShot(id, b);
    if (!this.mission && this.tour.length && b && id === this.pf.env.exit && !this.trans.active) { this.addScore(50000, x, y, 'NEW AREA'); this.travel(this.tour[(this.tour.indexOf(this.pf.env.id) + 1) % this.tour.length], b); }
    this.relight();
  }

  // ---- the midnight clock ----
  private advanceClock(n: number) {
    if (this.midnight > 0 || this.blues || this.over) return;
    const was = Math.floor(this.clock); this.clock = Math.min(12, this.clock + n);
    if (Math.floor(this.clock) !== was && this.clock >= 9 && this.clock < 12) this.emit('say', { text: `${Math.floor(this.clock)} O'CLOCK`, sub: 'Midnight Multiball at twelve' });
    if (this.clock >= 12 && !this.trans.active && !this.mission?.busy) this.startMidnight();
  }
  startMidnight() {
    this.clock = 0; this.midnight = 40; this.midnightJackpot = 10000; this.save = Math.max(this.save, 14); this.saveUsed = false;
    this.emit('light', 'midnight'); this.emit('music', 'multiball'); this.emit('say', { text: 'MIDNIGHT MULTIBALL', sub: 'Five balls. Every shot is a jackpot.', big: true, voice: 'Midnight multiball!' });
    this.addBalls(Math.max(0, 5 - this.pf.world.balls.filter(b => !b.fake).length)); this.relight();
  }
  addBalls(n: number) { for (let i = 0; i < n; i++) this.pf.after(0.5 + i * 0.95, () => { if (!this.over && this.pf.world.balls.filter(b => !b.fake).length < 6) this.pf.autoServe(0.62 + this.rand() * 0.38); }); }

  // ---- draining ----
  private onDrain(b: Ball) {
    if (b.fake || this.over) return;
    const others = this.pf.world.balls.filter(o => o !== b && !o.fake && o.state !== 'dead').length;
    this.emit('coil', { kind: 'drain', x: b.x, y: 0, power: 1 });
    if (this.mode === 'practice') { if (!others) this.pf.after(0.4, () => this.serve()); return; }
    if (this.save > 0 && (!this.saveUsed || this.multiball || this.midnight > 0 || others)) {
      if (!others) this.saveUsed = true;
      this.emit('say', { text: 'BALL SAVED', voice: others ? undefined : 'Ball saved.' }); this.pf.after(0.5, () => this.pf.autoServe(0.7 + this.rand() * 0.3)); return;
    }
    if (others) { if (others === 1) this.multiballEnded(); return; }
    this.drains++; this.combo = 0; this.emit('combo', null);
    if (this.midnight > 0) this.endMidnight();
    if (this.mission?.ballLost()) return; // extraction ends the hunt without costing anything
    if (this.mission && this.mods.insurance > 0 && this.mission.insuredMultiball) { this.mods.insurance--; this.mission.insuredMultiball = false; this.emit('say', { text: 'MULTIBALL INSURANCE', sub: 'Claim approved' }); this.pf.after(0.8, () => this.pf.autoServe(0.8)); return; }
    this.ai.miss(2.5);
    this.ballsLeft--;
    if (this.ballsLeft <= 0) {
      if (this.mods.medic > 0) { this.mods.medic--; this.ballsLeft = 1; this.emit('say', { text: 'EMERGENCY RECOVERY', sub: 'The medic gets you back on your feet', voice: 'You are not done yet.' }); this.nextBall('medic'); return; }
      if (this.mods.extraBall > 0) { this.mods.extraBall--; this.ballsLeft = 1; this.emit('say', { text: 'EMERGENCY EXTRA BALL', voice: 'Extra ball.' }); this.nextBall('extra'); return; }
      if (!this.bluesUsed && this.mode !== 'versus' && (!this.mission || this.mission.progress >= 0.2)) { this.startBlues(); return; }
      this.finish(false); return;
    }
    this.nextBall('drain');
  }
  private nextBall(reason: string) { this.ballNum++; this.emit('ball', { left: this.ballsLeft, reason }); this.emit('react', 'worried'); this.pf.after(1.1, () => { this.serve(); this.relight(); }); }
  private multiballEnded() { if (this.midnight > 0) this.endMidnight(); this.mission?.multiballEnded(); this.emit('say', { text: 'SOLO', sub: 'One ball left' }); this.relight(); }
  private endMidnight() { this.midnight = 0; this.emit('light', 'normal'); this.emit('music', 'resume'); this.relight(); }

  /** LAST BALL BLUES: lights down, one spotlight, one shot to stay in the game. */
  private startBlues() {
    this.bluesUsed = true;
    const e = this.pf.env, opts = e.shots.filter(s => { const d = this.pf.device(s); return d && d.open && d.want === 1 && d.spec.t !== 'bumper' && s !== 'spinner' && s !== e.secret && d.spec.t !== 'drops'; });
    const shot = opts[Math.floor(this.rand() * opts.length)] ?? e.shots[0];
    this.ballsLeft = 1; this.emit('light', 'blues'); this.emit('music', 'blues');
    this.emit('say', { text: 'LAST BALL BLUES', sub: `Hit ${this.label(shot)} within 25 seconds to keep playing`, big: true, voice: 'Last ball blues. Make it count.' });
    this.pf.after(1.4, () => { this.serve(); this.blues = { t: 25, shot, done: false }; this.relight(); });
  }

  // ---- rivals ----
  introduceRival(r: RivalInfo) {
    if (this.rival || this.over) return;
    this.rival = { ...r, t: 38, prog: 0, allied: false, done: false }; this.emit('rival', r); this.emit('quote', { who: 'rival', text: r.line });
    if (r.style === 'ally') this.ask({
      title: `${r.name} offers a deal`, text: `Second ball in play, ${r.name} takes 20% of the reward.`, left: 'Take the deal', right: 'Hunt alone',
      pick: yes => { if (!this.rival) return; if (yes) { this.rival.allied = true; this.share = 0.2; this.rival.done = true; this.addBalls(1); this.save = Math.max(this.save, 10); this.emit('say', { text: 'TEMPORARY ALLIANCE', sub: r.ally }); } else { this.rival.style = 'trap'; this.emit('quote', { who: 'rival', text: 'Your funeral, Vale.' }); this.rivalTrap(); } this.relight(); },
    });
    if (r.style === 'trap') this.rivalTrap();
    if (r.style === 'duel') { this.addBalls(1); this.save = Math.max(this.save, 12); this.emit('say', { text: 'RIVAL MULTIBALL', sub: `First to six lit shots. ${r.name} never sleeps.`, big: true, voice: 'Rival multiball!' }); }
    if (r.style === 'race') this.emit('say', { text: 'RIVAL IN PURSUIT', sub: `Land four shots before ${r.name} does`, voice: 'We have company.' });
    this.relight();
  }
  private rivalTrap() { const id = this.ramps.block(null, 14); if (id) this.emit('say', { text: `${this.label(id).toUpperCase()} BLOCKED`, sub: `${this.rival?.name} dropped a barricade`, voice: 'Ramp blocked.' }); }
  private rivalShot(_id: string, _b: Ball | null) {
    const r = this.rival!; r.prog++;
    const goal = r.style === 'duel' ? 6 : r.style === 'trap' ? 3 : 4;
    if (r.prog >= goal) { r.done = true; this.addScore(40000, 0, 26, 'RIVAL BEATEN'); this.emit('say', { text: `${r.name.toUpperCase()} BACKS OFF`, voice: 'Rival eliminated.' }); this.emit('quote', { who: 'rival', text: 'Fine. This one is yours.' }); this.ai.hit(1.5); this.emit('react', 'fierce'); }
  }
  private rivalTick(dt: number) {
    const r = this.rival; if (!r || r.done || this.trans.active || this.choice) return;
    r.t -= dt; if (r.t > 0) return;
    r.done = true; if (r.style === 'ally') return;
    this.share = Math.min(0.5, this.share + 0.25); this.emit('say', { text: `${r.name.toUpperCase()} GOT THERE FIRST`, sub: 'A quarter of the reward is gone', voice: 'They beat us to it.' }); this.emit('react', 'worried');
  }

  ask(c: Choice) { this.choice = c; this.emit('choice', c); }
  answer(left: boolean) { const c = this.choice; if (!c) return; this.choice = null; c.pick(left); this.relight(); }

  // ---- lamps ----
  relight() {
    const L = this.lit; L.clear();
    if (this.blues) { L.set(this.blues.shot, 1); return; }
    if (this.midnight > 0) for (const s of this.pf.env.shots) { const d = this.pf.device(s); if (d && d.spec.t !== 'bumper' && s !== 'spinner') L.set(s, 2); }
    this.mission?.light(L);
    if (!this.mission) for (const s of this.pf.env.shots) if (s !== 'spinner' && s !== this.pf.env.secret) L.set(s, 3);
    if (this.skillT > 0 && this.pf.env.skill && !L.has(this.pf.env.skill)) L.set(this.pf.env.skill, 3);
    // when the target is upstairs and the ball is not, light the way up too
    this.up = this.pf.world.balls.some(b => b.layer === 1 && !b.fake);
    if (!this.up) { const lit = [...L].filter(e => e[1] === 1).map(e => e[0]); if (lit.length && lit.every(id => { const d = this.pf.device(id); return d && d.spec.layer === 1; })) for (const d of this.pf.devices) if (d.spec.t === 'ramp' && d.spec.to === 1) L.set(d.spec.id, 1); }
    for (const d of this.pf.devices) d.lamp = L.has(d.spec.id) ? 2 : 0;
  }

  flip(side: -1 | 1, on: boolean) {
    if (this.choice && on && this.choiceArmed <= 0) { this.answer(side < 0); return true; }
    return this.pf.flip(side, on);
  }
  choiceArmed = 0;
  nudge(x: number, y: number) { this.pf.nudge(x, y, this.mods.tilt); }

  finish(captured: boolean) {
    if (this.over) return; this.over = true;
    const m = this.mission;
    this.emit('over', { captured, score: this.score, route: this.routes?.path ?? [], dead: !!m?.dead, stages: m?.stagesDone ?? 0, bonus: m?.bonus ?? 0, optional: captured ? m?.optionalDone() ?? [] : [], share: this.share, best: this.bestCombo, jackpots: this.jackpots, time: this.time, ambushed: !!m?.ambushed, rival: this.rival && !this.rival.done ? undefined : this.rival?.id, drains: this.drains });
  }

  /** Free play: leave for another environment without a hunt running. */
  tour: string[] = [];
  freePrep() { for (const d of this.pf.devices) if ((d.spec.t === 'scoop' && d.spec.closed) || d.spec.t === 'door') d.setOpen(true); this.relight(); }
  travel(id: string, via?: Ball) { const b = via ?? this.pf.world.balls.find(b => !b.fake && b.x < 9.4) ?? null; if (this.trans.begin(id, b)) { this.emit('stage', { from: this.trans.from, to: this.trans.to, title: this.trans.to.name, text: this.trans.to.tag, kind: 'normal' }); } }

  tick() {
    if (this.over || this.paused) return;
    const dt = TICK; this.time += dt;
    const lane = this.pf.inLane();
    if (this.charged && !lane) {
      const b = this.pf.world.balls.find(b => !b.fake && b.x < 9.4 && b.state === 'free');
      if (b) { this.charged = false; if (!this.blues && this.save <= 0 && this.mode !== 'practice') this.save = this.mods.ballSave; if (!this.blues) { this.skillT = 7; this.relight(); } }
    }
    const hold = this.trans.active || !!this.choice || !!lane;
    if (this.choice) { this.choiceArmed -= dt; if (this.choiceArmed < -14) this.answer(false); } else this.choiceArmed = 0.6;
    if (!hold) {
      this.save = Math.max(0, this.save - dt);
      if (this.skillT > 0 && (this.skillT -= dt) <= 0) this.relight();
      if (this.combo) { this.comboT -= dt; if (this.comboT <= 0) { this.combo = 0; this.emit('combo', null); } }
      if (this.midnight > 0 && (this.midnight -= dt) <= 0) { this.endMidnight(); }
      if (this.blues && (this.blues.t -= dt) <= 0) { this.blues = null; this.emit('light', 'normal'); this.emit('music', 'resume'); this.emit('say', { text: 'PLAY IT OUT', sub: 'No encore this time' }); this.relight(); }
    }
    if (this.up !== this.pf.world.balls.some(b => b.layer === 1 && !b.fake)) this.relight();
    this.mission?.tick(dt, hold);
    this.rivalTick(dt);
    this.env.tick(dt); this.ramps.tick(dt); this.boss.tick(dt, hold);
    this.trans.tick(); this.carry.tick();
    this.pf.tick();
    // the machine never strands the player without a ball
    if (!this.pf.world.balls.some(b => !b.fake) && !this.over) { this.emptyT += dt; if (this.emptyT > 6) { this.emptyT = 0; this.serve(); } } else this.emptyT = 0;
  }
  private emptyT = 0; private up = false;
}
