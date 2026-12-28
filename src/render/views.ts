import * as THREE from 'three';
import { Device } from '../playfield/devices';
import type { P, Part, Spec } from '../playfield/types';
import { DECK_Z, railAt } from '../core/physics';
import { AMBER, CHROME, CREAM, GOLD, INK, Ink, InkMesh, NAVY, Paint, RED, SHARED, V, inkMesh } from './ink';

export interface View { dev: Device; group: THREE.Group; update(dt: number, t: number): void; dispose(): void }
type Pal = { floor: string; floor2: string; accent: string; glow: string; line: string };
const TAU = Math.PI * 2;
const seeded = (s: string) => { let a = 7; for (const c of s) a = (a * 31 + c.charCodeAt(0)) % 2147483647; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const mid = (pts: P[]) => { let x = 0, y = 0; for (const p of pts) { x += p[0] / pts.length; y += p[1] / pts.length; } return [x, y] as P; };
const offsetPoly = (pts: P[], k: number): P[] => { const [cx, cy] = mid(pts); return pts.map(([x, y]) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x + dx / l * k, y + dy / l * k]; }); };

/** A painted piece standing on the table. It always faces the lens, casts no lie about where the ball bounces (its base stays modelled), and its lamps feed the glow pass. */
export interface Cutout { mesh: THREE.Mesh; u: { uS: THREE.IUniform<THREE.Vector2>; uFlash: THREE.IUniform<number>; uGlow: THREE.IUniform<number>; uDim: THREE.IUniform<number>; uR: THREE.IUniform<number> } }
const QUAD = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
function cutout(t: THREE.Texture, w: number, lift = 0.6): Cutout {
  const u = { ...SHARED, map: { value: t }, uS: { value: new THREE.Vector2(w, w) }, uL: { value: lift }, uR: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: 0 }, uDim: { value: 0 } };
  const m = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 u; uniform vec2 uS; uniform float uL,uR; void main(){ u=uv; vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); vec2 q=position.xy-vec2(0.,.5); float a=cos(uR),b=sin(uR); q=vec2(q.x*a-q.y*b,q.x*b+q.y*a)+vec2(0.,.5); c.xy+=q*uS; c.z+=uL; gl_Position=projectionMatrix*c; }', fragmentShader: 'varying vec2 u; uniform sampler2D map; uniform float uGi,uTime,uFlash,uGlow,uDim,uFlashAll; uniform vec3 uTint; void main(){ vec4 t=texture2D(map,u); if(t.a<.3) discard; vec3 c=t.rgb; float lit=smoothstep(.55,.8,dot(c,vec3(.32,.56,.12)))*smoothstep(.45,.7,1.-c.b/max(c.r,.01)); vec3 s=c*mix(vec3(.30,.32,.5),vec3(1.),uGi)*uTint; c=mix(s,c*(1.12+.12*sin(uTime*3.)),lit*(1.-uDim)); c*=1.-uDim*.55; c+=t.rgb*uGlow*.7+vec3(1.,.86,.55)*(uFlash*.5+uFlashAll*.2); gl_FragColor=vec4(c,smoothstep(.3,.75,t.a)); }' }));
  m.frustumCulled = false; m.renderOrder = 1; return { mesh: m, u };
}

/** flat panel cut to any outline and filled from a painting; box = [x0, y0, x1, y1] of the panel mapped to [u0, v0, u1, v1] of the art */
export function artPanel(t: THREE.Texture, pts: P[], z: number, uv: [number, number, number, number], gain = 1): THREE.Mesh {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pos: number[] = [], q: number[] = [];
  const ccw = THREE.ShapeUtils.area(pts.map(p => new THREE.Vector2(p[0], p[1]))) > 0 ? pts : [...pts].reverse();
  for (const f of THREE.ShapeUtils.triangulateShape(ccw.map(p => new THREE.Vector2(p[0], p[1])), [])) for (const k of f) { const [x, y] = ccw[k], v = V(x, y, z); pos.push(v.x, v.y, v.z); q.push(uv[0] + (uv[2] - uv[0]) * (x - x0) / (x1 - x0), uv[1] + (uv[3] - uv[1]) * (y - y0) / (y1 - y0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2));
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...SHARED, map: { value: t }, uK: { value: gain } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D map; uniform float uGi,uK; uniform vec3 uTint; void main(){ vec4 t=texture2D(map,u); if(t.a<.4) discard; gl_FragColor=vec4(t.rgb*uK*mix(vec3(.26,.28,.48),vec3(1.),uGi)*uTint,1.); }' }));
}

/** cream plate with a red bullseye, on a chrome arm */
function bullseye(i: Ink, w: number, h: number, look = '', pal?: Pal) {
  i.box(0, 0.25, 0.22, 0.5, 0, h * 0.5, CHROME);
  i.box(0, 0, w, 0.2, 0.05, h, look === 'guard' || look === 'sentry' ? '#1d2350' : CREAM);
  const ring = (r: number, c: string, o: number) => { const t: number[][] = []; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, b = (k + 1) / 14 * TAU; t.push([0, -0.11 - o, h * 0.54], [Math.cos(a) * r, -0.11 - o, h * 0.54 + Math.sin(a) * r], [Math.cos(b) * r, -0.11 - o, h * 0.54 + Math.sin(b) * r]); } i.tris(t, c); };
  const R = Math.min(w, h) * 0.4;
  if (look === 'record') { ring(R, INK, 0); ring(R * 0.45, RED, 0.01); ring(R * 0.12, CREAM, 0.02); }
  else if (look === 'mast') { for (let k = 0; k < 4; k++) i.box(0, 0.3, 0.7 - k * 0.15, 0.7 - k * 0.15, h + k * 0.75, h + k * 0.75 + 0.6, k % 2 ? CREAM : RED); i.ball(0, 0.3, h + 3.3, 0.28, { c: '#ff3b2a', e: 1 }, 8); ring(R, RED, 0); ring(R * 0.62, CREAM, 0.01); ring(R * 0.3, RED, 0.02); }
  else if (look === 'guard' || look === 'sentry') { i.ball(0, 0, h + 0.25, 0.42, look === 'guard' ? '#a8643c' : '#c9cfda', 8); i.box(0, -0.34, 0.6, 0.12, h + 0.2, h + 0.38, INK); i.box(0, -0.12, 0.3, 0.06, h * 0.45, h * 0.95, CREAM); i.box(0, -0.16, 0.1, 0.06, h * 0.4, h * 0.92, RED); }
  else if (look === 'crate') { i.box(0, 0.45, w, 0.8, 0, h, '#8a5524', '#a86a2e'); i.box(0, 0, w * 0.96, 0.24, h * 0.42, h * 0.56, '#5a3212'); }
  else if (look === 'dynamite') { for (const u of [-0.32, 0, 0.32]) i.cyl(u, -0.05, 0.17, 0.17, 0.1, h + 0.1, RED, CREAM, 8); i.ball(0, 0, h + 0.4, 0.14, AMBER, 6); }
  else { ring(R, RED, 0); ring(R * 0.66, CREAM, 0.01); ring(R * 0.34, RED, 0.02); }
  void pal;
}

