import { CLIPS } from '../data/art';
import { audio } from '../audio/AudioEngine';
import { art, el } from './dom';

/** Animated art. A painted still always sits underneath, so a slow line, a blocked video or reduced motion just shows the painting. */
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const moving = (k?: string): k is string => !!k && CLIPS.has(k) && !calm();
const clipUrl = (k: string) => art(k).replace(/\.webp.*/, '.mp4');
const ready = new Map<string, string>(), asked = new Set<string>();
/** fetch clips whole and early, so they start the moment they are needed */
export function preloadClips(keys: (string | undefined)[]) { for (const k of keys) { if (!moving(k) || asked.has(k)) continue; asked.add(k); void fetch(clipUrl(k)).then(r => (r.ok ? r.blob() : Promise.reject())).then(b => ready.set(k, URL.createObjectURL(b))).catch(() => asked.delete(k)); } }
export const clipReady = (k: string) => ready.has(k);
export const clipTag = (k: string, cls: string) => `<video class="${cls}" data-k="${k}" muted playsinline preload="auto"></video>`;
/** start a clip; it only becomes visible (class "go") once frames are really moving */
export function roll(v: HTMLVideoElement | null, rate = 1) {
  if (!v) return; const k = v.dataset.k!; const tries = [ready.get(k), clipUrl(k)].filter(Boolean) as string[]; v.muted = true;
  const go = () => { const u = tries.shift(); if (!u) { v.remove(); return; } v.src = u; v.playbackRate = v.defaultPlaybackRate = rate; void v.play().catch(() => {}); };
  v.addEventListener('playing', () => v.classList.add('go'), { once: true });
  // some hosts will not serve video in pieces, which iPhones insist on; if the direct link fails, use the whole file once it is in
  let late = false; v.addEventListener('error', () => { if (!tries.length && !late) { late = true; let n = 0; const wait = setInterval(() => { if (!v.isConnected || ++n > 40) clearInterval(wait); else if (ready.has(k)) { clearInterval(wait); tries.push(ready.get(k)!); go(); } }, 100); } else go(); });
  go();
}

/** a beat inside a shot: a sound, and optionally a jolt with its lettering */
export interface Beat { t: number; snd: string; jolt?: boolean }
/** One full-screen shot, over in a breath; a tap or any key moves on. Beats are timed from the first moving frame. Stills get a camera push instead. */
export function cutaway(key: string, o: { ms?: number; rate?: number; sfx?: string; beats?: Beat[] } = {}): Promise<void> {
  return new Promise(done => {
    const clip = moving(key), ms = o.ms ?? 1900, c = el(`<div class="cutaway ${clip ? '' : 'still'}" role="button" tabindex="0" aria-label="Continue" style="--ms:${ms}ms"><div class="shot" style="background-image:url(${art(key)})"></div>${clip ? clipTag(key, 'shot') : ''}<div class="fl"></div>${o.sfx ? `<div class="sfx">${o.sfx}</div>` : ''}</div>`);
    let over = false, started = false; const timers: number[] = [], at = (t: number, f: () => void) => timers.push(window.setTimeout(f, t));
    const end = (e?: Event) => { e?.stopPropagation(); if (over) return; over = true; timers.forEach(clearTimeout); removeEventListener('keydown', end, true); c.classList.add('out'); setTimeout(() => c.remove(), 180); done(); };
    const begin = () => { if (started || over) return; started = true; at(ms, end); for (const b of o.beats ?? []) at(b.t, () => { audio.play(b.snd, 0.9); if (b.jolt) c.classList.add('hit'); }); };
    document.body.append(c); c.addEventListener('pointerdown', end); addEventListener('keydown', end, true);
    if (clip) { const v = c.querySelector('video')!; v.addEventListener('playing', begin, { once: true }); v.addEventListener('ended', () => end()); roll(v, o.rate); setTimeout(begin, 900); } else begin();
  });
}
