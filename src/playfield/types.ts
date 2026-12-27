/** Data format for playfields. Environments, missions and transformations are all plain data. */
export type P = [number, number];
export type P3 = [number, number, number];

/** How a device physically enters and leaves the table during a transformation. */
export type Anim = 'rise' | 'drop' | 'fold' | 'left' | 'right' | 'spin' | 'unroll';

export interface Common {
  id: string;
  anim?: Anim;
  layer?: number;
  /** order in the transformation, 0..1 */
  at?: number;
  look?: string;
  /** starts retracted; missions deploy it later */
  hidden?: boolean;
  /** lamp in front of the shot: x, y, direction in degrees */
  lamp?: [number, number, number];
}

export interface Part {
  tag: string; ax: number; ay: number; bx?: number; by?: number; r: number;
  e?: number; kick?: number; look?: string; off?: boolean;
}

export type Spec =
  | (Common & { t: 'wall'; pts: P[]; loop?: boolean; r?: number; h?: number; e?: number; mat?: 'metal' | 'rubber' | 'wood' | 'neon' | 'wire' })
  | (Common & { t: 'block'; pts: P[]; h?: number; e?: number })
  | (Common & { t: 'post'; x: number; y: number; r?: number })
  | (Common & { t: 'bumper'; x: number; y: number; r?: number; kick?: number })
  | (Common & { t: 'drops'; a: P; b: P; n: number; hold?: boolean; zone?: P[] })
  | (Common & { t: 'target'; x: number; y: number; ang: number; w?: number; hp?: number })
  | (Common & { t: 'spinner'; x: number; y: number; w?: number })
  | (Common & { t: 'lane'; x: number; y: number; r?: number })
  | (Common & { t: 'path'; seq: string[]; within?: number })
  | (Common & { t: 'ramp'; path: P3[]; hw?: number; to?: number; powered?: number; hold?: boolean; exitK?: number; open?: boolean; noWalls?: boolean })
  | (Common & { t: 'scoop'; x: number; y: number; r?: number; out: P; at2?: P; hold?: number; closed?: boolean })
  | (Common & { t: 'magnet'; x: number; y: number; r: number; str: number; off?: boolean; grab?: boolean })
  | (Common & { t: 'rotor'; x: number; y: number; w: number; segs: Part[]; swing?: number })
  | (Common & { t: 'mover'; path: P[]; loop?: boolean; speed: number; parts: Part[]; face?: boolean; phase?: number })
  | (Common & { t: 'disc'; x: number; y: number; r: number; w: number })
  | (Common & { t: 'door'; a: P; b: P; open?: boolean; r?: number })
  | (Common & { t: 'gate'; a: P; b: P; n: P })
  | (Common & { t: 'minis'; x: number; y: number; gap: number; len?: number })
  | (Common & { t: 'hole'; x: number; y: number; r?: number; to: P; tl?: number })
  | (Common & { t: 'prop'; x: number; y: number; s?: number; rot?: number });

export interface EnvDef {
  id: string;
  name: string;
  /** which of the five tables (or shared chase sections) it belongs to */
  table: string;
  tag: string;
  /** colours: floor, accent, glow, lamp */
  pal: { floor: string; floor2: string; accent: string; glow: string; line: string };
  art: { key: string; focus: [number, number, number] };
  /** where a carried ball re-enters after the table transforms */
  entry: { x: number; y: number; vx: number; vy: number; layer?: number };
  gravity?: [number, number];
  /** an upper deck that rises out of the floor: it carries up any ball it comes up under */
  deck?: { hull: string; floor: string; halfW: number; y0: number; y1: number; top: number; out: [number, number] };
  devices: Spec[];
  /** what each shot is called here */
  labels: Record<string, string>;
  /** shots that contracts may ask for; every one is proven reachable by tests */
  shots: string[];
  /** the shot that leads out of this area */
  exit: string;
  secret?: string;
  /** lit skill shot after a plunge */
  skill?: string;
  music?: string;
}
