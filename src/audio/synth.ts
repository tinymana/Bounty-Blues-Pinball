/** Every sound in the game is synthesised here at start-up: no samples, no licences. */
export const SR = 30000;
type Fill = (t: number, i: number) => number;
const TAU = Math.PI * 2;
export function buf(ctx: BaseAudioContext, dur: number, f: Fill, gain = 1): AudioBuffer {
  const n = Math.floor(dur * SR), b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0); let pk = 0;
  for (let i = 0; i < n; i++) { const v = f(i / SR, i); d[i] = v; const a = Math.abs(v); if (a > pk) pk = a; }
  const k = gain / (pk || 1), fade = Math.min(n, 240); for (let i = 0; i < n; i++) d[i] *= k * (i > n - fade ? (n - i) / fade : 1); return b;
}
const noise = () => Math.random() * 2 - 1;
const onePole = (fc: number) => { const a = 1 - Math.exp((-TAU * fc) / SR); let y = 0; return (x: number) => (y += a * (x - y)); };
const highpass = (fc: number) => { const l = onePole(fc); return (x: number) => x - l(x); };
const reson = (fc: number, q: number) => { const w = (TAU * fc) / SR, r = Math.exp((-Math.PI * fc) / q / SR), a1 = -2 * r * Math.cos(w), a2 = r * r; let y1 = 0, y2 = 0; return (x: number) => { const y = x * (1 - r) - a1 * y1 - a2 * y2; y2 = y1; y1 = y; return y; }; };

export function pluck(ctx: BaseAudioContext, f: number, dur: number, bright: number, damp: number, body = 0, drive = 0) {
  const N = Math.max(2, Math.round(SR / f)), line = new Float32Array(N), lp = onePole(bright); for (let i = 0; i < N; i++) line[i] = lp(noise()); const pick = Math.floor(N * 0.18); const src = line.slice(); for (let i = 0; i < N; i++) line[i] = src[i] - 0.7 * src[(i + pick) % N];
  let p = 0, last = 0; const b1 = reson(110, 3), b2 = reson(230, 4);
  return buf(ctx, dur, t => { const v = line[p]; const nx = damp * (0.5 * v + 0.5 * last); last = v; line[p] = nx; p = (p + 1) % N; let o = v + body * (b1(v) * 3 + b2(v) * 2); if (t < 0.012) o += noise() * 0.18 * (1 - t / 0.012); if (drive) o = Math.tanh(o * drive); return o * Math.min(1, t * 400); }, 0.9);
}
export const piano = (ctx: BaseAudioContext, f: number) => { const H = [1, 0.62, 0.4, 0.26, 0.2, 0.12, 0.09, 0.05], ph = H.map(() => Math.random() * 6); return buf(ctx, 1.9, t => { let s = 0; for (let k = 0; k < 8; k++) { const n = k + 1, fr = f * n * Math.sqrt(1 + 0.0004 * n * n); if (fr > SR / 2.2) break; s += H[k] * Math.sin(TAU * fr * t + ph[k]) * Math.exp(-t * (1.6 + k * 1.3)); } return (s + (t < 0.02 ? noise() * 0.16 * (1 - t / 0.02) : 0)) * Math.min(1, t * 300); }, 0.8); };
/** reed: harmonics shaped by vocal-like resonances, breath and a late vibrato */
export const sax = (ctx: BaseAudioContext, f: number) => { let ph = 0; const br = reson(1500, 2); const A = Array.from({ length: 18 }, (_, k) => { const h = (k + 1) * f; const g = (c: number, w: number) => Math.exp(-(((h - c) / w) ** 2)); return (0.55 / (k + 1) ** 0.55) * (0.22 + g(520, 260) + 0.75 * g(1150, 330) + 0.5 * g(2500, 600)); }); return buf(ctx, 2.2, t => { const v = t > 0.28 ? Math.min(1, (t - 0.28) * 3) * 0.0065 : 0, bend = t < 0.07 ? -0.03 * (1 - t / 0.07) : 0; ph += (f * (1 + bend + v * Math.sin(TAU * 5.4 * t))) / SR; let s = 0; const on = Math.min(1, t / 0.045); for (let k = 0; k < 18; k++) { if ((k + 1) * f > SR / 2.3) break; s += A[k] * Math.sin(TAU * ph * (k + 1)) * Math.pow(on, 0.4 + k * 0.16); } return (s + br(noise()) * 1.5 * (0.35 + 0.65 * Math.exp(-t * 18))) * on * (0.82 + 0.18 * Math.exp(-t * 5)); }, 0.8); };
export const brass = (ctx: BaseAudioContext, f: number, dur = 0.7) => { let ph = 0; return buf(ctx, dur, t => { ph += (f * (1 + (t < 0.05 ? -0.02 * (1 - t / 0.05) : 0))) / SR; const br = 0.35 + 0.65 * Math.min(1, t / 0.06) * Math.exp(-t * 1.8); let s = 0; for (let k = 1; k < 16; k++) { if (k * f > SR / 2.3) break; s += (Math.sin(TAU * ph * k) / k ** 0.8) * Math.pow(br, k * 0.22); } return s * Math.min(1, t / 0.018) * Math.min(1, (dur - t) / 0.08) * Math.exp(-t * 1.2); }, 0.8); };

