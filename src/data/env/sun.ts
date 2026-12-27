import type { EnvDef, Part } from '../../playfield/types';
import { homeL, homeR, orbitL, orbitR, orbitSensors } from './_kit';
const pal = { floor: '#1a0f1e', floor2: '#5a1420', accent: '#ff3b2a', glow: '#ffb52e', line: '#ffd8c0' };
const ring = (R: number, arcs: [number, number][], tag = 'barrier'): Part[] => arcs.flatMap(([a, b]) => { const n = 4, out: Part[] = []; for (let i = 0; i < n; i++) { const p = ((a + ((b - a) * i) / n) * Math.PI) / 180, q = ((a + ((b - a) * (i + 1)) / n) * Math.PI) / 180; out.push({ tag, ax: Math.cos(p) * R, ay: Math.sin(p) * R, bx: Math.cos(q) * R, by: Math.sin(q) * R, r: 0.18, look: 'barrier' }); } return out; });

/** two counter-rotating shield walls around the docking core */
export const gates: EnvDef = {
  id: 'gates', name: 'The Outer Ring', table: 'sun', tag: 'Defence ring, Black Sun', pal, art: { key: 'boarding', focus: [0.8, 0.4, 1.4] }, entry: { x: 0, y: 21.5, vx: 6, vy: -4 },
  labels: { leftOrbit: 'Patrol route', rightOrbit: 'Supply route', leftRamp: 'Service gantry', rightRamp: 'Gun gantry', core: 'Docking core', barrier: 'Shield barrier', turret: 'Turrets', drone: 'Security drones', spinner: 'Access codes' },
  shots: ['leftOrbit', 'rightOrbit', 'leftRamp', 'rightRamp', 'core', 'barrier', 'turret', 'spinner'], exit: 'core', skill: 'turret', music: 'combat',
  devices: [
    orbitL(128), orbitR(52), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: -8.6, y: 25.8, w: 0.95 },
    { t: 'ramp', id: 'leftRamp', look: 'gangway', anim: 'fold', lamp: [-4.8, 18.4, 91], path: [[-4.9, 21, 0], [-4.95, 23.2, 0.7], [-5.3, 26, 2.0], [-6.2, 30, 3.2], [-7.8, 31.8, 3.5], [-9.0, 29.2, 3.4], ...homeL.slice(1)] },
    { t: 'ramp', id: 'rightRamp', look: 'gangway', anim: 'fold', lamp: [4.8, 18.4, 89], path: [[4.9, 21, 0], [4.95, 23.2, 0.7], [5.3, 26, 2.0], [6.2, 30, 3.2], [7.8, 31.8, 3.5], [9.0, 29.2, 3.4], ...homeR.slice(1)] },
    { t: 'rotor', id: 'ringA', x: 0, y: 29.4, w: 0.8, look: 'barrierRing', anim: 'spin', segs: ring(3.1, [[0, 95], [180, 275]]), lamp: [-1.8, 21.2, 96] },
    { t: 'scoop', id: 'core', x: 0, y: 29.4, r: 0.95, out: [0, -24], look: 'airlock', lamp: [0, 22.6, 90] },
    { t: 'bumper', id: 'turret', x: -3.8, y: 35.6, r: 1.0, look: 'turret' }, { t: 'bumper', id: 'turret', x: 3.8, y: 35.6, r: 1.0, look: 'turret' }, { t: 'bumper', id: 'turret', x: 0, y: 37.6, r: 1.0, look: 'turret' },
    { t: 'mover', id: 'droneA', look: 'drone', hidden: true, path: [[-3.0, 24.2], [3.0, 24.2]], speed: 9, parts: [{ tag: 'drone', ax: 0, ay: 0, r: 0.6, kick: 16, look: 'drone' }], lamp: [1.8, 21.2, 84] },
    { t: 'mover', id: 'droneB', look: 'drone', hidden: true, path: [[3.4, 33.6], [-3.4, 33.6]], speed: 10, parts: [{ tag: 'drone', ax: 0, ay: 0, r: 0.6, kick: 16, look: 'drone' }] },
  ],
};

