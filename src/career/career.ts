import { BASE_MODS, Mods, Result } from '../missions/GameSession';
import { BOUNTIES, bounty, generate, mulberry } from '../data/bounties';
import { EXTRAS } from '../data/cast';
import type { Face } from '../art/portrait';
import { CREW, crewOf } from '../data/crew';
import { CHAPTERS } from '../data/story';
import { RIVALS } from '../data/rivals';
import { TABLES } from '../data/env';
import { RANKS, UPGRADES } from '../data/shop';
import type { Bounty } from '../missions/types';

export interface Contract { key: string; id?: string; seed?: number; tier?: number; table?: string; due: number; returned?: boolean; rival?: string; bonus?: number; look?: number }
export interface Career {
  v: 1; credits: number; debt: number; week: number; rep: number; hull: number; planet: string; chapter: number;
  crew: string[]; mood: number; up: Record<string, number>; ball: string; flip: string; owned: string[]; contracts: Contract[]; seen: string[];
  caught: Record<string, number>; escaped: Record<string, number>; rivals: Record<string, { rel: number; earned: number }>; intel: string[];
  flags: Record<string, number | string>; log: { w: number; t: string }[]; stats: { hunts: number; captures: number; earned: number; best: number; weeksMissed: number }; seed: number; last: 'win' | 'lose' | ''; pendingScenes: string[]; done?: boolean; looks?: number[];
}
export const START_DEBT = 2_500_000;
export const season = (c: Career) => Math.floor((c.week - 1) / 13) + 1;
export const rank = (rep: number) => { let r = RANKS[0] as readonly [number, string]; for (const k of RANKS) if (rep >= k[0]) r = k; return r[1]; };
export const money = (n: number) => Math.round(n).toLocaleString('en-US');

export function newCareer(seed = Math.floor(Math.random() * 1e9)): Career {
  const c: Career = { v: 1, credits: 15000, debt: START_DEBT, week: 1, rep: 0, hull: 55, planet: 'neon', chapter: 1, crew: [], mood: 60, up: {}, ball: 'chrome', flip: 'red', owned: ['chrome', 'red'], contracts: [], seen: [], caught: {}, escaped: {}, rivals: Object.fromEntries(RIVALS.map((r, i) => [r.id, { rel: 0, earned: 40000 + i * 30000 }])), intel: [], flags: {}, log: [], stats: { hunts: 0, captures: 0, earned: 0, best: 0, weeksMissed: 0 }, seed, last: '', pendingScenes: ['intro'] };
  refill(c); return c;
}

export const contractBounty = (k: Contract): Bounty => {
  let b: Bounty;
  if (k.id) b = structuredClone(bounty(k.id)!); else { const g = generate(k.seed!, k.tier!, k.table) as Bounty & { facedata?: Face }; b = g; if (k.look !== undefined && g.facedata) g.facedata.img = 'face-extra' + (1 + k.look); if (k.rival) { delete g.facedata; const r = RIVALS.find(r => r.id === k.rival)!; b.name = r.name; b.alias = r.ship; b.face = r.id; b.crime = 'Interfering with a licensed hunter. Repeatedly'; b.history = r.bio; b.reward = Math.round(b.reward * 1.4 / 500) * 500; b.lines.intro = r.line; b.lines.caught = r.lose; b.episode = 'Professional Courtesy'; b.generated = false; } }
  if (k.returned) { b.reward = Math.round(b.reward * 1.25 / 500) * 500; b.pace *= 1.1; b.lines.intro = 'You again? I was hoping it would be you. No I was not.'; }
  if (k.bonus) b.reward += k.bonus;
  return b;
};
export const openTables = (c: Career) => TABLES.filter(t => t.id === 'neon' || (c.chapter >= 2 && t.id !== 'sun') || c.chapter >= 4);

/** Every open contract on the board gets its own portrait, and the ones seen longest ago come up first. Also mends boards saved before this rule. */
export function dealFaces(c: Career) {
  const gen = c.contracts.filter(k => k.seed !== undefined && !k.rival), taken = new Set<number>(), past = (c.looks ??= []);
  for (const k of gen) {
    if (k.look !== undefined && !taken.has(k.look)) { taken.add(k.look); continue; }
    const order = Array.from({ length: EXTRAS }, (_, q) => (q + k.seed!) % EXTRAS).filter(q => !taken.has(q)).sort((a, b) => past.lastIndexOf(a) - past.lastIndexOf(b));
    k.look = order[0] ?? k.seed! % EXTRAS; taken.add(k.look); past.push(k.look);
  }
  if (past.length > 30) past.splice(0, past.length - 30);
}

