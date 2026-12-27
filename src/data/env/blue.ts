import type { EnvDef } from '../../playfield/types';
import { homeL, homeR, orbitL, orbitR, orbitSensors } from './_kit';
const pal = { floor: '#0a3f52', floor2: '#1f8f98', accent: '#ff6f61', glow: '#ffd23f', line: '#fff1cf' };

/** a working roulette wheel: a spinning disc that drags the ball, with a pocket at its hub */
export const casino: EnvDef = {
  id: 'casino', name: 'The Tidal Room', table: 'blue', tag: 'High-rollers’ casino, Blue Paradise', pal: { ...pal, floor: '#4a0f1f', floor2: '#0f4f52', accent: '#ffd23f' }, art: { key: 'club', focus: [0.7, 0.25, 1.4] }, entry: { x: 0, y: 22, vx: 4, vy: -5 },
  labels: { leftOrbit: 'Card tables', rightOrbit: 'Cashier', wheel: 'Roulette pocket', slots: 'Slot machines', chips: 'Chip stacks', rightRamp: 'High-roller stairs', vip: 'VIP door', dice: 'Dice pit', spinner: 'Wheel of odds' },
  shots: ['leftOrbit', 'rightOrbit', 'wheel', 'slots', 'chips', 'rightRamp', 'vip', 'spinner'], exit: 'vip', skill: 'chips', music: 'investigation',
  devices: [
    orbitL(130), orbitR(50), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: -8.6, y: 25.8, w: 0.95 },
    { t: 'disc', id: 'roulette', x: 0, y: 28.6, r: 3.3, w: 2.6, look: 'roulette' },
    { t: 'scoop', id: 'wheel', x: 0, y: 28.6, r: 0.8, out: [-9, -22], look: 'pocket', lamp: [0, 22.0, 90], hold: 1.2 },
    { t: 'ramp', id: 'rightRamp', look: 'balcony', anim: 'unroll', lamp: [4.9, 18.6, 88], path: [[4.9, 21.2, 0], [4.95, 23.4, 0.7], [5.3, 26.4, 2.0], [5.4, 31, 3.3], [3.0, 35.4, 3.7], [-1.8, 36.8, 3.8], [-6.2, 34.6, 3.7], [-8.7, 30.6, 3.6], ...homeL.slice(1)] },
    { t: 'target', id: 'slots', x: -5.75, y: 23.2, ang: -34, w: 1.3, lamp: [-4.0, 20.4, 118] }, { t: 'target', id: 'slots', x: -4.98, y: 24.34, ang: -34, w: 1.3 }, { t: 'target', id: 'slots', x: -4.2, y: 25.5, ang: -34, w: 1.3 },
    { t: 'block', id: 'slotBank', look: 'slots', h: 2.6, anim: 'left', pts: [[-7.55, 22.0], [-6.4, 22.9], [-4.1, 26.4], [-4.9, 29.2], [-7.55, 32.0]] },
    { t: 'scoop', id: 'vip', x: 2.5, y: 34.6, r: 0.85, out: [-12, -14], look: 'door', lamp: [3.1, 21.4, 84] },
    { t: 'wall', id: 'vipWall', mat: 'wood', h: 1.8, anim: 'rise', pts: [[1.2, 34.4], [1.5, 36.0], [2.5, 36.7], [3.5, 36.0], [3.8, 34.4]] },
    { t: 'bumper', id: 'chips', x: -3.4, y: 33.6, r: 1.05, look: 'chip' }, { t: 'bumper', id: 'chips', x: -1.2, y: 37.4, r: 1.05, look: 'chip' }, { t: 'bumper', id: 'chips', x: -5.2, y: 36.6, r: 1.0, look: 'chip' },
  ],
};

