import { ENVS } from './data/env';
import { BOOT, FACES_PAINTED, GOT, PLANETS, ROOMS, SCENE_ART, WORLD_ART } from './data/art';
import '@fontsource/bowlby-one/latin-400.css'; import '@fontsource/bangers/latin-400.css';
import '@fontsource/barlow-condensed/latin-500.css'; import '@fontsource/barlow-condensed/latin-600.css'; import '@fontsource/barlow-condensed/latin-700.css'; import '@fontsource/barlow-condensed/latin-800.css'; import '@fontsource/barlow-condensed/latin-800-italic.css';
import './ui/style.css';
import { audio } from './audio/AudioEngine';
import * as C from './career/career';
import { Save, load, parse, post, store } from './career/store';
import { BOUNTIES, bounty, generate } from './data/bounties';
import { crewOf } from './data/crew';
import { TABLES } from './data/env';
import { RIVALS } from './data/rivals';
import { BALLS, FLIPS } from './data/shop';
import { CHAPTERS, REACT, SCENES } from './data/story';
import { BASE_MODS, Mods } from './missions/GameSession';
import type { Bounty } from './missions/types';
import { Done, Game } from './ui/Game';
import { episodeCard, playComic } from './ui/comic';
import { calm, clipTag, cutaway, preloadClips, roll } from './ui/clips';
import { $, art, el, esc, wait } from './ui/dom';
import * as S from './ui/screens';
import { grainTile } from './render/floor';

const save: Save = load(); const ui = $('#ui'); let game: Game; let imgs: Record<string, HTMLImageElement> = {};
const persist = () => store(save); const today = () => new Date().toISOString().slice(0, 10);
const show = (html: string, keep = false) => { const y = keep ? $('.screen', ui)?.scrollTop ?? 0 : 0; ui.innerHTML = html; const s = $('.screen', ui); if (s && y) s.scrollTop = y; if (!keep) (ui.querySelector<HTMLElement>('.mi:not([disabled]),.btn:not([disabled]),.back'))?.focus({ preventScroll: true }); };
const applySettings = () => { const v = save.settings; Object.assign(audio.vol, { master: v.master, music: v.music, sfx: v.sfx, voice: v.voice }); audio.speech = v.speech; audio.apply(); document.querySelector<HTMLElement>('.grain')!.style.display = v.grain ? '' : 'none'; if (game) { game.settings = v; game.R.shakeOn = v.shake; } };
const c = () => save.career!;
const modal = (html: string) => new Promise<string>(r => { const m = el(`<div class="modal"><div>${html}</div></div>`); ($('#ui').querySelector('.screen') ? ui : document.body).append(m); m.querySelector<HTMLElement>('button')?.focus(); m.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('[data-m]') as HTMLElement | null; if (b) { audio.play('ui'); const v = b.dataset.m!, i = m.querySelector<HTMLInputElement | HTMLTextAreaElement>('input,textarea')?.value ?? ''; m.remove(); r(v === 'text' ? i : v); } }); });