/** keeps the wanted board stocked: story targets, handcrafted jobs for this chapter, open contracts, and always safe work */
export function refill(c: Career) {
  const r = mulberry(c.seed + c.week * 977), open = new Set(openTables(c).map(t => t.id));
  c.contracts = c.contracts.filter(k => k.due >= c.week);
  const has = (id: string) => c.contracts.some(k => k.id === id);
  for (const id of CHAPTERS[c.chapter]?.need ?? []) if (!c.caught[id] && !has(id) && c.rep >= CHAPTERS[c.chapter].rep) c.contracts.push({ key: id, id, due: c.week + 99, returned: !!c.escaped[id] });
  const pool = BOUNTIES.filter(b => !b.featured && !c.caught[b.id] && !has(b.id) && (b.chapter ?? 1) <= c.chapter && open.has(b.table) && !CHAPTERS[c.chapter]?.need.includes(b.id) && !['cadenza', 'cipher'].includes(b.id));
  pool.sort(() => r() - 0.5); const hand = c.contracts.filter(k => k.id && !CHAPTERS[c.chapter]?.need.includes(k.id)).length;
  for (const b of pool.slice(0, Math.max(0, 3 - hand))) c.contracts.push({ key: b.id, id: b.id, due: c.week + b.weeks + 1, returned: !!c.escaped[b.id] });
  let g = c.contracts.filter(k => k.seed !== undefined && !k.rival).length;
  while (g < 3) { const seed = Math.floor(r() * 1e9), ts = [...open], tier = Math.max(1, Math.min(5, c.chapter - 1 + Math.floor(r() * 2.4))); c.contracts.push({ key: 'g' + seed, seed, tier, table: ts[Math.floor(r() * ts.length)], due: c.week + 2 + Math.floor(r() * 3) }); g++; }
  // the safety net: one simple local job that costs nothing to take, always
  if (!c.contracts.some(k => isSafe(c, k))) { const seed = Math.floor(r() * 1e9); c.contracts.push({ key: 's' + seed, seed, tier: 1, table: c.planet, due: c.week + 3 }); }
  for (const v of RIVALS) if (c.rivals[v.id].rel <= -3 && !c.contracts.some(k => k.rival === v.id)) { const seed = Math.floor(r() * 1e9), ts = [...open]; c.contracts.push({ key: 'r' + v.id, seed, tier: Math.min(4, c.chapter + 1), table: ts[Math.floor(r() * ts.length)], due: c.week + 6, rival: v.id }); }
  dealFaces(c);
}
export const isSafe = (c: Career, k: Contract) => k.seed !== undefined && k.tier === 1 && k.table === c.planet && !k.rival;

export function costs(c: Career, k: Contract) {
  const b = contractBounty(k), t = TABLES.find(t => t.id === b.table) ?? TABLES[0], away = b.table !== c.planet && b.table !== 'space', off = 1 - [0, 0.3, 0.55][c.up.travel ?? 0];
  if (isSafe(c, k)) return { fuel: 0, dock: 0, ammo: 0, total: 0, weeks: 1, away, comped: true };
  const fuel = away ? Math.round(t.fuel * off / 50) * 50 : 100, dock = away ? 250 + 100 * b.difficulty : 100, ammo = 150 * b.difficulty, total = fuel + dock + ammo;
  return { fuel, dock, ammo, total, weeks: away ? 2 : 1, away, comped: false };
}
export const canTake = (c: Career, k: Contract) => c.credits >= costs(c, k).total;

