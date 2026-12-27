import type { EnvDef } from '../../playfield/types';
import { homeL, homeR, island, orbitL, orbitR, orbitSensors } from './_kit';

const pal = { floor: '#5a2312', floor2: '#c9582a', accent: '#ffd23f', glow: '#ff8a1f', line: '#ffe9a8' };

export const colony: EnvDef = {
  id: 'colony', name: 'Last Water', table: 'dust', tag: 'Mining colony, Red Dust', pal, art: { key: 'orbit', focus: [0.24, 0.1, 2.0] }, entry: { x: 1, y: 23, vx: -5, vy: -6 },
  labels: { leftOrbit: 'Dry creek', rightOrbit: 'Stage road', leftRamp: 'Water tower', dynamite: 'Dynamite crates', saloon: 'Saloon', cactus: 'Cactus patch', sheriff: 'Bounty posters', cart: 'Runaway wagon', spinner: 'Windmill' },
  shots: ['leftOrbit', 'rightOrbit', 'leftRamp', 'dynamite', 'saloon', 'cactus', 'sheriff', 'cart', 'spinner'], exit: 'saloon', skill: 'cactus', music: 'investigation',
  devices: [
    orbitL(126), orbitR(54), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: 8.6, y: 25.6, w: 0.95 },
    { t: 'ramp', id: 'leftRamp', look: 'track', anim: 'fold', lamp: [-4.4, 18.8, 94], path: [[-4.5, 21.4, 0], [-4.6, 23.6, 0.6], [-4.9, 26.6, 1.9], [-5.7, 30.6, 3.1], [-7.6, 32.2, 3.5], [-9.0, 29.6, 3.4], ...homeL.slice(1)] },
    { t: 'drops', id: 'dynamite', a: [3.3, 26.6], b: [6.2, 23.8], n: 3, look: 'dynamite', lamp: [3.2, 21.0, 62] },
    { t: 'block', id: 'store', look: 'saloon', h: 2.6, anim: 'rise', pts: [[4.4, 27.6], [6.1, 26.0], [6.1, 31.6], [5.2, 32.4], [4.4, 31.6]] },
    { t: 'wall', id: 'porch', mat: 'wood', h: 1.8, anim: 'rise', pts: [[-0.4, 30.2], [-0.4, 32.8], [1.0, 34.2], [2.4, 32.8], [2.4, 30.2]] },
    { t: 'scoop', id: 'saloon', x: 1.0, y: 32.0, r: 0.9, out: [-3, -24], look: 'door', lamp: [0.9, 24.2, 90] },
    { t: 'prop', id: 'mill', x: 2.9, y: 36.4, look: 'windmill' },
    { t: 'mover', id: 'wagon', look: 'convoy', path: [[-3.2, 29.6], [0.2, 28.0]], speed: 6, face: false, parts: [{ tag: 'cart', ax: -0.55, ay: 0, bx: 0.55, by: 0, r: 0.5, look: 'convoy' }], lamp: [2.0, 21.4, 88] },
    { t: 'target', id: 'sheriff', x: -1.0, y: 25.6, ang: -70, w: 1.3, lamp: [-0.6, 21.6, 98] }, { t: 'block', id: 'post1', look: 'mesa', h: 1.4, anim: 'rise', pts: [[-1.6, 25.7], [-0.3, 26.1], [-1.0, 27.2]] },
    { t: 'bumper', id: 'cactus', x: -3.4, y: 35.8, r: 1.0, look: 'cactus' }, { t: 'bumper', id: 'cactus', x: 4.6, y: 36.2, r: 1.0, look: 'cactus' }, { t: 'bumper', id: 'cactus', x: 0.4, y: 38.2, r: 1.0, look: 'cactus' },
  ],
};

