import * as THREE from 'three';
/** Neon glow: saturated light sources bleed, cream and chrome stay crisp. Three quarter-size passes, skipped on slow phones. */
export class Glow {
  private full: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private quad: THREE.Mesh;
  private pick: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private mix: THREE.ShaderMaterial; strength = 0.85;
  constructor(private r: THREE.WebGLRenderer) {
    const o = { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false }; this.full = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false }); this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o);
    const vs = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', mk = (uniforms: Record<string, THREE.IUniform>, fs: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: 'varying vec2 u; ' + fs, depthTest: false, depthWrite: false });
    this.pick = mk({ m: { value: null }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D m; uniform vec2 p; vec3 g(vec2 q){ vec3 c=texture2D(m,q).rgb; float l=dot(c,vec3(.32,.56,.12)),x=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)),s=(x-n)/max(x,.01); float k=smoothstep(.5,.78,l)*smoothstep(.4,.7,s)+smoothstep(.93,1.,x)*smoothstep(.55,.85,s)*.45; return c*k; } void main(){ gl_FragColor=vec4((g(u+p*vec2(-1.,-1.))+g(u+p*vec2(1.,-1.))+g(u+p*vec2(-1.,1.))+g(u+p*vec2(1.,1.)))*.25,1.); }');
    this.blur = mk({ m: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D m; uniform vec2 d; void main(){ vec3 c=texture2D(m,u).rgb*.227; c+=(texture2D(m,u+d*1.385).rgb+texture2D(m,u-d*1.385).rgb)*.316; c+=(texture2D(m,u+d*3.231).rgb+texture2D(m,u-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }');
    this.mix = mk({ m: { value: null }, b: { value: null }, k: { value: 1 } }, 'uniform sampler2D m,b; uniform float k; void main(){ vec3 c=texture2D(m,u).rgb,g=texture2D(b,u).rgb*k; c=c+g*(1.-c*.55); vec2 q=u-.5; c*=1.-dot(q,q)*.28; gl_FragColor=vec4(c,1.); }');
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mix); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  size(w: number, h: number) { w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h)); this.full.setSize(w, h); this.a.setSize(w >> 2, h >> 2); this.b.setSize(w >> 2, h >> 2); this.pick.uniforms.p.value.set(1 / w, 1 / h); }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene: THREE.Scene, cam: THREE.Camera) {
    const { r, a, b } = this; r.setRenderTarget(this.full); r.render(scene, cam);
    this.pick.uniforms.m.value = this.full.texture; this.pass(this.pick, a);
    for (const s of [1, 2.4]) { this.blur.uniforms.m.value = a.texture; this.blur.uniforms.d.value.set(s / a.width, 0); this.pass(this.blur, b); this.blur.uniforms.m.value = b.texture; this.blur.uniforms.d.value.set(0, s / a.height); this.pass(this.blur, a); }
    this.mix.uniforms.m.value = this.full.texture; this.mix.uniforms.b.value = a.texture; this.mix.uniforms.k.value = this.strength; this.pass(this.mix, null);
  }
}