export function mods(c: Career): Mods {
  const m: Mods = { ...BASE_MODS }, u = (k: string) => c.up[k] ?? 0;
  m.ballSave = [16, 20, 25, 32][u('save')] - (c.hull < 25 ? 3 : 0); m.timer = [1, 1.15, 1.3, 1.5][u('timer')]; m.locks = u('locks'); m.lead = [1, 0.88, 0.75][u('locks')]; m.scanner = u('scanner'); m.pegs = u('pegs'); m.kickback = 1 + u('kick'); m.insurance = u('insure'); m.extraBall = u('extra'); m.reward = [1, 1.08, 1.16, 1.25][u('reward')];
  for (const id of c.crew) { const k = crewOf(id).mods; if (k.hidden) m.hidden = true; if (k.lead) m.lead *= k.lead; if (k.tilt) m.tilt = k.tilt; if (k.hack) m.hack = k.hack; if (k.drops) m.drops = k.drops; if (k.medic) m.medic = k.medic; if (k.jackpot) m.jackpot = k.jackpot; if (k.salvage) m.salvage = k.salvage; }
  return m;
}
export const repairRate = (c: Career) => Math.round(70 * (c.crew.includes('gasket') ? 0.6 : 1));
export const repairCost = (c: Career, pts = 100 - c.hull) => Math.ceil(pts) * repairRate(c);
export const minPayment = (c: Career) => (c.debt <= 0 ? 0 : Math.min(c.debt, [0, 600, 1500, 3500, 6000, 8000][Math.min(5, c.chapter)] ));
export const upCost = (c: Career, id: string) => UPGRADES.find(u => u.id === id)!.cost[c.up[id] ?? 0];

/** money leaves, but it can never strand you: whatever you cannot pay is added to the debt */
function charge(c: Career, n: number): number { const p = Math.min(c.credits, n); c.credits -= p; const short = n - p; if (short > 0) { c.debt += Math.round(short * 1.1); c.stats.weeksMissed++; } return p; }
export const say = (c: Career, t: string) => { c.log.unshift({ w: c.week, t }); c.log.length = Math.min(c.log.length, 40); };

export interface Bill { label: string; amount: number }
export function passWeeks(c: Career, n: number): Bill[] {
  const bills: Bill[] = [];
  for (let i = 0; i < n; i++) {
    const s0 = season(c); c.week++;
    const pay = c.crew.reduce((a, id) => a + crewOf(id).pay, 0); if (pay) { charge(c, pay); bills.push({ label: 'Crew salaries', amount: -pay }); }
    const min = minPayment(c); if (min) { const paid = Math.min(c.credits, min); charge(c, min); c.debt = Math.max(0, c.debt - paid); bills.push({ label: 'Debt payment', amount: -min }); }
    c.hull = Math.min(100, c.hull + [0, 6, 12][c.up.repair ?? 0]);
    for (const r of RIVALS) c.rivals[r.id].earned += Math.round(4000 + ((c.seed ^ (c.week * 7919 * r.id.length)) >>> 0) % 14000);
    if (season(c) !== s0) { const int = Math.round(c.debt * 0.01); c.debt += int; say(c, `Season ${s0} closed. The Orchestra added ${money(int)} credits of interest.`); }
  }
  const lost = c.contracts.filter(k => k.due < c.week && !(k.id && CHAPTERS[c.chapter]?.need.includes(k.id))); for (const k of lost.slice(0, 2)) { const r = RIVALS[(c.week + k.key.length) % RIVALS.length]; say(c, `${r.name} brought in ${contractBounty(k).name}.`); c.rivals[r.id].earned += Math.round(contractBounty(k).reward * 0.6); }
  refill(c); return bills;
}

export function take(c: Career, k: Contract): Bill[] { const q = costs(c, k); c.credits -= q.total; const b = contractBounty(k); if (b.table !== 'space') c.planet = b.table; const out: Bill[] = []; if (q.fuel) out.push({ label: 'Fuel', amount: -q.fuel }); if (q.dock) out.push({ label: 'Docking', amount: -q.dock }); if (q.ammo) out.push({ label: 'Ammunition', amount: -q.ammo }); return out; }

