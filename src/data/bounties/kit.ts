import type { Action, Bounty, Optional, Phase, Stage, Step } from '../../missions/types';

type S = Partial<Step> & { boss?: Step['boss'] };
/** hit any of these n times */
export const hit = (need: string | string[], n: number, text: string, o: S = {}): Step => ({ need: [need].flat(), n, text, ...o });
export const each = (need: string[], text: string, o: S = {}): Step => ({ need, n: need.length, mode: 'each', text, ...o });
export const alt = (a: string, b: string, n: number, text: string, time = 80, o: S = {}): Step => ({ need: [a, b], n, mode: 'alt', text, time, ...o });
export const seq = (need: string[], text: string, o: S = {}): Step => ({ need, n: need.length, mode: 'seq', text, ...o });
export const hp = (h: Record<string, number>, text: string, attacks: NonNullable<Step['boss']>['attacks'] = ['dash'], every = 11, o: S = {}): Step => ({ need: Object.keys(h), n: 0, hp: h, text, boss: { name: 'boss', attacks, every }, ...o });
export const live = (secs: number, text: string, o: S = {}): Step => ({ need: [], n: 0, survive: secs, text, ...o });
export const st = (env: string, title: string, phase: Phase, steps: Step[], exitText: string, o: Partial<Stage> = {}): Stage => ({ env, title, phase, steps, exitText, ...o });
export const act = (...a: Action[]) => a;

const OPT: Record<Optional['id'], string> = { noDrain: 'Finish on a single ball', combo5: 'Reach a Bebop combo', shortcut: 'Cut them off with an interception', secret: 'Find the hidden route', score: 'Score 25 million', fast: 'Close the case in under four minutes', spins: 'Spin the spinner 60 times' };
export const opts = (reward: number, ...ids: Optional['id'][]): Optional[] => ids.map(id => ({ id, text: OPT[id], bonus: Math.round(reward * (id === 'noDrain' || id === 'fast' ? 0.2 : 0.12) / 500) * 500 }));

export interface Raw { id: string; name: string; alias: string; ep: string; table: string; crime: string; history: string; last: string; d: 1 | 2 | 3 | 4 | 5; pay: number; weeks?: number; pace?: number; cond: string; cap: string; opt?: Optional['id'][]; lines: [string, string[], string[], string, string]; start: string; stages: Record<string, Stage>; x?: Partial<Bounty> }
export const B = (r: Raw): Bounty => ({
  id: r.id, name: r.name, alias: r.alias, episode: r.ep, table: r.table, crime: r.crime, history: r.history, last: r.last, difficulty: r.d, reward: r.pay, weeks: r.weeks ?? 3, pace: r.pace ?? 0.17 + r.d * 0.035,
  conditions: r.cond, capture: r.cap, optional: opts(r.pay, ...(r.opt ?? ['noDrain', 'combo5'])), lines: { intro: r.lines[0], taunt: r.lines[1], hurt: r.lines[2], escape: r.lines[3], caught: r.lines[4] },
  start: r.start, stages: r.stages, face: r.id, ...r.x,
});
