import * as THREE from 'three';
import type { P } from '../playfield/types';

/** Table space (x right, y up the table, z above the wood) to three.js space. */
export const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, z, -y);
export const hex = (c: string | number) => new THREE.Color(c).convertLinearToSRGB();
const C = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as const; };

/** Opts: e = self-lit amount 0..1, m = chrome amount 0..1 */
export interface Paint { c: string; e?: number; m?: number }
const paint = (p: string | Paint): Paint => (typeof p === 'string' ? { c: p } : p);
export const CHROME: Paint = { c: '#c9cfda', m: 1 }, GOLD: Paint = { c: '#f0b84a', m: 1 }, AMBER: Paint = { c: '#ffc247', e: 1 }, CREAM = '#fbe8c0', RED = '#e0281c', NAVY = '#101538', INK = '#05060f';

/** Accumulates flat-shaded parts with per-vertex paint so a whole mechanism draws in one call plus its outline. */
export class Ink {
  pos: number[] = []; nor: number[] = []; sn: number[] = []; col: number[] = []; mat: number[] = [];
  private M = new THREE.Matrix4(); private stack: THREE.Matrix4[] = [];
  push(x = 0, y = 0, z = 0, rotZ = 0, s = 1) { this.stack.push(this.M.clone()); const m = new THREE.Matrix4().makeRotationY(rotZ).scale(new THREE.Vector3(s, s, s)); m.setPosition(x, z, -y); this.M.multiply(m); return this; }
  pop() { this.M = this.stack.pop()!; return this; }

  /** triangles given in table space with a centre used to grow the outline from */
  tris(pts: number[][], p: string | Paint, centre?: number[]) {
    const { c, e = 0, m = 0 } = paint(p), k = C(c), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < pts.length; i += 3) {
      a.copy(V(pts[i][0], pts[i][1], pts[i][2])).applyMatrix4(this.M); b.copy(V(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2])).applyMatrix4(this.M); d.copy(V(pts[i + 2][0], pts[i + 2][1], pts[i + 2][2])).applyMatrix4(this.M);
      n.copy(b).sub(a).cross(d.clone().sub(a)).normalize();
      const cc = centre ? V(centre[0], centre[1], centre[2]).applyMatrix4(this.M) : null;
      for (const v of [a, b, d]) {
        this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z);
        const s = cc ? v.clone().sub(cc).normalize() : n; this.sn.push(s.x, s.y, s.z);
        this.col.push(k[0], k[1], k[2]); this.mat.push(e, m);
      }
    }
    return this;
  }
  /** extruded outline, table-space polygon (any winding) */
  prism(pts: P[], z0: number, z1: number, side: string | Paint, top: string | Paint = side, inset = 0) {
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const P = area < 0 ? [...pts].reverse() : pts, n = P.length;
    let cx = 0, cy = 0; for (const p of P) { cx += p[0] / n; cy += p[1] / n; }
    const T = P.map(p => { const dx = cx - p[0], dy = cy - p[1], l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * inset, p[1] + dy / l * inset] as P; });
    const c = [cx, cy, (z0 + z1) / 2];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ta = T[i], tb = T[(i + 1) % n]; this.tris([[a[0], a[1], z0], [b[0], b[1], z0], [tb[0], tb[1], z1], [a[0], a[1], z0], [tb[0], tb[1], z1], [ta[0], ta[1], z1]], side, c); }
    const f = THREE.ShapeUtils.triangulateShape(T.map(p => new THREE.Vector2(p[0], p[1])), []);
    const cap: number[][] = []; for (const t of f) cap.push([...T[t[0]], z1], [...T[t[1]], z1], [...T[t[2]], z1]);
    return this.tris(cap, top, c);
  }
  box(x: number, y: number, w: number, d: number, z0: number, z1: number, side: string | Paint, top: string | Paint = side, rot = 0, inset = 0) {
    const c = Math.cos(rot), s = Math.sin(rot), q = ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as P[]).map(([a, b]) => [x + a * c - b * s, y + a * s + b * c] as P);
    return this.prism(q, z0, z1, side, top, inset);
  }
  cyl(x: number, y: number, r0: number, r1: number, z0: number, z1: number, side: string | Paint, top: string | Paint = side, n = 18) {
    const c = [x, y, (z0 + z1) / 2], t: number[][] = [], k: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)];
      t.push([x + A[0] * r0, y + A[1] * r0, z0], [x + B[0] * r0, y + B[1] * r0, z0], [x + B[0] * r1, y + B[1] * r1, z1], [x + A[0] * r0, y + A[1] * r0, z0], [x + B[0] * r1, y + B[1] * r1, z1], [x + A[0] * r1, y + A[1] * r1, z1]);
      if (r1 > 0) k.push([x, y, z1], [x + A[0] * r1, y + A[1] * r1, z1], [x + B[0] * r1, y + B[1] * r1, z1]);
    }
    this.tris(t, side, c); if (k.length) this.tris(k, top, c); return this;
  }
  ball(x: number, y: number, z: number, r: number, p: string | Paint, n = 10, squash = 1, bumpy = 0) {
    const R = (i: number, j: number) => 1 + (bumpy ? Math.sin(i * 3.1 + j * 5.7) * bumpy : 0);
    const at = (i: number, j: number) => { const a = (j / n) * Math.PI, b = ((i % n) / n) * Math.PI * 2, k = r * R(i % n, j); return [x + Math.sin(a) * Math.cos(b) * k, y + Math.sin(a) * Math.sin(b) * k, z + Math.cos(a) * k * squash]; };
    const t: number[][] = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) t.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
    return this.tris(t, p, [x, y, z]);
  }
  /** round tube along 3D points */
  tube(pts: number[][], r: number, p: string | Paint, n = 6) {
    const rings: number[][][] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const u = new THREE.Vector3(-t.y, t.x, 0); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const v = t.clone().cross(u);
      rings.push(Array.from({ length: n }, (_, k) => { const q = (k / n) * Math.PI * 2, c = Math.cos(q) * r, s = Math.sin(q) * r; return [pts[i][0] + u.x * c + v.x * s, pts[i][1] + u.y * c + v.y * s, pts[i][2] + u.z * c + v.z * s]; }));
    }
    for (let i = 1; i < rings.length; i++) { const A = rings[i - 1], B = rings[i], c = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2, (pts[i][2] + pts[i - 1][2]) / 2], t: number[][] = []; for (let k = 0; k < n; k++) { const l = (k + 1) % n; t.push(A[k], A[l], B[l], A[k], B[l], B[k]); }
      // outline grows straight out from the axis
      const st = this.sn.length; this.tris(t, p, c); void st; }
    return this;
  }
  /** standing sign facing the player; sheared back a little so it reads from above */
  plate(x: number, y: number, w: number, z0: number, z1: number, th: number, face: string | Paint, side: string | Paint = NAVY, rot = 0) { return this.box(x, y, w, th, z0, z1, face, side, rot); }

  get empty() { return !this.pos.length; }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('sn', new THREE.Float32BufferAttribute(this.sn, 3));
    g.setAttribute('col', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('mt', new THREE.Float32BufferAttribute(this.mat, 2));
    return g;
  }
}