// ---------- title ----------
/** leave the phone alone and the title starts showing scenes from the story, arcade style */
function attract() {
  const box = $('#title .art'), reel = ['cut-intro-1', 'cut-ch4-2', 'cut-intro-3']; let n = 0;
  const next = () => { if (!box.isConnected) return; const k = reel[n++ % reel.length]; box.insertAdjacentHTML('beforeend', clipTag(k, 'reel')); const v = box.lastElementChild as HTMLVideoElement; roll(v); v.addEventListener('ended', () => { v.classList.remove('go'); setTimeout(() => v.remove(), 900); setTimeout(next, 7000); }); v.addEventListener('error', () => setTimeout(() => { if (!v.isConnected) setTimeout(next, 7000); }, 5000)); };
  setTimeout(next, 6000);
}
function title() {
  const port = innerWidth / innerHeight < 1.05; audio.music('title');
  ui.innerHTML = `<div id="title"><div class="art" style="background-image:url(${art(port ? 'title-p' : 'title')});${port ? 'background-position:45% 0' : ''}"></div><canvas></canvas>${port ? `<img class="logo" src="${art('logo')}" alt="Bounty Blues Pinball">` : ''}<div class="start"><button class="press" data-a="start">Press start</button><img class="studio" src="${art('tinymana')}" alt="Tiny Mana Studios" width="600" height="154"></div></div>`;
  if (port && !calm()) attract();
  $<HTMLButtonElement>('.press').focus(); const cv = $<HTMLCanvasElement>('#title canvas'), g = cv.getContext('2d')!; const W = (cv.width = innerWidth), H = (cv.height = innerHeight); const st = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * H * 0.5, p: Math.random() * 6, s: 0.6 + Math.random() * 1.6 }));
  const loop = (t: number) => {
    if (!cv.isConnected) return; requestAnimationFrame(loop); g.clearRect(0, 0, W, H); const q = t / 1000;
    for (const s of st) { const a = 0.35 + 0.65 * Math.abs(Math.sin(q * 1.3 + s.p)); g.globalAlpha = a; g.fillStyle = '#fff1cf'; g.beginPath(); g.moveTo(s.x, s.y - s.s * 2.4); g.lineTo(s.x + s.s * 0.6, s.y); g.lineTo(s.x, s.y + s.s * 2.4); g.lineTo(s.x - s.s * 0.6, s.y); g.fill(); }
    g.globalAlpha = 1; for (const [i, sp, y, sc] of [[0, 9, 0.46, 1], [1, 14, 0.34, 0.6]] as const) { const f = ((q / sp + i * 0.4) % 1.4) - 0.2, x = f * W * 1.1, yy = H * (y - f * 0.13); g.save(); g.translate(x, yy); g.rotate(-0.16); g.scale(sc, sc); const tr = g.createLinearGradient(-120, 0, 0, 0); tr.addColorStop(0, 'rgba(255,181,46,0)'); tr.addColorStop(1, '#ffe9a8'); g.fillStyle = tr; g.fillRect(-120, -2.5, 116, 5); g.fillStyle = '#5fb8ae'; g.strokeStyle = '#05060f'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(34, 0); g.lineTo(2, -8); g.lineTo(-14, -17); g.lineTo(-7, -4); g.lineTo(-16, 0); g.lineTo(-7, 5); g.lineTo(-12, 14); g.lineTo(4, 7); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    const k = (q % 5) / 5; if (k < 0.3) { const x = (k / 0.3) * (W + 260) - 130, L = g.createLinearGradient(x - 90, 0, x + 90, 60); L.addColorStop(0, 'rgba(255,255,255,0)'); L.addColorStop(0.5, 'rgba(255,241,207,.2)'); L.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = L; g.fillRect(0, H * 0.55, W, H * 0.45); }
  }; requestAnimationFrame(loop);
}

// ---------- hunts ----------
let track = 1, built = false;
async function hunt(b: Bounty, mods: Mods, o: { rival?: (typeof RIVALS)[number] | null; seed?: number; mode?: 'contract' | 'endless'; keep?: number; intro?: boolean } = {}): Promise<Done> {
  ui.innerHTML = ''; await firstTime(); audio.music('travel'); const key = S.ART_OF[b.table] ?? 'freeway';
  if (o.intro !== false) {
    await episodeCard(document.body, b, track++, key);
    await playComic(document.body, [{ art: key, focus: [0.35, 0.4, 1.25], text: b.last + '.', caption: true }, { text: b.lines.intro, who: b.name, face: '__b' }, { art: 'club', focus: [0.27, 0.35, 1.7], nova: 'happy', who: 'Nova', text: NOVA[(track + b.name.length) % NOVA.length] }], 3, b);
  }
  // the first Neon District table of a sitting builds itself on screen
  if (!built && ENVS[b.stages[b.start].env]?.table === 'neon') { built = true; audio.play('transform', 0.8); await cutaway('clip-transform', { ms: 2700, rate: 1.6 }); }
  await needArt(Object.values(b.stages).map(x => x.env));
  const ch = game.play({ mode: o.mode ?? 'contract', bounty: structuredClone(b), mods, rival: o.rival ?? null, seed: o.seed, ball: save.career?.ball, flip: save.career?.flip, keepScore: o.keep }); game.wireImpacts(); devPanel(); return ch;
}
const NOVA = ['Evening. Do not get up.', 'I have a ship to pay for. Shall we?', 'You can run. It counts as exercise.', 'I only need you alive-ish.', 'Nothing personal. Well. A little personal.', 'Let’s make some noise.'];
async function captureScene(b: Bounty, art0 = 'boarding') { audio.music('extraction'); await playComic(document.body, [{ art: art0, focus: [0.42, 0.3, 1.2], nova: 'dash', text: '', sfx: 'GOTCHA!' }, GOT[b.id] ? { cut: GOT[b.id], who: b.name, text: b.lines.caught } : { face: '__b', who: b.name, text: b.lines.caught }, { art: 'skyline', focus: [0.75, 0.18, 1.2], nova: 'cool', who: 'Nova', text: ['Mind your head on the way in.', 'Another verse, same as the first.', 'Buckle up. The last guest was sick on that seat.', 'That is rent. Some of it.'][b.name.length % 4] }], 3, b); }

