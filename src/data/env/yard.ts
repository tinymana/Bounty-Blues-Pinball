import type { EnvDef } from '../../playfield/types';
import { homeL, homeR, orbitL, orbitR, orbitSensors } from './_kit';
const pal = { floor: '#121c30', floor2: '#34506e', accent: '#9be564', glow: '#5fd6c9', line: '#d8f0c0' };

export const scrapyard: EnvDef = {
  id: 'scrapyard', name: 'The Breakers', table: 'yard', tag: 'Salvage field, The Graveyard', pal, art: { key: 'orbit', focus: [0.12, 0.2, 1.6] }, entry: { x: -1, y: 22, vx: 7, vy: 0 }, gravity: [0, -36],
  labels: { leftOrbit: 'Debris belt', rightOrbit: 'Tow lane', satL: 'West satellite', satR: 'East satellite', crane: 'Salvage crane', hulls: 'Hull plates', core: 'Dead reactors', center: 'Ship hatch', spinner: 'Winch cable' },
  shots: ['leftOrbit', 'rightOrbit', 'satL', 'satR', 'crane', 'hulls', 'core', 'center', 'spinner'], exit: 'center', skill: 'core', music: 'investigation',
  devices: [
    orbitL(130), orbitR(50), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: -8.6, y: 25.8, w: 0.95 },
    { t: 'rotor', id: 'satWest', x: -4.6, y: 24.8, w: 1.0, look: 'satellite', segs: [{ tag: 'satL', ax: -1.0, ay: 0, bx: 1.0, by: 0, r: 0.2, look: 'satellite' }], lamp: [-3.6, 20.8, 108] },
    { t: 'rotor', id: 'satEast', x: 4.6, y: 24.8, w: -1.3, look: 'satellite', segs: [{ tag: 'satR', ax: -1.0, ay: 0, bx: 1.0, by: 0, r: 0.2, look: 'satellite' }], lamp: [3.6, 20.8, 72] },
    { t: 'block', id: 'hulkL', look: 'hulk', h: 2.8, anim: 'drop', pts: [[-6.1, 28.6], [-3.6, 29.8], [-3.6, 32.4], [-4.8, 33.6], [-6.1, 32.4]] },
    { t: 'block', id: 'hulkR', look: 'hulk', h: 2.8, anim: 'drop', at: 0.5, pts: [[6.1, 28.6], [6.1, 32.4], [4.8, 33.6], [3.6, 32.4], [3.6, 29.8]] },
    { t: 'drops', id: 'hulls', a: [-1.9, 27.4], b: [1.9, 27.4], n: 3, look: 'sentry', lamp: [0, 21.4, 90] },
    { t: 'magnet', id: 'magnet', x: 0, y: 31.0, r: 2.6, str: 150, off: true, grab: true },
    { t: 'lane', id: 'crane', x: 0, y: 31.0, r: 1.0, lamp: [1.7, 23.4, 95] },
    { t: 'prop', id: 'craneArm', x: 5.0, y: 36.2, look: 'crane', s: 1 },
    { t: 'scoop', id: 'center', x: 0, y: 36.4, r: 0.95, out: [4, -20], look: 'airlock', lamp: [-1.7, 23.4, 85] },
    { t: 'wall', id: 'hatch', mat: 'metal', h: 1.5, anim: 'rise', pts: [[-1.7, 35.8], [-1.2, 37.4], [0, 38.1], [1.2, 37.4], [1.7, 35.8]] },
    { t: 'bumper', id: 'core', x: -3.9, y: 36.6, r: 1.0, look: 'canister' }, { t: 'bumper', id: 'core', x: 3.9, y: 36.8, r: 1.0, look: 'canister' },
  ],
};

/** inside a dead ship: bulkhead doors, a long corridor and gravity that comes and goes */
export const derelict: EnvDef = {
  id: 'derelict', name: 'The Long Sleep', table: 'yard', tag: 'Inside a derelict liner, The Graveyard', pal: { ...pal, floor: '#0c1420', floor2: '#24405a', accent: '#5fd6c9', glow: '#ff5a2a' }, art: { key: 'boarding', focus: [0.2, 0.3, 1.4] }, entry: { x: 0, y: 23, vx: -6, vy: 0 },
  labels: { leftOrbit: 'Port corridor', rightOrbit: 'Starboard corridor', leftRamp: 'Maintenance crawl', pods: 'Cryo pods', panel: 'Breaker panels', center: 'Bridge', bulkhead: 'Bulkhead', coffin: 'Sealed locker', spinner: 'Emergency crank' },
  shots: ['leftOrbit', 'rightOrbit', 'leftRamp', 'pods', 'panel', 'center', 'spinner', 'coffin'], exit: 'center', secret: 'coffin', skill: 'pods', music: 'combat',
  devices: [
    orbitL(138), orbitR(42), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: 0, y: 25.6, w: 1.3, look: 'spinner', lamp: [0, 19.8, 90] },
    { t: 'wall', id: 'corrL', mat: 'metal', h: 1.8, anim: 'left', pts: [[-1.55, 24.6], [-1.55, 32.6]] }, { t: 'wall', id: 'corrR', mat: 'metal', h: 1.8, anim: 'right', pts: [[1.55, 24.6], [1.55, 29.8]] },
    { t: 'door', id: 'bulkhead', a: [-1.45, 30.2], b: [1.45, 30.2], open: true },
    { t: 'scoop', id: 'center', x: -1.4, y: 36.2, r: 1.0, out: [10, -14], look: 'airlock', lamp: [0, 21.8, 90] },
    { t: 'wall', id: 'bridge', mat: 'metal', h: 1.6, anim: 'rise', pts: [[-3.2, 35.4], [-2.8, 37.2], [-1.4, 38.0], [0, 37.2], [0.4, 35.9]] },
    { t: 'ramp', id: 'leftRamp', look: 'pipe', anim: 'fold', lamp: [-4.6, 18.6, 92], path: [[-4.7, 21.2, 0], [-4.8, 23.4, 0.6], [-5.0, 26, 1.8], [-5.6, 30, 3.0], [-7.4, 32, 3.5], [-9.0, 29.6, 3.4], ...homeL.slice(1)] },
    { t: 'target', id: 'panel', x: 3.6, y: 26.0, ang: 240, w: 1.4, lamp: [2.8, 21.6, 78] }, { t: 'target', id: 'panel', x: 5.5, y: 24.9, ang: 240, w: 1.4, lamp: [4.6, 20.6, 72] },
    { t: 'block', id: 'machine', look: 'machine', h: 2.2, anim: 'rise', pts: [[3.3, 26.7], [6.15, 25.05], [6.2, 28.6], [4.8, 30.2], [3.3, 29.0]] },
    { t: 'scoop', id: 'coffin', x: 6.5, y: 32.4, r: 0.75, out: [-14, -8], closed: true, look: 'trapdoor', lamp: [4.9, 32.4, 5] },
    { t: 'bumper', id: 'pods', x: -4.6, y: 35.2, r: 0.95, look: 'pod' }, { t: 'bumper', id: 'pods', x: 3.0, y: 34.0, r: 0.95, look: 'pod' }, { t: 'bumper', id: 'pods', x: 4.2, y: 37.6, r: 0.95, look: 'pod' },
  ],
};
void homeR;