/** the reactor on the left, a raised control deck with its own flippers on the right */
export const core: EnvDef = {
  id: 'core', name: 'Reactor Core', table: 'sun', tag: 'Heart of the station, Black Sun', pal: { ...pal, floor: '#2a0a10', floor2: '#7a1a16' }, art: { key: 'orbit', focus: [0.45, 0.4, 1.7] }, entry: { x: -1, y: 21.5, vx: -4, vy: -5 },
  labels: { leftOrbit: 'Coolant loop', reactor: 'Reactor core', shieldA: 'Reactor shield', liftR: 'Control lift', override: 'Override switches', valve: 'Pressure valves', purge: 'Purge hatch', conductor: 'The Conductor', rightOrbit: 'Exhaust', spinner: 'Coolant pump' },
  shots: ['leftOrbit', 'rightOrbit', 'reactor', 'shieldA', 'liftR', 'override', 'valve', 'purge', 'spinner'], exit: 'liftR', skill: 'valve', music: 'combat',
  devices: [
    orbitL(126), orbitR(33), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: 8.6, y: 25.8, w: 0.95 },
    { t: 'bumper', id: 'reactor', x: -3.2, y: 28.4, r: 1.2, kick: 30, look: 'core', lamp: [-2.4, 21.6, 98] },
    { t: 'rotor', id: 'shieldRing', x: -3.2, y: 28.4, w: 1.1, look: 'barrierRing', anim: 'spin', segs: ring(2.9, [[20, 130]], 'shieldA'), lamp: [-4.4, 20.4, 106] },
    { t: 'bumper', id: 'valve', x: -4.2, y: 35.4, r: 1.0, look: 'canister' }, { t: 'bumper', id: 'valve', x: -0.8, y: 37.4, r: 1.0, look: 'canister' },
    { t: 'ramp', id: 'liftR', look: 'gangway', anim: 'fold', to: 1, exitK: 0.6, lamp: [1.5, 18.2, 88], path: [[1.5, 20.6, 0], [1.5, 22.6, 0.8], [1.4, 25.4, 2.2], [1.1, 29, 3.4], [1.2, 33, 4.3], [2.4, 35.6, 4.8], [3.8, 36.0, 4.6]] },
    { t: 'wall', id: 'liftCap', mat: 'metal', h: 1.1, anim: 'rise', pts: [[2.4, 26.6], [0.33, 23.7]] },
    { t: 'block', id: 'tower', look: 'bunker', h: 3.0, anim: 'rise', pts: [[3.3, 23.6], [4.4, 22.2], [7.55, 21], [7.55, 34.4], [7.4, 36.2], [5.6, 38.7], [3.4, 37.6], [2.4, 34], [2.4, 25.6]] },
    { t: 'wall', id: 'deck', layer: 1, mat: 'metal', look: 'deck', h: 1.1, anim: 'rise', at: 0.4, pts: [[4.1, 22.7], [3.4, 24.0], [2.85, 25.08], [2.5, 25.5], [2.5, 35.4], [3.6, 37.6], [5.8, 38.2], [7.6, 35.4], [8.0, 32], [8.0, 25.5], [7.65, 25.08], [7.1, 24.0], [6.4, 22.7]] },
    { t: 'minis', id: 'minis', layer: 1, x: 5.25, y: 24.6, gap: 1.35, len: 1.35, anim: 'rise', at: 0.5 },
    { t: 'target', id: 'override', layer: 1, x: 3.0, y: 31.0, ang: 0, w: 1.4, at: 0.7, lamp: [4.1, 31.0, 180] }, { t: 'target', id: 'override', layer: 1, x: 7.55, y: 31.0, ang: 180, w: 1.4, at: 0.7, lamp: [6.4, 31.0, 0] },
    { t: 'scoop', id: 'purge', layer: 1, x: 5.6, y: 36.4, r: 0.9, out: [-1, -16], look: 'airlock', at: 0.8, lamp: [5.3, 33.4, 90] },
    { t: 'hole', id: 'bilge', layer: 1, x: 5.25, y: 22.9, r: 0.95, to: [0.2, 20.5], tl: 0 },
  ],
};
void homeL; void homeR;