async function careerHunt(key: string) {
  const k = S.contractOf(c(), key); if (!k || !C.canTake(c(), k)) return; const b = C.contractBounty(k); C.take(c(), k); persist(); const m = C.mods(c());
  const rv = c().stats.hunts > 1 && Object.keys(b.stages).length > 1 && !k.rival && Math.random() < 0.4 ? RIVALS[Math.floor(Math.random() * RIVALS.length)] : null;
  const d = await hunt(b, m, { rival: rv }); const s = d.sessions[0], r = d.results[0] ?? { captured: false, score: s.score, route: [], dead: false, stages: 0, bonus: 0, optional: [], share: 0, best: 0, jackpots: 0, time: 0, ambushed: false, drains: 1 };
  if (r.captured) await captureScene(b); if (rv && s.rival) C.rivalResult(c(), rv.id, s.rival.done && s.share === 0, s.rival.allied);
  const rec = C.settle(c(), k, b, r, m, s.mission?.reward ?? 1); if (r.captured) collect(b); if (!b.generated) seen(b.id); post(save, 'hunts', { name: 'Nova', score: r.score, date: today(), what: b.name }); persist(); audio.music('hub'); if (r.captured) audio.play('cash');
  show(S.receipt({ captured: r.captured, b, lines: rec.lines, net: rec.net, score: r.score, rep: rec.rep, ambushed: r.ambushed, note: `Hull ${rec.hull}%. ${rec.captured ? '' : c().credits < 2500 ? 'Money is tight. There is always a job on the board with no upfront cost.' : 'They will turn up again, and worth more.'}`, buttons: '<button class="btn" data-a="aftermath">Back to the ship</button>' }));
}
const collect = (b: Bounty) => { if (!b.generated && !save.collection.includes(b.id) && bounty(b.id)) save.collection.push(b.id); };
const seen = (k: string) => { const s = c().seen; if (!s.includes(k)) s.push(k); if (s.length > 160) s.splice(0, s.length - 160); };

async function scenes() {
  while (c().pendingScenes.length) {
    const sc = SCENES[c().pendingScenes[0]]; ui.innerHTML = ''; audio.music('travel');
    if (sc) { const h = el(`<div class="epi" style="--bgc:#101538;display:grid;place-content:center;padding:26px"><h2 style="font-size:clamp(36px,11vw,84px);color:#ffd23f;text-align:center">${esc(sc.title)}</h2></div>`); document.body.append(h); audio.fanfare(true); await Promise.race([wait(2300), new Promise(r => h.addEventListener('click', r))]); h.remove(); await playComic(document.body, sc.panels, 3);
      if (sc.choice) { const a = await modal(`<h2 style="color:var(--yellow);font-size:26px">Your call</h2><p class="big">${esc(sc.choice.text)}</p><button class="btn" data-m="a">${esc(sc.choice.a)}</button><button class="btn alt" data-m="b">${esc(sc.choice.b)}</button>`); const e = sc.choice.effect[a as 'a' | 'b'] ?? sc.choice.effect.a; if (e.credits) c().credits += +e.credits; if (e.rep) c().rep += +e.rep; if (e.mood) c().mood = Math.max(0, Math.min(100, c().mood + +e.mood * 15)); c().flags[sc.id] = a; const q = REACT[sc.id]?.[a as 'a' | 'b']; if (q) { const [w, t] = q.split(':'); if (c().crew.includes(w)) await modal(`<p class="muted">${crewOf(w).name}</p><p class="big">“${esc(t)}”</p><button class="btn" data-m="ok">Hm</button>`); } } }
    c().pendingScenes.shift(); persist();
  }
}
async function hub() { audio.music('hub'); if (c().pendingScenes.length) await scenes(); audio.music('hub'); show(S.hub(c())); }

