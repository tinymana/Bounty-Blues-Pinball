import * as THREE from 'three';
import type { GameSession } from '../missions/GameSession';
import type { Device } from '../playfield/devices';
import type { EnvDef } from '../playfield/types';
import { BALL_R, DECK_Z } from '../core/physics';
import { FLIP, PlayfieldManager } from '../playfield/PlayfieldManager';
import { BOT, Imgs, PX, SPLIT, TOP, X0, X1, arrowPts, labelsFor, paintLower, paintUpper } from './floor';
import { Ink, InkMesh, SHARED, V, inkMesh } from './ink';
import { Glow } from './post';
import { View, artPanel, buildView, flipperModel } from './views';

export type CamMode = 'cabinet' | 'overhead' | 'follow';
export const CAMS: CamMode[] = ['cabinet', 'overhead', 'follow'];
const SLABS = 6;
const LAMP: Record<number, [number, number, number]> = { 1: [1, 0.44, 0.12], 2: [1, 0.85, 0.2], 3: [0.36, 0.95, 0.85] };

export interface Skin { ball: string; flipper: string; trim: string }

export class Renderer {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(20, 1, 1, 700);
  mode: CamMode = 'cabinet'; shakeOn = true;
  private views = new Map<Device, View>(); private s: GameSession | null = null;
  private flips: { m: InkMesh; side: number }[] = [];
  private slabs: { pivot: THREE.Group; a: THREE.Mesh; b: THREE.Mesh; t: number }[] = [];
  private floorTex: THREE.CanvasTexture | null = null; private nextTex: THREE.CanvasTexture | null = null; private texCache = new Map<string, THREE.CanvasTexture>();
  private balls: { g: THREE.Group; mat: THREE.ShaderMaterial; shadow: THREE.Mesh; ghost: THREE.Mesh; trail: THREE.Mesh; hist: number[] }[] = [];
  private lampGeo: THREE.BufferGeometry | null = null; private lampMesh: THREE.Mesh | null = null; private lampOf: { id: string; from: number; n: number; layer: number }[] = [];
  private sparks!: THREE.InstancedMesh; private sp: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; T: number; c: THREE.Color; s: number }[] = [];
  private backdrop!: THREE.Mesh; private beam!: THREE.Mesh; private dustQ!: THREE.Mesh; private spot!: THREE.Mesh;
  private pos = new THREE.Vector3(); private look = new THREE.Vector3(); private base = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  shake = 0; time = 0; private light: SessionLight = 'normal'; gi = 1; private cine = 0; private tint = new THREE.Vector3(1, 1, 1);
  hudTop = 0.16; hudBottom = 0; private w = 1; private h = 1; quality = 1; skin: Skin = { ball: 'chrome', flipper: '#e0281c', trim: '#fbe8c0' };
  private texs: Record<string, THREE.Texture> = {}; follow = new THREE.Vector3(0, 0, -21);
  debug: THREE.LineSegments | null = null; showDebug = false;

  constructor(public canvas: HTMLCanvasElement, private imgs: Imgs) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.setClearColor(0x05060f, 1); this.r.info.autoReset = false; THREE.ColorManagement.enabled = false;
    for (const k of Object.keys(imgs)) this.addArt(k, imgs[k]);
    this.glow = new Glow(this.r);
    this.buildStatic();
  }

  /** art can arrive after start-up; floors painted before their art landed are thrown away */
  addArt(k: string, im: HTMLImageElement) {
    if (!im.naturalWidth) return; this.imgs[k] = im; const t = new THREE.Texture(im), mip = k.startsWith('m-'); t.needsUpdate = true; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; if (mip) t.anisotropy = 4; this.texs[k]?.dispose(); this.texs[k] = t;
    if (k.startsWith('pf-')) { const e = k.slice(3), c = this.texCache.get(e); if (c && c !== this.floorTex && c !== this.nextTex) { c.dispose(); this.texCache.delete(e); } }
  }
  private lowMat!: THREE.ShaderMaterial; private lows = new Map<string, THREE.CanvasTexture>(); private world = ''; private lowGo = 0;
  private lowerTex(world: string) { const k = this.imgs['low-' + world]?.naturalWidth ? world : ''; let t = this.lows.get(k); if (!t) { t = new THREE.CanvasTexture(paintLower(this.imgs, k)); t.anisotropy = 4; this.lows.set(k, t); } return t; }
  /** the art behind the flippers belongs to the machine, so shared chase areas in space leave it alone */
  private setWorld(e: EnvDef, now: boolean) { if (e.table === 'space' && !now || e.table === this.world && !now) return; this.world = e.table; const u = this.lowMat.uniforms, t = this.lowerTex(e.table); if (now) { u.map.value = u.m2.value = t; u.uX.value = 0; this.lowGo = 0; return; } if (u.map.value === t) return; u.m2.value = t; u.uX.value = 0; this.lowGo = 1; }
  private buildStatic() {
    const lm = this.lowMat = this.floorMat(this.lowerTex('')); lm.uniforms.m2 = { value: this.lowerTex('') }; lm.uniforms.uX = { value: 0 }; lm.fragmentShader = lm.fragmentShader.replace('uniform sampler2D map;', 'uniform sampler2D map,m2; uniform float uX;').replace('vec3 c=texture2D(map,u).rgb;', 'vec3 c=mix(texture2D(map,u).rgb,texture2D(m2,u).rgb,smoothstep(0.,1.,uX*1.6-u.x*.6));');
    const low = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, SPLIT - BOT), lm); low.rotation.x = -Math.PI / 2; low.position.copy(V((X0 + X1) / 2, (SPLIT + BOT) / 2)); this.scene.add(low);
    // the upper floor is a row of slabs that flip like a departures board
    const H = (TOP - SPLIT) / SLABS;
    for (let i = 0; i < SLABS; i++) {
      const pivot = new THREE.Group(), y = SPLIT + H * (i + 0.5); pivot.position.copy(V((X0 + X1) / 2, y, -0.12));
      const mk = (flip: boolean) => { const g = new THREE.PlaneGeometry(X1 - X0, H), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setY(k, (i + uv.getY(k)) / SLABS); const m = new THREE.Mesh(g, this.floorMat(null)); m.rotation.x = flip ? Math.PI / 2 : -Math.PI / 2; m.position.y = flip ? -0.12 : 0.12; pivot.add(m); return m; };
      const a = mk(false), b = mk(true);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.22, H * 0.995), new THREE.MeshBasicMaterial({ color: 0x141838 })); pivot.add(edge);
      this.scene.add(pivot); this.slabs.push({ pivot, a, b, t: 1 });
    }
    // under-floor machinery glimpsed while the slabs turn
    const pit = new Ink(); for (let k = 0; k < 9; k++) { pit.box(-8 + k * 2.1, 28, 0.5, 27, -6, -5.4, '#2a3270', '#3d49a0'); pit.cyl(-7 + k * 2, 18 + (k * 7) % 22, 0.9, 0.9, -5.4, -4.6, { c: '#f0b84a', m: 1 }); } pit.box(0.8, 28, 24, 30, -7, -6, '#05060f'); this.scene.add(inkMesh(pit, false).group);
    // cabinet
