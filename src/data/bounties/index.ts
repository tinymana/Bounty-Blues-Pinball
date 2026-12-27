import type { Bounty, Stage } from '../../missions/types';
import { ENVS, TABLES } from '../env';
import { randomFace } from '../cast';
import type { Face } from '../../art/portrait';
import { johnny } from './johnny'; import { ruby, undertaker, midnight, mercury, conductor } from './featured'; import { ROSTER } from './roster';
import { alt, hit, opts, st } from './kit';

export const BOUNTIES: Bounty[] = [johnny, ruby, undertaker, midnight, mercury, conductor, ...ROSTER];
export const bounty = (id: string) => BOUNTIES.find(b => b.id === id);
export const mulberry = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const A = ['Slim', 'Neon', 'Mad', 'Quiet', 'Lucky', 'Sour', 'Two-Tone', 'Velvet', 'Rusty', 'Cold', 'Pretty', 'Nickel', 'Midnight', 'Loose', 'Crooked', 'Doctor', 'Hollow', 'Copper'], N = ['Marlo', 'Vex', 'Delgado', 'Osei', 'Tanaka', 'Booker', 'Ives', 'Kowalski', 'Reyes', 'Fontaine', 'Achebe', 'Moss', 'Laszlo', 'Quill', 'Starling', 'Barrow', 'Nakamura', 'Pell'];
const C: [string, string][] = [['Unpaid docking fees, across nine worlds', 'Just keeps leaving.'], ['Counterfeit oxygen', 'It was mostly oxygen.'], ['Impersonating a moon', 'For tax reasons.'], ['Smuggling saxophones', 'Tenor and above.'], ['Hijacked a noodle cart', 'The cart had a crew of six.'], ['Sold the same asteroid eight times', 'It is a nice asteroid.'], ['Illegal racing in a hospital', 'Won, though.'], ['Hacked every jukebox in the sector', 'It only plays one song now.'], ['Stole an escalator', 'Down was not enough.'], ['Forged a planet', 'The mountains were painted on.']];
const TAUNT = ['Catch me tomorrow!', 'You hunt like you fly!', 'I have outrun better!', 'Is that ship held together with tape?', 'Too rich for your blood, Vale!'], HURT = ['Hey! Personal space!', 'Ow! Fine! Ow!', 'That is coming out of your pay!', 'Not the paint job!'];
const FIRST: Record<string, string> = { rock: 'Break up the', leftOrbit: 'Sweep the', rightOrbit: 'Sweep the', spinner: 'Work the' };

/** Endless contracts: real stages from the real tables, with rules assembled from each area's own shots. */
export function generate(seed: number, tier: number, table?: string): Bounty & { facedata: Face } {
  const r = mulberry(seed), pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)], T = table ? TABLES.find(t => t.id === table)! : pick(TABLES.slice(0, Math.min(5, 1 + Math.ceil(tier)))), d = Math.max(1, Math.min(5, tier)) as 1 | 2 | 3 | 4 | 5;
  const n = Math.min(4, 1 + Math.floor(tier / 2) + (r() < 0.4 ? 1 : 0)), envs = [...T.envs].sort(() => r() - 0.5).slice(0, n); if (tier >= 3 && r() < 0.6) envs.push('orbit'); if (tier >= 2 && r() < 0.5) envs.push('boarding');
  const stages: Record<string, Stage> = {};
  envs.forEach((e, i) => {
    const E = ENVS[e], ex = new Set([E.exit, E.secret, 'capture', 'prop2', 'prop3', 'hangar']), pool = E.shots.filter(s => !ex.has(s) && !(e === 'core' && s === 'purge')), steps = [], ramps = E.shots.filter(s => /Ramp$/.test(s) && !ex.has(s));
    if (ramps.length === 2 && r() < 0.6) steps.push(alt(ramps[0], ramps[1], 1 + Math.ceil(tier / 2) + 1, 'Alternate the ramps', 85));
    while (steps.length < Math.min(3, 1 + Math.ceil(tier / 2))) {
      const s = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (!s) break; const dev = E.devices.find(q => q.id === s), many = dev?.t === 'bumper' || ['rock', 'guard'].includes(s), drops = dev?.t === 'drops';
      const k = s === 'spinner' ? 12 + tier * 4 : many ? 3 + tier : drops ? (dev as { n: number }).n : /Orbit|Ramp|lift/.test(s) ? 1 : 1 + Math.floor(tier / 2);
      steps.push(hit(s, k, `${FIRST[s] ?? (drops ? 'Knock down the' : many ? 'Rattle the' : /Ramp|lift/.test(s) ? 'Shoot the' : 'Hit the')} ${E.labels[s].toLowerCase()}`, drops && (dev as { hold?: boolean }).hold ? { start: [{ raise: s }] } : {}));
    }
    if (i > 0 && r() < 0.25 + tier * 0.06) steps[steps.length - 1].done = [{ balls: 1 }];
    if (T.id === 'dust' && r() < 0.4) steps[0].start = [...(steps[0].start ?? []), { dust: 20 }];
    if (T.id === 'yard' && r() < 0.5) steps[0].start = [...(steps[0].start ?? []), { drift: 7 + tier }];
    stages['s' + i] = st(e, E.name, i === envs.length - 1 ? 4 : i === 0 ? 1 : i === 1 ? 2 : 3, steps, `${i === envs.length - 1 ? 'Capture: ' : ''}Shoot the ${E.labels[E.exit].toLowerCase()}`, { next: i < envs.length - 1 ? 's' + (i + 1) : undefined, short: i < envs.length - 2 ? 's' + (i + 2) : undefined, ship: pick(['pirate', 'racer', 'hearse']) });
  });
  const c = pick(C), name = `${pick(A)} ${pick(N)}`, pay = Math.round((3500 + 4800 * tier * tier * (0.8 + r() * 0.5) + envs.length * 1500) / 500) * 500;
  return { id: 'gen' + seed, name, alias: 'Open contract', episode: pick(['Loose Change', 'Side Hustle', 'Small Fry', 'Tip-Off', 'Odd Job', 'Walk-In']), table: T.id, crime: c[0], history: c[1], last: ENVS[envs[0]].tag, difficulty: d, reward: pay, weeks: 2, pace: 0.16 + tier * 0.035, conditions: `${envs.length} stage${envs.length > 1 ? 's' : ''}, ${T.name}.`, capture: 'Alive preferred.', optional: opts(pay, 'noDrain', r() < 0.5 ? 'fast' : 'combo5'), lines: { intro: pick(['Do I owe you money?', 'Wrong guy. Probably.', 'Finally, a fan!', 'I was JUST about to turn myself in.']), taunt: [pick(TAUNT), pick(TAUNT)], hurt: [pick(HURT), pick(HURT)], escape: 'Better luck next world!', caught: 'All right, all right. Mind the coat.' }, start: 's0', stages, face: 'gen', facedata: randomFace(r, seed), generated: true, lowRisk: tier <= 1 };
}