// ---------- crew talk ----------
const talk: Record<string, string> = {}; const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function line(id: string) { const L = crewOf(id).lines, k = c(), pool: string[] = [...L.hello]; if (k.last === 'win') pool.push(...L.win, ...L.win); if (k.last === 'lose') pool.push(...L.lose, ...L.lose); if (k.credits < 3000) pool.push(...L.broke, ...L.broke); const st = L.story[Math.min(5, k.chapter)]; if (st) pool.push(st, st); for (const o of k.crew) if (L.about[o]) pool.push(L.about[o]); let t = pick(pool); for (let i = 0; i < 5 && t === talk[id]; i++) t = pick(pool); return (talk[id] = t); }

// ---------- other modes ----------
async function endless() {
  let tier = 1, score = 0, n = 0, balls = 3; const r0 = Math.floor(Math.random() * 1e9);
  for (;;) { const b = generate(r0 + n * 101, Math.min(5, tier)); const d = await hunt(b, { ...BASE_MODS, balls, timer: 1.15 }, { mode: 'endless', keep: score, intro: n === 0 }); const s = d.sessions[0], r = d.results[0]; score = r?.score ?? s.score; if (!r?.captured) { post(save, 'endless', { name: save.initials, score, date: today(), what: `${n} captured` }); persist(); audio.music('failure'); show(S.receipt({ captured: false, b, lines: [], net: null, score, note: `${n} fugitive${n === 1 ? '' : 's'} brought in before the music stopped.`, buttons: '<button class="btn" data-a="endless">Go again</button><button class="btn alt" data-a="leaders:endless">Leaderboard</button><button class="btn alt" data-a="menu">Main menu</button>' })); return; } n++; tier += 0.5; balls = Math.min(5, Math.max(1, s.ballsLeft) + 1); game.shout(`${n} down`, 'Next contract', false); }
}
async function solo(b: Bounty, boardName = 'hunts', seed?: number) {
  const d = await hunt(b, { ...BASE_MODS, medic: b.difficulty > 3 ? 1 : 0, timer: 1.1 }, { seed }); const r = d.results[0], s = d.sessions[0]; if (r?.captured) { await captureScene(b); collect(b); } const score = r?.score ?? s.score; post(save, boardName, { name: save.initials, score, date: today(), what: b.name }); persist(); audio.music('hub');
  show(S.receipt({ captured: !!r?.captured, b, lines: [], net: null, score, ambushed: r?.ambushed, buttons: `<button class="btn" data-a="${boardName === 'daily' ? 'daily' : 'solo:' + b.id}">${boardName === 'daily' ? 'Try again' : 'Hunt again'}</button><button class="btn alt" data-a="${boardName === 'daily' ? 'leaders:daily' : 'board'}">${boardName === 'daily' ? 'Leaderboard' : 'Bounty board'}</button><button class="btn alt" data-a="menu">Main menu</button>` }));
}
async function free(t: string, players = 1, practice = '') {
  ui.innerHTML = ''; await firstTime(); const T = TABLES.find(x => x.id === t) ?? TABLES[0], tour = practice ? [] : [...T.envs, 'orbit', 'boarding']; audio.music('pursuit'); await needArt(practice ? T.envs : tour); const p = game.play({ mode: practice ? 'practice' : players > 1 ? 'versus' : 'free', mods: { ...BASE_MODS }, env: practice || tour[0], tour, players, ball: save.career?.ball, flip: save.career?.flip }); game.wireImpacts(); devPanel(); const d = await p; audio.music('hub');
  if (practice) { quickMenu(); return; } const sc = d.sessions.map((s, i) => ({ i, score: s.score })).sort((a, b) => b.score - a.score); if (players === 1) { post(save, 'free', { name: save.initials, score: sc[0].score, date: today(), what: T.name }); persist(); }
  show(`<div class="screen"><div class="wrap"><h1 style="font-size:clamp(40px,12vw,84px);color:var(--yellow);margin:26px 0">${players > 1 ? `Player ${sc[0].i + 1} wins` : 'Last call'}</h1><table>${sc.map((s, k) => `<tr class="${k ? '' : 'me'}"><td>${players > 1 ? `Player ${s.i + 1}` : T.name}</td><td>${C.money(s.score)}</td></tr>`).join('')}</table><br><div class="col"><button class="btn" data-a="${players > 1 ? 'versus:' + players : 'free:' + t}">Play again</button><button class="btn alt" data-a="menu">Main menu</button></div></div></div>`);
}
const quickMenu = () => show(S.quick());
async function firstTime() { if (save.tutorial) return; save.tutorial = true; persist(); const t = matchMedia('(pointer:coarse)').matches; await modal(`<h2 style="color:var(--yellow);font-size:28px">How to hunt</h2><p class="big">${t ? 'Drag down anywhere and let go to launch.' : 'Hold Space, then let go to launch.'}</p><p class="big">${t ? 'Tap the left half for the left flipper, the right half for the right. Both at once is fine.' : 'Left Shift or A, Right Shift or D for the flippers.'}</p><p class="big">Shoot what glows orange. When you clear an area the table rebuilds itself and the chase goes on.</p><button class="btn" data-m="ok">Got it</button>`); }
async function pauseMenu() {
  if (!game.running || game.paused) return; game.pause(true); audio.music(''); const v = await modal(`<h2 style="color:var(--yellow);font-size:32px">Paused</h2><button class="btn" data-m="go">Resume</button><button class="btn alt" data-m="cam">Change camera</button><button class="btn alt" data-m="set">Settings</button><button class="btn alt" data-m="quit">${game.s?.mission ? 'Abandon the hunt' : 'Quit to menu'}</button>`);
  if (v === 'cam') game.nextCamera(); if (v === 'set') { await new Promise<void>(r => { show(S.settings(save, 'closeset')); closeSet = () => { ui.innerHTML = ''; r(); }; }); game.pause(false); audio.music('investigation'); return; }
  if (v === 'quit') { audio.music('hub'); game.stop(true); return; } game.pause(false); audio.music(game.s?.midnight ? 'multiball' : 'investigation'); game.s?.mission && audio.music(['', 'investigation', 'pursuit', 'combat', 'capture', 'extraction'][game.s.mission.stage.phase]);
}
let closeSet = () => {};

