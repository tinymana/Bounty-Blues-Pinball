/** Everything about a hunt is data: stages, routes, objectives, table actions. */
export type Action =
  | { open: string } | { close: string } | { raise: string } | { deploy: string } | { stow: string }
  | { balls: number } | { gravity: [number, number] } | { drift: number } | { speed: [string, number] }
  | { part: [string, string, boolean] } | { say: string } | { quote: string } | { nova: string } | { magnet: [string, boolean] } | { dust: number };

export type Attack = 'fire' | 'block' | 'dash' | 'shield' | 'wreck' | 'drones';

export interface Step {
  need: string[];
  n: number;
  /** any: n hits on any listed shot. each: every listed shot. alt: alternate between them. seq: in order. */
  mode?: 'any' | 'each' | 'alt' | 'seq';
  text: string;
  say?: string;
  /** seconds; running out costs ground, never the whole run */
  time?: number;
  /** hits needed per part before it breaks off a moving target */
  hp?: Record<string, number>;
  boss?: { name: string; attacks: Attack[]; every: number };
  start?: Action[];
  done?: Action[];
  /** survive this many seconds with the ball in play */
  survive?: number;
}

export type Phase = 1 | 2 | 3 | 4 | 5;
export const PHASES: Record<Phase, string> = { 1: 'Investigation', 2: 'Pursuit', 3: 'Combat', 4: 'Capture', 5: 'Extraction' };

export interface Stage {
  env: string;
  title: string;
  phase: Phase;
  steps: Step[];
  exitText: string;
  /** normal route, shortcut when you are closing in, and hidden route */
  next?: string; short?: string; secret?: string;
  secretHint?: string; secretNeed?: { shot: string; n: number };
  /** where the fugitive drags the chase if they shake you here */
  slip?: string;
  quote?: string;
  /** offer Dead or Alive on arrival */
  doa?: boolean;
  exit?: string;
  /** model used for the fugitive's ship when this stage has one */
  ship?: string;
}

export interface Bounty {
  id: string; name: string; alias: string; table: string;
  crime: string; history: string; last: string;
  difficulty: 1 | 2 | 3 | 4 | 5; reward: number; weeks: number;
  conditions: string; capture: string; optional: Optional[];
  start: string; stages: Record<string, Stage>;
  /** how quickly the fugitive pulls away, points per second */
  pace: number;
  lines: { intro: string; taunt: string[]; hurt: string[]; escape: string; caught: string };
  episode: string;
  boss?: boolean; featured?: boolean;
  twist?: 'double' | 'wanted' | 'bigscore';
  face: number | string;
  chapter?: number;
  lowRisk?: boolean;
  generated?: boolean;
}
export interface Optional { id: 'noDrain' | 'combo5' | 'shortcut' | 'secret' | 'score' | 'fast' | 'spins'; text: string; bonus: number }