const cab = new Ink(), body = '#0d1134', lid = '#1b2258', lip = '#d63d1a';
    cab.box(-10.35, 20.5, 0.8, 45, -3, 2.1, body, lid); cab.box(11.75, 20.5, 0.8, 45, -3, 2.1, body, lid); cab.box(0.7, -1.8, 22.9, 1.1, -3, 1.5, body, lid); cab.box(0.7, 43.05, 22.9, 0.8, -3, 2.3, body, lid);
    cab.box(-9.86, 20.6, 0.2, 43.6, -0.2, 1.7, '#7a1f1b', lip); cab.box(11.26, 20.6, 0.2, 43.6, -0.2, 1.7, '#7a1f1b', lip); cab.box(0.7, 42.6, 21.2, 0.2, -0.2, 1.8, '#7a1f1b', lip);
    for (let k = 0; k < 15; k++) for (const x of [-10.35, 11.75]) cab.cyl(x, 0.6 + k * 3, 0.17, 0.13, 2.1, 2.26, { c: '#ffc247', e: 1 }, { c: '#ffd86a', e: 1 }, 8); for (let k = 0; k < 13; k++) cab.cyl(-8.6 + k * 1.55, 43.05, 0.17, 0.13, 2.3, 2.46, { c: '#ffc247', e: 1 }, { c: '#ffd86a', e: 1 }, 8);
    this.scene.add(inkMesh(cab).group);
    const apron = new Ink(); apron.prism([[-9.5, -1], [-2, -1], [-1.9, 0], [-9.5, 4]], 0, 1.35, '#7a1f1b', '#d63d1a'); apron.prism([[9.5, -1], [2, -1], [1.9, 0], [9.5, 4]], 0, 1.35, '#7a1f1b', '#d63d1a'); for (const s of [-1, 1]) apron.prism([[s * 9.25, -0.8], [s * 2.9, -0.8], [s * 2.8, 0.18], [s * 9.25, 3.5]], 1.35, 1.4, '#ffd23f', '#11163f'); this.scene.add(inkMesh(apron).group);
    if (this.texs.orbit) for (const s of [-1, 1]) this.scene.add(artPanel(this.texs.orbit, [[s * 9.1, -0.7], [s * 3.0, -0.7], [s * 2.9, 0.14], [s * 9.1, 3.35]], 1.42, s < 0 ? [0.42, 0.62, 0.72, 0.98] : [0.62, 0.36, 0.98, 0.66], 0.8));
    const at = this.texs.logo; if (at) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.65), new THREE.MeshBasicMaterial({ map: at, transparent: true })); m.position.copy(V(-6.9, 0.55, 1.46)); m.rotation.x = -Math.PI / 2; this.scene.add(m); }
    this.makeFlippers();
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.5, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x8ff0e6, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); this.beam.visible = false; this.scene.add(this.beam);
    this.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, uA: { value: 1 }, uI: { value: 1.777 }, uT: SHARED.uTime, uD: { value: 0.42 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy*2.,.9999,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D map; uniform float uA,uI,uT,uD; void main(){ vec2 q=u-.5; if(uA<uI) q.x*=uA/uI; else q.y*=uI/uA; q*=.92; q.x+=sin(uT*.05)*.03; vec3 c=texture2D(map,q+.5).rgb; gl_FragColor=vec4(c*uD,1.); }' })); this.backdrop.frustumCulled = false; this.backdrop.renderOrder = -10; this.scene.add(this.backdrop);
    this.dustQ = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uT: SHARED.uTime, uA: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy*2.,0.,1.); }', fragmentShader: 'varying vec2 u; uniform float uT,uA; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ vec2 q=u*vec2(3.,7.)+vec2(uT*1.6,uT*.2); float d=n(q)*.6+n(q*2.3+4.)*.4; d=smoothstep(.42,.6,d); gl_FragColor=vec4(.86,.45,.2,d*uA*.42);}' })); this.dustQ.frustumCulled = false; this.dustQ.renderOrder = 20; this.dustQ.visible = false; this.scene.add(this.dustQ);
    this.spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uP: { value: new THREE.Vector2(0.5, 0.5) }, uQ: { value: new THREE.Vector2(0.5, 0.5) }, uA: { value: 0 }, uR: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy*2.,0.,1.); }', fragmentShader: 'varying vec2 u; uniform vec2 uP,uQ; uniform float uA,uR; void main(){ vec2 a=u-uP,b=u-uQ; a.x*=uR; b.x*=uR; float d=min(smoothstep(.09,.13,length(a)),smoothstep(.09,.13,length(b))); gl_FragColor=vec4(.01,.015,.06,d*uA);}' })); this.spot.frustumCulled = false; this.spot.renderOrder = 21; this.spot.visible = false; this.scene.add(this.spot);
    this.sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 90); this.sparks.frustumCulled = false; this.sparks.count = 0; this.scene.add(this.sparks);
    this.sparks.setColorAt(0, new THREE.Color(1, 1, 1));
  }
  makeFlippers() {
    for (const f of this.flips) { this.scene.remove(f.m.group); f.m.geo.dispose(); }
    this.flips = [-1, 1].map(side => { const i = new Ink(); flipperModel(i, FLIP.len, 0.42, 0.27, this.skin.flipper, this.skin.trim); const m = inkMesh(i); m.group.position.copy(V(side * FLIP.x, FLIP.y)); this.scene.add(m.group); return { m, side }; });
  }

  private floorMat(t: THREE.Texture | null) {
    return new THREE.ShaderMaterial({
      uniforms: { ...SHARED, map: { value: t }, uB: { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, -99, 0)) } },
      vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: 'varying vec2 u; varying vec3 w; uniform sampler2D map; uniform float uGi,uFlashAll,uTime; uniform vec3 uTint; void main(){ vec3 c=texture2D(map,u).rgb; float sh=smoothstep(.0,.16,abs(fract((w.x*.35+w.z*.22-uTime*.12)*.18)-.5)); c+=vec3(.10,.09,.13)*(1.-sh)*uGi; c*=mix(vec3(.26,.28,.48),vec3(1.),uGi)*uTint; c+=vec3(1.,.8,.5)*uFlashAll*.14; gl_FragColor=vec4(c,1.); }',
    });
  }

  texture(e: EnvDef): THREE.CanvasTexture {
    let t = this.texCache.get(e.id); if (t) return t;
    if (this.texCache.size > 5) { for (const [k, v] of this.texCache) if (v !== this.floorTex && v !== this.nextTex) { v.dispose(); this.texCache.delete(k); break; } }
    t = new THREE.CanvasTexture(paintUpper(e, this.imgs)); t.anisotropy = 4; this.texCache.set(e.id, t); return t;
  }
  /** paint the next areas ahead of time so a transformation never drops a frame */
  preload(e: EnvDef) { const t = this.texture(e); this.r.initTexture(t); if (e.table !== 'space') this.r.initTexture(this.lowerTex(e.table)); }

  attach(s: GameSession) {
    for (const v of this.views.values()) { this.scene.remove(v.group); v.dispose(); } this.views.clear();
    this.s = s; const pf = s.pf; this.floorTex = this.texture(pf.env); this.nextTex = null; this.setWorld(pf.env, true);
    for (const k of this.slabs) { this.setMap(k.a, this.floorTex); this.setMap(k.b, this.floorTex); k.t = 1; k.pivot.rotation.x = 0; }
    (this.backdrop.material as THREE.ShaderMaterial).uniforms.map.value = this.texs[pf.env.art.key + '-s'] ?? this.texs[pf.env.art.key];
    this.buildLamps(pf); this.light = 'normal';
  }
  private setMap(m: THREE.Mesh, t: THREE.Texture) { (m.material as THREE.ShaderMaterial).uniforms.map.value = t; }

  private buildLamps(pf: PlayfieldManager) {
    this.buildLabels(pf);
    if (this.lampMesh) { this.scene.remove(this.lampMesh); this.lampGeo!.dispose(); }
    const pos: number[] = [], uv: number[] = []; this.lampOf = [];
    for (const d of pf.devices) {
      const L = d.spec.lamp; if (!L) continue; const z = d.spec.layer ? DECK_Z + 0.12 : 0.06, from = pos.length / 3;
      const halo = arrowPts(L[0], L[1], L[2], 2.1), core = arrowPts(L[0], L[1], L[2], 0.98);
      const quad = (p: [number, number][], k: number, h: number) => { for (const q of [0, 1, 2, 0, 2, 3]) { const v = V(p[q][0], p[q][1], z + h); pos.push(v.x, v.y, v.z); uv.push(k, q === 0 ? 1 : q === 2 ? 0.35 : 0); } };
      const a = (L[2] * Math.PI) / 180, cx = L[0] + Math.cos(a) * 0.1, cy = L[1] + Math.sin(a) * 0.1;
      quad([[cx - 2, cy - 2], [cx + 2, cy - 2], [cx + 2, cy + 2], [cx - 2, cy + 2]], 2, 0); void halo; quad(core as [number, number][], 1, 0.02);
      this.lampOf.push({ id: d.spec.id, from, n: 12, layer: d.spec.layer ?? 0 });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 4), 4));
    const st = new Float32Array(pos.length / 3 * 2); for (let q = 0; q < st.length / 2; q++) { const j = q % 12; if (j < 6) { const c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]][j]; st[q * 2] = c[0]; st[q * 2 + 1] = c[1]; } } g.setAttribute('q', new THREE.BufferAttribute(st, 2));
    this.lampGeo = g; this.lampMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec2 k,q; attribute vec4 c; varying vec2 vk,vq; varying vec4 vc; void main(){ vk=k; vq=q; vc=c; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vk,vq; varying vec4 vc; void main(){ if(vk.x>1.5){ float d=max(0.,1.-length(vq)); gl_FragColor=vec4(vc.rgb,min(1.,d*1.5*d)*vc.a); } else gl_FragColor=vec4(mix(vc.rgb,vec3(1.,.95,.7),smoothstep(.55,1.,vk.y)*.75),min(1.,vc.a*1.35)); }' })); this.lampMesh.frustumCulled = false; this.lampMesh.renderOrder = 2; this.scene.add(this.lampMesh);
  }
  private labels: { mesh: THREE.Mesh; tex: THREE.CanvasTexture; ids: string[]; a: number[] } | null = null;
  private buildLabels(pf: PlayfieldManager) {
    if (this.labels) { this.scene.remove(this.labels.mesh); this.labels.mesh.geometry.dispose(); (this.labels.mesh.material as THREE.Material).dispose(); this.labels.tex.dispose(); this.labels = null; }
    const L = labelsFor(pf.env); if (!L.length) return; const RW = 512, RH = 56, c = document.createElement('canvas'); c.width = RW; c.height = RH * L.length; const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const pos: number[] = [], uv: number[] = [], ix: number[] = [];
    L.forEach((l, i) => { const y = RH * (i + 0.5); g.font = 'italic 800 42px "Barlow Condensed", sans-serif'; const t = l.text.toUpperCase(); g.lineWidth = 12; g.strokeStyle = '#05060f'; g.strokeText(t, RW / 2, y + 2, RW - 20); g.fillStyle = '#fff4d2'; g.fillText(t, RW / 2, y + 2, RW - 20);
      const h = 0.98, w = h * RW / RH / 2, z = l.z ? DECK_Z + 0.2 : 0.1; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = V(l.x + u * w, l.y + v * h / 2, z); pos.push(q.x, q.y, q.z); uv.push((u + 1) / 2, 1 - (i + (1 - v) / 2) / L.length); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('o', new THREE.BufferAttribute(new Float32Array(L.length * 4), 1)); geo.setIndex(ix);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: tex } }, vertexShader: 'attribute float o; varying float k; varying vec2 u; void main(){ k=o; u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float k; varying vec2 u; uniform sampler2D m; void main(){ vec4 c=texture2D(m,u); if(c.a*k<.01) discard; gl_FragColor=vec4(c.rgb,c.a*k); }' })); mesh.frustumCulled = false; mesh.renderOrder = 3; this.scene.add(mesh);
    this.labels = { mesh, tex, ids: L.map(l => l.id), a: L.map(() => 0) };
  }
  private updateLabels(dt: number, moving: boolean) { const L = this.labels; if (!L) return; const o = L.mesh.geometry.getAttribute('o') as THREE.BufferAttribute; let any = false; L.ids.forEach((id, i) => { const t = !moving && this.lampFor(id) ? 1 : 0; L.a[i] += (t - L.a[i]) * Math.min(1, dt * 7); if (L.a[i] > 0.01) any = true; for (let k = 0; k < 4; k++) o.setX(i * 4 + k, L.a[i]); }); o.needsUpdate = true; L.mesh.visible = any; }
  private glow: Glow; glowOn = true;
  private lampFor(id: string) { const L = this.s!.lit; if (L.has(id)) return L.get(id)!; return 0; }

  /** called by the game when a transformation starts */
  transform(to: EnvDef) { this.nextTex = this.texture(to); for (const k of this.slabs) { this.setMap(k.b, this.nextTex); k.t = 0; } this.cine = 1; this.setWorld(to, false); }
  private endTransform() { if (!this.nextTex) return; this.floorTex = this.nextTex; this.nextTex = null; for (const k of this.slabs) { this.setMap(k.a, this.floorTex); k.t = 1; k.pivot.rotation.x = 0; k.pivot.position.y = -0.12; } }

  setLight(l: SessionLight) { this.light = l; }

  // ---- particles ----
  burst(x: number, y: number, z: number, n: number, col = 0xffc247, v = 14) { if (this.quality < 0.5) n = Math.ceil(n / 2); for (let i = 0; i < n && this.sp.length < 90; i++) { const a = Math.random() * 6.28, u = Math.random(); this.sp.push({ x, y, z, vx: Math.cos(a) * v * (0.3 + u), vy: Math.sin(a) * v * (0.3 + u), vz: 5 + Math.random() * v, t: 0, T: 0.35 + Math.random() * 0.4, c: new THREE.Color(Math.random() < 0.35 ? 0xfff3c8 : col), s: 0.6 + Math.random() }); } }
  private m4 = new THREE.Matrix4(); private q4 = new THREE.Quaternion(); private e4 = new THREE.Euler();
  private updateSparks(dt: number) {
    let n = 0; for (let i = this.sp.length - 1; i >= 0; i--) { const p = this.sp[i]; p.t += dt; if (p.t > p.T) { this.sp.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 40 * dt; if (p.z < 0.1) { p.z = 0.1; p.vz *= -0.4; } }
    for (const p of this.sp) { const k = (1 - p.t / p.T) * p.s; this.e4.set(0, Math.atan2(p.vy, p.vx), 0.4); this.q4.setFromEuler(this.e4); this.m4.compose(V(p.x, p.y, p.z), this.q4, new THREE.Vector3(k * 2.2, k * 0.55, k * 0.55)); this.sparks.setMatrixAt(n, this.m4); this.sparks.setColorAt(n, p.c); n++; }
    this.sparks.count = n; this.sparks.instanceMatrix.needsUpdate = true; if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
  }

  // ---- ball ----
  private ballView(i: number) {
    while (this.balls.length <= i) {
      const g = new THREE.Group(), mat = new THREE.ShaderMaterial({ uniforms: { map: { value: this.texs.ball }, uGi: SHARED.uGi, uC: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 0 }, uS: { value: 0 } }, vertexShader: 'varying vec3 n; void main(){ n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; uniform sampler2D map; uniform float uGi,uK,uS; uniform vec3 uC; void main(){ float c=cos(uS*.12)*1., s=sin(uS*.12)*.12; vec2 q=n.xy; q.x+=s*(1.-dot(q,q)); vec3 t=texture2D(map,q*.468+.5).rgb; float l=dot(t,vec3(.4,.45,.15)); t=mix(t,uC*(l*1.25+.06),uK); t=mix(t,vec3(1.,.98,.9),smoothstep(.93,.99,dot(n,normalize(vec3(.42,.62,.66))))); gl_FragColor=vec4(t*(.7+.38*uGi)+.04,1.); }' });
      g.add(new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 20), mat)); g.add(new THREE.Mesh(new THREE.SphereGeometry(BALL_R + 0.09, 18, 12), new THREE.MeshBasicMaterial({ color: 0x04050d, side: THREE.BackSide })));
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(BALL_R * 1.15, 18), new THREE.MeshBasicMaterial({ color: 0x02030a, transparent: true, opacity: 0.55, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 3;
      // a cream ring shows through anything that would hide the ball
      const ghost = new THREE.Mesh(new THREE.RingGeometry(BALL_R * 0.86, BALL_R * 1.2, 26), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.85, depthFunc: THREE.GreaterDepth, depthWrite: false })); ghost.renderOrder = 9;
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 2 * 3), 3)); const col = new Float32Array(16 * 2 * 4); for (let k = 0; k < 16; k++) for (const j of [0, 1]) { const f = 1 - k / 15; col.set([1, 0.72 + 0.2 * f, 0.3 + 0.5 * f, f * f * 0.6], (k * 2 + j) * 4); } tg.setAttribute('color', new THREE.BufferAttribute(col, 4)); const ix: number[] = []; for (let k = 0; k < 15; k++) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); tg.setIndex(ix);
      const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); trail.frustumCulled = false; trail.renderOrder = 4;
      this.scene.add(g, shadow, ghost, trail); this.balls.push({ g, mat, shadow, ghost, trail, hist: [] });
    }
    return this.balls[i];
  }
  private updateBalls() {
    const s = this.s!, list = s.pf.world.balls, carrying = s.carry.carries; let n = 0; this.beam.visible = false;
    const FIN: Record<string, [number, number, number, number]> = { chrome: [1, 1, 1, 0], gold: [1, 0.78, 0.3, 0.85], ember: [1, 0.42, 0.16, 0.85], jade: [0.35, 0.95, 0.7, 0.8], midnight: [0.45, 0.5, 1, 0.8], eightball: [0.16, 0.16, 0.2, 0.7] };
    for (const b of list) {
      if (b.state === 'dead') continue; const v = this.ballView(n++), c = carrying.find(c => c.ball === b), lift = c ? 0 : b.layer && b.state !== 'rail' ? DECK_Z : 0, z = b.z + lift;
      v.g.visible = v.ghost.visible = v.shadow.visible = true; v.g.position.copy(V(b.x, b.y, z)); v.ghost.position.copy(v.g.position); v.ghost.quaternion.copy(this.cam.quaternion);
      const sh = b.layer && b.state !== 'rail' ? DECK_Z + 0.05 : 0.035; v.shadow.position.copy(V(b.x + (z - BALL_R) * 0.12, b.y - (z - BALL_R) * 0.12, sh)); const k = 1 + (z - sh) * 0.05; v.shadow.scale.setScalar(k); (v.shadow.material as THREE.MeshBasicMaterial).opacity = b.state === 'held' && !c ? 0 : Math.max(0.15, 0.6 - (z - sh) * 0.05);
      const f = b.fake ? [0.15, 0.13, 0.2, 1] : FIN[this.skin.ball] ?? FIN.chrome; v.mat.uniforms.uC.value.set(f[0], f[1], f[2]); v.mat.uniforms.uK.value = f[3]; v.mat.uniforms.uS.value += (Math.abs(b.vx) + Math.abs(b.vy)) * 0.004;
      if (c && c.phase !== 'drop') { this.beam.visible = true; this.beam.position.copy(V(b.x, b.y, z + 4.6)); }
      const h = v.hist; if (h.length && Math.hypot(h[0] - b.x, h[1] - b.y) > 9) h.length = 0; h.unshift(b.x, b.y, z); if (h.length > 48) h.length = 48;
      const sp = Math.hypot(b.vx, b.vy), pa = v.trail.geometry.getAttribute('position') as THREE.BufferAttribute, w0 = Math.min(1, Math.max(0, (sp - 25) / 60)) * BALL_R * 0.92;
      v.trail.visible = w0 > 0.02 && b.state !== 'held';
      if (v.trail.visible) { for (let q = 0; q < 16; q++) { const a = Math.min(h.length / 3 - 1, q), d = Math.min(h.length / 3 - 1, q + 1), x = h[a * 3], y = h[a * 3 + 1]; let dx = h[Math.max(0, a - 1) * 3] - h[d * 3], dy = h[Math.max(0, a - 1) * 3 + 1] - h[d * 3 + 1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const w = w0 * (1 - q / 16), hz = h[a * 3 + 2]; pa.setXYZ(q * 2, x - dy * w, hz, -(y + dx * w)); pa.setXYZ(q * 2 + 1, x + dy * w, hz, -(y - dx * w)); } pa.needsUpdate = true; }
    }
    for (let i = n; i < this.balls.length; i++) { const v = this.balls[i]; v.g.visible = v.ghost.visible = v.shadow.visible = v.trail.visible = false; v.hist.length = 0; }
  }

  // ---- camera ----
  resize(w: number, h: number, dpr: number) { this.w = w; this.h = h; SHARED.uDpr.value = dpr * this.quality; this.r.setPixelRatio(dpr * this.quality); this.r.setSize(w, h, false); this.glow.size(w * dpr * this.quality, h * dpr * this.quality); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.fit(); (this.backdrop.material as THREE.ShaderMaterial).uniforms.uA.value = w / h; }

  /** Finds the closest camera that still shows the entire table inside the part of the screen the HUD leaves free. */
  fit() {
    const el = this.mode === 'overhead' ? 89 : this.w / this.h > 0.9 ? 56 : 63, a = (el * Math.PI) / 180, dir = new THREE.Vector3(0, Math.sin(a), Math.cos(a));
    const pts = [[-10.6, -1.6, 0], [12, -1.6, 0], [-10.6, 43, 2], [12, 43, 2], [-10.6, -1.6, 2], [12, -1.6, 2]].map(p => V(p[0], p[1], p[2])), c = this.cam, v = new THREE.Vector3();
    c.clearViewOffset(); const top = 1 - this.hudTop * 2, bot = -1 + this.hudBottom * 2; let d = 120, shift = 0;
    const ext = (dist: number, sh: number) => { const L = V(0.7, 20.5 + sh); c.position.copy(L).addScaledVector(dir, dist); c.lookAt(L); c.updateMatrixWorld(); let x = 0, y0 = 9, y1 = -9; for (const p of pts) { v.copy(p).project(c); x = Math.max(x, Math.abs(v.x)); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x, y0, y1 }; };
    let lo = 40, hi = 500; for (let i = 0; i < 26; i++) { d = (lo + hi) / 2; const e = ext(d, 0); if (e.x > 0.995 || e.y1 - e.y0 > top - bot) lo = d; else hi = d; } d = hi;
    let a0 = -30, a1 = 40; for (let i = 0; i < 26; i++) { shift = (a0 + a1) / 2; const e = ext(d, shift); const room = top - bot - (e.y1 - e.y0); if (e.y0 > bot + room * 0.25) a0 = shift; else a1 = shift; }
    this.base.look.copy(V(0.7, 20.5 + shift)); this.base.pos.copy(this.base.look).addScaledVector(dir, d);
    this.pos.copy(this.base.pos); this.look.copy(this.base.look);
  }
  setMode(m: CamMode) { this.mode = m; const p = this.pos.clone(), l = this.look.clone(); this.fit(); this.pos.copy(p); this.look.copy(l); }

  private camera(dt: number) {
    const s = this.s!, tr = s.trans.active, P = this.base.pos.clone(), L = this.base.look.clone();
    if (this.mode === 'follow' && !tr) {
      const b = s.pf.world.balls.filter(b => !b.fake && b.state !== 'dead'); const y = b.length ? Math.max(4, Math.min(36, Math.min(...b.map(b => b.y)) * 0.75 + b.reduce((a, c) => a + c.y, 0) / b.length * 0.25)) : 10;
      const x = b.length === 1 ? b[0].x * 0.25 : 0; const k = 1 - Math.exp(-dt * 3.2); this.follow.lerp(V(x, Math.max(9, y * 0.72 + 2)), k); const wide = Math.max(1, 0.5 / (this.w / this.h)); L.copy(this.follow); P.copy(this.follow).add(new THREE.Vector3(0, 40 * wide, 24 * wide));
    }
    this.cine += ((tr ? 1 : 0) - this.cine) * Math.min(1, dt * 2.2);
    if (this.cine > 0.01) { const t = this.time * 0.35, k = this.cine * this.cine * (3 - 2 * this.cine), dist = this.base.pos.distanceTo(this.base.look); const Lc = V(0.5, 24), Pc = new THREE.Vector3(Math.sin(t * 1.4) * dist * 0.28, dist * 0.5, -24 + dist * 0.62); P.lerp(Pc, k * 0.8); L.lerp(Lc, k * 0.8); }
    const k = 1 - Math.exp(-dt * 7); this.pos.lerp(P, k); this.look.lerp(L, k);
    this.shake = Math.max(0, this.shake - dt * 3); const q = this.shakeOn ? this.shake * this.shake * 0.7 : 0;
    this.cam.position.copy(this.pos); this.cam.position.x += (Math.random() - 0.5) * q; this.cam.position.y += (Math.random() - 0.5) * q; this.cam.lookAt(this.look);
  }

  project(x: number, y: number, z = 1): [number, number] { const v = V(x, y, z).project(this.cam); return [(v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h]; }

  frame(dt: number) {
    const s = this.s; if (!s) return; this.r.info.reset(); this.time += dt; SHARED.uTime.value = this.time; const pf = s.pf;
    const all = new Set<Device>([...pf.base, ...pf.devices, ...pf.leaving]);
    const pal = pf.env.pal;
    for (const [d, v] of this.views) if (!all.has(d)) { this.scene.remove(v.group); v.dispose(); this.views.delete(d); }
    for (const d of all) { let v = this.views.get(d); if (!v) { v = buildView(d, pal, n => this.texs[n] ?? null); this.views.set(d, v); this.scene.add(v.group); if (!pf.base.includes(d) && s.trans.active && this.lampDirty !== pf.env.id) { this.lampDirty = pf.env.id; this.buildLamps(pf); (this.backdrop.material as THREE.ShaderMaterial).uniforms.map.value = this.texs[pf.env.art.key + '-s'] ?? this.texs[pf.env.art.key]; } } v.update(dt, this.time); }
    for (const f of this.flips) { const k = f.side < 0 ? pf.left : pf.right; f.m.group.rotation.y = k.a; }
    // slabs
    if (this.nextTex) {
      let done = true;
      this.slabs.forEach((k, i) => { const start = 0.75 + i * 0.2; if (s.trans.t > start && k.t < 1) k.t = Math.min(1, k.t + dt * 1.15); if (k.t < 1) done = false; const e = k.t * k.t * (3 - 2 * k.t); k.pivot.rotation.x = Math.PI * e; k.pivot.position.y = -0.12 - Math.sin(e * Math.PI) * 2.6; });
      if (done || !s.trans.active && s.trans.t > 3) this.endTransform();
    }
    // lamps
    if (this.lampGeo) {
      const c = this.lampGeo.getAttribute('c') as THREE.BufferAttribute, A = c.array as Float32Array;
      for (const L of this.lampOf) { const st = this.lampFor(L.id), on = st && !s.trans.active ? (st === 1 ? 0.9 : 0.7) + 0.24 * Math.sin(this.time * (st === 1 ? 9 : 6) - L.from) : 0, k = LAMP[st] ?? LAMP[1]; for (let q = L.from; q < L.from + L.n; q++) { A[q * 4] = k[0]; A[q * 4 + 1] = k[1]; A[q * 4 + 2] = k[2]; A[q * 4 + 3] = on; } }
      c.needsUpdate = true;
    }
    this.updateLabels(dt, !!s.trans.active);
    if (this.lowGo && s.trans.t > 0.9) { const u = this.lowMat.uniforms; u.uX.value = Math.min(1, u.uX.value + dt * 0.9); if (u.uX.value >= 1) { u.map.value = u.m2.value; u.uX.value = 0; this.lowGo = 0; } }
    // general illumination
    const giT = this.light === 'blues' ? 0.18 : this.light === 'midnight' ? 0.72 + 0.28 * Math.sin(this.time * 7) : pf.tilted ? 0.05 : s.trans.active ? 0.6 : 1; this.gi += (giT - this.gi) * Math.min(1, dt * 4); SHARED.uGi.value = this.gi;
    const T = this.light === 'midnight' ? [0.86, 0.86, 1.18] : this.light === 'wanted' ? [1.12, 0.82, 0.82] : this.light === 'blues' ? [0.8, 0.9, 1.25] : [1, 1, 1]; this.tint.lerp(new THREE.Vector3(...(T as [number, number, number])), Math.min(1, dt * 3)); SHARED.uTint.value.copy(this.tint); SHARED.uFlashAll.value = Math.max(0, SHARED.uFlashAll.value - dt * 3);
    this.updateBalls(); this.updateSparks(dt); this.camera(dt);
    const du = (this.dustQ.material as THREE.ShaderMaterial).uniforms.uA; du.value += ((s.env.dust > 0 ? 1 : 0) - du.value) * Math.min(1, dt * 1.5); this.dustQ.visible = du.value > 0.02;
    const su = (this.spot.material as THREE.ShaderMaterial).uniforms; su.uA.value += ((this.light === 'blues' ? 0.55 : 0) - su.uA.value) * Math.min(1, dt * 3); this.spot.visible = su.uA.value > 0.02;
    if (this.spot.visible) { const b = pf.world.balls[0]; if (b) { const p = this.project(b.x, b.y); su.uP.value.set(p[0] / this.w, 1 - p[1] / this.h); } const t = s.blues && pf.device(s.blues.shot); const l = t?.spec.lamp; if (l) { const p = this.project(l[0], l[1]); su.uQ.value.set(p[0] / this.w, 1 - p[1] / this.h); } else su.uQ.value.set(-9, -9); su.uR.value = this.w / this.h; }
    this.drawDebug(pf);
    if (this.glowOn && this.quality > 0.65) this.glow.render(this.scene, this.cam); else { this.r.setRenderTarget(null); this.r.render(this.scene, this.cam); }
  }
  private lampDirty = '';
  flash(k = 1) { SHARED.uFlashAll.value = Math.max(SHARED.uFlashAll.value, k); }

  private drawDebug(pf: PlayfieldManager) {
    if (this.debug) { this.scene.remove(this.debug); this.debug.geometry.dispose(); this.debug = null; } if (!this.showDebug) return;
    const p: number[] = []; const L = (ax: number, ay: number, bx: number, by: number, z: number) => p.push(ax, z, -ay, bx, z, -by);
    for (const c of pf.world.colliders) { if (!c.on) continue; const z = 1.6 + (c.layer ? DECK_Z : 0); if (c.kind) for (let k = 0; k < 14; k++) L(c.ax + Math.cos(k / 14 * 6.283) * c.r, c.ay + Math.sin(k / 14 * 6.283) * c.r, c.ax + Math.cos((k + 1) / 14 * 6.283) * c.r, c.ay + Math.sin((k + 1) / 14 * 6.283) * c.r, z); else L(c.ax, c.ay, c.bx, c.by, z); }
    for (const r of pf.world.rails) if (r.on) for (let k = 1; k < r.n; k++) p.push(r.pts[k * 3 - 3], r.pts[k * 3 - 1] + 0.6, -r.pts[k * 3 - 2], r.pts[k * 3], r.pts[k * 3 + 2] + 0.6, -r.pts[k * 3 + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.debug = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x39ff88, depthTest: false })); this.debug.renderOrder = 30; this.debug.frustumCulled = false; this.scene.add(this.debug);
  }
}
export type SessionLight = 'normal' | 'blues' | 'midnight' | 'wanted';
void PX;