// ---------- actions ----------
const act: Record<string, (...a: string[]) => unknown> = {
  start: () => { audio.music('title'); show(S.menu(save)); }, menu: () => { audio.music('title'); show(S.menu(save)); }, career: () => hub(), hub: () => show(S.hub(c())), hubmenu: async () => { const v = await modal('<h2 style="color:var(--yellow);font-size:28px">The Last Call</h2><button class="btn" data-m="x">Back to the ship</button><button class="btn alt" data-m="s">Settings</button><button class="btn alt" data-m="m">Save and quit</button>'); if (v === 's') show(S.settings(save, 'hub')); if (v === 'm') act.menu(); },
  newcareer: async () => { if (save.career && (await modal('<h2 style="font-size:26px;color:var(--yellow)">Start over?</h2><p class="big">This replaces your current career. Your collection and scores stay.</p><button class="btn" data-m="n">Keep my career</button><button class="btn alt" data-m="y">Start a new one</button>')) !== 'y') return; save.career = C.newCareer(); persist(); void hub(); },
  go: (r: string) => { const k = c(); if (r === 'comms') { show(S.wanted(k)); return; } if (r === 'kitchen') { for (const i of k.crew) talk[i] ??= line(i); show(S.kitchen(k, talk)); return; } const f: Record<string, () => string> = { cockpit: () => S.cockpit(k), tv: () => S.tv(k), garage: () => S.garage(k), cabin: () => S.cabin(k), computer: () => S.computer(k), window: () => S.windowView(k) }; show(f[r]()); },
  contract: (key: string) => { const k = S.contractOf(c(), key); if (!k) return; seen(key); const b = C.contractBounty(k); persist(); const q = C.costs(c(), k), known = c().intel.includes(key) || (c().up.scanner ?? 0) > 0; show(S.dossier(b, { back: 'go:comms', go: 'hunt:' + key, label: C.canTake(c(), k) ? 'Take the job' : 'Not enough credits', disabled: !C.canTake(c(), k), costs: q, showRoute: known, intel: known ? null : { cost: 400 * b.difficulty, key, bought: false } })); },
  intel: (key: string) => { const k = S.contractOf(c(), key)!, p = 400 * C.contractBounty(k).difficulty; if (c().credits < p) return; c().credits -= p; c().intel.push(key); persist(); audio.play('cash'); act.contract(key); },
  hunt: (key: string) => careerHunt(key), aftermath: () => hub(),
  fly: (t: string) => { const T = TABLES.find(x => x.id === t)!, p = Math.round(T.fuel * (1 - [0, 0.3, 0.55][c().up.travel ?? 0]) / 50) * 50; if (c().credits < p) { void modal('<p class="big">Not enough credits for the fuel. Work a local job first.</p><button class="btn" data-m="x">All right</button>'); return; } c().credits -= p; c().planet = t; C.passWeeks(c(), 1); C.say(c(), `The Last Call docked at ${T.name}.`); persist(); audio.play('transform', 0.6); show(S.windowView(c())); },
  garage: (t: string) => show(S.garage(c(), t)), buy: (id: string) => { const p = C.upCost(c(), id); if (c().credits < p) return; c().credits -= p; c().up[id] = (c().up[id] ?? 0) + 1; persist(); audio.play('cash'); show(S.garage(c(), ['reward', 'travel', 'repair'].includes(id) ? 'Ship' : 'Table'), true); },
  repair: () => { const r = C.repairRate(c()), n = Math.min(100 - c().hull, Math.floor(c().credits / r)); c().credits -= Math.ceil(n * r); c().hull = Math.min(100, c().hull + n); if (c().hull > 99.5) c().hull = 100; c().credits = Math.max(0, c().credits); persist(); audio.play('reset'); show(S.garage(c()), true); },
  style: (kind: string, id: string) => { const it = (kind === 'ball' ? BALLS : FLIPS).find(b => b.id === id)!; if (!c().owned.includes(id)) { if (c().credits < it.cost) return; c().credits -= it.cost; c().owned.push(id); audio.play('cash'); } if (kind === 'ball') c().ball = id; else c().flip = id; persist(); show(S.garage(c(), 'Style'), true); },
  hire: (id: string) => { const k = crewOf(id); if (c().credits < k.hire) return; c().credits -= k.hire; c().crew.push(id); talk[id] = k.lines.hello[0]; C.say(c(), `${k.name} joined the crew.`); persist(); audio.play('cash'); show(S.kitchen(c(), talk), true); }, talk: (id: string) => { line(id); audio.chatter(talk[id], id === 'bolt' ? 1.8 : id === 'marlowe' ? 0.75 : 1.2); show(S.kitchen(c(), talk), true); }, dismiss: async (id: string) => { if ((await modal(`<p class="big">Let ${crewOf(id).name} go? Hiring them again costs the full fee.</p><button class="btn" data-m="n">Keep them</button><button class="btn alt" data-m="y">Let go</button>`)) === 'y') { c().crew = c().crew.filter(x => x !== id); persist(); show(S.kitchen(c(), talk)); } },
  rest: () => { const b = C.rest(c()); persist(); show(S.cabin(c())); void modal(`<h2 style="color:var(--yellow);font-size:26px">Week ${c().week}</h2>${b.map(l => `<div class="bill"><span>${l.label}</span><b class="neg">−${C.money(-l.amount)}</b></div>`).join('')}<p class="big">Hull ${Math.round(c().hull)}%</p><button class="btn" data-m="x">Get up</button>`); }, pay: (n: string) => { const p = Math.min(+n, c().debt, c().credits); c().credits -= p; c().debt -= p; persist(); audio.play('cash'); show(S.cabin(c()), true); },
  export: async () => { const s = btoa(unescape(encodeURIComponent(JSON.stringify(save)))); try { await navigator.clipboard.writeText(s); await modal('<p class="big">Backup code copied. Paste it somewhere safe.</p><button class="btn" data-m="x">Done</button>'); } catch { await modal(`<p class="big">Copy this code:</p><textarea rows="5" readonly style="width:100%;user-select:all;-webkit-user-select:all">${s}</textarea><button class="btn" data-m="x">Done</button>`); } },
  import: async () => { const s = await modal('<p class="big">Paste your backup code</p><textarea rows="5" style="width:100%;user-select:text;-webkit-user-select:text"></textarea><button class="btn" data-m="text">Load</button>'); if (!s) return; try { const d = parse(decodeURIComponent(escape(atob(s.trim())))); if (!d.career) throw 0; Object.assign(save, d); persist(); void hub(); } catch { void modal('<p class="big">That code did not work. Nothing was changed.</p><button class="btn" data-m="x">OK</button>'); } },
  file: (id: string) => { const b = bounty(id)!, known = c().caught[id] || c().escaped[id] || c().seen.includes(id); if (!known) return; show(S.dossier(b, { back: 'go:computer', go: 'solo:' + id, label: 'Replay as a one-off hunt', showRoute: !!c().caught[id] })); },
  quick: quickMenu, board: () => show(S.board(save)), solo: (id: string) => { const b = bounty(id)!; if (ui.querySelector('.dossier')) void solo(b); else show(S.dossier(b, { back: 'board', go: 'solo:' + id, label: 'Start the hunt', showRoute: true })); }, endless, daily: () => { const s = +today().replace(/-/g, ''); void solo(generate(s, 3), 'daily', s); }, free: (t: string) => free(t), versus: (n: string) => free(TABLES[Math.floor(Math.random() * 5)].id, +n), practice: (e: string) => free('neon', 1, e),
  leaders: (t?: string) => show(S.leaders(save, t)), collection: () => show(S.collection(save)), settings: (b: string) => show(S.settings(save, b)), closeset: () => closeSet(),
  opt: (k: string, v: string) => { (save.settings as unknown as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : v; applySettings(); if (k === 'camera') game.R.setMode(v as 'cabinet'); if (k === 'quality') game.resize(); persist(); const b = ui.querySelector<HTMLElement>('.back')?.dataset.a ?? 'menu'; show(S.settings(save, b), true); if (k === 'speech' && v === 'true') audio.say('Announcer on.'); },
};
ui.addEventListener('click', e => { const t = (e.target as Element).closest('[data-a]'); if (!t || (t as HTMLButtonElement).disabled) return; audio.unlock(); audio.play('ui'); const [k, ...a] = t.getAttribute('data-a')!.split(':'); void act[k]?.(...a); });
ui.addEventListener('keydown', e => { if ((e.code === 'Enter' || e.code === 'Space') && !(e.target instanceof HTMLButtonElement)) { const t = (e.target as Element).closest('[data-a]'); if (t) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
ui.addEventListener('input', e => { const t = e.target as HTMLInputElement, k = t.dataset?.set; if (!k) return; (save.settings as unknown as Record<string, number>)[k] = +t.value; applySettings(); if (k !== 'music') audio.play(k === 'voice' ? 'static' : 'target', 0.7, 1, 0, 0.12); persist(); });
addEventListener('pointerdown', () => audio.unlock()); addEventListener('keydown', () => audio.unlock());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game?.running && !game.paused) void pauseMenu(); audio.suspend(true); persist(); } else audio.suspend(false); });