function roof(i: Ink, pts: P[], h: number, look: string, pal: Pal, r: () => number) {
  const [cx, cy] = mid(pts), w = Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0]));
  const front = (z0: number, z1: number, cols: number, on: string[]) => { // lit windows on every wall
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k], b = pts[(k + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.8) continue;
      let nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; if ((a[0] - cx) * nx + (a[1] - cy) * ny < 0) { nx = -nx; ny = -ny; } if (ny > 0.75) continue;
      const n = Math.max(1, Math.round(L * cols)); const rows = Math.max(1, Math.round((z1 - z0) / 0.75));
      for (let q = 0; q < n; q++) for (let v = 0; v < rows; v++) { if (r() < 0.28) continue; const f0 = (q + 0.24) / n, f1 = (q + 0.76) / n, za = z0 + (v + 0.2) * 0.75, zb = za + 0.42, o = 0.02; const A = [a[0] + (b[0] - a[0]) * f0 + nx * o, a[1] + (b[1] - a[1]) * f0 + ny * o], B = [a[0] + (b[0] - a[0]) * f1 + nx * o, a[1] + (b[1] - a[1]) * f1 + ny * o]; const c = { c: on[Math.floor(r() * on.length)], e: 1 }; i.tris([[A[0], A[1], za], [B[0], B[1], za], [B[0], B[1], zb], [A[0], A[1], za], [B[0], B[1], zb], [A[0], A[1], zb]], c); i.tris([[A[0], A[1], za], [B[0], B[1], zb], [B[0], B[1], za], [A[0], A[1], za], [A[0], A[1], zb], [B[0], B[1], zb]], c); }
    }
  };
  switch (look) {
    case 'building': i.prism(pts, 0, h, '#232c6b', '#2f3a86'); i.prism(offsetPoly(pts, -0.25), h, h + 0.18, NAVY); front(0.2, h - 0.2, 1.3, ['#ffc247', '#ffc247', '#ffe9a8', '#ff7a3a']); i.box(cx, cy, w * 0.4, w * 0.4, h, h + 0.7, '#3b478f', '#5663b5'); i.cyl(cx + w * 0.2, cy - 0.5, 0.05, 0.03, h, h + 2, CHROME, CHROME, 5); i.ball(cx + w * 0.2, cy - 0.5, h + 2, 0.14, { c: '#ff3b2a', e: 1 }, 6); break;
    case 'jukebox': i.prism(pts, 0, h * 0.55, '#7a1f2b', '#a12a2f'); i.prism(offsetPoly(pts, -0.5), h * 0.55, h * 0.95, { c: '#ffb52e', e: 0.9 }, '#e0281c'); i.prism(offsetPoly(pts, -0.95), h * 0.95, h * 1.08, NAVY); for (let k = 0; k < 3; k++) { const f = [6.4, 27.8 - k * 2.3]; i.cyl(f[0] - k * 0.05, f[1], 0.85 - k * 0.1, 0.85 - k * 0.1, h * 1.08, h * 1.14, INK, INK, 20); i.cyl(f[0] - k * 0.05, f[1], 0.32, 0.32, h * 1.14, h * 1.17, k % 2 ? '#ffd23f' : RED, k % 2 ? '#ffd23f' : RED, 12); } break;
    case 'vent': i.prism(pts, 0, h, '#313c86', '#46529f'); i.cyl(cx, cy, 0.8, 0.8, h, h + 0.5, CHROME, INK); for (let k = 0; k < 4; k++) i.box(cx, cy, 1.4, 0.16, h + 0.5, h + 0.56, CREAM, CREAM, k * Math.PI / 4); break;
    case 'shuttle': i.prism(pts, 0, 0.5, '#39406b', '#525c94'); i.cyl(cx, cy, 1.05, 0.85, 0.5, h * 0.7, CREAM, CREAM, 12); i.cyl(cx, cy, 0.85, 0.05, h * 0.7, h * 1.15, RED, RED, 12); for (let k = 0; k < 3; k++) i.box(cx + Math.cos(k * TAU / 3 - 0.5) * 1.05, cy + Math.sin(k * TAU / 3 - 0.5) * 1.05, 0.9, 0.15, 0.4, h * 0.4, '#2f8f88', '#2f8f88', k * TAU / 3 - 0.5); i.cyl(cx, cy - 1.02, 0.28, 0.28, h * 0.42, h * 0.42 + 0.4, { c: '#ffc247', e: 1 }); break;
    case 'satpod': i.prism(pts, 0, h, '#c9cfda', '#fbe8c0'); i.box(cx - 1.1, cy + 0.6, 1.4, 0.5, h * 0.6, h * 0.65, '#2b4ba0', '#4a77d8'); i.box(cx + 1.1, cy + 0.6, 1.4, 0.5, h * 0.6, h * 0.65, '#2b4ba0', '#4a77d8'); break;
    case 'cave': i.prism(pts, 0, h * 0.6, '#23444a', '#2f5b60'); i.prism(offsetPoly(pts, -0.35), h * 0.6, h, '#1b3539', '#3a6e70', 0.35); i.box(cx, pts[0][1] - 0.02, 0.3, 0.1, 0.9, 1.4, AMBER); break;
    case 'mesa': i.prism(pts, 0, h * 0.55, '#a33d1c', '#c9582a'); i.prism(offsetPoly(pts, -0.35), h * 0.55, h, '#b84a20', '#ef8a45', 0.25); break;
    case 'saloon': i.prism(pts, 0, h, '#7a4422', '#9a5a2c'); i.box(cx, Math.min(...pts.map(p => p[1])) + 0.06, w * 0.94, 0.2, h * 0.7, h * 1.35, '#e6421c', CREAM); front(0.2, h * 0.7, 1.1, ['#ffc247', '#ffe9a8']); break;
    case 'hulk': i.prism(pts, 0, h * 0.7, '#46506b', '#5f6c8c'); i.prism(offsetPoly(pts, -0.4), h * 0.7, h, '#2c3550', '#46506b', 0.2); front(0.4, h * 0.7, 0.8, ['#5fd6c9', '#222a45', '#222a45']); i.box(cx, cy, 0.25, w * 0.8, h, h + 0.9, '#8b3a24', '#c9582a', 0.6); break;
    case 'machine': i.prism(pts, 0, h, '#2a3458', '#42507f'); i.cyl(cx, cy, 0.7, 0.55, h, h + 0.5, CHROME, { c: '#5fd6c9', e: 1 }); front(0.3, h, 0.9, ['#5fd6c9', '#ff5a2a', '#ffc247']); break;
    case 'slots': i.prism(pts, 0, h, '#a0142c', '#d8232c'); front(0.6, h * 0.8, 0.9, ['#ffd23f', '#fbe8c0', '#5fe0f0']); i.ball(cx, cy, h + 0.25, 0.45, AMBER, 8); break;
    case 'coral': for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; i.ball(cx + Math.cos(a) * w * 0.26, cy + Math.sin(a) * w * 0.3, h * 0.3 + r() * h * 0.4, 0.6 + r() * 0.35, ['#ff6f61', '#ffa23f', '#e0457b'][k % 3], 7, 1, 0.12); } i.prism(pts, 0, h * 0.4, '#b8405a', '#e0685f'); break;
    case 'yacht': i.prism(pts, 0, h * 0.4, CREAM, '#c98a4a'); i.prism(offsetPoly(pts, -0.6), h * 0.4, h * 0.75, CREAM, CREAM, 0.1); i.prism(offsetPoly(pts, -0.62), h * 0.5, h * 0.66, '#17335f'); i.box(cx, cy, w * 0.3, 0.2, h * 0.75, h * 1.1, RED); break;
    case 'bunker': i.prism(pts, 0, h * 0.8, '#3a2230', '#5a2c36'); i.prism(offsetPoly(pts, -0.35), h * 0.8, h, '#241424', '#7a2f36'); front(0.3, h * 0.75, 0.8, ['#ff3b2a', '#ff3b2a', '#ffc247']); break;
    default: i.prism(pts, 0, h, '#2a3478', '#3d49a0');
  }
}

function carModel(i: Ink, look: string, L: number) {
  const c = look === 'police' ? '#f4ead0' : look === 'getaway' ? '#e0281c' : look === 'van' ? '#e0281c' : look === 'subwaycar' ? '#c9cfda' : look === 'convoy' ? '#7a4a22' : look === 'mine' ? '#5b4a38' : look === 'yacht' ? CREAM : '#8a54d8';
  if (look === 'subwaycar' || look === 'freight' || look === 'convoy') { i.box(0, 0, L, 1.05, 0.15, 1.25, c === CREAM ? CREAM : look === 'freight' ? '#8b3a1a' : c, look === 'freight' ? '#c9582a' : '#5b6480'); for (let k = -1; k <= 1; k++) i.box(k * L * 0.28, -0.54, L * 0.18, 0.04, 0.55, 0.95, AMBER); if (look === 'convoy') { i.cyl(0, 0, 0.42, 0.36, 1.25, 1.65, '#5a3212', CHROME); i.box(0.7, -0.1, 1.2, 0.18, 1.4, 1.58, CHROME); } i.box(L * 0.5, 0, 0.1, 0.8, 0.35, 0.65, AMBER); return; }
  if (look === 'sub') { i.ball(0, 0, 0.7, 0.75, '#ffb52e', 10); i.cyl(-0.8, 0, 0.5, 0.5, 0.4, 0.9, '#ffb52e'); i.cyl(0, 0, 0.35, 0.3, 1.2, 1.7, RED, CREAM); i.ball(0.45, -0.45, 0.8, 0.26, { c: '#5fe0f0', e: 1 }, 7); i.box(-1.2, 0, 0.15, 1, 0.3, 1.1, CHROME); return; }
  if (look === 'yacht') { i.prism([[-L / 2, -0.5], [L / 2 - 0.6, -0.5], [L / 2 + 0.2, 0], [L / 2 - 0.6, 0.5], [-L / 2, 0.5]], 0.1, 0.75, CREAM, '#c98a4a'); i.box(-0.2, 0, L * 0.45, 0.65, 0.75, 1.2, CREAM, RED); i.box(-0.2, -0.33, L * 0.42, 0.04, 0.85, 1.08, '#17335f'); return; }
  if (look === 'drone') { i.cyl(0, 0, 0.6, 0.42, 0.45, 0.8, CHROME, NAVY, 10); i.ball(0, 0, 0.85, 0.3, { c: '#ff3b2a', e: 1 }, 8); for (const s of [-1, 1]) { i.box(s * 0.75, 0, 0.7, 0.12, 0.6, 0.72, NAVY); i.cyl(s * 1.05, 0, 0.36, 0.36, 0.72, 0.78, CHROME, CREAM, 8); } return; }
  // wedge car
  i.prism([[-L / 2, -0.5], [L / 2 - 0.25, -0.5], [L / 2, -0.25], [L / 2, 0.25], [L / 2 - 0.25, 0.5], [-L / 2, 0.5]], 0.12, look === 'van' ? 0.95 : 0.55, c, c, 0.06);
  if (look === 'van') { i.box(L * 0.32, 0, L * 0.2, 0.86, 0.95, 1.05, '#17335f'); i.box(-0.2, -0.53, 0.9, 0.03, 0.45, 0.75, CREAM); i.cyl(-0.4, 0, 0.35, 0.05, 0.95, 1.5, CHROME); } else { i.box(-0.12, 0, L * 0.45, 0.8, 0.55, 0.88, '#17335f', c, 0, 0.16); }
  i.box(-L / 2 + 0.02, 0, 0.08, 0.85, 0.3, 0.45, { c: '#ff3b2a', e: 1 }); for (const s of [-1, 1]) i.box(L / 2 - 0.05, s * 0.32, 0.1, 0.2, 0.28, 0.42, { c: '#fff3c8', e: 1 });
  if (look === 'police') { i.box(0, -0.18, 0.3, 0.32, 0.88, 1.08, { c: '#ff3b2a', e: 1 }); i.box(0, 0.18, 0.3, 0.32, 0.88, 1.08, { c: '#39a8ff', e: 1 }); i.box(0, -0.51, L * 0.5, 0.03, 0.25, 0.45, NAVY); }
}

