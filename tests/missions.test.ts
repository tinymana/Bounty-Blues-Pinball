/** Plays whole hunts with a patient bot and checks that the same ball, score and progress carry through. */
import { ENVS } from '../src/data/env';
import { BOUNTIES } from '../src/data/bounties';
import { BASE_MODS, GameSession, Result } from '../src/missions/GameSession';
import { AimBot, rng } from './bot';

const pick = process.argv[2]?.split(','), runs = Number(process.env.RUNS ?? 2);
let bad = 0;
for (const b of BOUNTIES) {
  if (pick && !pick.includes(b.id)) continue;
  const res: string[] = []; let wins = 0;
  for (let k = 0; k < runs + 2 && (k < runs || !wins); k++) {
    const r = rng(100 + k * 17); let out: Result | null = null; let trans = 0;
    const s = new GameSession(ENVS, 'contract', JSON.parse(JSON.stringify(b)), { ...BASE_MODS, balls: 60, ballSave: 14, lead: 0.25, medic: 0 }, (e, v) => { if (e === 'over') out = v as Result; if (e === 'stage') trans++; }, 'club', r);
    const want = () => [...s.lit.entries()].filter(e => e[1] === 1).map(e => e[0]);
    const bot = new AimBot(s.pf, ENVS, want, r);
    s.start(); let maxBalls = 0, lastScore = 0;
    const log: string[] = []; let where = '';
    for (let i = 0; i < 240 * 60 * 30 && !out; i++) {
      bot.tick(); if (s.choice && s.choiceArmed < -1) s.answer(r() < 0.4); s.tick();
      const w = s.mission!.id + '/' + s.mission!.state + s.mission!.stepI; if (w !== where) { where = w; log.push(`${s.time.toFixed(0)}s ${w}`); }
      if (s.score < lastScore) { console.log('  score went down!'); bad++; } lastScore = s.score;
      maxBalls = Math.max(maxBalls, s.pf.world.balls.length);
      if (s.pf.world.balls.length > 9) { console.log('  too many balls'); bad++; break; }
    }
    const o = out as Result | null;
    if (o?.captured) wins++;
    if (process.env.V) console.log(log.join('\n'));
    if (s.pf.world.escapes) { bad++; res.push('ESCAPED BALL'); }
    res.push(o ? `${o.captured ? 'captured' : 'lost'} in ${(s.time / 60).toFixed(1)}m, ${s.drains} drains, ${trans} transforms, route ${o.route.join('>')}, max ${maxBalls} balls, ${s.pf.searches} searches, score ${(o.score / 1e6).toFixed(1)}M` : `NO RESULT at ${where} (${s.mission!.count}/${s.mission!.goal})`);
  }
  if (!wins) bad++;
  console.log(`${wins ? 'ok  ' : 'FAIL'} ${b.id}: ${res.join(' | ')}`);
}
if (bad) process.exit(1);