// ---------- developer panel: only with #dev in the address ----------
function devPanel() {
  $('#dev')?.remove(); if (!/[#&?]dev\b/.test(location.hash + location.search)) return; const s = game.s!; const o = (a: string[], b: string) => `<option value="">${b}</option>` + a.map(x => `<option>${x}</option>`).join('');
  const d = el(`<div id="dev"><b id="dvf"></b><button data-d="ball">Spawn ball</button><button data-d="phys">Physics overlay</button><button data-d="step">Finish objective</button><button data-d="lead">Lead to 0</button><button data-d="mid">Midnight multiball</button><button data-d="win">Capture now</button><select data-d="env">${o(Object.keys((game as unknown as { R: unknown }) && TABLES.flatMap(t => t.envs).reduce((a, e) => ({ ...a, [e]: 1 }), { orbit: 1, boarding: 1 })), 'Switch table')}</select><select data-d="b">${o(BOUNTIES.map(b => b.id), 'Start hunt')}</select></div>`); document.body.append(d);
  const run = (k: string, v: string) => { const q = game.s ?? s, m = q.mission; if (k === 'ball') { const b = q.pf.world.spawn(0, 30, 10, 0); void b; } if (k === 'phys') game.R.showDebug = !game.R.showDebug; if (k === 'step' && m?.step) { const st = m.step; for (let i = 0; i < 90 && m.step === st; i++) for (const n of st.need) m.shot(n, null, true); if (st.survive) m.timeLeft = 0.1; } if (k === 'lead') q.ai.lead = 0; if (k === 'mid') q.startMidnight(); if (k === 'win') q.finish(true); if (k === 'env' && v) q.travel(v); if (k === 'b' && v) { game.stop(true); setTimeout(() => void solo(bounty(v)!), 300); } };
  d.addEventListener('click', e => { const k = (e.target as HTMLElement).dataset.d; if (k && (e.target as HTMLElement).tagName === 'BUTTON') run(k, ''); }); d.addEventListener('change', e => { const t = e.target as HTMLSelectElement; run(t.dataset.d!, t.value); t.value = ''; });
  game.onFrame = () => { const f = $('#dvf'); if (f) f.textContent = `${game.stats.fps} fps, q ${game.R.quality.toFixed(2)}, ${game.s?.pf.world.balls.length} balls, ${game.R.r.info.render.calls} calls`; };
}

// ---------- art ----------
const fetching = new Map<string, Promise<void>>();
function fetchArt(k: string): Promise<void> {
  let p = fetching.get(k); if (p) return p;
  p = new Promise<void>(r => { const i = new Image(); i.onload = () => { imgs[k] = i; game?.R.addArt(k, i); r(); }; i.onerror = () => { fetching.delete(k); r(); }; i.src = art(k); }); fetching.set(k, p); return p;
}
const loadWorlds = (ws: string[]) => Promise.all([...new Set(ws.flatMap(w => WORLD_ART[w] ?? []))].map(fetchArt)).then(() => {});
/** holds the start of a run until its tables are painted; says so if that takes a moment, and never waits forever on a bad connection */
async function needArt(envs: string[]) {
  const ws = [...new Set(envs.map(e => ENVS[e]?.table).filter(Boolean))]; let done = false; const p = loadWorlds(ws).then(() => { done = true; }); await Promise.race([p, wait(60)]); if (done) return;
  const o = el('<div class="loadart" role="status"><img src="' + art('tinymana') + '" alt="">Painting the table</div>'); document.body.append(o); await Promise.race([p, wait(15000)]); o.remove();
}

// ---------- boot ----------
async function boot() {
  const g = $('.grain'); g.style.backgroundImage = `url(${grainTile().toDataURL()})`; const p = el('<div style="position:fixed;top:0;padding-top:env(safe-area-inset-top,0px)"></div>'); document.body.append(p); document.documentElement.style.setProperty('--satpx', String(p.offsetHeight)); p.remove();
  const names = BOOT; let n = 0; const bar = $('#ldb');
  await Promise.all([...names.map(k => fetchArt(k).then(() => { n++; if (bar) bar.style.width = (n / names.length) * 100 + '%'; })), ...['italic 800 40px "Barlow Condensed"', '700 20px "Barlow Condensed"', '40px "Bowlby One"', '40px "Bangers"'].map(f => document.fonts.load(f).catch(() => []))]);
  try { game = new Game($<HTMLCanvasElement>('#gl'), imgs); } catch (e) { $('#ld').innerHTML = '<p style="padding:24px;font-size:20px">This browser could not start 3D graphics. Try turning off battery saver, or open the game in another browser.</p>'; throw e; }
  game.settings = save.settings; game.onPause = () => void pauseMenu(); applySettings(); $('#ld')?.remove(); title(); Object.assign(window, { __bb: { game, save, act, audio } });
  void CHAPTERS;
  // the rest arrives in the order it will be needed: the first hunt, faces, then the other worlds
  const warm = (ks: string[]) => Promise.all(ks.map(k => new Promise<void>(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = art(k); })));
  void (async () => { await warm(SCENE_ART.slice(0, 3)); if (!save.career) preloadClips(SCENES.intro.panels.map(p => p.cut)); for (const w of ['neon', 'space']) await loadWorlds([w]); preloadClips(['clip-transform']); await warm(['clip-transform', 'clip-boarding']); await warm([...ROOMS, ...PLANETS]); await warm(FACES_PAINTED); await warm([...Object.values(GOT), ...SCENE_ART.slice(3)]); for (const w of ['blue', 'yard', 'dust', 'sun']) await loadWorlds([w]); if (save.career) preloadClips(SCENES[CHAPTERS[save.career.chapter]?.next ?? 'end'].panels.map(p => p.cut)); })();
}
void boot();