function shipModel(i: Ink, look: string) {
  const hull = look === 'pirate' ? '#b3231c' : look === 'cruiser' ? '#59637f' : look === 'racer' ? '#2f8f88' : look === 'hearse' ? '#2c2f45' : '#6a4a8a';
  i.prism([[-1.9, 0.1], [-1.5, 1.2], [1.5, 1.2], [1.9, 0.1], [1.1, -0.7], [-1.1, -0.7]], 0.3, 1.0, hull, hull, 0.12); i.prism([[-1.2, 0.2], [-1, 1], [1, 1], [1.2, 0.2], [0.6, -0.4], [-0.6, -0.4]], 1.0, 1.35, NAVY, hull, 0.1);
  for (let k = -1; k <= 1; k++) i.box(k * 0.6, -0.42, 0.34, 0.05, 1.08, 1.28, AMBER);
  if (look === 'pirate') { i.cyl(0, 0.6, 0.07, 0.05, 1.3, 3.0, '#5a3212', '#5a3212', 6); i.box(0, 0.6, 1.7, 0.08, 1.7, 2.8, RED, RED); i.ball(0, 0.52, 2.35, 0.27, CREAM, 7); for (const s of [-0.12, 0.12]) i.ball(s, 0.27, 2.38, 0.07, INK, 5); i.box(0, 0.54, 0.75, 0.06, 1.88, 1.98, CREAM, CREAM, 0); }
  if (look === 'cruiser') { i.box(0, 0.4, 1.5, 0.9, 1.35, 1.9, '#3a4158', '#59637f'); i.box(0, 0.4, 0.3, 0.3, 1.9, 2.8, CHROME); i.ball(0, 0.4, 2.85, 0.2, { c: '#ff3b2a', e: 1 }, 6); }
  if (look === 'racer') { i.prism([[-0.3, -1.6], [0.3, -1.6], [0.7, 1], [-0.7, 1]], 0.9, 1.6, '#3fb8ad', CREAM, 0.15); for (const s of [-1, 1]) i.box(s * 1.8, 0.9, 0.2, 1.2, 0.5, 2, '#3fb8ad'); }
  if (look === 'hearse') { i.box(0, 0.3, 1.2, 1.4, 1.35, 2.0, '#1a1c2c', '#59637f'); i.box(0, -0.42, 0.3, 0.05, 1.45, 1.95, CREAM); i.box(0, -0.42, 0.7, 0.05, 1.65, 1.78, CREAM); }
}

function partModel(i: Ink, p: Part, fallback = '') {
  const mx = ((p.bx ?? p.ax) + p.ax) / 2, my = ((p.by ?? p.ay) + p.ay) / 2, L = Math.hypot((p.bx ?? p.ax) - p.ax, (p.by ?? p.ay) - p.ay), a = Math.atan2((p.by ?? p.ay) - p.ay, (p.bx ?? p.ax) - p.ax);
  i.push(mx, my, 0, a);
  switch (p.look ?? fallback) {
    case 'shield': case 'armor': i.box(0, 0, L + p.r * 2, p.r * 2.4, 0.1, 1.5, p.look === 'armor' ? CHROME : { c: '#5fd6c9', e: 0.9 }, CREAM); break;
    case 'engine': i.cyl(0, 0, p.r, p.r * 0.86, 0.15, 1.2, CHROME, { c: '#ff8a1f', e: 1 }, 12); i.cyl(0, 0, p.r * 0.55, p.r * 0.5, 1.2, 1.32, { c: '#fff3c8', e: 1 }); break;
    case 'asteroid': rock(i, p.r); break;
    case 'hull': break;
    case 'billboard': i.box(0, 0, L + 0.3, 0.3, 0.8, 2.5, { c: '#ff5a2a', e: 0.8 }, NAVY); i.box(0, -0.17, L * 0.9, 0.04, 1.1, 2.2, CREAM); i.box(0, 0.17, L * 0.9, 0.04, 1.1, 2.2, CREAM); i.box(0, 0, 0.3, 0.3, 0, 0.8, CHROME); break;
    case 'radar': case 'satellite': i.cyl(0, 0, 0.18, 0.18, 0, 0.8, CHROME); i.box(0, 0, L + 0.4, 0.34, 0.3, 1.5, CREAM, RED); i.ball(0, -0.25, 0.95, 0.2, { c: '#ff3b2a', e: 1 }, 6); break;
    case 'barrier': i.box(0, 0, L + p.r * 2, p.r * 2.4, 0.05, 1.5, { c: '#ff3b2a', e: 0.7 }, '#ffb52e'); i.box(0, 0, L + p.r * 2 + 0.05, p.r * 2.6, 0.05, 0.4, '#3a2230'); break;
    case 'blade': i.box(0, 0, L + p.r * 2, p.r * 2, 0.3, 0.9, CHROME); break;
    default: carModel(i, p.look ?? (fallback || 'car'), L + p.r * 2);
  }
  i.pop();
}
function rock(i: Ink, r: number) { i.ball(0, 0, r * 0.62, r, '#9c8b86', 9, 0.85, 0.09); i.cyl(0, 0, r * 0.5, r * 0.4, r * 1.35, r * 1.5, '#6d5f66', '#51465a', 8); i.cyl(-r * 0.5, -r * 0.5, r * 0.26, r * 0.2, r * 1.02, r * 1.16, '#6d5f66', '#51465a', 7); }

function bumperModel(i: Ink, look: string, r: number, pal: Pal) {
  const skirt = () => { i.cyl(0, 0, r * 1.08, r * 1.0, 0, 0.22, CHROME, CHROME, 20); i.cyl(0, 0, r * 0.72, r * 0.72, 0.22, 0.95, AMBER, AMBER, 16); };
  switch (look) {
    case 'asteroid': rock(i, r); break;
    case 'drum': skirt(); i.cyl(0, 0, r * 0.98, r * 0.98, 0.9, 1.35, RED, CREAM, 20); i.cyl(0, 0, r * 0.99, r * 1.0, 1.3, 1.42, GOLD, CREAM, 20); i.cyl(0, 0, r * 0.3, r * 0.3, 1.42, 1.45, RED, RED, 12); i.cyl(r * 0.7, r * 0.5, 0.65, 0.5, 1.95, 2.02, GOLD, GOLD, 14); break;
    case 'hydrant': skirt(); i.cyl(0, 0, r * 0.62, r * 0.55, 0.9, 1.7, RED); i.ball(0, 0, 1.75, r * 0.5, RED, 8, 0.7); i.box(0, 0, r * 1.7, 0.35, 1.2, 1.5, CREAM); break;
    case 'tank': skirt(); i.cyl(0, 0, r * 0.95, r * 0.95, 0.95, 1.9, '#9a5a2c', '#b8763c', 14); i.cyl(0, 0, r * 1.02, 0.05, 1.9, 2.5, RED, RED, 14); break;
    case 'barrel': skirt(); i.cyl(0, 0, r * 0.95, r * 0.8, 0.9, 1.3, '#ff8a1f', CREAM, 18); i.cyl(0, 0, r * 0.8, r * 0.66, 1.3, 1.6, CREAM, '#ff8a1f', 18); break;
    case 'pod': case 'cryopod': case 'canister': i.cyl(0, 0, r, r, 0, 0.3, CHROME); i.cyl(0, 0, r * 0.85, r * 0.85, 0.3, 1.7, { c: look === 'pod' ? '#ff8a1f' : look === 'cryopod' ? '#5fd6c9' : '#9be564', e: 0.85 }, CHROME, 16); i.cyl(0, 0, r, r, 1.6, 1.85, CHROME, RED, 16); break;
    case 'lantern': skirt(); i.ball(0, 0, 1.35, r * 0.85, { c: '#ffb52e', e: 1 }, 10, 0.8); i.cyl(0, 0, 0.35, 0.35, 2.0, 2.2, INK); break;
    case 'deckhand': i.cyl(0, 0, r, r * 0.9, 0, 0.4, CHROME); i.cyl(0, 0, r * 0.7, r * 0.55, 0.4, 1.25, '#1d2350', '#1d2350', 12); i.ball(0, 0, 1.6, r * 0.55, '#a8643c', 9); i.cyl(0, 0, r * 0.62, r * 0.5, 1.75, 2.0, RED, RED, 12); i.box(0, -r * 0.5, 0.6, 0.1, 1.5, 1.68, INK); break;
    case 'chip': i.cyl(0, 0, r, r, 0, 0.35, '#0f4f4a', CREAM, 20); i.cyl(0, 0, r, r, 0.4, 0.75, RED, CREAM, 20); i.cyl(0, 0, r, r, 0.8, 1.15, '#17335f', CREAM, 20); i.cyl(0, 0, r * 0.6, r * 0.6, 1.15, 1.2, RED, '#ffd23f', 20); break;
    case 'buoy': i.cyl(0, 0, r, r * 0.85, 0, 0.6, RED, CREAM, 14); i.cyl(0, 0, r * 0.7, 0.2, 0.6, 1.9, CREAM, RED, 10); i.ball(0, 0, 2.0, 0.28, AMBER, 7); break;
    case 'cactus': skirt(); i.cyl(0, 0, 0.42, 0.38, 0.9, 2.3, '#3f8f4a', '#3f8f4a', 9); i.ball(0, 0, 2.3, 0.38, '#3f8f4a', 7); for (const s of [-1, 1]) { i.box(s * 0.55, 0, 0.6, 0.28, 1.4, 1.65, '#3f8f4a'); i.cyl(s * 0.8, 0, 0.18, 0.16, 1.5, 2.1, '#3f8f4a', '#5fb868', 7); } break;
    case 'core': i.cyl(0, 0, r, r * 0.9, 0, 0.5, '#3a2230', CHROME, 16); i.ball(0, 0, 1.2, r * 0.8, { c: '#ff3b2a', e: 1 }, 10); i.cyl(0, 0, r * 0.95, r * 0.95, 1.05, 1.3, CHROME, CHROME, 16); break;
    case 'turret': i.cyl(0, 0, r, r * 0.9, 0, 0.6, '#3a2230', CHROME, 12); i.ball(0, 0, 0.9, r * 0.7, '#59637f', 9); i.box(0, -r * 0.9, 0.24, r * 1.2, 0.95, 1.2, CHROME); i.ball(0, -r * 0.35, 1.35, 0.18, { c: '#ff3b2a', e: 1 }, 6); break;
    default: // the red and silver saucer from the key art
      i.cyl(0, 0, r * 0.7, r * 0.62, 0, 0.9, '#2a2430', AMBER, 16); i.cyl(0, 0, r * 0.6, r * 1.1, 0.6, 0.95, CHROME, CHROME, 20); i.cyl(0, 0, r * 1.1, r * 0.55, 0.95, 1.4, RED, CHROME, 20); i.ball(0, 0, 1.4, r * 0.34, CHROME, 8, 0.7);
  }
  void pal;
}