/** underwater: lighter gravity, glass tunnels that cross over the reef, a smuggler's submarine */
export const reef: EnvDef = {
  id: 'reef', name: 'Coral Shelf', table: 'blue', tag: 'Underwater tunnels, Blue Paradise', pal, art: { key: 'orbit', focus: [0.75, 0.6, 1.3] }, entry: { x: 0, y: 24, vx: -4, vy: 0 }, gravity: [0, -30],
  labels: { leftOrbit: 'Kelp channel', rightOrbit: 'Trench', leftRamp: 'West tunnel', rightRamp: 'East tunnel', sub: 'Submarine', coral: 'Coral heads', hatch: 'Sub hatch', mines: 'Sea mines' },
  shots: ['leftOrbit', 'rightOrbit', 'leftRamp', 'rightRamp', 'sub', 'coral', 'hatch', 'mines'], exit: 'hatch', skill: 'coral', music: 'pursuit',
  devices: [
    orbitL(124), orbitR(56), ...orbitSensors(),
    { t: 'ramp', id: 'leftRamp', look: 'pipe', anim: 'unroll', lamp: [-4.0, 18.6, 94], path: [[-4.1, 21.4, 0], [-4.2, 23.6, 0.6], [-4.2, 26.4, 1.8], [-2.6, 30.8, 3.2], [1.6, 32.8, 3.6], [6.0, 31.6, 3.6], [8.8, 28.4, 3.5], ...homeR.slice(1)] },
    { t: 'ramp', id: 'rightRamp', look: 'pipe', anim: 'unroll', at: 0.3, lamp: [4.0, 18.6, 86], path: [[4.1, 21.4, 0], [4.2, 23.6, 0.7], [4.2, 26.4, 2.2], [3.0, 30.4, 4.8], [-1.6, 33.4, 5.2], [-6.0, 32.4, 5.0], [-8.8, 28.4, 4.0], ...homeL.slice(1)] },
    { t: 'mover', id: 'submarine', look: 'sub', path: [[-0.9, 26.4], [0.9, 27.6], [0, 29.2]], loop: true, speed: 4, lamp: [0, 21.4, 90], parts: [{ tag: 'sub', ax: -0.7, ay: 0.2, bx: 0.7, by: -0.2, r: 0.6, look: 'sub' }] },
    { t: 'scoop', id: 'hatch', x: 0, y: 35.8, r: 0.95, out: [3, -20], look: 'airlock', lamp: [0, 23.4, 90] },
    { t: 'wall', id: 'wreck', mat: 'metal', h: 1.4, anim: 'rise', pts: [[-1.9, 35.0], [-1.3, 36.8], [0, 37.6], [1.3, 36.8], [1.9, 35.0]] },
    { t: 'target', id: 'mines', x: -6.55, y: 28.0, ang: -25, w: 1.4, lamp: [-6.4, 23.6, 96] }, { t: 'target', id: 'mines', x: 6.55, y: 28.0, ang: 205, w: 1.4, lamp: [6.4, 23.6, 84] },
    { t: 'block', id: 'coralL', look: 'coral', h: 2, anim: 'rise', pts: [[-7.55, 26.8], [-6.2, 28.8], [-7.55, 31.4]] }, { t: 'block', id: 'coralR', look: 'coral', h: 2, anim: 'rise', pts: [[7.55, 26.8], [7.55, 31.4], [6.2, 28.8]] },
    { t: 'bumper', id: 'coral', x: -4.3, y: 34.4, r: 1.05, look: 'buoy' }, { t: 'bumper', id: 'coral', x: 4.3, y: 35.0, r: 1.05, look: 'buoy' },
  ],
};

export const marina: EnvDef = {
  id: 'marina', name: 'Millionaire’s Row', table: 'blue', tag: 'Yacht harbor, Blue Paradise', pal: { ...pal, floor2: '#2ab0b0' }, art: { key: 'skyline', focus: [0.12, 0.35, 1.5] }, entry: { x: -2, y: 22, vx: 6, vy: -3 },
  labels: { leftOrbit: 'Breakwater', rightOrbit: 'Open sea', center: 'Boat launch', yacht: 'Luxury yacht', buoys: 'Racing buoys', jetty: 'Jetty guards', speedboat: 'Speedboat', spinner: 'Harbor light' },
  shots: ['leftOrbit', 'rightOrbit', 'center', 'yacht', 'buoys', 'jetty', 'speedboat', 'spinner'], exit: 'center', skill: 'buoys', music: 'pursuit',
  devices: [
    orbitL(126), orbitR(54), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: 8.6, y: 25.8, w: 0.95 },
    { t: 'ramp', id: 'center', look: 'launch', anim: 'fold', lamp: [1.8, 18.6, 90], path: [[1.8, 21.8, 0], [1.8, 24, 0.7], [1.6, 27, 2.0], [1.2, 31, 3.2], [2.6, 34.8, 3.7], [6.0, 34.2, 3.8], [8.8, 30, 3.6], ...homeR] },
    { t: 'mover', id: 'bigYacht', look: 'yacht', path: [[-5.0, 30.6], [-1.8, 30.6]], speed: 3.2, lamp: [-2.5, 22.8, 97], parts: [{ tag: 'yacht', ax: -0.9, ay: 0, bx: 0.9, by: 0, r: 0.65, look: 'yacht' }] },
    { t: 'mover', id: 'boat', look: 'car', path: [[-4.2, 34.4], [-0.6, 34.4]], speed: 13, lamp: [-0.9, 22.8, 92], parts: [{ tag: 'speedboat', ax: -0.5, ay: 0, bx: 0.5, by: 0, r: 0.45, look: 'yacht' }] },
    { t: 'drops', id: 'jetty', a: [-6.2, 25.2], b: [-3.2, 27.0], n: 3, look: 'guard', lamp: [-3.8, 21.4, 114] },
    { t: 'block', id: 'club', look: 'yacht', h: 2.4, anim: 'rise', pts: [[4.4, 25.2], [6.1, 24.0], [6.1, 29.8], [5.2, 31.0], [4.4, 29.8]] },
    { t: 'prop', id: 'palm1', x: -6.9, y: 33.0, look: 'palm' }, { t: 'prop', id: 'palm2', x: 6.9, y: 22.2, look: 'palm', s: 0.8 },
    { t: 'bumper', id: 'buoys', x: -3.6, y: 38.0, r: 0.95, look: 'buoy' }, { t: 'bumper', id: 'buoys', x: 0.2, y: 38.4, r: 0.95, look: 'buoy' }, { t: 'bumper', id: 'buoys', x: 3.8, y: 37.8, r: 0.95, look: 'buoy' },
  ],
};
