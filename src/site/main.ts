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
$('#ship').innerHTML = shipSvg('neon', ['gasket', 'marlowe', 'bolt', 'pixel'].map(k => portrait(FACES[k])), 3, 80);
document.querySelectorAll('#ship .room').forEach(r => { r.removeAttribute('tabindex'); r.removeAttribute('role'); });
$('#tables').innerHTML = ([['streets', 'Neon District', 'Subway ramps, spinning billboards, a cellar trapdoor nobody mentions.'], ['train', 'Red Dust', 'A freight train through the middle of the table. Dust storms push the ball. You can feel it coming.'], ['scrapyard', 'The Graveyard', 'Turning satellites and a salvage magnet that wants your ball.'], ['casino', 'Blue Paradise', 'A working roulette wheel. It drags the ball, and the pocket pays.'], ['core', 'Black Sun', 'Rotating shields, a reactor, and a control deck upstairs with its own flippers.']] as const).map(([k, n, t]) => `<article><img src="art/shot-${k}.webp" alt="The ${n} table" loading="lazy"><h3>${n}</h3><p>${t}</p></article>`).join('');