const RAMP_NEON = ['#ff8a2a', '#3fd8f0', '#ff4f8a'];
/** A solid mouth you can aim at, then two glass neon rails. Each ramp keeps one colour so crossing ramps stay readable. */
function rampModel(i: Ink, d: Device, pal: Pal): void {
  const r = d.rails[0], look = d.spec.look ?? 'wire', hw = 0.6, x0 = railAt(r, 0).x;
  const c: string = look === 'pipe' ? (x0 < 0 ? '#5fe0c9' : '#6aa2ff') : look === 'track' || look === 'gangway' ? '#ffb52e' : x0 < 0 ? RAMP_NEON[0] : RAMP_NEON[1], rail: Paint = { c, e: 0.92 };
  const n = Math.ceil(r.L / 0.62), L: number[][] = [], R: number[][] = [];
  const lerpW = (s: number) => (s < 2.2 ? r.hw + 0.05 + (hw - r.hw - 0.05) * Math.max(0, (s - 0.8) / 1.4) : hw);
  let lastPillar = 0;
  for (let k = 0; k < n; k++) {
    const s0 = (k / n) * r.L, s1 = ((k + 1) / n) * r.L, a = railAt(r, s0), b = railAt(r, s1), wa = lerpW(s0), wb = lerpW(s1);
    const m = Math.hypot(a.tx, a.ty) || 1, q = Math.hypot(b.tx, b.ty) || 1, na = [-a.ty / m, a.tx / m], nb = [-b.ty / q, b.tx / q];
    const P = (o: typeof a, nn: number[], w: number, z: number) => [o.x + nn[0] * w, o.y + nn[1] * w, o.z + z];
    if (!k) { L.push(P(a, na, wa, 0.42)); R.push(P(a, na, -wa, 0.42)); }
    const o = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 - 1], strip = (w0: number, w1: number, z: number, col: string | Paint) => i.tris([P(a, na, wa * w0, z), P(a, na, wa * w1, z), P(b, nb, wb * w1, z), P(a, na, wa * w0, z), P(b, nb, wb * w1, z), P(b, nb, wb * w0, z)], col, o);
    if (s0 < 4.6) { strip(1, -1, 0.05, '#141a48'); if (s0 > 0.3 && k % 2) strip(0.34, -0.34, 0.09, { c, e: 0.55 }); for (const [w, u] of [[wa, wb], [-wa, -wb]]) { const g = Math.sign(w) * 0.12; i.tris([P(a, na, w + g, 0), P(b, nb, u + g, 0), P(b, nb, u + g, 0.42), P(a, na, w + g, 0), P(b, nb, u + g, 0.42), P(a, na, w + g, 0.42), P(a, na, w + g, 0), P(b, nb, u + g, 0.42), P(b, nb, u + g, 0), P(a, na, w + g, 0), P(a, na, w + g, 0.42), P(b, nb, u + g, 0.42)], '#2a3478', o); } }
    i.tube([L[L.length - 1], P(b, nb, wb, 0.42)], 0.075, rail, 5); i.tube([R[R.length - 1], P(b, nb, -wb, 0.42)], 0.075, rail, 5);
    L.push(P(b, nb, wb, 0.42)); R.push(P(b, nb, -wb, 0.42));
    if (k % 5 === 1 && s0 >= 4.6) { const A = P(a, na, wa, 0.36), B = P(a, na, -wa, 0.36); i.tube([A, [a.x, a.y, a.z + 0.02], B], 0.05, CHROME, 4); }
    if (a.z > 1.3 && s0 - lastPillar > 8) { lastPillar = s0; const A = P(a, na, wa + 0.1, 0), px = Math.max(-9.3, Math.min(9.3, A[0])); i.cyl(px, A[1], 0.09, 0.09, 0, A[2] + 0.3, CHROME, CHROME, 6); }
  }
  void pal;
}

