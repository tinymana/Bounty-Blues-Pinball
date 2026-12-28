import assert from 'node:assert/strict';
import { canTake, contractBounty, dealFaces, costs, isSafe, mods, newCareer, rest, settle, take } from '../src/career/career';
import { blank, load, parse, store } from '../src/career/store';
import type { Result } from '../src/missions/GameSession';
import { rng } from './bot';

const res = (captured: boolean, score = 4e6, drains = 2): Result => ({ captured, score, route: [], dead: false, stages: 2, bonus: captured ? 1500 : 0, optional: [], share: 0, best: 4, jackpots: 0, time: 200, ambushed: false, drains });

// a player who always loses is never locked out
let c = newCareer(42);
for (let i = 0; i < 400; i++) { const k = c.contracts.find(k => canTake(c, k)); assert(k, 'always one affordable contract, week ' + c.week); assert(c.contracts.some(k => isSafe(c, k) && costs(c, k).total === 0), 'free job available'); take(c, k); settle(c, k, contractBounty(k), res(false), mods(c)); assert(c.credits >= 0 && Number.isFinite(c.debt)); }
// nobody on the wanted board shares a portrait, on boards made now or saved long ago
{ const q = newCareer(5), faces = () => q.contracts.map(k => (contractBounty(k) as { facedata?: { img?: string } }).facedata?.img).filter(Boolean); for (let i = 0; i < 80; i++) { assert.equal(new Set(faces()).size, faces().length, 'portraits repeat in week ' + q.week); rest(q); }
  for (const k of q.contracts) { delete k.look; if (k.seed !== undefined) k.seed = 1000 + k.seed - (k.seed % 1000); } delete q.looks; dealFaces(q); assert.equal(new Set(faces()).size, faces().length, 'old save mended'); console.log('ok   80 weeks of wanted boards, no repeated portraits, old saves mended'); }
console.log(`ok   400 straight failures: ${c.credits} credits, still working (week ${c.week})`);
// from broke, one ordinary run of wins recovers
c.credits = 0; for (let i = 0; i < 12; i++) { const k = c.contracts.filter(k => canTake(c, k)).sort((a, b) => contractBounty(b).reward - contractBounty(a).reward)[0]; take(c, k); settle(c, k, contractBounty(k), res(true), mods(c)); }
assert(c.credits > 20000, 'recovers from zero'); console.log(`ok   recovery from zero in 12 wins: ${c.credits} credits`);
// a mixed career reaches the ending with every chapter in order
const r = rng(9); c = newCareer(7); let n = 0; const ch: string[] = [];
while (!c.done && n < 400) { n++; const ks = c.contracts.filter(k => canTake(c, k)); const k = ks.find(k => k.due > c.week + 50) ?? ks[Math.floor(r() * ks.length)]; const b = contractBounty(k); take(c, k); const was = c.chapter; settle(c, k, b, res(r() < 0.62), mods(c)); if (c.chapter !== was) ch.push(`${was}@w${c.week}`); if (r() < 0.1) rest(c); }
assert(c.done && c.debt === 0, 'story completes'); console.log(`ok   career completes in ${n} hunts, chapters ${ch.join(' ')}, ${c.credits} credits`);
// saves round-trip exactly and survive damage
const m = new Map<string, string>(), box = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
const s = { ...blank(), career: c }; store(s, box); assert.deepEqual(load(box), JSON.parse(JSON.stringify(s))); assert.equal(parse('{broken').career, null); assert.equal(load(null).career, null); console.log('ok   save round-trip, damaged save and no-storage cases');
