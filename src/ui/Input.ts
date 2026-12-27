export interface InputTarget { flip(side: -1 | 1, on: boolean): void; charge(p: number): void; release(p: number): void; cancel(): void; nudge(x: number, y: number): void; pause(): void; camera(): void; hasBall(): boolean; active(): boolean }

/** Keyboard, simultaneous touches and gamepads, all feeding the same few actions with no added delay. */
export class Input {
  private touches = new Map<number, { x: number; y: number; t: number; side: -1 | 1; pull: boolean; nudged: boolean }>();
  private hold: Record<string, number> = { L: 0, R: 0 }; private space = 0; private padPrev: Record<number, boolean> = {}; private padPull = 0; private padNudge = 0;
  constructor(private el: HTMLElement, private t: InputTarget) {
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.move(e)); for (const k of ['pointerup', 'pointercancel'] as const) el.addEventListener(k, e => this.up(e));
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault());
    addEventListener('keydown', e => this.key(e, true)); addEventListener('keyup', e => this.key(e, false)); addEventListener('blur', () => this.clear());
  }
  clear() { this.touches.clear(); this.hold = { L: 0, R: 0 }; this.space = 0; this.padPull = 0; this.t.flip(-1, false); this.t.flip(1, false); this.t.cancel(); }
  private side(s: -1 | 1, d: 1 | -1) { const k = s < 0 ? 'L' : 'R'; const was = this.hold[k]; this.hold[k] = Math.max(0, was + d); if (!was && d > 0) this.t.flip(s, true); if (was && !this.hold[k]) this.t.flip(s, false); }

  private down(e: PointerEvent) {
    if (!this.t.active()) return; e.preventDefault(); try { this.el.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    const side = e.clientX < innerWidth / 2 ? -1 : 1; this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), side, pull: false, nudged: false }); this.side(side, 1);
  }
  private move(e: PointerEvent) {
    const p = this.touches.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = performance.now() - p.t;
    if (this.t.hasBall() && dy > 16 && dy > Math.abs(dx)) p.pull = true;
    if (p.pull) { this.t.charge(Math.min(1, Math.max(0, dy - 16) / Math.min(190, innerHeight * 0.24))); return; }
    if (!p.nudged && dt < 230 && !this.t.hasBall()) { if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) { p.nudged = true; this.t.nudge(Math.sign(dx), 0.25); } else if (dy < -52 && -dy > Math.abs(dx) * 1.4) { p.nudged = true; this.t.nudge(0, 1); } }
  }
  private up(e: PointerEvent) { const p = this.touches.get(e.pointerId); if (!p) return; this.touches.delete(e.pointerId); if (p.pull) this.t.release(Math.min(1, Math.max(0, e.clientY - p.y - 16) / Math.min(190, innerHeight * 0.24))); this.side(p.side, -1); }

  private key(e: KeyboardEvent, on: boolean) {
    if (!this.t.active()) { if (on && e.code === 'Escape') this.t.pause(); return; } if (e.repeat) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; }
    switch (e.code) {
      case 'ShiftLeft': case 'KeyA': this.side(-1, on ? 1 : -1); break; case 'ShiftRight': case 'KeyD': this.side(1, on ? 1 : -1); break;
      case 'Space': e.preventDefault(); if (on) this.space = performance.now(); else if (this.space) { this.t.release(this.sp()); this.space = 0; } break;
      case 'ArrowLeft': if (on) { e.preventDefault(); this.t.nudge(-1, 0.25); } break; case 'ArrowRight': if (on) { e.preventDefault(); this.t.nudge(1, 0.25); } break; case 'ArrowUp': if (on) { e.preventDefault(); this.t.nudge(0, 1); } break; case 'ArrowDown': if (on) { e.preventDefault(); this.t.nudge(0, -0.5); } break;
      case 'Escape': case 'KeyP': if (on) this.t.pause(); break; case 'KeyC': if (on) this.t.camera(); break;
    }
  }
  private sp() { return Math.min(1, (performance.now() - this.space) / 1100); }

  /** called every frame: held plunger and gamepads (standard mapping covers Xbox and PlayStation) */
  poll(menu: boolean) {
    if (this.space && !menu) this.t.charge(this.sp());
    const pads = navigator.getGamepads?.() ?? []; const g = [...pads].find(p => p && p.connected); if (!g) return;
    const b = (i: number) => !!g.buttons[i]?.pressed || (g.buttons[i]?.value ?? 0) > 0.35, ed = (i: number) => { const n = b(i), w = this.padPrev[i]; this.padPrev[i] = n; return n === !!w ? 0 : n ? 1 : -1; };
    if (menu) { const f = [...document.querySelectorAll<HTMLElement>('#ui button:not([disabled]),#ui [tabindex="0"],#hud .choice button')].filter(e => e.offsetParent || e instanceof SVGElement); const i = f.indexOf(document.activeElement as HTMLElement); if (ed(13) > 0 || ed(15) > 0) f[(i + 1) % f.length]?.focus(); if (ed(12) > 0 || ed(14) > 0) f[(i - 1 + f.length) % f.length]?.focus(); if (ed(0) > 0) { const a = (document.activeElement as HTMLElement | null) && i >= 0 ? f[i] : f[0]; a?.dispatchEvent(new MouseEvent('click', { bubbles: true })); } if (ed(9) > 0) this.t.pause(); return; }
    for (const [i, s] of [[4, -1], [6, -1], [14, -1], [5, 1], [7, 1], [1, 1]] as [number, -1 | 1][]) { const d = ed(i); if (d) this.side(s, d as 1 | -1); }
    const a = ed(0); if (a > 0) this.padPull = performance.now(); if (b(0) && this.padPull) this.t.charge(Math.min(1, (performance.now() - this.padPull) / 1100)); if (a < 0 && this.padPull) { this.t.release(Math.min(1, (performance.now() - this.padPull) / 1100)); this.padPull = 0; }
    if (ed(9) > 0) this.t.pause(); if (ed(3) > 0) this.t.camera(); const sx = g.axes[2] ?? 0, sy = g.axes[3] ?? 0, m = Math.hypot(sx, sy); if (m > 0.75 && performance.now() - this.padNudge > 420) { this.padNudge = performance.now(); this.t.nudge(Math.abs(sx) > 0.5 ? Math.sign(sx) : 0, sy < -0.5 ? 1 : 0.2); }
  }
}