export function buildView(d: Device, pal: Pal, tex: (n: string) => THREE.Texture | null): View {
  const s = d.spec, group = new THREE.Group(), i = new Ink(), r = seeded(s.id + s.t), look = s.look ?? '', zOff = s.layer ? DECK_Z : 0;
  const meshes: InkMesh[] = []; const add = (k: Ink, line: boolean | number = true, parent: THREE.Object3D = group) => { const m = inkMesh(k, line); meshes.push(m); parent.add(m.group); return m; };
  let extra: ((dt: number, t: number) => void) | null = null, center: P = [0, 25], h = 2, sprites: THREE.Object3D[] = [];
  const billboard = (name: string, x: number, y: number, w: number, hh: number, z = 0) => { const t = tex(name); if (!t) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: t })); m.position.copy(V(x, y, z + hh / 2)); m.rotation.x = -0.28; group.add(m); sprites.push(m); };

  const cuts: Cutout[] = [], ticks: (() => void)[] = [];
  /** the first painting that has arrived; later names are approved stand-ins, so nothing on a table has to fall back to a plain model */
  const pick = (...n: string[]) => n.find(k => (tex(k)?.image as HTMLImageElement | undefined)?.naturalWidth);
  /** height over width of a trimmed panel */
  const asp = (n: string) => { const im = tex(n)!.image as HTMLImageElement; return im.naturalHeight / im.naturalWidth; };
  /** a painted sign standing on the table and turning with its device; readable from both sides */
  const upright = (name: string, w: number, z0: number, z1: number, uv: [number, number, number, number] = [0, 0, 1, 1], gain = 1.15, lean = 0) => {
    const g = new THREE.Group(), t = tex(name)!; for (const back of [0, 1]) { const m = artPanel(t, [[-w / 2, 0], [w / 2, 0], [w / 2, z1 - z0], [-w / 2, z1 - z0]], 0, uv, gain); (m.material as THREE.ShaderMaterial).side = THREE.FrontSide; m.rotation.x = Math.PI / 2; const h = new THREE.Group(); h.add(m); h.position.y = z0; h.rotation.y = back ? Math.PI : 0; m.position.z = 0.12; if (!back) h.rotation.x = -lean; g.add(h); sprites.push(m); } return g;
  };
  /** paintings for the separate working parts of ships and turning obstacles, placed in the part's own frame */
  const partArt = (q: Part): THREE.Object3D | null => {
    const k = q.look ?? look, bx = q.bx ?? q.ax, by = q.by ?? q.ay, L = Math.hypot(bx - q.ax, by - q.ay) + q.r * 2, put = (o: THREE.Object3D) => { const h = new THREE.Group(); h.add(o); h.position.copy(V((q.ax + bx) / 2, (q.ay + by) / 2)); h.rotation.y = Math.atan2(by - q.ay, bx - q.ax); return h; };
    if ((k === 'shield' || k === 'armor') && pick('m-shieldplate')) return put(upright('m-shieldplate', L + 0.9, 0.2, 0.2 + (L + 0.9) * asp('m-shieldplate') * 1.35, [0, 0, 1, 1], 1.45, 0.6));
    if (k === 'barrier' && pick('m-barrier')) return put(upright('m-barrier', L + 0.12, 0, 1.6, [0.22, 0, 0.78, 1], 1.7));
    if (k === 'radar' && pick('m-radar')) { const w = (L + 0.7) * asp('m-radar'), c = cutout(tex('m-radar')!, w, 1.4), g = put(c.mesh); cuts.push(c); ticks.push(() => { const k = Math.cos(d.ang); c.u.uS.value.set(w / asp('m-radar') * (Math.abs(k) < 0.22 ? 0.22 : k), w); }); return g; }
    if (k === 'billboard') { if (pick('m-billboard')) return put(upright('m-billboard', L + 1.1, 0.6, 0.6 + (L + 1.1) * 0.354)); }
    if (k === 'satellite' && pick('m-satellite')) { const w = L + 1.3, h = w * asp('m-satellite'); const m = artPanel(tex('m-satellite')!, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 1.0, [0, 0, 1, 1], 1.1); sprites.push(m); return put(m); }
    if (k === 'engine' && pick('m-engine')) { const c = cutout(tex('m-engine')!, q.r * 2.5, 2.6); cuts.push(c); c.mesh.position.copy(V(0, -0.45, 0.2)); return put(c.mesh); }
    return null;
  };
  const stand = (name: string, w: number, x: number, y: number, z = 0, lift = 0.6) => { const t = tex(name); if (!(t?.image as HTMLImageElement | undefined)?.naturalWidth) return null; const c = cutout(t!, w, lift); c.mesh.position.copy(V(x, y, z)); group.add(c.mesh); cuts.push(c); return c; };

  switch (s.t) {
    case 'wall': {
      h = look === 'stage' && tex('m-stage') ? 0.95 : s.h ?? 1.25; center = mid(s.pts); const pts = s.loop ? [...s.pts, s.pts[0]] : s.pts, rad = Math.max(0.13, s.r ?? 0.12);
      const wood = look === 'deck' && s.mat === 'wood' ? tex('pf-boarding') : null;
      if (wood && (wood.image as HTMLImageElement).naturalWidth) { i.prism(s.pts, -0.35, -0.02, '#3b2414'); const m = artPanel(wood, s.pts, 0.03, [0.3, 0.02, 0.94, 0.9], 1.75); group.add(m); sprites.push(m); }
      else if (look === 'deck' && s.mat === 'metal' && pick('pf-gates')) { i.prism(s.pts, -0.35, -0.02, '#1a1e3c'); const m = artPanel(tex('pf-gates')!, s.pts, 0.03, [0.26, 0.3, 0.74, 0.92], 1.5); group.add(m); sprites.push(m); }
      else if (look === 'deck') { const metal = s.mat === 'metal', x0 = Math.min(...s.pts.map(p => p[0])), x1 = Math.max(...s.pts.map(p => p[0])), y0 = Math.min(...s.pts.map(p => p[1])); i.prism(s.pts, -0.35, 0.02, metal ? '#1a1e3c' : '#3b2414', metal ? '#2c3260' : '#6e4322'); for (let k = 0; k < (metal ? 6 : 13); k++) i.box((x0 + x1) / 2, y0 + 3 + k * (metal ? 2 : 1.3), (x1 - x0) * 0.8, 0.06, 0.02, 0.05, metal ? '#4a5290' : '#3b2414'); }
      const top = s.mat === 'rubber' ? CREAM : s.mat === 'wood' ? '#e6421c' : CHROME, side: string | Paint = s.mat === 'wood' ? '#7a1f1b' : s.mat === 'wire' ? GOLD : '#2a3270';
      if (s.mat === 'wire' || look === 'ring') { for (const z of [0.35, 1.0]) i.tube(pts.map(p => [p[0], p[1], z]), 0.13, look === 'ring' ? GOLD : CHROME, 6); pts.forEach((p, k) => { if (k % 2 === 0) { i.box(p[0], p[1], 0.35, 0.35, 0, 1.25, CHROME); i.box(p[0], p[1] - 0.2, 0.2, 0.1, 0.5, 0.8, AMBER); } }); }
      else for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; i.box(x, y, L + rad, rad * 2, 0, h - 0.18, side, side, an); i.box(x, y, L + rad * 1.4, rad * 2.6, h - 0.18, h, top, top, an); }
      if (s.id.startsWith('orbitWall')) for (let k = 0; k < pts.length; k += 2) i.cyl(pts[k][0], pts[k][1], 0.16, 0.16, h, h + 0.25, AMBER, AMBER, 7);
      if (look === 'stage') { i.prism([[-1.95, 28], [-1.95, 30.8], [0.05, 32.6], [2.05, 30.8], [2.05, 28]], 0, 0.02, '#1a0c1c', '#3a1428'); if (!stand('m-stage', 6.0, 0.05, 30.15, 0.1, 3)) billboard('stage', 0.05, 31.9, 4.6, 3.5, 0.6); }
      if (look === 'den' && !tex('pf-tunnel')) billboardSign(i, 0, 38.2, 2.6, 1.3, 2.3, '#9be564');
      if (look === 'toll' && !tex('pf-freeway')) billboardSign(i, 0, 36.9, 3.2, 1.3, 2.2, '#ffd23f');
      break;
    }
    case 'block': h = s.h ?? 2; center = mid(s.pts); if (s.id.startsWith('sling')) sling(i, s.pts); else if (look === 'jukebox' && stand('m-jukebox', 6.2, 6.05, 24.6, 0.4, 1.4)) { i.prism(s.pts, 0, 1.0, '#5a1420', '#1a1440'); i.prism(offsetPoly(s.pts, -0.35), 1.0, 1.06, GOLD, '#241a58'); }
      else if ((['slots', 'yacht', 'hulk', 'saloon', 'mesa'].includes(look)) && tex(look === 'hulk' ? 'm-wreck' : 'm-' + look)) {
        const xs = s.pts.map(p => p[0]), y0 = Math.min(...s.pts.map(p => p[1])), cx = (Math.max(...xs) + Math.min(...xs)) / 2, [n, w, dy, flip] = look === 'slots' ? ['m-slots', 5.1, 2.6, true] as const : look === 'yacht' ? ['m-yacht', 4.7, 1.9, false] as const : look === 'saloon' ? ['m-saloon', 4.7, 0.9, false] as const : look === 'mesa' ? ['m-mesa', (Math.max(...xs) - Math.min(...xs)) * 2.05, 0.15, cx < 0] as const : ['m-wreck', 4.9, 0.9, cx > 0] as const, c = stand(n, w, look === 'slots' ? -5.7 : cx, y0 + dy, 0.4, 1.8);
        if (c && flip) c.u.uS.value.x *= -1; i.prism(s.pts, 0, 0.8, look === 'mesa' ? '#7a2f14' : '#1c2460', '#141a48'); i.prism(offsetPoly(s.pts, -0.3), 0.8, 0.86, look === 'hulk' ? '#5fd6c9' : look === 'mesa' ? '#c9582a' : GOLD, look === 'slots' ? '#3a0f1c' : look === 'mesa' ? '#4a1c10' : '#1a2058');
      } else if (look === 'coral' && tex('pf-reef')) { i.prism(s.pts, 0, 0.9, '#16343c', '#1f4a52'); i.prism(offsetPoly(s.pts, -0.3), 0.9, 1.0, '#ff6f61', '#2a5f66'); const [x, y] = mid(s.pts); if (pick('m-coral')) { const c = stand('m-coral', 3.3, x + Math.sign(x) * 0.1, y + 0.1, 0.4, 0.4); if (c && x > 0) c.u.uS.value.x *= -1; } }
      else if (look === 'cave' && pick('m-rock', 'm-asteroid')) {
        const n = pick('m-rock', 'm-asteroid')!, xs = s.pts.map(p => p[0]), ys = s.pts.map(p => p[1]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, y0 = Math.min(...ys), H = Math.max(...ys) - y0, side = Math.sign(cx);
        i.prism(s.pts, 0, 0.7, '#1a2c34', '#16252c'); i.prism(offsetPoly(s.pts, -0.3), 0.7, 0.76, '#c9582a', '#1b2f36');
        for (let k = 2; k >= 0; k--) { const c = stand(n, 3.5 - k * 0.3, cx + side * (k === 1 ? 0.25 : 0), y0 + 0.2 + k * H * 0.3, 0.4, 1.4 - k * 0.1); if (c) { c.u.uS.value.x *= k % 2 ? -side : side; if (n === 'm-asteroid') { c.u.uR.value = k * 2.1 + side; c.u.uDim.value = 0.35; } } }
      } else if (look === 'machine' && pick('m-cryomachine', 'm-cryopod')) {
        const n = pick('m-cryomachine', 'm-cryopod')!, tall = n === 'm-cryomachine'; stand(n, tall ? 4.6 : 4.1, 4.75, tall ? 26.3 : 26.7, 0.5, 1.6); i.prism(s.pts, 0, 0.8, '#1c2460', '#141a48'); i.prism(offsetPoly(s.pts, -0.3), 0.8, 0.86, '#5fd6c9', '#1a2058');
      } else if (look === 'satpod' && pick('m-beacon', 'm-drone')) { const [x, y] = mid(s.pts), n = pick('m-beacon', 'm-drone')!; stand(n, n === 'm-beacon' ? 2.7 : 3.0, x, y - 0.2, 0.7, 1.2); i.prism(s.pts, 0, 0.7, '#39406b', '#1b2258'); }
      else if (look === 'building' || look === 'shuttle') {
        const xs = s.pts.map(p => p[0]), y0 = Math.min(...s.pts.map(p => p[1])), wd = Math.max(...xs) - Math.min(...xs), cx = (Math.max(...xs) + Math.min(...xs)) / 2, b = look === 'building', w = b ? wd * 2.42 : 5.3, c = stand('m-' + look, w, cx, b ? y0 + 0.1 : y0 + 1.1, 0.3, 1.6);
        if (c) { if (r() > 0.5 || (!b && cx > 0)) c.u.uS.value.x *= -1; i.prism(s.pts, 0, 0.8, '#1c2460', '#141a48'); i.prism(offsetPoly(s.pts, -0.3), 0.8, 0.86, b ? '#c23a1c' : '#d8a02a', '#1a2058'); } else roof(i, s.pts, h, look, pal, r);
      } else if (look === 'vent' && tex('m-vent')) {
        const xs = s.pts.map(p => p[0]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, y0 = Math.min(...s.pts.map(p => p[1])), c = stand('m-vent', 4.3, cx, y0 + 0.7, 0.4, 1.6); if (c && cx > 0) c.u.uS.value.x *= -1; i.prism(s.pts, 0, 0.8, '#1c2460', '#141a48'); i.prism(offsetPoly(s.pts, -0.3), 0.8, 0.86, '#c23a1c', '#1a2058');
      } else roof(i, s.pts, h, look, pal, r); break;
    case 'post': center = [s.x, s.y]; i.cyl(s.x, s.y, 0.14, 0.12, 0, 1.3, CHROME); i.cyl(s.x, s.y, s.r ?? 0.25, s.r ?? 0.25, 0.35, 0.8, CREAM, RED, 12); break;
    case 'bumper': {
      center = [s.x, s.y]; const rr = s.r ?? 1.15;
      if (look === 'lantern' && pick('m-lantern')) { const w = rr * 2.5, c = stand('m-lantern', w, s.x, s.y - rr * 1.12, 0, 1.6); if (c) { i.cyl(s.x, s.y, rr * 1.04, rr * 0.98, 0, 0.16, CHROME, INK, 22); extra = () => { const k = d.flash; c.u.uS.value.set(w * (1 + k * 0.16), w * (1 - k * 0.1)); }; break; } }
      const cap = look === 'drum' || look === 'hydrant' || look === 'lantern' || (look === 'barrel' && s.id === 'toll') ? 'neon' : look === 'chip' || look === 'buoy' ? 'blue' : look === 'canister' ? (pal.accent === '#ff3b2a' ? 'sun' : 'yard') : look === 'barrel' ? 'dust' : look === 'pod' ? (pal.accent === '#5fd6c9' ? 'yard' : 'neon') : '';
      if (look === 'tank') { const w = rr * 3.5, c = stand('m-watertank', w, s.x, s.y - rr * 1.05, 0, 1.6); if (c) { i.cyl(s.x, s.y, rr * 1.04, rr * 0.98, 0, 0.16, CHROME, INK, 22); extra = () => { const k = d.flash; c.u.uS.value.set(w * (1 + k * 0.12), w * (1 - k * 0.1)); }; break; } }
      const TALL: Record<string, [string, number, number]> = { cactus: ['m-cactus', 4.1, 1.0], turret: ['m-turret', 3.0, 1.1], core: ['m-reactor', 3.1, 1.15], deckhand: ['m-deckhand', 3.5, 1.0], cryopod: ['m-cryopod', 3.5, 1.05] };
      if (TALL[look]) { const [n, k0, dy] = TALL[look], w = rr * k0, c = stand(n, w, s.x, s.y - rr * dy, 0, 1.6), f = s.x > 0 && look !== 'core' ? -1 : 1; if (c) { i.cyl(s.x, s.y, rr * 1.04, rr * 0.98, 0, 0.16, CHROME, INK, 22); extra = () => { const k = d.flash; c.u.uS.value.set(w * f * (1 + k * 0.12), w * (1 - k * 0.1)); }; break; } }
      if (cap) { const w = rr * (cap === 'dust' ? 2.75 : 2.32), c = stand('m-bumper-' + cap, w, s.x, s.y - rr * 1.12, 0, 1.6); if (c) { i.cyl(s.x, s.y, rr * 1.04, rr * 0.98, 0, 0.16, CHROME, INK, 22); extra = () => { const k = d.flash; c.u.uS.value.set(w * (1 + k * 0.16), w * (1 - k * 0.1)); }; break; } }
      if (look === 'asteroid') { const w = rr * 2.7, c = stand('m-asteroid', w, s.x, s.y - rr * 0.95, 0, 1.6), dir = s.x > 0 ? 1 : -1; if (c) { c.u.uR.value = r() * 6; extra = dt => { c.u.uR.value += dt * (0.16 + d.flash * 5) * dir; const k = d.flash; c.u.uS.value.setScalar(w * (1 + k * 0.12)); }; break; } }
      bumperModel(i, look, rr, pal); const m = add(i); m.group.position.copy(V(s.x, s.y)); extra = () => { const k = 1 + d.flash * 0.13; m.group.scale.set(k, 1 - d.flash * 0.12, k); if (look === 'asteroid' || look === 'core') m.group.rotation.y += 0.004; }; break;
    }
    case 'target': { center = [s.x, s.y]; const w = s.w ?? 1.5, own = look === 'cannon' || look === 'console' ? pick('m-' + look) : undefined, face = own ? undefined : look === 'record' ? undefined : pick('m-target');
      if (own) { i.box(0, 0.1, w, 0.5, 0, 0.3, '#1b2258', GOLD); } else if (face) { if (look === 'mast') bullseye(i, w, 1.35, look, pal); else i.box(0, 0.12, w * 0.96, 0.5, 0, 0.26, '#1b2258', GOLD); } else bullseye(i, w, 1.35, look, pal);
      const m = add(i); if (own) { const c = stand(own, w * (look === 'cannon' ? 1.5 : 1.3), 0, -0.1, 0, look === 'cannon' ? 3 : 1); if (c) { group.remove(c.mesh); m.group.add(c.mesh); } } else if (face) { const u = look === 'mast' ? upright(face, w * 1.02, 0.02, 1.42, [0, 0, 1, 1], 1.6) : upright(face, w * 1.12, 0.2, 0.2 + w * 1.12, [0, 0, 1, 1], 1.6, 0.4); u.position.z = 0.16; m.group.add(u); }; m.group.position.copy(V(s.x, s.y)); m.group.rotation.y = (s.ang * Math.PI) / 180 + Math.PI / 2; const base = m.group.position.clone(), a = (s.ang * Math.PI) / 180; extra = () => { m.group.position.set(base.x - Math.cos(a) * d.flash * 0.22, base.y, base.z + Math.sin(a) * d.flash * 0.22); }; break; }
    case 'drops': {
      center = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; const an = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]), w = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / s.n; const ps: { m: InkMesh; y: number }[] = [];
      for (let k = 0; k < s.n; k++) { const q = new Ink(), own = ({ crate: 'm-crate', dynamite: pick('m-dynamite') ?? 'm-crate', barricade: 'm-barricade', blastdoor: 'm-blastdoor' } as Record<string, string>)[look] ?? (s.id === 'hulls' ? 'm-hullplate' : ''), g = look === 'guard' ? stand('m-guard', 2.75, 0, 0, 0, 1.0) : look === 'sentry' ? stand('m-sentry', 2.15, 0, 0, 0, 1.0) : own && pick(own) ? stand(own, w * (look === 'barricade' ? 1.3 : look === 'crate' || look === 'dynamite' ? 0.92 : 1.12), 0, -0.1, 0, 1.0) : null, plate = g ? undefined : pick('m-target'); if (g) { q.box(0, 0, w * 0.88, 0.3, 0, 0.34, '#1b2258', GOLD); } else if (plate) q.box(0, 0.1, w * 0.88, 0.45, 0, 0.26, '#1b2258', GOLD); else bullseye(q, w * 0.88, 1.35, look, pal); const m = add(q), f = (k + 0.5) / s.n; if (plate) { const u = upright(plate, w * 0.96, 0.2, 0.2 + w * 0.96, [0, 0, 1, 1], 1.6, 0.4); u.position.z = 0.16; m.group.add(u); }; if (g) { group.remove(g.mesh); m.group.add(g.mesh); if (k % 2 && look !== 'blastdoor') g.u.uS.value.x *= -1; } m.group.position.copy(V(s.a[0] + (s.b[0] - s.a[0]) * f, s.a[1] + (s.b[1] - s.a[1]) * f)); m.group.rotation.y = an; ps.push({ m, y: 0 }); }
      extra = dt => ps.forEach((p, k) => { const t = d.down[k] ? -2.6 : 0; p.y += (t - p.y) * Math.min(1, dt * (d.down[k] ? 22 : 12)); p.m.group.position.y = p.y; p.m.group.visible = p.y > -2.4; });
      break;
    }
    case 'spinner': {
      center = [s.x, s.y]; const w = s.w ?? 0.95; for (const k of [-1, 1]) i.box(s.x + k * w, s.y, 0.12, 0.2, 0, 1.9, CHROME); add(i);
      const q = new Ink(); if (look === 'fan') { for (let k = 0; k < 3; k++) q.box(0, 0, w * 1.8, 0.06, -0.55 + k * 0.38, -0.3 + k * 0.38, k % 2 ? CREAM : '#9be564'); } else { q.box(0, 0, w * 1.75, 0.08, -0.62, 0.62, CREAM, CREAM); q.box(0, -0.05, w * 1.3, 0.02, -0.38, 0.38, RED); q.box(0, 0.05, w * 1.3, 0.02, -0.38, 0.38, '#ffb52e'); } const m = add(q); m.group.position.copy(V(s.x, s.y, 1.15)); extra = () => { m.group.rotation.x = d.ang; }; break;
    }
    case 'ramp': { rampModel(i, d, pal); const m = add(i, 0.45); const total = m.geo.getAttribute('position').count; const bar = new Ink(), q = railAt(d.rails[0], 0.5), an = Math.atan2(q.ty, q.tx) - Math.PI / 2; bar.box(0, 0, 2.2, 0.25, 0.4, 0.95, { c: '#ff3b2a', e: 0.8 }, CREAM); for (let k = -1; k <= 1; k++) bar.box(k * 0.7, -0.14, 0.3, 0.03, 0.42, 0.93, CREAM); const b = add(bar); b.group.position.copy(V(q.x, q.y)); b.group.rotation.y = an; extra = () => { m.geo.setDrawRange(0, Math.floor((total * Math.min(1, d.dep)) / 3) * 3); b.group.visible = !d.open && d.dep > 0.8; }; center = [q.x, q.y]; break; }
    case 'scoop': {
      center = [s.x, s.y]; const c = new Ink(); c.cyl(0, 0, 0.95, 0.95, 0.01, 0.06, look === 'airlock' ? CHROME : '#3d49a0', CHROME, 18); for (let k = 0; k < 4; k++) c.box(0, 0, 1.5, 0.12, 0.06, 0.1, NAVY, NAVY, k * Math.PI / 4); const lid = add(c, false); lid.group.position.copy(V(s.x, s.y));
      i.tube(Array.from({ length: 21 }, (_, k) => [Math.cos(k / 20 * TAU) * 1.02, Math.sin(k / 20 * TAU) * 1.02, 0.08]), 0.12, GOLD, 5); const m = add(i); m.group.position.copy(V(s.x, s.y));
      if (look === 'door') { const q = new Ink(); q.box(-1.35, 1.2, 0.3, 0.3, 0, 2.6, GOLD); q.box(1.35, 1.2, 0.3, 0.3, 0, 2.6, GOLD); add(q).group.position.copy(V(s.x, s.y)); }
      extra = () => { lid.group.visible = !d.open; }; break;
    }
    case 'magnet': { center = [s.x, s.y]; for (let k = 0; k < 3; k++) i.tube(Array.from({ length: 25 }, (_, q) => [Math.cos(q / 24 * TAU) * (0.6 + k * 0.6), Math.sin(q / 24 * TAU) * (0.6 + k * 0.6), 0.04]), 0.07, { c: '#5fd6c9', e: 1 }, 4); const m = add(i, false); m.group.position.copy(V(s.x, s.y)); extra = (_dt, t) => { m.group.visible = d.open; m.group.scale.setScalar(1 + Math.sin(t * 9) * 0.08); }; break; }
    case 'rotor': case 'mover': {
      const SHIPS: Record<string, string> = { pirate: 'm-pirate', hearse: 'm-hearse', racer: 'm-racer', lab: 'm-labship', cruiser: 'm-cruiser' }, big = look in SHIPS;
      const parts = s.t === 'rotor' ? s.segs : s.parts; const body = new Ink(); if (['pirate', 'cruiser', 'racer', 'hearse', 'lab'].includes(look)) shipModel(body, look); const ART: Record<string, [string, number, number]> = { pirate: ['m-pirate', 6.4, -0.45], van: ['m-van', 3.9, 0.75], getaway: ['m-van', 3.9, 0.75], police: ['m-police', 3.7, 0.95], car: ['m-car', 3.7, 0.95], asteroid: ['m-asteroid', 2.7, 0.95], sub: ['m-submarine', 3.9, 1.35], yacht: ['m-yacht', 4.7, 1.3], convoy: ['m-convoy', 3.7, 0.9], freight: ['m-freight', 5.1, 1.2], drone: ['m-drone', 3.4, 0.5], subwaycar: pick('m-subway') ? ['m-subway', 5.4, 1.5] : ['m-freight', 5.0, 1.2] }, key = big ? look : parts[0].look ?? '', K = big ? [pick(SHIPS[look], 'm-pirate') ?? 'm-pirate', 6.2, 0.55] as [string, number, number] : ART[key] ? [...ART[key]] as [string, number, number] : undefined, right = big || key === 'sub';
      if (K && (key === 'yacht' || key === 'convoy')) { const q = parts[0], L = Math.hypot((q.bx ?? q.ax) - q.ax, (q.by ?? q.ay) - q.ay) + q.r * 2; K[1] = L * 1.5; K[2] = L * 0.4; }
      const art = K ? stand(K[0], K[1], 0, 0, 0, 1.2) : null; let turn = 1, px0 = d.x; const bm = body.empty || art ? null : add(body);
      if (s.t === 'rotor' && look !== 'radar' && look !== 'billboard') { i.cyl(0, 0, 0.5, 0.4, 0, 0.5, CHROME, RED); }
      const im = i.empty ? null : add(i); const pm = parts.map(p => { const q = new Ink(), own = !art || p.look !== key ? partArt(p) : null; if (own) { const x = (p.ax + (p.bx ?? p.ax)) / 2, y = (p.ay + (p.by ?? p.ay)) / 2; if ((p.look ?? look) === 'barrier') { q.push(x, y, 0, Math.atan2((p.by ?? p.ay) - p.ay, (p.bx ?? p.ax) - p.ax)); const L = Math.hypot((p.bx ?? p.ax) - p.ax, (p.by ?? p.ay) - p.ay) + p.r * 2; q.box(0, 0, L + 0.05, p.r * 2.4, 1.5, 1.68, '#3a2230', { c: '#ff8a1f', e: 0.75 }); q.box(0, 0, L, p.r * 2.4, 0, 0.2, '#3a2230'); q.pop(); } else q.cyl(x, y, 0.16, 0.16, 0, 0.12, CHROME, CHROME, 8); } else if (!art || p.look !== key) partModel(q, p, look); if (q.empty) return null; const m = add(q); if (own) m.group.add(own); return m; });
      const flames = bm && look !== 'x' ? (() => { const q = new Ink(); for (const k of [-0.7, 0.7]) q.cyl(k, 1.6, 0.3, 0.02, 0.45, 0.95, { c: '#ffb52e', e: 1 }, { c: '#fff3c8', e: 1 }, 7); return add(q, false); })() : null;
      extra = (dt, t) => { const px = d.x, py = d.y; if (art) { const v = px - px0; px0 = px; const want = Math.abs(v) < 1e-4 ? Math.sign(turn) : right ? Math.sign(v) : -Math.sign(v); turn += (want - turn) * Math.min(1, dt * 9); const hover = key === 'police' || key === 'car' || key === 'yacht' || key === 'sub' || key === 'drone', w = K![1]; art.mesh.position.copy(V(px, py - K![2], big ? 0.5 + Math.sin(t * 2.4) * 0.15 : hover ? 0.18 + Math.sin(t * 5) * 0.07 : key === 'asteroid' ? 0 : Math.abs(Math.sin(t * 14)) * 0.04)); if (key === 'asteroid') { art.u.uR.value += dt * 0.7; art.u.uS.value.setScalar(w); } else art.u.uS.value.set(w * (Math.abs(turn) < 0.08 ? 0.08 : turn), w); art.u.uGlow.value = d.lamp ? 0.14 + 0.14 * Math.sin(t * 9) : 0; } const bob = bm || (art && big) ? 0.35 + Math.sin(t * 2.4) * 0.12 : 0; for (const m of [bm, im, flames, ...pm]) if (m) { m.group.position.copy(V(px, py, bob)); m.group.rotation.y = d.ang; } pm.forEach((m, k) => { if (m) { m.group.visible = !d.off[parts[k].tag] && d.dep > 0.02; m.mat.uniforms.uGlow.value = d.lamp ? 0.3 + 0.3 * Math.sin(t * 9) : 0; } }); if (flames) flames.group.scale.z = 0.8 + Math.random() * 0.5; };
      center = [0, 0]; break;
    }
    case 'disc': {
      center = [s.x, s.y]; const wheel = look === 'roulette' ? tex('m-roulette') : null;
      if (wheel) { const g = new THREE.Group(), R = s.r + 0.1; g.add(artPanel(wheel, Array.from({ length: 48 }, (_, k) => [Math.cos(k / 48 * TAU) * R, Math.sin(k / 48 * TAU) * R] as P), 0.07, [0, 0, 1, 1], 1.05)); g.position.copy(V(s.x, s.y)); group.add(g); sprites.push(g.children[0]); i.tube(Array.from({ length: 49 }, (_, k) => [s.x + Math.cos(k / 48 * TAU) * (R + 0.08), s.y + Math.sin(k / 48 * TAU) * (R + 0.08), 0.06]), 0.1, GOLD, 5); extra = () => { g.rotation.y = d.ang; }; break; }
      const c: number = 18; for (let k = 0; k < c; k++) { const a = k / c * TAU, b = (k + 1) / c * TAU; i.tris([[0, 0, 0.07], [Math.cos(a) * s.r, Math.sin(a) * s.r, 0.07], [Math.cos(b) * s.r, Math.sin(b) * s.r, 0.07]], look === 'roulette' ? (k ? (k % 2 ? RED : INK) : '#1f8f4a') : k % 2 ? '#3a4158' : '#59637f'); } i.cyl(0, 0, s.r + 0.15, s.r + 0.1, 0, 0.05, GOLD, GOLD, 26); i.cyl(0, 0, s.r * 0.34, s.r * 0.3, 0.07, 0.13, GOLD, '#7a4422', 14);
      const m = add(i, false); m.group.position.copy(V(s.x, s.y)); extra = () => { m.group.rotation.y = d.ang; }; break;
    }
    case 'door': { center = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), an = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); i.box(0, 0, L, 0.42, 0, 1.9, '#59637f', CREAM); for (let k = -2; k <= 2; k++) i.box(k * L / 5, -0.23, L / 11, 0.03, 0.1, 1.75, k % 2 ? '#ffc247' : INK); const m = add(i); m.group.position.copy(V(center[0], center[1])); m.group.rotation.y = an; let k = d.open ? 1 : 0; extra = dt => { k += ((d.open ? 1 : 0) - k) * Math.min(1, dt * 6); m.group.position.y = -k * 2.4; m.group.visible = k < 0.96; }; break; }
    case 'gate': center = s.a; i.tube([[s.a[0], s.a[1], 1.1], [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, 1.2], [s.b[0], s.b[1], 1.1]], 0.07, CHROME, 5); break;
    case 'minis': { center = [s.x, s.y]; d.flippers.forEach(f => { const q = new Ink(); flipperModel(q, f.len, f.r0, f.r1); const m = add(q); m.group.position.copy(V(f.x, f.y, 0.1)); m.group.userData.f = f; }); extra = () => { for (const m of meshes) m.group.rotation.y = m.group.userData.f.a; }; break; }
    case 'hole': center = [s.x, s.y]; i.cyl(s.x, s.y, 1, 1, 0.02, 0.05, INK, INK, 18); i.tube(Array.from({ length: 21 }, (_, k) => [s.x + Math.cos(k / 20 * TAU) * 1.02, s.y + Math.sin(k / 20 * TAU) * 1.02, 0.08]), 0.1, { c: '#ff8a1f', e: 0.8 }, 5); break;
    case 'prop': if (s.look === 'tablelamp' && pick('m-lamp')) { center = [s.x, s.y]; stand('m-lamp', 1.7 * (s.s ?? 1), s.x, s.y - 0.3, 0, 0.8); i.cyl(s.x, s.y, 0.5, 0.5, 0, 0.08, GOLD, '#5a2c14', 16); break; }
      if (s.look === 'neonsign' && pick('m-neonsign')) { center = [s.x, s.y]; stand('m-neonsign', 3.4, s.x + 1.3, s.y - 2.4, 1.2, 1.2); break; }
      if (s.look === 'crane') { const w = 6.3, c = stand('m-crane', w, s.x - w * 0.24, s.y + 0.7, 0.2, 0.4); if (c) { center = [s.x, s.y]; c.u.uDim.value = 0.45; extra = (_dt, t) => { c.u.uR.value = Math.sin(t * 0.9) * 0.018; }; break; } } if (!(s.look === 'palm' && tex('pf-marina') || s.look === 'windmill' && tex('pf-colony'))) propModel(i, s, r); center = [s.x, s.y]; break;
    default: break;
  }
  if (!meshes.length && !i.empty) add(i, s.t !== 'hole');
  const anim = s.anim ?? (['bumper', 'target', 'drops', 'post', 'block', 'scoop', 'spinner', 'prop', 'door', 'mover', 'rotor', 'disc', 'magnet', 'hole'].includes(s.t) ? 'rise' : 'rise');
  const c3 = V(center[0], center[1]);
  return {
    dev: d, group,
    update(dt, t) {
      const e = d.dep, k = e * e * (3 - 2 * e); group.visible = e > 0.01 || d.base; if (!group.visible) return;
      extra?.(dt, t); for (const f of ticks) f();
      group.position.set(0, zOff, 0); group.rotation.set(0, 0, 0); group.scale.setScalar(1);
      if (e < 1) {
        const q = 1 - k;
        if (anim === 'rise') { group.position.y += -(h + 3.4) * q; }
        else if (anim === 'drop') group.position.y += q * q * 16;
        else if (anim === 'left') group.position.x -= q * 5, group.position.y -= q * 2.4;
        else if (anim === 'right') group.position.x += q * 5, group.position.y -= q * 2.4;
        else if (anim === 'spin') { group.position.copy(c3); group.rotation.y = q * 3; group.position.sub(c3.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), q * 3)); group.position.y -= q * 4; }
        else if (anim === 'fold') { group.position.y += Math.sin(k * Math.PI) * 0.8; }
      }
      const glow = d.lamp && s.t !== 'mover' ? 0.16 + 0.16 * Math.sin(t * 8) : 0;
      if (s.t !== 'mover') for (const m of meshes) { m.mat.uniforms.uFlash.value = d.flash; m.mat.uniforms.uGlow.value = glow; } else for (const m of meshes) m.mat.uniforms.uFlash.value = d.flash;
      for (const c of cuts) { c.u.uFlash.value = d.flash; if (s.t !== 'mover') c.u.uGlow.value = glow; }
    },
    dispose() { for (const c of cuts) (c.mesh.material as THREE.Material).dispose(); for (const m of meshes) { m.geo.dispose(); m.mat.dispose(); } for (const q of sprites) (q as THREE.Mesh).geometry.dispose(); },
  };
}

