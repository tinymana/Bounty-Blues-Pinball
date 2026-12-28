import { TICK } from '../core/physics';
import { cutaway } from './clips';
import { GameSession, Mode, Mods, Result, RivalInfo, SessionEvents } from '../missions/GameSession';
import { PHASES, type Bounty } from '../missions/types';
import { ENVS } from '../data/env';
import { FLIPS } from '../data/shop';
import { RIVALS } from '../data/rivals';
import { FACES } from '../data/cast';
import { portrait } from '../art/portrait';
import { audio } from '../audio/AudioEngine';
import { CAMS, Renderer } from '../render/Renderer';
import type { Settings } from '../career/store';
import { Input } from './Input';
import { faceOf } from './comic';
import { $, art, el, esc } from './dom';

export interface Start { mode: Mode; bounty?: Bounty | null; mods: Mods; env?: string; tour?: string[]; rival?: RivalInfo | null; ball?: string; flip?: string; seed?: number; title?: string; players?: number; route?: boolean; keepScore?: number }
export interface Done { results: Result[]; quit: boolean; sessions: GameSession[] }
const buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* not supported */ } };

/** Everything on screen while a ball is alive: table, HUD, callouts, input. */
export class Game {
  s: GameSession | null = null; sessions: GameSession[] = []; turn = 0; results: Result[] = []; R: Renderer; input: Input;
  private hud: HTMLElement; private fx: HTMLElement; private raf = 0; private last = 0; private acc = 0; running = false; paused = false; private slow = 0; private charge = 0; private stage: Start | null = null; private resolve: ((d: Done) => void) | null = null;
  private quoteT = 0; private faceT = 0; private ft: number[] = []; private objKey = ''; private musicBase = 'investigation'; private shoutT = 0; onPause: () => void = () => {}; onFrame: (dt: number) => void = () => {}; settings!: Settings; private overT = 0; private lastSay = 0; stats = { fps: 60 };
  constructor(canvas: HTMLCanvasElement, imgs: Record<string, HTMLImageElement>) {
    this.hud = $('#hud'); this.fx = $('#fx'); this.R = new Renderer(canvas, imgs);
    this.input = new Input(canvas, {
      flip: (side, on) => { const s = this.s; if (!s) return; if (s.flip(side, on) && on) buzz(8); }, charge: p => { if (this.s?.pf.inLane()) this.charge = p; },
      release: p => { const s = this.s; if (!s) return; const b = s.pf.launch(p); this.charge = 0; if (b) buzz(18); }, cancel: () => { this.charge = 0; },
      nudge: (x, y) => { this.s?.nudge(x, y); this.R.shake = Math.max(this.R.shake, 0.7); buzz(14); }, pause: () => { if (this.running) this.onPause(); }, camera: () => this.nextCamera(), hasBall: () => !!this.s?.pf.inLane(), active: () => this.running && !this.paused,
    });
    addEventListener('resize', () => this.resize()); if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.resize()).observe(document.documentElement);
  }
  nextCamera() { const m = CAMS[(CAMS.indexOf(this.R.mode) + 1) % 3]; this.R.setMode(m); this.settings.camera = m; this.shout({ cabinet: 'Cabinet view', overhead: 'Overhead view', follow: 'Follow camera' }[m], '', true); }

  resize() {
    const w = innerWidth, h = innerHeight, land = w / h > 0.9, d = Math.min(devicePixelRatio || 1, this.settings?.quality === 'low' ? 1.25 : 2);
    const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--satpx')) || 0; const px = land ? 0 : (h < 640 ? 92 : 150) + sat; // a browser's own bars can leave a phone very short: slim the readouts, keep the table big
    document.documentElement.style.setProperty('--hudh', px + 'px'); this.R.hudTop = land ? 0.01 : px / h; this.R.hudBottom = 0.004; this.R.resize(w, h, d);
  }

  play(st: Start): Promise<Done> {
    this.stage = st; this.results = []; this.sessions = []; this.turn = 0; const n = st.players ?? 1; const rand = st.seed ? this.seeded(st.seed) : Math.random;
    for (let i = 0; i < n; i++) { const s = new GameSession(ENVS, st.mode, st.bounty ?? null, { ...st.mods }, (k, v) => this.on(i, k, v), st.env ?? 'club', rand); if (st.tour) s.tour = st.tour; if (st.keepScore) s.score = st.keepScore; s.rivalPlan = st.rival ?? null; this.sessions.push(s); }
    const f = FLIPS.find(f => f.id === (st.flip ?? 'red'))!; this.R.skin = { ball: st.ball ?? 'chrome', flipper: f.c, trim: f.t }; this.R.makeFlippers(); this.R.shakeOn = this.settings.shake; this.R.mode = this.settings.camera; this.resize();
    if (st.bounty) for (const x of Object.values(st.bounty.stages).slice(0, 4)) this.preload(x.env); else if (st.tour) this.preload(st.tour[1] ?? st.tour[0]);
    this.buildHud(); this.use(0); this.sessions.forEach(s => s.start()); this.running = true; this.paused = false; this.last = performance.now(); this.acc = 0; this.overT = 0; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(t => this.frame(t));
    return new Promise(r => { this.resolve = r; });
  }
  private preloadQ: string[] = []; private preload(e: string) { this.preloadQ.push(e); }
  private seeded(a: number) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  private use(i: number) { this.turn = i; this.s = this.sessions[i]; this.R.attach(this.s); this.objKey = ''; if (this.sessions.length > 1) this.shout(`Player ${i + 1}`, `Ball ${this.s.ballNum}`, false); }

  stop(quit = true) { if (!this.running) return; this.running = false; cancelAnimationFrame(this.raf); this.input.clear(); this.hud.innerHTML = ''; this.fx.innerHTML = ''; audio.roll(0, false); const r = this.resolve; this.resolve = null; r?.({ results: this.results, quit, sessions: this.sessions }); }
  pause(on: boolean) { this.paused = on; this.last = performance.now(); if (on) { this.input.clear(); audio.roll(0, false); } }

  private frame(now: number) {
    if (!this.running) return; this.raf = requestAnimationFrame(t => this.frame(t));
    const raw = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.input.poll(this.paused || !!this.s?.choice); if (this.paused) { this.R.frame(0.0001); return; }
    const s = this.s!; const k = this.slow > 0 ? 0.28 : 1; this.slow = Math.max(0, this.slow - raw); this.acc += Math.min(0.05, raw) * k; let n = 0; while (this.acc >= TICK && n < 14) { s.tick(); this.acc -= TICK; n++; }
    this.onFrame(raw); this.R.frame(raw); this.hudTick(raw); if (this.preloadQ.length && s.time > 0.6) { const e = this.preloadQ.shift()!; if (ENVS[e]) this.R.preload(ENVS[e]); }
    let sp = 0, rail = false; for (const b of s.pf.world.balls) { const v = Math.hypot(b.vx, b.vy); if (b.state !== 'held' && v > sp) { sp = v; rail = b.state === 'rail'; } } audio.roll(sp, rail); audio.intensity = Math.min(1, s.combo / 8 + (s.multiball ? 0.3 : 0));
    if (s.over) { this.overT += raw; if (this.overT > 2.1) this.nextTurn(); }
    this.adapt(raw);
  }
  /** keeps 60 fps by trading resolution, never physics */
  private adapt(dt: number) { this.ft.push(dt); if (this.ft.length < 90) return; const a = this.ft.sort((x, y) => x - y)[45]; this.ft = []; this.stats.fps = Math.round(1 / a); if (this.settings.quality !== 'auto') { const q = this.settings.quality === 'low' ? 0.7 : 1; if (this.R.quality !== q) { this.R.quality = q; this.resize(); } return; } if (a > 0.0215 && this.R.quality > 0.5) { this.R.quality = Math.max(0.5, this.R.quality - 0.15); this.resize(); } }
  private nextTurn() { this.overT = 0; const left = this.sessions.findIndex((s, i) => i > this.turn && !s.over), any = left >= 0 ? left : this.sessions.findIndex(s => !s.over); if (any < 0) this.stop(false); else this.use(any); }

  // ---- HUD ----
  private buildHud() {
    const st = this.stage!, b = st.bounty; this.fx.innerHTML = '';
    this.hud.innerHTML = `<div class="hud"><div class="crt" id="crt">${b ? portrait(faceOf(b)) : `<img src="${art('nova-cool')}" alt="">`}</div><div class="dmd"><div class="sc num" id="sc">0</div><div class="cb" id="cb"></div></div><div class="hside"><button class="pbtn" id="pz" aria-label="Pause"><i></i></button><div class="balls" id="bl"></div></div><div class="comm"><div class="obj"><div class="t" id="ot"></div><div class="c" id="oc"></div>${b ? '<div class="lead" title="Fugitive’s lead"><b id="lb"></b><u id="lu"></u></div>' : ''}</div></div></div><div class="savebar" id="sv" hidden></div>`;
    $('#pz').addEventListener('click', () => this.onPause());
  }
  private txt(id: string, v: string) { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; }
  private shown = 0;
  private hudTick(dt: number) {
    const s = this.s!, m = s.mission; this.shown += (s.score - this.shown) * Math.min(1, dt * 9); if (Math.abs(this.shown - s.score) < 20 || this.sessions.length > 1) this.shown = s.score; this.txt('sc', Math.round(this.shown / 10) * 10 >= 1e9 ? (this.shown / 1e6).toFixed(1) + 'M' : (Math.round(this.shown / 10) * 10).toLocaleString('en-US'));
    const cb = s.midnight > 0 ? `Midnight multiball ${Math.ceil(s.midnight)}` : s.blues ? `Last ball blues ${Math.ceil(s.blues.t)}` : s.combo > 1 ? `${this.comboName} ×${s.mult}` : s.skillT > 0 && s.pf.env.skill ? `Skill shot: ${s.label(s.pf.env.skill)}` : this.sessions.length > 1 ? `Player ${this.turn + 1} of ${this.sessions.length}` : m ? `${s.trans.active ? 'On the move' : m.state === 'extraction' ? PHASES[5] : PHASES[m.stage.phase]}${s.clock >= 6 ? ', ' : ''}${s.clock >= 6 ? `${Math.floor(s.clock)} o’clock` : ''}` : s.pf.env.name; this.txt('cb', cb);
    const bk = this.stage!.mode === 'practice' ? '∞' : 'x'.repeat(Math.max(0, Math.min(6, s.ballsLeft))); const bl = $('#bl'); if (bl && bl.dataset.k !== bk) { bl.dataset.k = bk; bl.innerHTML = bk === '∞' ? '<b>∞</b>' : '<i></i>'.repeat(bk.length); }
    const text = m ? m.text() : this.stage!.mode === 'practice' ? 'Practice. Unlimited balls' : `Way out: ${s.label(s.pf.env.exit)}`; let c = ''; if (m) { if (m.state === 'extraction') c = Math.ceil(m.extraction) + 's'; else if (m.step) { const st = m.step; const left = m.timeLeft > 0 ? Math.ceil(m.timeLeft) + 's' : ''; c = [st.survive && !st.need.length ? '' : `${Math.min(m.goal, Math.floor(m.count))}/${m.goal}`, left].filter(Boolean).join('  '); } } this.txt('ot', text); this.txt('oc', c); $('#oc')?.classList.toggle('hot', !!m && m.timeLeft > 0 && m.timeLeft < 10);
    if (m) { const w = s.ai.lead.toFixed(1); const lb = $('#lb'); if (lb) { lb.style.width = w + '%'; $('#lu').style.left = `calc(${w}% - 2px)`; } }
    const lane = !!s.pf.inLane() && !s.trans.active, pl = $('#plunge'); if (lane && !pl) this.hud.append(el(`<div id="plunge"><div class="plg"><b id="pg"></b></div><div class="plh"><span>↓</span>${matchMedia('(pointer:coarse)').matches ? 'Drag down, let go' : 'Hold Space, let go'}</div></div>`)); else if (!lane && pl) pl.remove(); if (lane) { const g = $('#pg'); if (g) g.style.height = this.charge * 100 + '%'; }
    const sv = $('#sv'); if (sv) { const on = s.save > 0 && !lane && !s.over; sv.hidden = !on; if (on) sv.textContent = `Ball save ${Math.ceil(s.save)}`; }
    if (this.quoteT > 0 && (this.quoteT -= dt) <= 0) $('.quote', this.hud)?.remove(); if (this.faceT > 0 && (this.faceT -= dt) <= 0) this.face(null);
    void this.objKey;
  }
  private comboName = 'Groove';
  private face(k: string | null) { const c = $('#crt'), b = this.stage!.bounty; if (!c) return; c.classList.toggle('cut', !!k); c.innerHTML = k ? `<img src="${art(k)}" alt="">` : b ? portrait(faceOf(b)) : `<img src="${art('nova-cool')}" alt="">`; }
  private quote(who: string, text: string, face: string) { $('.quote', this.hud)?.remove(); $('.comm', this.hud)?.append(el(`<div class="quote"><div><b>${esc(who)}</b>${esc(text)}</div></div>`)); this.quoteT = 1.7 + text.length * 0.035; if (face) { const c = $('#crt'); if (c) { c.innerHTML = face; this.faceT = this.quoteT; } } }
  shout(text: string, sub = '', small = false) { $('.shout', this.fx)?.remove(); this.fx.append(el(`<div class="shout ${small ? 'sm' : ''}"><b>${esc(text)}</b>${sub ? `<br><i>${esc(sub)}</i>` : ''}</div>`)); clearTimeout(this.shoutT); this.shoutT = window.setTimeout(() => $('.shout', this.fx)?.remove(), 1750); }
  private pop(x: number, y: number, t: string, label = '') { if (this.fx.childElementCount > 9) return; const [px, py] = this.R.project(x, y, 2); const e = el(`<div class="pop" style="left:${px}px;top:${py}px">${t}${label ? `<small>${esc(label)}</small>` : ''}</div>`); this.fx.append(e); setTimeout(() => e.remove(), 950); }

  // ---- session events ----
  private on<K extends keyof SessionEvents>(i: number, k: K, v0: SessionEvents[K]) {
    if (this.sessions.length && i !== this.turn && k !== 'over') return; const s = this.sessions[i]; const R = this.R;
    switch (k) {
      case 'coil': { const c = v0 as SessionEvents['coil'], pan = c.x / 14; this.coil(c.kind, c.x, c.y, c.power, pan); break; }
      case 'say': { const v = v0 as SessionEvents['say']; if (v.voice) { const now = performance.now(); if (v.big || now - this.lastSay > 900) { this.lastSay = now; audio.say(v.voice); } } if (v.big || v.sub || v.text === v.text.toUpperCase()) this.shout(v.text, v.sub, !v.big); break; }
      case 'quote': { const v = v0 as SessionEvents['quote'], b = this.stage!.bounty; const rv = s?.rival; const f = v.who === 'fugitive' && b ? portrait(faceOf(b)) : v.who === 'rival' && rv ? portrait(FACES[rv.id]) : v.who === 'crew' ? portrait(FACES.marlowe) : `<img src="${art('nova-cool')}" alt="">`; this.quote(v.who === 'fugitive' ? b!.name : v.who === 'rival' ? rv?.name ?? 'Rival' : v.who === 'crew' ? 'Marlowe' : 'Nova', v.text, f); audio.chatter(v.text, v.who === 'rival' ? 0.8 : b && b.name.length % 3 ? 0.9 : 1.3); break; }
      case 'score': { const v = v0 as SessionEvents['score']; this.pop(v.x, v.y, v.add >= 1e6 ? (v.add / 1e6).toFixed(1) + 'M' : v.add.toLocaleString('en-US'), v.label); break; }
      case 'shot': { const v = v0 as SessionEvents['shot']; if (v.lit) { R.burst(v.x, v.y, 1, 14, 0xff5a2a, 18); audio.play('target', 0.5, 1.5, v.x / 14); buzz(12); } break; }
      case 'combo': { const v = v0 as SessionEvents['combo']; if (v) { this.comboName = v.name; if (v.n === 5 || v.n === 8 || v.n === 12) { this.shout(v.name, `${v.n} in a row, ×${v.mult}`, v.n < 8); if (v.n >= 5) audio.fanfare(v.n >= 8); R.flash(0.6); } } break; }
      case 'stage': { const v = v0 as SessionEvents['stage']; const go = () => { R.transform(v.to); $('.shout', this.fx)?.remove(); $('.stagecard', this.fx)?.remove(); const n = (s?.mission?.stagesDone ?? 0) + 1; this.fx.append(el(`<div class="stagecard ${v.kind}"><div class="k">${v.kind === 'ambush' ? 'Double cross' : `Stage ${n}`}</div><h2>${esc(v.title)}</h2><p>${esc(v.text)}</p></div>`)); setTimeout(() => $('.stagecard', this.fx)?.remove(), 4500); audio.fanfare(false); audio.say(v.title); R.shake = 1; buzz([30, 60, 30]); };
        // boarding gets its own shot; the table holds its breath until it is over
        if (v.to.id === 'boarding') { this.pause(true); void cutaway('clip-boarding', { ms: 3040, sfx: 'KLANG!', beats: [{ t: 380, snd: 'boom', jolt: true }, { t: 1950, snd: 'latch' }] }).then(() => { if (this.running) { this.pause(false); go(); } }); } else go(); break; }
      case 'stageEnd': { const e = v0 as SessionEvents['stageEnd']; const m = s?.mission; if (m && s!.rivalPlan && m.stagesDone >= 1) { const r = s!.rivalPlan; s!.rivalPlan = null; s!.pf.after(9, () => s!.introduceRival(r)); } if (m?.stage.next && this.stage!.bounty) this.preload(this.stage!.bounty.stages[m.stage.next].env); else if (!m && this.stage!.tour) { const t = this.stage!.tour; this.preload(t[(t.indexOf(e.id) + 1) % t.length]); } if (this.stage!.bounty?.twist === 'wanted' && m?.stage.steps[0].survive) R.setLight('wanted'); break; }
      case 'choice': { const v = v0 as SessionEvents['choice']; this.input.clear(); $('.choice', this.hud)?.remove(); this.fx.querySelectorAll('.pop,.shout').forEach(e => e.remove()); const e = el(`<div class="choice"><h2>${esc(v.title)}</h2><p>${esc(v.text)}</p><div class="row"><button class="btn">${esc(v.left)}</button><button class="btn yel">${esc(v.right)}</button></div></div>`); const [a, b] = e.querySelectorAll('button'); a.addEventListener('click', () => s.answer(true)); b.addEventListener('click', () => s.answer(false)); this.hud.append(e); const t = setInterval(() => { if (!s.choice || !this.running) { clearInterval(t); e.remove(); } }, 60); break; }
      case 'react': { const v = v0 as SessionEvents['react']; this.face({ happy: 'nova-happy', cool: 'nova-cool', worried: 'nova-worried', fierce: 'nova-fierce' }[v]); this.faceT = 1.5; break; }
      case 'attack': { const v = v0 as SessionEvents['attack']; const n = { fire: 'Incoming cannonball', block: `${s.label(v.info)} blocked`, dash: 'They are making a run for it', shield: 'Shields are back', wreck: `${s.label(v.info)} destroyed`, drones: 'Security drones' }[v.kind] ?? v.kind; this.shout(n, '', true); audio.play(v.kind === 'fire' || v.kind === 'wreck' ? 'boom' : 'alarm', 0.8); R.shake = Math.max(R.shake, 0.8); break; }
      case 'captured': { this.slow = 0.7; R.flash(1.4); R.shake = 1.2; audio.fanfare(true); buzz([40, 40, 120]); for (let q = 0; q < 4; q++) R.burst((Math.random() - 0.5) * 10, 28 + Math.random() * 8, 3, 18, 0xffd23f, 26); break; }
      case 'jackpot': { audio.play('alarm', 0.7); audio.fanfare(false); R.flash(1); break; }
      case 'music': { const v = v0 as string; if (v === 'resume') audio.music(this.musicBase); else { if (['investigation', 'pursuit', 'combat', 'capture', 'extraction'].includes(v)) this.musicBase = v; audio.music(v); } break; }
      case 'light': R.setLight(v0 as SessionEvents['light']); break;
      case 'tilt': { if ((v0 as number) < 1) this.shout('Careful', 'One more shove and she tilts', true); else audio.play('drain'); break; }
      case 'rival': { const v = v0 as RivalInfo; this.shout(v.name, `${RIVALS.find(r => r.id === v.id)?.ship ?? ''} on approach`, true); audio.play('alarm', 0.6); break; }
      case 'ball': { const v = v0 as SessionEvents['ball']; if (this.sessions.length > 1) { const next = this.sessions.findIndex((q, j) => j > i && !q.over), nx = next >= 0 ? next : this.sessions.findIndex(q => !q.over); if (nx >= 0 && nx !== i) setTimeout(() => this.use(nx), 900); } else this.shout(v.left === 1 ? 'Last ball' : `${v.left} balls left`, '', true); break; }
      case 'over': { const r = v0 as Result; this.results[i] = r; this.overT = 0; if (!r.captured) { audio.music('failure'); if (this.stage!.bounty) this.shout('Got away', '', false); } else audio.fanfare(true); break; }
      default: break;
    }
  }
  private coil(kind: string, x: number, y: number, power: number, pan: number) {
    const R = this.R, r = 0.94 + Math.random() * 0.12;
    switch (kind) {
      case 'bumper': audio.play('bumper', 0.8, r, pan); R.burst(x, y, 1.2, 7, 0xffc247, 15); R.shake = Math.max(R.shake, 0.28); break; case 'sling': audio.play('sling', 0.75, r, pan); R.burst(x, y, 0.8, 4, 0xfbe8c0, 12); break;
      case 'drop': audio.play('drop', 0.9, r, pan); R.burst(x, y, 1, 12, 0xfbe8c0, 17); R.shake = Math.max(R.shake, 0.4); break; case 'target': audio.play('target', 0.75, r, pan); R.burst(x, y, 0.9, 6, 0xe0281c, 13); break;
      case 'plunge': audio.play('plunge', 0.5 + power * 0.5); break; case 'transform': audio.play('transform', 0.9); break; case 'kickback': audio.play('kickback'); R.burst(x, y, 0.8, 14, 0x5fd6c9, 20); R.shake = 0.8; break;
      case 'search': audio.play('reset', 0.7); this.shout('Ball search', '', true); break; case 'door': audio.play('latch', 0.8, 0.7, pan); break; case 'scoop': audio.play('scoop', 1, r, pan); R.shake = Math.max(R.shake, 0.4); break; case 'drain': audio.play('drain'); break; case 'land': audio.play('land'); R.burst(x, y, 0.6, 12, 0x5fd6c9, 16); break; case 'serve': audio.play('latch', 0.6, 0.8, 0.8); break; case 'holeDrop': audio.play('land', 0.8, 0.8); break;
      default: audio.play(kind, 0.7 * power, r, pan);
    }
  }
  /** wall and ramp contact sounds come straight from the solver */
  wireImpacts() { for (const s of this.sessions) s.pf.world.ev.impact = (b, c, v) => { const k = 'sound' in c ? c.sound : 'rubber'; if (k === 'none' || s !== this.s) return; audio.play(k === 'metal' ? 'metalHit' : k === 'rubber' ? 'rubber' : 'wall', Math.min(0.8, v / 120), 0.9 + Math.random() * 0.2, b.x / 14, 0.035); if (v > 70) this.R.burst(b.x, b.y, 0.6, 3, 0xfff3c8, 10); }; }
}