export interface Receipt { lines: Bill[]; net: number; rep: number; captured: boolean; chapterUp: boolean; salvage?: string; hull: number }
export function settle(c: Career, k: Contract, b: Bounty, r: Result, m: Mods, reward = 1): Receipt {
  const L: Bill[] = [], start = c.credits; let rep = 0, salvage: string | undefined;
  c.stats.hunts++; c.stats.best = Math.max(c.stats.best, r.score);
  if (r.captured) {
    let pay = b.reward * reward; L.push({ label: r.dead ? 'Bounty, dead' : 'Bounty', amount: Math.round(r.dead ? pay * 0.5 : pay) }); if (r.dead) pay *= 0.5;
    if (r.ambushed) { L.push({ label: 'Cargo lost in the ambush', amount: -Math.round(pay * 0.4) }); }
    if (m.reward > 1) L.push({ label: 'Guild broker', amount: Math.round(pay * (m.reward - 1)) });
    if (r.bonus) L.push({ label: 'Extraction bonus', amount: r.bonus });
    for (const id of r.optional) { const o = b.optional.find(o => o.id === id); if (o) L.push({ label: o.text, amount: o.bonus }); }
    if (r.share) L.push({ label: 'Rival’s cut', amount: -Math.round(pay * r.share) });
    rep = 12 * b.difficulty + r.optional.length * 6 + (r.dead ? -8 : 0) + (b.featured ? 40 : 0);
    if (b.generated) c.caught.__gen = (c.caught.__gen ?? 0) + 1; else if (!k.rival) c.caught[b.id] = (c.caught[b.id] ?? 0) + 1; else c.rivals[k.rival].rel = 0;
    c.stats.captures++; c.last = 'win'; c.mood = Math.min(100, c.mood + 8); say(c, `Captured ${b.name}.`);
  } else {
    const fine = Math.min(4000, 250 * b.difficulty * b.difficulty); if (!costs(c, k).comped) L.push({ label: 'Failed contract', amount: -fine });
    rep = -4 * b.difficulty; c.last = 'lose'; c.mood = Math.max(0, c.mood - 8); if (!b.generated && !k.rival) c.escaped[b.id] = (c.escaped[b.id] ?? 0) + 1; say(c, `${b.name} got away.`);
  }
  const consolation = Math.min(3000, Math.round(r.score / 40000)); if (consolation) L.push({ label: 'Table winnings', amount: consolation });
  if (m.salvage && (c.seed + c.week * 31) % 10 < 7) { const v = 200 + ((c.seed ^ (c.week * 131)) >>> 0) % 900; salvage = ['a gold tooth (not ours)', 'half a satellite', 'a crate of trumpets', 'an unopened letter', 'a very good button', 'someone’s trophy'][(c.week + c.seed) % 6]; L.push({ label: `Bolt found ${salvage}`, amount: v }); }
  const net = L.reduce((a, l) => a + l.amount, 0); if (net >= 0) c.credits += net; else charge(c, -net);
  const dmg = Math.min(30, r.drains * 4 + (r.captured ? 2 : 8)); c.hull = Math.max(5, c.hull - dmg);
  c.rep = Math.max(0, c.rep + rep); c.stats.earned += Math.max(0, net);
  c.contracts = c.contracts.filter(q => q.key !== k.key);
  L.push(...passWeeks(c, (costs(c, k).away ? 1 : 0) + 1));
  let chapterUp = false; const ch = CHAPTERS[c.chapter];
  if (r.captured && ch && ch.need.every(id => c.caught[id])) { c.pendingScenes.push(ch.next); c.chapter++; chapterUp = true; if (ch.next === 'end') { c.debt = 0; c.done = true; } refill(c); }
  if (c.hull < 20) say(c, 'Gasket says the hull is one sneeze away from a hole.');
  return { lines: L, net: c.credits - start, rep, captured: r.captured, chapterUp, salvage, hull: -dmg };
}
export function rest(c: Career): Bill[] { c.hull = Math.min(100, c.hull + 12); c.mood = Math.min(100, c.mood + 10); return passWeeks(c, 1); }
export function rivalResult(c: Career, id: string, beaten: boolean, allied: boolean) { const r = c.rivals[id]; if (!r) return; r.rel += allied ? 1 : beaten ? -1 : 0; if (!beaten && !allied) r.earned += 5000; }
export const ranking = (c: Career) => [...RIVALS.map(r => ({ name: r.name, id: r.id, earned: c.rivals[r.id].earned })), { name: 'Nova Vale', id: 'nova', earned: c.stats.earned }].sort((a, b) => b.earned - a.earned);
export const crewAvailable = (c: Career) => CREW.filter(k => !c.crew.includes(k.id) && k.chapter <= c.chapter);