function billboardSign(i: Ink, x: number, y: number, w: number, z0: number, z1: number, c: string) { i.box(x, y, w, 0.2, z0, z1, { c, e: 0.9 }, INK); for (let k = 0; k < 4; k++) i.box(x - w * 0.36 + k * w * 0.24, y - 0.12, w * 0.14, 0.03, z0 + 0.25, z1 - 0.25, INK); }
function sling(i: Ink, pts: P[]) { i.prism(offsetPoly(pts, 0.05), 0.35, 0.8, CREAM); i.prism(offsetPoly(pts, -0.12), 0.8, 1.15, '#7a1f1b', '#e6421c'); const [x, y] = mid(pts); const star: P[] = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU + 0.3, r = k % 2 ? 0.24 : 0.58; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }); i.prism(star, 1.15, 1.2, { c: '#ffc247', e: 0.8 }); for (const p of [pts[0], pts[1], pts[2]]) i.cyl(p[0], p[1], 0.2, 0.17, 0, 1.3, CHROME, CHROME, 8); }

export function flipperModel(i: Ink, len: number, r0: number, r1: number, col = RED, trim: string = CREAM) {
  const pts: P[] = []; for (let k = 0; k <= 10; k++) { const a = Math.PI / 2 + (k / 10) * Math.PI; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); } for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; pts.push([len + Math.cos(a) * r1, Math.sin(a) * r1]); }
  i.prism(pts, 0.12, 0.62, '#8a1410', col); i.prism(pts, 0.62, 0.95, col, col, 0.1); const inner = pts.map(([x, y]) => [x * 0.9 + 0.16, y * 0.5] as P); i.prism(inner, 0.95, 0.99, trim === CREAM ? '#ff5a3c' : trim);
  i.cyl(0, 0, r0 * 0.72, r0 * 0.62, 0.9, 1.12, CHROME, CHROME, 12); i.cyl(0, 0, r0 * 0.34, r0 * 0.2, 1.12, 1.22, CHROME, CHROME, 8);
}

