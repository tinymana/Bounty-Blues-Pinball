import { portrait } from '../art/portrait';
import { FACES } from '../data/cast';
import type { Panel } from '../data/story';
import type { Bounty } from '../missions/types';
import type { Face } from '../art/portrait';
import { audio } from '../audio/AudioEngine';
import { art, el, esc } from './dom';
import { CLIPS } from '../data/art';

export const faceOf = (b: Bounty): Face => (b as Bounty & { facedata?: Face }).facedata ?? FACES[b.face as string] ?? FACES.johnny;
export const crop = (k: string, f: [number, number, number]) => `background-image:url(${art(k)});background-size:${Math.round(f[2] * 100)}% auto;background-size:max(${Math.round(f[2] * 100)}%,${Math.round(f[2] * 140)}vh * .33) auto;background-position:${Math.round(f[0] * 100)}% ${Math.round(f[1] * 100)}%;background-size:cover;transform-origin:${Math.round(f[0] * 100)}% ${Math.round(f[1] * 100)}%`;

/** Animated scenes: the painted still sits underneath and the clip fades in once it is really playing, so a slow line or a blocked video just shows the painting. */
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, moving = (k?: string) => !!k && CLIPS.has(k) && !calm(), clipUrl = (k: string) => art(k).replace(/\.webp.*/, '.mp4');
const ready = new Map<string, string>(), asked = new Set<string>();
/** fetch clips whole and early, so they start the moment their panel lands */
export function preloadClips(panels: Panel[]) { for (const p of panels) { const k = p.cut; if (!k || !moving(k) || asked.has(k)) continue; asked.add(k); void fetch(clipUrl(k)).then(r => (r.ok ? r.blob() : Promise.reject())).then(b => ready.set(k, URL.createObjectURL(b))).catch(() => asked.delete(k)); } }
function roll(v: HTMLVideoElement | null) {
  if (!v) return; const k = v.dataset.k!; const tries = [ready.get(k), clipUrl(k)].filter(Boolean) as string[]; v.muted = true;
  const go = () => { const u = tries.shift(); if (!u) { v.remove(); return; } v.src = u; void v.play().catch(() => {}); };
  v.addEventListener('playing', () => v.classList.add('go'), { once: true });
  // some hosts will not serve video in pieces, which iPhones insist on; if the direct link fails, use the whole file once it is in
  let late = false; v.addEventListener('error', () => { if (!tries.length && !late) { late = true; let n = 0; const wait = setInterval(() => { if (!v.isConnected || ++n > 40) clearInterval(wait); else if (ready.has(k)) { clearInterval(wait); tries.push(ready.get(k)!); go(); } }, 100); } else go(); });
  go();
}

function panel(p: Panel, i: number, b?: Bounty): string {
  const f = p.focus ?? [0.5, 0.5, 1], z = p.cut ? (moving(p.cut) ? `<div class="bgart cut still" style="background-image:url(${art(p.cut)})"></div><video class="bgart cut" data-k="${p.cut}" muted playsinline preload="auto"></video>` : `<div class="bgart cut" style="background-image:url(${art(p.cut)})"></div>`) : p.art ? `<div style="position:absolute;inset:0;transform:scale(${f[2]});transform-origin:${f[0] * 100}% ${f[1] * 100}%"><div class="bgart" style="background-image:url(${art(p.art)});background-position:${f[0] * 100}% ${f[1] * 100}%"></div></div>` : '<div class="lines"></div>';
  const cls = p.caption ? 'cap' : p.art || p.cut ? 'art' : i % 2 ? 'l' : '';
  return `<div class="panel ${cls}" style="--dx:${i % 2 ? '-60px' : '60px'}">${z}${p.face ? portrait(p.face === '__b' && b ? faceOf(b) : FACES[p.face]) : ''}${p.text ? `<div class="bub">${p.who ? `<b>${esc(p.who)}</b>` : ''}${esc(p.text)}</div>` : ''}${p.sfx ? `<div class="sfx">${esc(p.sfx)}</div>` : ''}</div>`;
}

/** Comic pages: panels slam in one at a time, a tap hurries them along, Skip ends the scene. */
export function playComic(root: HTMLElement, panels: Panel[], perPage = 3, b?: Bounty): Promise<void> {
  return new Promise(done => {
    const land = innerWidth > innerHeight; const n = land ? 2 : perPage; let page = 0, shown = 0, timer = 0;
    const box = el('<div class="comic" role="button" tabindex="0" aria-label="Next panel"></div>'); root.append(box);
    const end = () => { clearTimeout(timer); removeEventListener('keydown', key, true); box.remove(); done(); };
    const draw = () => { const ps = panels.slice(page * n, page * n + n); box.style.gridTemplateRows = land ? '1fr' : ps.map((_, i) => (i === page % 2 ? '1.25fr' : '1fr')).join(' '); box.style.gridTemplateColumns = land ? `repeat(${ps.length},1fr)` : '1fr'; box.innerHTML = ps.map((p, i) => panel(p, i + page, b)).join('') + '<button class="skip">Skip</button>'; box.querySelector('.skip')!.addEventListener('click', e => { e.stopPropagation(); end(); }); shown = 0; next(); };
    const next = () => { clearTimeout(timer); const ps = box.querySelectorAll('.panel'); if (shown < ps.length) { ps[shown].classList.add('on'); roll(ps[shown].querySelector('video')); const p = panels[page * n + shown]; audio.play('land', 0.5, 1 + shown * 0.08); if (p.who && !p.nova) audio.chatter(p.text, p.who.length % 2 ? 0.85 : 1.15); shown++; if (shown < ps.length) timer = window.setTimeout(next, Math.max(moving(p.cut) ? 3400 : 0, 1500 + p.text.length * 24)); return; } if ((page + 1) * n < panels.length) { page++; draw(); } else end(); };
    const key = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === 'Escape') { e.stopPropagation(); end(); } else if (['Space', 'Enter', 'ArrowRight'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); next(); } };
    preloadClips(panels); box.addEventListener('click', next); addEventListener('keydown', key, true); draw();
  });
}

const SIDE = ['Side A', 'Side B'];
/** jazz-sleeve episode card before a hunt */
export function episodeCard(root: HTMLElement, b: Bounty, track: number, artKey: string): Promise<void> {
  return new Promise(done => {
    const f = faceOf(b), c = el(`<div class="epi" role="button" tabindex="0" aria-label="Start" style="--bgc:${f.bg2 ?? '#f2541b'}"><div class="strip" style="background-image:url(${art(artKey)});background-position:50% 35%"></div>${portrait(f)}<div class="no">${SIDE[(track + 1) % 2]}, track ${String(Math.ceil(track / 2)).padStart(2, '0')}</div><h1>${esc(b.episode)}</h1><div class="meta">featuring<b>${esc(b.name)}</b></div></div>`);
    root.append(c); audio.fanfare(false); let over = false; const end = () => { if (over) return; over = true; removeEventListener('keydown', end, true); c.remove(); done(); };
    c.addEventListener('click', end); addEventListener('keydown', end, true); setTimeout(end, 4200);
  });
}
