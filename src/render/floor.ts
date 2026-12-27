import type { EnvDef, P, Spec } from '../playfield/types';
import { ARCH } from '../playfield/PlayfieldManager';

/** pixels per inch of playfield art */
export const PX = 48; export const X0 = -9.7, X1 = 11.3; export const SPLIT = 14.5, TOP = 42.1, BOT = -1;
type Ctx = CanvasRenderingContext2D;
export type Imgs = Record<string, HTMLImageElement>;

const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let halft: HTMLCanvasElement | null = null, grain: HTMLCanvasElement | null = null;
function halftone() { if (halft) return halft; const c = mk(12, 12), g = c.getContext('2d')!; g.fillStyle = '#000'; for (const [x, y] of [[3, 3], [9, 9]]) { g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } return (halft = c); }
export function grainTile() { if (grain) return grain; const c = mk(192, 192), g = c.getContext('2d')!, d = g.createImageData(192, 192); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } g.putImageData(d, 0, 0); return (grain = c); }

const rnd = (s: number) => { let a = s * 7919 + 13; return () => (a = (a * 16807) % 2147483647) / 2147483647; };

class Brush {
  constructor(public g: Ctx, public y1: number) {}
  X(x: number) { return (x - X0) * PX; } Y(y: number) { return (this.y1 - y) * PX; }
  poly(p: P[], fill?: string, stroke?: string, w = 6, close = true) { const g = this.g; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(this.X(x), this.Y(y)) : g.moveTo(this.X(x), this.Y(y)))); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); } }
  circ(x: number, y: number, r: number, fill?: string, stroke?: string, w = 6) { const g = this.g; g.beginPath(); g.arc(this.X(x), this.Y(y), r * PX, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } }
  text(s: string, x: number, y: number, size: number, fill: string, rot = 0, stroke = '#05060f', font = '"Barlow Condensed"', wt = 800) { const g = this.g; g.save(); g.translate(this.X(x), this.Y(y)); g.rotate(-rot); g.font = `italic ${wt} ${size * PX}px ${font}, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (stroke) { g.lineWidth = size * PX * 0.24; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, 0, 0); } g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); }
  glow(x: number, y: number, r: number, c: string, a: number) { const g = this.g, X = this.X(x), Y = this.Y(y), q = g.createRadialGradient(X, Y, 0, X, Y, r * PX); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.fillStyle = q; g.fillRect(X - r * PX, Y - r * PX, r * 2 * PX, r * 2 * PX); g.restore(); }
  shade(a = 0.35) { const g = this.g; g.save(); g.globalAlpha = a; g.fillStyle = g.createPattern(halftone(), 'repeat')!; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  grain() { const g = this.g; g.save(); g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(grainTile(), 'repeat')!; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
}

/** arrow, disc or bar insert, painted unlit; the lamp layer lights it */
export const arrowPts = (x: number, y: number, deg: number, s = 1): P[] => { const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a); return ([[1.15, 0], [-0.55, 0.72], [-0.2, 0], [-0.55, -0.72]] as P[]).map(([u, v]) => [x + (u * c - v * n) * s, y + (u * n + v * c) * s]); };

function artCrop(b: Brush, img: HTMLImageElement | undefined, e: EnvDef, h: number, dim: number) {
  const g = b.g, W = g.canvas.width; if (!img?.naturalWidth) return;
  const [fx, fy, zoom] = e.art.focus, ih = img.naturalHeight / zoom, iw = Math.min(img.naturalWidth, (ih * W) / h);
  const sx = Math.max(0, Math.min(img.naturalWidth - iw, fx * img.naturalWidth - iw / 2)), sy = Math.max(0, Math.min(img.naturalHeight - ih, fy * img.naturalHeight - ih / 2));
  g.save(); g.globalAlpha = 1; g.drawImage(img, sx, sy, iw, ih, 0, 0, W, h); g.globalAlpha = dim; g.fillStyle = e.pal.floor; g.fillRect(0, 0, W, h); g.restore();
}

const themes: Record<string, (b: Brush, e: EnvDef, r: () => number) => void> = {
  club(b, e) {
    for (let i = 5; i > 0; i--) b.circ(0.05, 26.5, 1.8 * i, i % 2 ? 'rgba(38,24,98,.6)' : 'rgba(214,52,34,.5)', '#05060f', 5);
    b.poly([[-2, 27], [2.1, 27], [6, 16], [-6, 16]], 'rgba(255,190,80,.3)');
    for (let i = -8; i <= 8; i++) b.poly([[i, 14.5], [i + 1, 14.5], [i * 0.6 + 0.6, 21], [i * 0.6, 21]], i % 2 ? 'rgba(252,233,191,.13)' : 'rgba(5,6,15,.4)');
  },
  streets(b, e, r) {
    b.poly([[-2.4, 14], [2.4, 14], [1.6, 42], [-1.6, 42]], '#0b0e27'); b.poly([[2.6, 14], [7, 14], [6, 30], [3.8, 30]], '#0b0e27'); b.poly([[-9.5, 27.9], [9.5, 27.9], [9.5, 25.3], [-9.5, 25.3]], '#0b0e27'); b.poly([[-9.5, 31.6], [9.5, 31.6], [9.5, 29.4], [-9.5, 29.4]], '#0b0e27');
    for (let y = 15; y < 41; y += 2.2) b.poly([[-0.1, y], [0.1, y], [0.1, y + 1.1], [-0.1, y + 1.1]], e.pal.line); for (let x = -7; x < 8; x += 1.6) { b.poly([[x, 26.5], [x + 0.8, 26.5], [x + 0.8, 26.65], [x, 26.65]], e.pal.accent); b.poly([[x, 30.4], [x + 0.8, 30.4], [x + 0.8, 30.55], [x, 30.55]], '#fce9bf'); }
    for (let i = 0; i < 6; i++) b.poly([[-2.2 + i * 0.75, 18.4], [-1.8 + i * 0.75, 18.4], [-1.8 + i * 0.75, 20], [-2.2 + i * 0.75, 20]], 'rgba(252,233,191,.8)');
    for (let i = 0; i < 26; i++) { const x = -9 + r() * 18, y = 15 + r() * 26; b.poly([[x, y], [x + 0.7, y], [x + 0.6, y - 1.6], [x + 0.1, y - 1.6]], ['rgba(255,61,110,.24)', 'rgba(57,216,255,.24)', 'rgba(255,210,63,.2)'][i % 3]); }
  },
  rooftops(b, e, r) {
    for (let i = 0; i < 14; i++) { const x = -9 + (i % 5) * 4 + r(), y = 16 + Math.floor(i / 5) * 9 + r() * 2, w = 2 + r() * 1.6, d = 2.5 + r() * 3; b.poly([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], ['#1a2560', '#2b1f63', '#131a48'][i % 3], '#05060f', 6); for (let k = 0; k < 9; k++) if (r() > 0.4) { const u = x + 0.3 + (k % 3) * w / 3.3, v = y + 0.4 + Math.floor(k / 3) * d / 3.3; b.poly([[u, v], [u + 0.35, v], [u + 0.35, v + 0.5], [u, v + 0.5]], '#ffc247'); } }
  },
  freeway(b, e) {
    b.poly([[-2.6, 14], [2.6, 14], [2.2, 42], [-2.2, 42]], '#0c0d2a', '#05060f', 8);
    for (const x of [-0.85, 0.85]) for (let y = 14.6; y < 42; y += 2) b.poly([[x - 0.07, y], [x + 0.07, y], [x + 0.07, y + 1.1], [x - 0.07, y + 1.1]], e.pal.line);
    for (const s of [-1, 1]) { b.poly([[s * 2.6, 14], [s * 2.75, 14], [s * 2.35, 42], [s * 2.2, 42]], e.pal.accent); for (let i = 0; i < 9; i++) b.poly([[s * 3, 15 + i * 3], [s * 9.4, 17 + i * 3], [s * 9.4, 17.3 + i * 3], [s * 3, 15.25 + i * 3]], i % 2 ? 'rgba(255,138,31,.4)' : 'rgba(143,227,255,.25)'); }
  },
  spaceport(b, e) {
    for (let x = -9; x < 10; x += 3) b.poly([[x, 14], [x + 0.06, 14], [x + 0.06, 42], [x, 42]], 'rgba(5,6,15,.6)'); for (let y = 15; y < 42; y += 3) b.poly([[-9.6, y], [9.6, y], [9.6, y + 0.06], [-9.6, y + 0.06]], 'rgba(5,6,15,.6)');
    for (let i = 0; i < 12; i++) b.poly([[-1.8 + 0.02, 14 + i * 1.1], [0, 14.9 + i * 1.1], [1.8, 14 + i * 1.1], [1.8, 14.35 + i * 1.1], [0, 15.25 + i * 1.1], [-1.8, 14.35 + i * 1.1]], i % 2 ? e.pal.accent : 'rgba(5,6,15,.7)');
    for (const s of [-1, 1]) { b.circ(s * 4.8, 30, 2.7, 'rgba(5,6,15,.5)', e.pal.accent, 8); b.circ(s * 4.8, 30, 2.2, undefined, '#fce9bf', 4); }
    for (let i = 0; i < 10; i++) b.poly([[-2.2 + i * 0.45, 26.2], [-2 + i * 0.45, 26.2], [-1.7 + i * 0.45, 26.9], [-1.9 + i * 0.45, 26.9]], i % 2 ? '#05060f' : e.pal.accent);
  },
  orbit(b, e, r) { stars(b, r); for (let i = 0; i < 4; i++) b.circ(0, 29.6, 3.2 + i * 1.4, undefined, i % 2 ? 'rgba(95,214,201,.35)' : 'rgba(255,226,122,.3)', 3); },
  boarding(b, e) { for (let y = 14; y < 42; y += 1.1) b.poly([[-9.7, y], [11.3, y], [11.3, y + 0.07], [-9.7, y + 0.07]], 'rgba(5,6,15,.65)'); for (let i = 0; i < 14; i++) b.poly([[-9 + i * 1.4, 17.6], [-8.4 + i * 1.4, 17.6], [-7.8 + i * 1.4, 18.6], [-8.4 + i * 1.4, 18.6]], i % 2 ? '#05060f' : '#ffb52e'); },
  tunnel(b, e, r) { for (let i = 0; i < 60; i++) { const x = -9.5 + r() * 19, y = 14 + r() * 28, s = 0.4 + r() * 1.1; b.poly([[x, y], [x + s, y + s * 0.3], [x + s * 0.8, y + s], [x + s * 0.1, y + s * 0.8]], r() > 0.5 ? 'rgba(23,64,63,.55)' : 'rgba(5,10,14,.55)', 'rgba(5,6,15,.7)', 3); } for (const y of [33.7, 34.7]) b.poly([[-9.5, y], [9.5, y], [9.5, y + 0.12], [-9.5, y + 0.12]], '#c9cfda'); for (let x = -9; x < 9.5; x += 0.7) b.poly([[x, 33.4], [x + 0.25, 33.4], [x + 0.25, 35.1], [x, 35.1]], '#4a3018'); },
  dust(b, e, r) { for (let i = 0; i < 18; i++) { const y = 14 + i * 1.6; const p: P[] = []; for (let x = -10; x <= 11.5; x += 0.8) p.push([x, y + Math.sin(x * 0.7 + i * 1.3) * 0.5]); b.poly([...p, [11.5, y - 1], [-10, y - 1]], i % 2 ? 'rgba(120,42,18,.28)' : 'rgba(255,140,60,.1)'); b.poly(p, undefined, 'rgba(5,6,15,.35)', 3, false); } for (let i = 0; i < 16; i++) b.circ(-9 + r() * 18, 15 + r() * 26, 0.2 + r() * 0.5, '#4a1c10', '#05060f', 3); },
  rails(b, e, r) { themes.dust(b, e, r); for (const y of [27.2, 28.6]) b.poly([[-9.5, y], [9.5, y], [9.5, y + 0.14], [-9.5, y + 0.14]], '#c9cfda'); for (let x = -9.4; x < 9.6; x += 0.8) b.poly([[x, 26.8], [x + 0.3, 26.8], [x + 0.3, 29.1], [x, 29.1]], 'rgba(74,38,18,.9)', '#05060f', 3); },
  scrap(b, e, r) { stars(b, r); for (let i = 0; i < 16; i++) { const x = -9 + r() * 17, y = 15 + r() * 25, w = 1 + r() * 2.4, a = r() * 3; const c = Math.cos(a), s = Math.sin(a); b.poly(([[-w, -0.5], [w, -0.7], [w * 0.8, 0.6], [-w * 0.7, 0.5]] as P[]).map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), ['#26324f', '#3a3f4e', '#1c2a44'][i % 3], '#05060f', 6); } },
  interior(b, e, r) { themes.boarding(b, e, r); for (let i = 0; i < 20; i++) { const x = -9 + r() * 18, y = 15 + r() * 26; b.poly([[x, y], [x + 1.2, y], [x + 1.2, y + 0.16], [x, y + 0.16]], i % 3 ? 'rgba(95,214,201,.5)' : 'rgba(255,90,42,.5)'); } },
  casino(b, e) { for (let y = 14; y < 43; y += 1.8) for (let x = -10; x < 12; x += 1.8) b.poly([[x, y], [x + 0.9, y + 0.9], [x, y + 1.8], [x - 0.9, y + 0.9]], (Math.round(x / 1.8) + Math.round(y / 1.8)) % 2 ? 'rgba(150,20,40,.38)' : 'rgba(6,60,70,.4)'); b.circ(0, 29.5, 4.6, 'rgba(5,6,15,.55)', e.pal.line, 10); },
  water(b, e, r) { for (let i = 0; i < 90; i++) { const x = -9.7 + r() * 20, y = 14 + r() * 28, w = 0.7 + r() * 1.5; b.g.beginPath(); b.g.ellipse(b.X(x), b.Y(y), w * PX, 0.22 * PX, 0, 0.15, 3); b.g.strokeStyle = i % 3 ? 'rgba(143,232,240,.38)' : 'rgba(252,233,191,.35)'; b.g.lineWidth = 4; b.g.stroke(); } },
  station(b, e, r) { stars(b, r); for (let i = 1; i < 7; i++) b.circ(0, 30, i * 1.9, undefined, i % 2 ? 'rgba(255,60,40,.4)' : 'rgba(252,233,191,.2)', i % 2 ? 9 : 4); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.poly([[Math.cos(a) * 3, 30 + Math.sin(a) * 3], [Math.cos(a) * 14, 30 + Math.sin(a) * 14]], undefined, 'rgba(255,60,40,.28)', 4, false); } },
};
function stars(b: Brush, r: () => number) { for (let i = 0; i < 170; i++) b.circ(-9.7 + r() * 21, 14 + r() * 28.5, 0.02 + r() * r() * 0.09, i % 7 ? '#fce9bf' : '#ffb52e'); }
const THEME_OF: Record<string, string> = { colony: 'dust', mine: 'dust', train: 'rails', convoy: 'rails', scrapyard: 'scrap', derelict: 'interior', casino: 'casino', marina: 'water', reef: 'water', gates: 'station', core: 'station' };

/** Upper playfield artwork for an environment, painted once per visit. */
export function paintUpper(e: EnvDef, imgs: Imgs): HTMLCanvasElement {
  const c = mk((X1 - X0) * PX, Math.round((TOP - SPLIT) * PX)), g = c.getContext('2d')!, b = new Brush(g, TOP), W = c.width, H = c.height, r = rnd(e.id.length * 31 + e.id.charCodeAt(0));
  const gr = g.createLinearGradient(0, 0, W * 0.4, H); gr.addColorStop(0, e.pal.floor2); gr.addColorStop(1, e.pal.floor); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const painting = imgs['pf-' + e.id];
  if (painting?.naturalWidth) { // a real painting is lifted a touch so it survives a phone in daylight
    g.drawImage(painting, 0, 0, W, H); g.save(); g.globalCompositeOperation = 'color-dodge'; g.globalAlpha = 0.24; g.fillStyle = '#8a8296'; g.fillRect(0, 0, W, H); g.restore();
  } else { artCrop(b, imgs[e.art.key], e, H, 0.6); (themes[THEME_OF[e.id] ?? e.id] ?? themes.club)(b, e, r); b.shade(0.16); }
  // contact shadows and inlay under each mechanism
  const cast = (d: Spec) => {
    g.fillStyle = 'rgba(3,4,14,.55)';
    if (d.t === 'block') b.poly(d.pts.map(([x, y]) => [x + 0.35, y - 0.35] as P), 'rgba(3,4,14,.6)');
    if (d.t === 'bumper') { b.glow(d.x, d.y, 3.4, e.pal.glow, 0.42); b.circ(d.x + 0.2, d.y - 0.25, (d.r ?? 1.15) + 0.35, 'rgba(3,4,14,.6)'); b.circ(d.x, d.y, (d.r ?? 1.15) + 0.4, undefined, e.pal.glow, 7); }
    if (d.t === 'scoop' && !(d.layer)) { b.circ(d.x, d.y, 1.0, '#02030a', e.pal.accent, 9); b.circ(d.x, d.y, 1.25, undefined, '#05060f', 5); }
    if (d.t === 'drops') b.poly([d.a, d.b], undefined, '#02030a', 22, false);
    if (d.t === 'ramp') { const p = d.path; for (let i = 1; i < p.length; i++) b.poly([[p[i - 1][0] + p[i - 1][2] * 0.25, p[i - 1][1] - p[i - 1][2] * 0.3], [p[i][0] + p[i][2] * 0.25, p[i][1] - p[i][2] * 0.3]], undefined, 'rgba(3,4,14,.28)', 60, false); }
  };
  e.devices.forEach(cast);
  b.poly([[-7.55, 14], [-7.35, 20]], undefined, e.pal.accent, 8, false); b.poly([[7.55, 14], [7.35, 20]], undefined, e.pal.accent, 8, false);
  for (const d of e.devices) if (d.lamp && !(d.layer)) { const [x, y, q] = d.lamp; b.poly(arrowPts(x, y, q, 1.12), 'rgba(5,6,15,.72)'); b.poly(arrowPts(x, y, q, 0.96), 'rgba(120,96,58,.34)', 'rgba(252,233,191,.62)', 3); }
  stripe(b); cabinet(b, true);
  b.grain();
  return c;
}

export interface Label { id: string; text: string; x: number; y: number; w: number; z: number }
/** where each shot's name sits; shown only while that shot is lit */
export function labelsFor(e: EnvDef): Label[] {
  const out: Label[] = [];
  for (const d of e.devices) if (d.lamp) {
    const [x, y, a] = d.lamp, text = e.labels[d.id] ?? (d.t === 'mover' ? e.labels[d.parts[0].tag] : undefined); if (!text || d.id === e.secret) continue;
    const q = (a * Math.PI) / 180, w = text.length * 0.36 + 0.5; let lx = x - Math.cos(q) * 1.4, ly = Math.max(d.layer ? 0 : 15.7, y - Math.sin(q) * 1.5);
    lx = Math.max(-6.9 + w / 2, Math.min(6.9 - w / 2, lx)); if (Math.abs(x) > 8) ly = 16.6;
    const y0 = ly, hit = (v: number) => v < 15.55 || out.some(p => Math.abs(p.y - v) < 0.85 && Math.abs(p.x - lx) < (p.w + w) / 2); ly = [0, -0.86, 0.86, 1.72, 2.58].map(o => y0 + o).find(v => !hit(v)) ?? y0;
    out.push({ id: d.id, text, x: lx, y: ly, w, z: d.layer ?? 0 });
  }
  return out;
}

/** printed racing stripe that hides the joint between the moving floor and the fixed one */
function stripe(b: Brush) { b.poly([[-9.7, 14.9], [9.6, 14.9], [9.6, 14.1], [-9.7, 14.1]], '#05060f'); b.poly([[-9.7, 14.78], [9.6, 14.78], [9.6, 14.6], [-9.7, 14.6]], '#d8a02a'); b.poly([[-9.7, 14.52], [9.6, 14.52], [9.6, 14.24], [-9.7, 14.24]], '#c23a1c'); }
/** black out everything beyond the arch */
function cabinet(b: Brush, top: boolean) {
  if (!top) return; const g = b.g;
  g.save(); g.beginPath(); g.rect(0, 0, g.canvas.width, b.Y(ARCH.y)); g.moveTo(b.X(ARCH.x + ARCH.r + 0.05), b.Y(ARCH.y)); g.arc(b.X(ARCH.x), b.Y(ARCH.y), (ARCH.r + 0.05) * PX, 0, Math.PI, true); g.closePath(); g.fillStyle = 'rgba(7,9,32,.8)'; g.fill('evenodd'); g.restore();
}

/** where Nova's face sits across each wide painting, and how much of its width to show, so she lands between the slingshots */
const LOW_CROP: Record<string, [number, number]> = { blue: [0.69, 0.72], yard: [0.77, 0.6], dust: [0.76, 0.62], sun: [0.7, 0.68] };
/** The lower third is the same on every table: Nova, the slings, the flippers. */
export function paintLower(imgs: Imgs, world = ''): HTMLCanvasElement {
  const c = mk((X1 - X0) * PX, Math.round((SPLIT - BOT) * PX)), g = c.getContext('2d')!, b = new Brush(g, SPLIT);
  g.fillStyle = '#10143c'; g.fillRect(0, 0, c.width, c.height);
  const own = imgs['low-' + world], img = own?.naturalWidth ? own : imgs.title;
  if (img?.naturalWidth) {
    // Nova fills the space above the flippers
    const sw = 800, sh = sw * (13.2 * PX) / ((X1 - X0) * PX); if (img === own) { const [fx, w] = LOW_CROP[world] ?? [0.7, 0.72], W = img.naturalWidth, sw = w * W, sx = Math.max(0, Math.min(W - sw, fx * W - 0.54 * sw)); g.drawImage(img, sx, 0, sw, sw * (13.2 * PX) / c.width, 0, 0, c.width, 13.2 * PX); } else g.drawImage(img, 872, 0, sw, sh, 0, 0, c.width, 13.2 * PX);
    const gr = g.createLinearGradient(0, 6.5 * PX, 0, 13 * PX); gr.addColorStop(0, 'rgba(16,20,60,0)'); gr.addColorStop(1, 'rgba(16,20,60,1)'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(12,14,46,.2)'; g.fillRect(0, 0, c.width, c.height);
  }
  b.poly([[-9.6, 4.1], [-1.9, 0], [1.9, 0], [9.6, 4.1], [9.6, -1], [-9.6, -1]], '#10143c', '#05060f', 8);
  b.poly([[-1.8, 0.4], [1.8, 0.4], [0.9, -1], [-0.9, -1]], '#02030a');
  for (const s of [-1, 1]) { b.poly([[s * 8.05, 13], [s * 8.05, 9.2], [s * 4.3, 7]], undefined, '#ffd23f', 10, false); b.poly(arrowPts(s * 7.25, 12.2, -90, 0.6), '#ffc247', '#05060f', 5); b.poly(arrowPts(s * 8.8, 11.8, -90, 0.6), '#e0281c', '#05060f', 5); b.text(s < 0 ? 'KICKBACK' : 'LAST CALL', s * 8.8, 6.7, 0.5, '#fce9bf', (Math.PI / 2) * -s); }
  stripe(b);
  b.poly([[9.62, 14.5], [10.95, 14.5], [10.95, 1], [9.62, 1]], '#0a0d2c'); for (let i = 0; i < 6; i++) b.poly(arrowPts(10.25, 5 + i * 1.6, 90, 0.5), i > 3 ? '#e0281c' : '#ffc247', '#05060f', 4);
  b.shade(0.1); b.grain();
  return c;
}