function propModel(i: Ink, s: Extract<Spec, { t: 'prop' }>, r: () => number) {
  const k = s.s ?? 1; i.push(s.x, s.y, 0, s.rot ?? 0, k);
  switch (s.look) {
    case 'tablelamp': i.cyl(0, 0, 0.6, 0.6, 0.5, 0.6, '#5a2c14'); i.cyl(0, 0, 0.1, 0.1, 0, 0.6, GOLD); i.cyl(0, 0, 0.42, 0.24, 0.9, 1.35, { c: '#ffc247', e: 1 }); break;
    case 'neonsign': i.box(1.3, -2.4, 0.2, 1.3, 1.6, 4.2, { c: '#ff3d6e', e: 1 }, INK); break;
    case 'crane': i.cyl(0, 0, 0.7, 0.6, 0, 0.6, '#c98a1f', CHROME); i.box(0, 0, 0.6, 0.6, 0.6, 5.2, '#a8681c', '#c98a2a'); i.box(-2.6, 0, 6.4, 0.5, 5.2, 5.7, '#a8681c', '#c98a2a'); i.cyl(-5.2, 0, 0.06, 0.06, 3.6, 5.2, CHROME); i.cyl(-5.2, 0, 0.8, 0.8, 3.2, 3.6, RED, CHROME); break;
    case 'windmill': i.box(0, 0, 0.3, 0.3, 0, 3.4, '#7a4422'); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; i.box(Math.cos(a) * 0.7, -0.25, 0.4, 0.08, 3.3 + Math.sin(a) * 0.7, 3.6 + Math.sin(a) * 0.7, CREAM); } break;
    case 'palm': i.cyl(0, 0, 0.22, 0.16, 0, 2.4, '#9a5a2c'); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; i.box(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 1.5, 0.4, 2.35, 2.5, '#2f9a5f', '#4fc47a', a); } break;
    case 'reactor': i.cyl(0, 0, 1.6, 1.3, 0, 0.8, '#3a2230', CHROME); i.ball(0, 0, 2, 1.1, { c: '#ff3b2a', e: 1 }, 12); break;
    case 'dishes': for (const q of [-1, 1]) { i.cyl(q, 0, 0.1, 0.1, 0, 1.4, CHROME); i.cyl(q, 0, 0.1, 0.8, 1.4, 1.8, CREAM, RED, 12); } break;
    case 'saxman': break;
    default: i.box(0, 0, 0.5, 0.5, 0, 1 + r(), CHROME);
  }
  i.pop();
}
