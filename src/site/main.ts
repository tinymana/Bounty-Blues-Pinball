import '@fontsource/bowlby-one/latin-400.css'; import '@fontsource/barlow-condensed/latin-500.css'; import '@fontsource/barlow-condensed/latin-700.css'; import '@fontsource/barlow-condensed/latin-800-italic.css';
import './site.css';
import { portrait } from '../art/portrait'; import { FACES } from '../data/cast'; import { shipSvg } from '../art/ship'; import { BOUNTIES } from '../data/bounties'; import { money } from '../career/career';
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const CHASE: [string, string, string][] = [
  ['club', 'It starts in a jazz club', 'Johnny Static runs pirate radio from a basement bar. Hit the jukebox, drop his bodyguards, shoot the stage door.'],
  ['streets', 'The walls fold away', 'A magnet lifts the ball. The floor flips over in slabs, buildings rise out of the playfield and the roads unroll into ramps. Then the ball drops back in.'],
  ['freeway', 'Now you are on the freeway', 'Traffic crosses your shots. Swing left, swing right, catch his van before the spaceport. Shoot well enough and you cut across the rooftops and skip all of this.'],
  ['spaceport', 'Security shuts the hangar', 'Knock down both banks of guards and the doors open for real. There is nothing painted on. If you can see it, the ball can hit it.'],
  ['orbit', 'He makes it to orbit', 'Asteroids are bumpers. Gravity is lighter. His ship flies on its own, so lead your shot and take out the engines.'],
  ['boarding', 'So you board him', 'His ship opens and a second table comes up out of it, with its own flippers. Same ball, same score, same chase.'],
];
$('#cab').innerHTML = CHASE.map(([k], i) => `<img src="art/shot-${k}.webp" alt="" class="${i ? '' : 'on'}" ${i ? 'loading="lazy"' : ''}>`).join('');
$('#steps').innerHTML = CHASE.map(([, h, p], i) => `<article data-i="${i}"><div><h2>${h}</h2><p>${p}</p></div></article>`).join('');
const imgs = [...document.querySelectorAll('#cab img')];
const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const i = +(e.target as HTMLElement).dataset.i!; imgs.forEach((m, k) => m.classList.toggle('on', k === i)); } }, { rootMargin: '-48% 0px -48% 0px' }); document.querySelectorAll('#steps article').forEach(a => io.observe(a));
$('#posters').innerHTML = BOUNTIES.map((b, i) => `<figure style="--r:${[-1.6, 1, -0.6, 1.8, 0.4][i % 5]}deg" tabindex="0">${portrait(FACES[b.face as string])}<figcaption><b>${b.name}</b><span>${b.crime}</span><i>${money(b.reward)} credits</i></figcaption></figure>`).join('');
$('#ship').innerHTML = shipSvg('neon', ['gasket', 'marlowe', 'bolt', 'pixel'], 3, 80, ['lola', 'johnny', 'fingers']);
document.querySelectorAll('#ship .room').forEach(r => { r.removeAttribute('tabindex'); r.removeAttribute('role'); });
$('#tables').innerHTML = ([['streets', 'Neon District', 'Subway ramps, spinning billboards, a cellar trapdoor nobody mentions.'], ['train', 'Red Dust', 'A freight train through the middle of the table. Dust storms push the ball. You can feel it coming.'], ['scrapyard', 'The Graveyard', 'Turning satellites and a salvage magnet that wants your ball.'], ['casino', 'Blue Paradise', 'A working roulette wheel. It drags the ball, and the pocket pays.'], ['core', 'Black Sun', 'Rotating shields, a reactor, and a control deck upstairs with its own flippers.']] as const).map(([k, n, t]) => `<article><img src="art/shot-${k}.webp" alt="${n} table" loading="lazy"><h3>${n}</h3><p>${t}</p></article>`).join('');

/** on a phone the key art is alive; it starts once it can really play, and stops when scrolled away */
{ const v = document.querySelector<HTMLVideoElement>('.key.live')!; if (matchMedia('(max-aspect-ratio:1/1)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) { v.muted = true; v.src = 'art/clip-title.mp4'; v.addEventListener('playing', () => v.classList.add('go'), { once: true }); new IntersectionObserver(es => { if (es[es.length - 1].isIntersecting) void v.play().catch(() => {}); else v.pause(); }).observe(v); } else v.remove(); }

/** the story reel: clips play one after another, only while on screen */
const REEL: [string, string][] = [['intro-1', 'Nova Vale. Independent bounty hunter. Independent meaning: nobody else is paying.'], ['intro-2', '“I inherited the ship. I did not know the ship had inherited the debt.”'], ['ch2-1', '“You want a free one, Vale? I have a tape with your name on it. Literally.”'], ['ch3-1', 'Captain Cassius Reed taught her to fly. She went to the funeral. So did he.'], ['ch4-2', '“Set course for Black Sun.”']];
{ const reel = $('#reel'), line = $('#line'); let n = 0, seen = false; line.textContent = REEL[0][1];
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const play = () => { const [k, t] = REEL[n], v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = `art/cut-${k}.mp4`;
      v.addEventListener('playing', () => { v.classList.add('go'); line.textContent = t; [...reel.children].forEach(c => { if (c !== v) c.remove(); }); }, { once: true });
      v.addEventListener('ended', () => setTimeout(() => { n = (n + 1) % REEL.length; play(); }, 700)); v.addEventListener('error', () => v.remove()); reel.append(v); if (seen) void v.play().catch(() => {}); };
    new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on && !seen && !reel.querySelector('video')) { seen = true; play(); return; } seen = on; reel.querySelectorAll('video').forEach(v => (on && !v.ended ? void v.play().catch(() => {}) : v.pause())); }, { threshold: 0.3 }).observe(reel);
  } }