/** three rows of timber props collapse one behind another */
export const mine: EnvDef = {
  id: 'mine', name: 'Shaft Nine', table: 'dust', tag: 'Collapsing mine, Red Dust', pal: { ...pal, floor: '#2a140e', floor2: '#6e2f18', glow: '#ffb52e' }, art: { key: 'boarding', focus: [0.12, 0.3, 1.7] }, entry: { x: -3.5, y: 24, vx: 6, vy: 0 },
  labels: { leftOrbit: 'Ore chute', rightOrbit: 'Vent shaft', rightRamp: 'Cart track', prop1: 'First props', prop2: 'Second props', prop3: 'Last props', vein: 'Mother lode', geode: 'Geodes', shaftL: 'Side shaft', spinner: 'Winch' },
  shots: ['leftOrbit', 'rightOrbit', 'rightRamp', 'prop1', 'prop2', 'prop3', 'vein', 'geode', 'shaftL', 'spinner'], exit: 'vein', skill: 'geode', music: 'combat',
  devices: [
    orbitL(130), orbitR(50), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: -8.6, y: 25.6, w: 0.95 },
    { t: 'ramp', id: 'rightRamp', look: 'track', anim: 'fold', lamp: [4.9, 18.6, 88], path: [[5.0, 21.2, 0], [5.0, 23.4, 0.6], [5.0, 26, 1.7], [5.1, 30, 2.9], [3.4, 34.4, 3.6], [-1.2, 35.8, 3.8], [-5.6, 34.0, 3.7], [-8.6, 30.6, 3.6], ...homeL.slice(1)] },
    { t: 'wall', id: 'tunnelL', mat: 'wood', h: 2.0, look: '', anim: 'rise', pts: [[-2.35, 24.6], [-2.35, 34.6], [0, 36.9], [2.35, 34.6], [2.35, 24.6]] },
    { t: 'drops', id: 'prop1', a: [-2.15, 25.3], b: [2.15, 24.6], n: 2, hold: true, look: 'crate', zone: [[-2.4, 24.6], [-2.4, 27.4], [2.4, 27.4], [2.4, 24.6]], lamp: [0, 20.6, 90] },
    { t: 'drops', id: 'prop2', a: [-2.15, 28.1], b: [2.15, 28.1], n: 2, hold: true, look: 'crate', zone: [[-2.4, 27.8], [-2.4, 31], [2.4, 31], [2.4, 27.8]], lamp: [0, 22.6, 90] },
    { t: 'drops', id: 'prop3', a: [-2.15, 31.3], b: [2.15, 31.3], n: 2, hold: true, look: 'dynamite', zone: [[-2.4, 31], [-2.4, 36], [2.4, 36], [2.4, 31]], lamp: [0, 26.2, 90] },
    { t: 'scoop', id: 'vein', x: 0, y: 34.4, r: 0.95, out: [1, -28], look: 'gold', lamp: [0, 29.4, 90] },
    { t: 'block', id: 'crag', look: 'mesa', h: 2.2, anim: 'rise', pts: [[-5.9, 25.4], [-4.2, 26.6], [-4.2, 30.2], [-5.0, 31.4], [-5.9, 30.4]] },
    { t: 'target', id: 'shaftL', x: -5.0, y: 25.7, ang: -58, w: 1.6, lamp: [-3.9, 21.6, 112] },
    { t: 'bumper', id: 'geode', x: -4.2, y: 36.6, r: 1.0, look: 'asteroid' }, { t: 'bumper', id: 'geode', x: 4.2, y: 37.2, r: 1.0, look: 'asteroid' },
  ],
};

export const train: EnvDef = {
  id: 'train', name: 'The Iron Mule', table: 'dust', tag: 'Moving freight train, Red Dust', pal: { ...pal, floor: '#4a1c10', floor2: '#a8441c' }, art: { key: 'freeway', focus: [0.1, 0.2, 1.6] }, entry: { x: 0, y: 22, vx: 5, vy: -4 },
  labels: { leftOrbit: 'Canyon left', rightOrbit: 'Canyon right', leftRamp: 'Freight ramp', rightRamp: 'Water spout', engine: 'Locomotive', armor: 'Armored convoy', coal: 'Coal bunkers', caboose: 'Caboose', spinner: 'Pressure valve' },
  shots: ['leftOrbit', 'rightOrbit', 'leftRamp', 'rightRamp', 'engine', 'armor', 'coal', 'caboose', 'spinner'], exit: 'caboose', skill: 'coal', music: 'pursuit',
  devices: [
    orbitL(128), orbitR(52), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: 8.6, y: 25.8, w: 0.95 },
    { t: 'ramp', id: 'leftRamp', look: 'freight', anim: 'unroll', lamp: [-5.0, 18.6, 92], path: [[-5.1, 21.2, 0], [-5.1, 23.4, 0.6], [-5.0, 26, 1.8], [-4.2, 30, 3.2], [-0.8, 32.6, 3.8], [3.6, 32.0, 3.8], [7.6, 30.4, 3.7], [9.0, 27, 3.5], ...homeR.slice(1)] },
    { t: 'ramp', id: 'rightRamp', look: 'pipe', anim: 'fold', lamp: [5.0, 18.6, 88], path: [[5.1, 21.2, 0], [5.1, 23.4, 0.7], [5.2, 26, 2.2], [5.0, 30, 4.6], [2.4, 35.2, 5.2], [-3.2, 36.2, 5.2], [-7.4, 32.6, 4.8], [-9.0, 28.4, 3.9], ...homeL.slice(1)] },
    { t: 'mover', id: 'loco', look: 'freight', path: [[-1.7, 28.2], [1.7, 28.2]], speed: 7, lamp: [-1.1, 22.4, 93], parts: [{ tag: 'engine', ax: -1.1, ay: 0, bx: 1.1, by: 0, r: 0.6, look: 'freight' }] },
    { t: 'mover', id: 'convoy', look: 'convoy', path: [[2.2, 24.8], [-2.2, 24.8]], speed: 5, phase: 0.3, lamp: [1.1, 21.0, 87], parts: [{ tag: 'armor', ax: -0.7, ay: 0.14, bx: 0.7, by: -0.14, r: 0.55, look: 'convoy' }] },
    { t: 'wall', id: 'cab', mat: 'metal', h: 1.6, anim: 'rise', pts: [[-1.8, 33.6], [-1.3, 35.6], [0, 36.6], [1.3, 35.6], [1.8, 33.6]] },
    { t: 'scoop', id: 'caboose', x: 0, y: 34.8, r: 0.9, out: [2, -26], look: 'gold', lamp: [0, 24.2, 90] },
    { t: 'bumper', id: 'coal', x: -4.4, y: 34.0, r: 1.0, look: 'barrel' }, { t: 'bumper', id: 'coal', x: 4.6, y: 35.4, r: 1.0, look: 'barrel' }, { t: 'bumper', id: 'coal', x: -2.6, y: 38.2, r: 0.9, look: 'barrel' },
  ],
};
void island;