const metal = (fs: number[]) => (t: number) => fs.reduce((s, f, k) => s + Math.sign(Math.sin(TAU * f * t + k)), 0) / fs.length;
const CYM = [2050, 3010, 3690, 4180, 5310, 6250].map(f => f * 0.92);
export function bank(ctx: BaseAudioContext): Record<string, () => AudioBuffer> {
  const B: Record<string, () => AudioBuffer> = {
    ride: () => { const h = highpass(5200), m = metal(CYM); return buf(ctx, 0.9, t => h(m(t) * 0.6 + noise() * 0.5) * (0.65 * Math.exp(-t * 26) + 0.35 * Math.exp(-t * 4.2)), 0.6); },
    hat: () => { const h = highpass(7000); return buf(ctx, 0.09, t => h(noise() + metal(CYM)(t) * 0.5) * Math.exp(-t * 55), 0.5); },
    crash: () => { const h = highpass(3500), m = metal(CYM.map(f => f * 0.71)); return buf(ctx, 1.9, t => h(m(t) * 0.4 + noise()) * Math.exp(-t * 2.6), 0.7); },
    kick: () => buf(ctx, 0.28, t => Math.sin(TAU * (48 * t + 11 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 14) + (t < 0.004 ? noise() * 0.4 : 0), 0.95),
    snare: () => { const h = highpass(1400); return buf(ctx, 0.24, t => h(noise()) * Math.exp(-t * 19) * 0.8 + Math.sin(TAU * 190 * t) * Math.exp(-t * 28) * 0.7, 0.8); },
    rim: () => buf(ctx, 0.07, t => (Math.sin(TAU * 1750 * t) + Math.sin(TAU * 820 * t) * 0.8) * Math.exp(-t * 90), 0.6),
    brush: () => { const h = highpass(2200); return buf(ctx, 0.22, t => h(noise()) * Math.sin(Math.min(1, t / 0.2) * Math.PI) ** 0.8, 0.35); },
    tom: () => buf(ctx, 0.5, t => Math.sin(TAU * (92 * t + 6 * (1 - Math.exp(-t * 22)))) * Math.exp(-t * 8) + noise() * 0.12 * Math.exp(-t * 50), 0.85),
    // ---- the machine ----
    flipUp: () => { const r = reson(1900, 6), l = onePole(900); return buf(ctx, 0.11, t => Math.sin(TAU * (120 * t + 2 * (1 - Math.exp(-t * 90)))) * Math.exp(-t * 42) * 1.1 + r(noise()) * 9 * Math.exp(-t * 95) + l(noise()) * 0.8 * Math.exp(-t * 60), 0.9); },
    flipDown: () => { const r = reson(1200, 5); return buf(ctx, 0.08, t => Math.sin(TAU * 95 * t) * Math.exp(-t * 60) * 0.6 + r(noise()) * 6 * Math.exp(-t * 110), 0.45); },
    bumper: () => { const r = reson(700, 4); return buf(ctx, 0.26, t => Math.sin(TAU * (150 * t + 5 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 26) + r(noise()) * 7 * Math.exp(-t * 60) + (Math.sin(TAU * 1318 * t) + 0.5 * Math.sin(TAU * 2637 * t)) * 0.22 * Math.exp(-t * 11), 0.95); },
    sling: () => { const r = reson(1300, 4); return buf(ctx, 0.13, t => Math.sin(TAU * 170 * t) * Math.exp(-t * 40) + r(noise()) * 8 * Math.exp(-t * 70), 0.8); },
    target: () => buf(ctx, 0.34, t => (Math.sin(TAU * 988 * t) + 0.6 * Math.sin(TAU * 2480 * t) + 0.3 * Math.sin(TAU * 4120 * t)) * Math.exp(-t * 13) + noise() * 0.9 * Math.exp(-t * 220), 0.6),
    drop: () => { const r = reson(420, 3); return buf(ctx, 0.24, t => r(noise()) * 9 * Math.exp(-t * 38) + Math.sin(TAU * 78 * t) * Math.exp(-t * 26) + (t > 0.05 ? noise() * 0.5 * Math.exp(-(t - 0.05) * 120) : 0), 0.9); },
    reset: () => { const r = reson(620, 5); return buf(ctx, 0.34, t => r(noise()) * 6 * (Math.exp(-((t * 24) % 1) * 5) * Math.exp(-t * 5)) + Math.sin(TAU * 70 * t) * Math.exp(-t * 16), 0.7); },
    spin: () => { const r = reson(3100, 9); return buf(ctx, 0.05, t => r(noise()) * 8 * Math.exp(-t * 120) + Math.sin(TAU * 1500 * t) * 0.3 * Math.exp(-t * 90), 0.42); },
    scoop: () => { const l = onePole(380); return buf(ctx, 0.5, t => l(noise()) * 2.2 * Math.exp(-t * 14) + Math.sin(TAU * (110 * t - 60 * t * t)) * Math.exp(-t * 9), 0.95); },
    eject: () => { const r = reson(900, 3); return buf(ctx, 0.2, t => Math.sin(TAU * (90 * t + 190 * t * t)) * Math.exp(-t * 18) + r(noise()) * 7 * Math.exp(-t * 60), 0.9); },
    rampIn: () => { const r = reson(1150, 3); return buf(ctx, 0.6, t => r(noise()) * 6 * Math.sin(Math.min(1, t / 0.6) * Math.PI) ** 0.7 * (0.6 + 0.4 * Math.sin(TAU * 42 * t)), 0.4); },
    rampOut: () => buf(ctx, 0.2, t => (Math.sin(TAU * 1240 * t) + Math.sin(TAU * 1810 * t) * 0.6) * Math.exp(-t * 26) + Math.sin(TAU * 88 * t) * Math.exp(-t * 30), 0.5),
    wall: () => { const r = reson(1650, 4); return buf(ctx, 0.07, t => r(noise()) * 8 * Math.exp(-t * 90) + Math.sin(TAU * 240 * t) * 0.5 * Math.exp(-t * 80), 0.6); },
    metalHit: () => buf(ctx, 0.22, t => (Math.sin(TAU * 2210 * t) + 0.7 * Math.sin(TAU * 3470 * t) + 0.4 * Math.sin(TAU * 5120 * t)) * Math.exp(-t * 24) + noise() * 0.5 * Math.exp(-t * 240), 0.4),
    rubber: () => buf(ctx, 0.09, t => Math.sin(TAU * (210 * t - 300 * t * t)) * Math.exp(-t * 48), 0.55),
    plunge: () => { const r = reson(480, 3); return buf(ctx, 0.5, t => Math.sin(TAU * (60 * t + 90 * t * t)) * Math.exp(-t * 11) + r(noise()) * 6 * Math.exp(-t * 22) + Math.sin(TAU * 34 * t) * Math.sin(TAU * 700 * t) * 0.25 * Math.exp(-t * 7), 0.95); },
    drain: () => { const l = onePole(300); return buf(ctx, 1.0, t => l(noise()) * 2.4 * Math.exp(-t * 4) * (0.6 + 0.4 * Math.sin(TAU * 13 * t)) + Math.sin(TAU * (90 * t - 28 * t * t)) * Math.exp(-t * 4), 0.8); },
    kickback: () => { const r = reson(760, 3); return buf(ctx, 0.4, t => Math.sin(TAU * (80 * t + 260 * t * t)) * Math.exp(-t * 10) + r(noise()) * 8 * Math.exp(-t * 26), 1); },
    transform: () => { const r = reson(260, 5), h = reson(1700, 6); return buf(ctx, 4.2, t => { const w = Math.sin(TAU * (48 * t + 9 * Math.sin(t * 2.4))) + 0.5 * Math.sin(TAU * (96 * t + 18 * Math.sin(t * 2.4))); const cl = Math.exp(-((t * 3.1) % 1) * 16); return (w * 0.45 + r(noise()) * 3) * Math.min(1, t * 3) * Math.min(1, (4.2 - t) * 2) + h(noise()) * 9 * cl + Math.sin(TAU * 62 * t) * cl * 0.9; }, 0.75); },
    latch: () => { const r = reson(980, 6); return buf(ctx, 0.12, t => r(noise()) * 8 * Math.exp(-t * 60) + Math.sin(TAU * 74 * t) * Math.exp(-t * 40), 0.6); },
    magnet: () => buf(ctx, 1.1, t => (Math.sin(TAU * (100 * t + 60 * t * t)) + 0.5 * Math.sin(TAU * (201 * t + 120 * t * t))) * Math.min(1, t * 5) * Math.min(1, (1.1 - t) * 4) * (0.7 + 0.3 * Math.sin(TAU * 27 * t)), 0.5),
    land: () => { const r = reson(1500, 4); return buf(ctx, 0.3, t => Math.sin(TAU * 105 * t) * Math.exp(-t * 20) + r(noise()) * 7 * Math.exp(-t * 60), 0.85); },
    alarm: () => buf(ctx, 0.9, t => Math.sign(Math.sin(TAU * (t % 0.3 < 0.15 ? 880 : 660) * t)) * 0.5 * Math.min(1, (0.9 - t) * 6), 0.26),
    tick: () => buf(ctx, 0.06, t => Math.sin(TAU * 1900 * t) * Math.exp(-t * 80), 0.5),
    ui: () => buf(ctx, 0.12, t => (Math.sin(TAU * 660 * t) + 0.5 * Math.sin(TAU * 1320 * t)) * Math.exp(-t * 34) + noise() * 0.3 * Math.exp(-t * 300), 0.4),
    cash: () => buf(ctx, 0.6, t => (Math.sin(TAU * 1568 * t) * (t > 0.09 ? 1 : 0) + Math.sin(TAU * 1175 * t) * Math.exp(-t * 14)) * Math.exp(-Math.max(0, t - 0.09) * 8) + noise() * 0.6 * Math.exp(-t * 90), 0.45),
    boom: () => { const l = onePole(520); return buf(ctx, 1.1, t => l(noise()) * 2.6 * Math.exp(-t * 5) + Math.sin(TAU * (54 * t + 5 * (1 - Math.exp(-t * 20)))) * Math.exp(-t * 5), 0.95); },
    static: () => { const r = reson(1900, 1.2); return buf(ctx, 0.35, t => r(noise()) * (Math.random() < 0.93 ? 1 : 2.5) * Math.min(1, (0.35 - t) * 9), 0.22); },
    nudge: () => { const l = onePole(240); return buf(ctx, 0.25, t => l(noise()) * 2.4 * Math.exp(-t * 16) + Math.sin(TAU * 58 * t) * Math.exp(-t * 15), 0.8); },
    roll: () => { const l = onePole(420), r = reson(210, 2); return buf(ctx, 1.5, () => { const n = noise(); return l(n) * 1.4 + r(n) * 1.6; }, 0.55); },
    whoosh: () => { const r = reson(900, 1.4); return buf(ctx, 0.5, t => r(noise()) * Math.sin((t / 0.5) * Math.PI) ** 2, 0.5); },
  };
  return B;
}