export const SHARED = { uTime: { value: 0 }, uGi: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uDpr: { value: 1 }, uFlashAll: { value: 0 } };

export function inkMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...SHARED, uFlash: { value: 0 }, uGlow: { value: 0 } },
    vertexShader: `attribute vec3 col; attribute vec2 mt; varying vec3 vC; varying vec2 vM; varying vec3 vN; varying vec3 vP;
      void main(){ vC=col; vM=mt; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec3 vC; varying vec2 vM; varying vec3 vN; varying vec3 vP; uniform float uTime,uGi,uDpr,uFlash,uGlow,uFlashAll; uniform vec3 uTint;
      void main(){ vec3 N=normalize(vN); vec3 E=normalize(cameraPosition-vP); vec3 L=normalize(vec3(-.45,.8,.42));
        float d=dot(N,L); vec2 q=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/(4.2*uDpr); float dots=length(fract(q)-.5);
        float band=smoothstep(.62,.6,1.-d); float mid=step(.08,d); 
        vec3 sh=vC*vec3(.36,.34,.56); vec3 md=mix(vC*vec3(.66,.62,.78),vC,step(dots,(d-.08)*.95));
        vec3 c=mix(sh,mix(md,vC*1.06,band),mid);
        if(vM.y>.5){ vec3 R=reflect(-E,N); float t=R.y*.5+.5; float s=sin(vP.x*1.7+vP.z*1.1+R.x*3.)*.06; t+=s;
          vec3 k=t<.34?vec3(.05,.06,.17):t<.46?vC*.42:t<.6?vec3(1.,.72,.28)*mix(vec3(1.),vC,.4):t<.78?vC*.78:t<.9?vC:vec3(1.,.97,.86); c=k; }
        c*=mix(vec3(.30,.32,.5),vec3(1.),uGi)*uTint;
        c=mix(c,vC*(1.05+.25*sin(uTime*2.+vP.x*2.+vP.z)),vM.x*mix(.75,1.,uGi));
        c+=vC*vM.x*uGlow; c+=vec3(1.,.86,.55)*(uFlash*.55+uFlashAll*.25);
        gl_FragColor=vec4(c,1.); }`,
  });
}
const outlines = new Map<number, THREE.ShaderMaterial>();
export function outlineMaterial(k = 1): THREE.ShaderMaterial {
  let o = outlines.get(k); if (o) return o; outlines.set(k, o = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uW: { value: 0.075 * k } },
    vertexShader: `attribute vec3 sn; uniform float uW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*sn); float d=length(cameraPosition-w.xyz); w.xyz+=n*uW*clamp(d/60.,.5,1.5); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `void main(){ gl_FragColor=vec4(.02,.023,.06,1.); }`,
  })); return o;
}

export interface InkMesh { group: THREE.Group; mat: THREE.ShaderMaterial; geo: THREE.BufferGeometry }
export function inkMesh(i: Ink, line: boolean | number = true): InkMesh {
  const geo = i.build(), mat = inkMaterial(), group = new THREE.Group();
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; group.add(m);
  if (line) { const o = new THREE.Mesh(geo, outlineMaterial(line === true ? 1 : line)); o.frustumCulled = false; group.add(o); }
  return { group, mat, geo };
}
