import { bank, brass, piano, pluck, sax } from './synth';
import { SECTIONS, Section, chord, scale } from './music';

export interface Volumes { master: number; music: number; sfx: number; voice: number }
/** balanced for phone speakers: less sub-bass, more reed, brass and cymbal */
const BAL: Record<string, number> = { bass: 0.52, piano: 2.1, sax: 1.75, brass: 1.9, guitar: 1.8 };
const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class AudioEngine {
  ctx: AudioContext | null = null; vol: Volumes = { master: 0.9, music: 0.6, sfx: 0.8, voice: 0.85 }; speech = true;
  private bus!: Record<'music' | 'sfx' | 'voice', GainNode>; private master!: GainNode; private B: Record<string, AudioBuffer> = {}; private inst: Record<string, { root: number; b: AudioBuffer }[]> = {};
  private sec: Section | null = null; name = ''; private step = 0; private nextT = 0; private timer = 0; ready = false; intensity = 0; private rollSrc: GainNode | null = null; private rollF: BiquadFilterNode | null = null;
  private lead = { note: 72, rest: 0 }; private room!: ConvolverNode; private last: Record<string, number> = {}; private duck!: GainNode;
  muted = false;

  /** must run inside a tap or key press */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return;
    const x = (this.ctx = new C()); this.master = x.createGain(); const comp = x.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; this.master.connect(comp).connect(x.destination);
    this.duck = x.createGain(); this.bus = { music: x.createGain(), sfx: x.createGain(), voice: x.createGain() }; this.bus.music.connect(this.duck).connect(this.master); this.bus.sfx.connect(this.master); this.bus.voice.connect(this.master);
    // a small club: short, dark reverb
    this.room = x.createConvolver(); const n = Math.floor(x.sampleRate * 1.3), ir = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += 0.35 * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp((-i / x.sampleRate) * 4.6); } } this.room.buffer = ir; const wet = x.createGain(); wet.gain.value = 0.32; this.room.connect(wet).connect(this.bus.music);
    this.apply(); void this.load();
  }
  apply() { if (!this.ctx) return; const m = this.muted ? 0 : this.vol.master; this.master.gain.value = m; this.bus.music.gain.value = this.vol.music * 0.62; this.bus.sfx.gain.value = this.vol.sfx * 0.8; this.bus.voice.gain.value = this.vol.voice; }
  private async load() {
    const x = this.ctx!, b = bank(x), order = ['ui', 'flipUp', 'flipDown', 'bumper', 'sling', 'target', 'wall', 'rubber', 'metalHit', 'plunge', 'drop', ...Object.keys(b)]; let t = performance.now(); const breathe = async () => { if (performance.now() - t > 14) { await new Promise(r => setTimeout(r)); t = performance.now(); } };
    for (const k of order) if (!this.B[k]) { this.B[k] = b[k](); await breathe(); }
    const make = async (k: string, roots: number[], f: (hz: number) => AudioBuffer) => { this.inst[k] = []; for (const r of roots) { this.inst[k].push({ root: r, b: f(mtof(r)) }); await breathe(); } };
    await make('bass', [28, 33, 40, 45], h => pluck(x, h, 1.5, 900, 0.9965, 1)); await make('piano', [48, 57, 66, 75], h => piano(x, h)); await make('sax', [55, 62, 69, 76], h => sax(x, h)); await make('brass', [55, 64, 72], h => brass(x, h)); await make('guitar', [40, 50, 60], h => pluck(x, h, 1.3, 4200, 0.9935, 0, 2.4));
    const src = x.createBufferSource(); src.buffer = this.B.roll; src.loop = true; this.rollF = x.createBiquadFilter(); this.rollF.type = 'lowpass'; this.rollF.frequency.value = 300; this.rollSrc = x.createGain(); this.rollSrc.gain.value = 0; src.connect(this.rollF).connect(this.rollSrc).connect(this.bus.sfx); src.start();
    this.ready = true; this.nextT = x.currentTime + 0.1; this.timer = window.setInterval(() => this.schedule(), 40); void this.timer;
  }

  play(name: string, gain = 1, rate = 1, pan = 0, gap = 0.02) {
    const x = this.ctx, b = this.B[name]; if (!x || !b || x.state !== 'running') return; const now = x.currentTime; if (now - (this.last[name] ?? -1) < gap) return; this.last[name] = now;
    const s = x.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = x.createGain(); g.gain.value = gain; s.connect(g); if (pan && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(this.bus.sfx); } else g.connect(this.bus.sfx); s.start();
  }
  roll(speed: number, rail: boolean) { if (!this.rollSrc || !this.ctx) return; const t = this.ctx.currentTime; this.rollSrc.gain.setTargetAtTime(Math.min(0.34, speed / 420), t, 0.05); this.rollF!.frequency.setTargetAtTime((rail ? 900 : 260) + speed * (rail ? 9 : 5), t, 0.05); }
  /** mute and pause for hidden tabs and pause menus */
  suspend(on: boolean) { if (!this.ctx) return; if (on) void this.ctx.suspend(); else void this.ctx.resume(); }

  music(name: string) { if (this.name === name) return; this.name = name; this.sec = SECTIONS[name] ?? null; this.step = 0; if (this.ctx) this.nextT = Math.max(this.nextT, this.ctx.currentTime + 0.05); }
  private note(k: string, midi: number, t: number, g: number, dur = 9, wet = 0) {
    const L = this.inst[k]; if (!L) return; g *= BAL[k] ?? 1; let o = L[0]; for (const q of L) if (Math.abs(q.root - midi) < Math.abs(o.root - midi)) o = q;
    const x = this.ctx!, s = x.createBufferSource(); s.buffer = o.b; s.playbackRate.value = 2 ** ((midi - o.root) / 12); const v = x.createGain(); v.gain.setValueAtTime(g, t); if (dur < 5) { v.gain.setValueAtTime(g, t + Math.max(0.02, dur - 0.05)); v.gain.linearRampToValueAtTime(0, t + dur + 0.06); } s.connect(v); v.connect(this.bus.music); if (wet) { const w = x.createGain(); w.gain.value = wet; v.connect(w).connect(this.room); } s.start(t); if (dur < 5) s.stop(t + dur + 0.1);
  }
  private drum(k: string, t: number, g: number, r = 1) { const b = this.B[k]; if (!b) return; const x = this.ctx!, s = x.createBufferSource(); s.buffer = b; s.playbackRate.value = r; const v = x.createGain(); v.gain.value = g * (k === 'kick' || k === 'tom' ? 0.8 : 1.6); s.connect(v).connect(this.bus.music); s.start(t); }

  /** eighth-note grid with swing; 8 steps a bar */
  private schedule() {
    const x = this.ctx!, S = this.sec; if (x.state !== 'running') return; if (!S || this.vol.music <= 0 || this.muted) { this.nextT = x.currentTime + 0.1; return; } if (this.nextT < x.currentTime - 0.3) this.nextT = x.currentTime + 0.05;
    while (this.nextT < x.currentTime + 0.16) {
      const beat = 60 / S.bpm, i = this.step, e = i % 8, bar = Math.floor(i / 8), t = this.nextT, len = (e % 2 === 0 ? S.swing : 1 - S.swing) * beat, sym = S.chords[bar % S.chords.length], nx = S.chords[(bar + 1) % S.chords.length], c = chord(sym), k = S.key, I = this.intensity, R = Math.random;
      // bass
      const lo = (n: number) => { let m = 36 + ((n + k + 120) % 12); if (m > 43) m -= 12; return m; };
      if (S.bass === 'walk' && e % 2 === 0) { const q = e / 2, w = q === 0 ? c.root : q === 3 ? chord(nx).root + (R() < 0.5 ? 1 : -1) : c.root + c.tones[1 + Math.floor(R() * 3)]; this.note('bass', lo(w), t, 0.85, beat * 0.95); if (R() < 0.12) this.note('bass', lo(w), t + S.swing * beat, 0.4, beat * 0.3); }
      if (S.bass === 'two' && (e === 0 || e === 4 || (e === 7 && R() < 0.4))) this.note('bass', lo(e === 0 ? c.root : e === 4 ? c.root + c.tones[2] : chord(nx).root + 1), t, 0.8, beat * (e === 7 ? 0.4 : 1.8));
      if (S.bass === 'riff') { const n = S.bassRiff![e]; this.note('bass', lo(c.root) + (n > 9 ? n - 12 + 12 : n), t, e % 2 ? 0.6 : 0.85, beat * 0.45); }
      if (S.bass === 'pedal' && (e === 0 || e === 3 || e === 6)) this.note('bass', lo(c.root) - (e === 6 ? 0 : 0), t, 0.9, beat * 0.7);
      // drums
      if (S.drums === 'swing' || S.drums === 'bop') { if (e % 2 === 0 || e === 3 || e === 7) this.drum('ride', t, e % 4 === 2 ? 0.34 : 0.24); if (e === 2 || e === 6) this.drum('hat', t, 0.3); if (S.drums === 'bop' ? R() < 0.2 + I * 0.25 : R() < 0.12) this.drum('snare', t, 0.12 + R() * 0.2 + I * 0.1); if (e === 0 || (S.drums === 'bop' && R() < 0.16)) this.drum('kick', t, 0.4); if (bar % 8 === 7 && e > 4) this.drum(e % 2 ? 'snare' : 'tom', t, 0.45, 1 + (7 - e) * 0.12); if (bar % 8 === 0 && e === 0) this.drum('crash', t, 0.25); }
      if (S.drums === 'brush') { if (e % 2 === 0) this.drum('brush', t, 0.4); if (e === 3 || e === 7) this.drum('ride', t, 0.1); if (e === 2 || e === 6) this.drum('hat', t, 0.2); if (e === 0) this.drum('kick', t, 0.22); }
      if (S.drums === 'rock') { this.drum('hat', t, e % 2 ? 0.2 : 0.34); if (e === 0 || e === 3 || (e === 5 && R() < 0.5)) this.drum('kick', t, 0.7); if (e === 2 || e === 6) this.drum('snare', t, 0.55); if (I > 0.4 && e % 2 === 0) this.drum('ride', t, 0.2); if (bar % 4 === 3 && e > 5) this.drum('tom', t, 0.5, 1.2 - (e - 6) * 0.2); if (bar % 8 === 0 && e === 0) this.drum('crash', t, 0.3); }
      if (S.drums === 'half') { if (e === 0) this.drum('kick', t, 0.8); if (e === 4) this.drum('rim', t, 0.6); if (e % 2 === 0) this.drum('hat', t, 0.2); if (e === 6 || e === 7) this.drum('tom', t, 0.35, e === 7 ? 0.8 : 1); }
      // comping
      const voic = (o: number) => c.tones.slice(1).map(q => { let m = o + ((c.root + q + k + 120) % 12); if (m > o + 9) m -= 12; return m; });
      const pno = S.comp === 'piano' || S.comp === 'both', hit = (e === 3 && R() < 0.75) || (e === 0 && R() < 0.35) || (e === 6 && R() < 0.3);
      if (pno && hit) voic(62).forEach(m => this.note('piano', m, t, 0.2, beat * (e === 0 ? 1.4 : 0.5), 0.3));
      if (S.comp === 'pads' && e === 0) voic(60).forEach((m, q) => this.note('piano', m, t + q * 0.05, 0.2, beat * 3.8, 0.7));
      if ((S.comp === 'stabs' || S.comp === 'both' || I > 0.55) && ((e === 1 && bar % 2 === 0) || (e === 4 && bar % 4 === 3) || (I > 0.7 && e === 5))) voic(62).forEach(m => this.note('brass', m, t, 0.13 + I * 0.05, beat * 0.4, 0.3));
      if (S.comp === 'guitar' && (e === 1 || e === 3 || e === 6)) voic(54).slice(0, 2).forEach(m => this.note('guitar', m, t, 0.18, beat * 0.3));
      // lead: a written head for four bars, then improvisation that follows the changes
      if (S.lead !== 'none') {
        const form = Math.floor(bar / 4) % 3;
        if (S.riff && form === 0) { const n = S.riff[i % S.riff.length]; if (n !== null) this.note(S.lead, 60 + k + n, t, S.lead === 'sax' ? 0.42 : 0.26, beat * 0.62, 0.5); }
        else if (this.lead.rest > 0) this.lead.rest--;
        else if (R() < S.density + I * 0.2) {
          const sc = scale(sym).map(q => (q + k + 120) % 12), up = R() < 0.5 ? 1 : -1; let m = this.lead.note + up * (1 + Math.floor(R() * 3)); m = Math.max(58, Math.min(80, m)); for (let g = 0; g < 6 && !sc.includes(m % 12); g++) m += up; if (e % 4 === 0 && R() < 0.6) { const ct = c.tones.map(q => (q + c.root + k + 120) % 12); for (let g = 0; g < 6 && !ct.includes(m % 12); g++) m -= up; } this.lead.note = m;
          const long = R() < 0.24; this.note(S.lead, m, t, S.lead === 'sax' ? 0.36 : 0.2, long ? beat * 1.6 : beat * 0.5, 0.55); if (long) this.lead.rest = 3; if (R() < 0.1) this.lead.rest = 5 + Math.floor(R() * 5);
        } else if (R() < 0.25) this.lead.rest = 2;
      }
      this.nextT += len; this.step++;
    }
  }

  /** brass fanfare for jackpots, stage clears and captures */
  fanfare(big = false) { const x = this.ctx; if (!x || !this.ready) return; const t = x.currentTime + 0.02, k = this.sec?.key ?? 0; const seq = big ? [[0, 60], [0.11, 64], [0.22, 67], [0.33, 72], [0.33, 67], [0.33, 76], [0.7, 77], [0.7, 72], [0.7, 69], [0.95, 79], [0.95, 76], [0.95, 72]] : [[0, 67], [0.09, 70], [0.18, 74], [0.18, 79]]; for (const [d, m] of seq) this.note('brass', m + k, t + d, 0.4, big && d > 0.9 ? 1 : 0.32, 0.5); if (big) this.drum('crash', t + 0.95, 0.5); }

  /** radio-filtered chatter: a voice you can hear but not make out, under the subtitle */
  chatter(text: string, pitch = 1) {
    const x = this.ctx; if (!x || !this.ready || this.vol.voice <= 0) return; this.play('static', 0.8, 1, 0, 0);
    const o = x.createOscillator(); o.type = 'sawtooth'; const g = x.createGain(); g.gain.value = 0; const f1 = x.createBiquadFilter(), f2 = x.createBiquadFilter(), bp = x.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 7; bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.7;
    const mix = x.createGain(); mix.gain.value = 1.6; o.connect(g); g.connect(f1).connect(mix); g.connect(f2).connect(mix); mix.connect(bp).connect(this.bus.voice);
    let t = x.currentTime + 0.12; const V = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [300, 870]], base = 118 * pitch; const syl = Math.min(16, Math.max(3, Math.round(text.length / 4.2)));
    for (let i = 0; i < syl; i++) { const d = 0.07 + Math.random() * 0.075, v = V[(text.charCodeAt((i * 3) % text.length) || 0) % 5]; o.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.35) * (1 - i / syl * 0.12), t); f1.frequency.setTargetAtTime(v[0] * (0.8 + pitch * 0.2), t, 0.015); f2.frequency.setTargetAtTime(v[1], t, 0.015); g.gain.setTargetAtTime(0.55, t, 0.01); g.gain.setTargetAtTime(0.02, t + d, 0.012); t += d + (Math.random() < 0.18 ? 0.11 : 0.03); }
    o.start(); o.stop(t + 0.15);
  }

  private voice: SpeechSynthesisVoice | null = null;
  /** table announcer, using the voice built into the device */
  say(text: string) {
    if (!this.speech || this.muted || this.vol.voice <= 0 || !('speechSynthesis' in window)) return; const S = speechSynthesis;
    if (!this.voice) { const v = S.getVoices().filter(v => v.lang.startsWith('en')); this.voice = v.find(v => /Samantha|Ava|Allison|Google US English|Aria|Jenny|Zira/.test(v.name)) ?? v.find(v => v.lang === 'en-US') ?? v[0] ?? null; }
    if (S.speaking && S.pending) return; const u = new SpeechSynthesisUtterance(text); if (this.voice) u.voice = this.voice; u.volume = Math.min(1, this.vol.voice * this.vol.master); u.rate = 1.08; u.pitch = 0.92; if (S.speaking) S.cancel();
    if (this.ctx) { const g = this.duck.gain, t = this.ctx.currentTime; g.setTargetAtTime(0.5, t, 0.08); u.onend = u.onerror = () => g.setTargetAtTime(1, this.ctx!.currentTime, 0.3); setTimeout(() => g.setTargetAtTime(1, this.ctx!.currentTime, 0.3), 4500); }
    S.speak(u);
  }
}
export const audio = new AudioEngine();
