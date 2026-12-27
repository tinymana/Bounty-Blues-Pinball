import type { EnvDef } from '../../playfield/types';
import { ARCH, arc } from '../../playfield/PlayfieldManager';
import { homeL, homeR, island, orbitL, orbitR, orbitSensors } from './_kit';

/** STAGE: a smoky basement jazz club. Bodyguards stand in front of the stage door. */
export const club: EnvDef = {
  id: 'club', name: 'The Blue Comet', table: 'neon', tag: 'Basement jazz club, Neon District',
  pal: { floor: '#1a1440', floor2: '#3a1750', accent: '#f2541b', glow: '#ffb52e', line: '#fce9bf' },
  art: { key: 'club', focus: [0.38, 0.42, 1.1] }, entry: { x: 0, y: 24.5, vx: 3, vy: -8 },
  labels: { leftOrbit: 'Coat check', rightOrbit: 'Side door', leftRamp: 'Balcony stairs', juke: 'Jukebox', guards: 'Bodyguards', backstage: 'Backstage door', drums: 'Drum kit', spinner: 'Doorman', trapdoor: 'Cellar trapdoor' },
  shots: ['leftOrbit', 'rightOrbit', 'leftRamp', 'juke', 'guards', 'backstage', 'drums', 'spinner', 'trapdoor'],
  exit: 'backstage', secret: 'trapdoor', skill: 'drums', music: 'investigation',
  devices: [
    orbitL(124), orbitR(56), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: -8.6, y: 25.4, w: 0.95, look: 'spinner' },
    { t: 'ramp', id: 'leftRamp', look: 'balcony', anim: 'fold', lamp: [-4.9, 18.8, 92], path: [[-5.0, 21.2, 0], [-5.05, 23.2, 0.55], [-5.2, 25.6, 1.5], [-5.6, 29, 2.8], [-6.9, 32.2, 3.5], [-8.6, 31.4, 3.5], ...homeL] },
    { t: 'block', id: 'jukebox', look: 'jukebox', h: 3.4, anim: 'right', pts: [[3.6, 26.6], [6.4, 22.4], [7.5, 21], [7.5, 32], [4.4, 28.6]] },
    { t: 'target', id: 'juke', x: 3.95, y: 25.62, ang: 213, w: 1.25, look: 'record', lamp: [2.5, 21.6, 62] },
    { t: 'target', id: 'juke', x: 4.82, y: 24.32, ang: 213, w: 1.25, look: 'record' },
    { t: 'target', id: 'juke', x: 5.69, y: 23.02, ang: 213, w: 1.25, look: 'record' },
    { t: 'wall', id: 'stage', look: 'stage', mat: 'wood', h: 2.4, anim: 'rise', pts: [[-2.05, 27.0], [-2.05, 30.8], [0.05, 32.7], [2.15, 30.8], [2.15, 26.1]] },
    { t: 'drops', id: 'guards', a: [-1.9, 26.95], b: [2.0, 26.05], n: 3, hold: true, look: 'guard', zone: [[-2, 26.6], [-2, 32], [2.1, 32], [2.1, 25.7]], lamp: [0.05, 22.6, 90] },
    { t: 'scoop', id: 'backstage', x: 0.05, y: 30.2, r: 1.0, out: [2, -26], look: 'door', lamp: [0.05, 24.6, 90] },
    { t: 'scoop', id: 'trapdoor', x: 3.05, y: 31.2, r: 0.75, out: [-4, -22], closed: true, look: 'trapdoor', lamp: [2.8, 28.2, 90] },
    { t: 'bumper', id: 'drums', x: -4.0, y: 34.6, look: 'drum' },
    { t: 'bumper', id: 'drums', x: 0.1, y: 37.3, look: 'drum' },
    { t: 'bumper', id: 'drums', x: 4.4, y: 34.4, look: 'drum' },
    { t: 'prop', id: 'sax', x: 0.05, y: 31.6, look: 'saxman' }, { t: 'prop', id: 'lamp1', x: -2.9, y: 30.6, look: 'tablelamp', s: 0.8 },
  ],
};

/** STAGE: buildings rise, roads unfold into ramps, patrol cars roll through the shots. */
export const streets: EnvDef = {
  id: 'streets', name: 'Lowlight Avenue', table: 'neon', tag: 'Street level, Neon District',
  pal: { floor: '#10143c', floor2: '#23307a', accent: '#ff3d6e', glow: '#39d8ff', line: '#ffd23f' },
  art: { key: 'freeway', focus: [0.12, 0.7, 1.5] }, entry: { x: 0.2, y: 22, vx: -4, vy: -6 },
  labels: { leftOrbit: 'Back alley', rightOrbit: 'Canal road', rightRamp: 'On-ramp', roadblock: 'Roadblock', patrol: 'Patrol car', johnny: 'Getaway van', kiosk: 'News kiosk', subway: 'Subway entrance', hydrant: 'Fire hydrants', spinner: 'Traffic scanner' },
  shots: ['leftOrbit', 'rightOrbit', 'rightRamp', 'roadblock', 'patrol', 'johnny', 'subway', 'hydrant', 'spinner'],
  exit: 'rightRamp', secret: 'subway', skill: 'hydrant', music: 'pursuit',
  devices: [
    orbitL(128), orbitR(50), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: 8.6, y: 25.6, w: 0.95, look: 'spinner' },
    { t: 'ramp', id: 'rightRamp', look: 'road', anim: 'unroll', lamp: [4.7, 18.8, 88], path: [[4.8, 21.2, 0], [4.9, 23.4, 0.6], [5.1, 25.8, 1.6], [4.6, 29.4, 3.0], [1.6, 32.8, 3.8], [-2.6, 32.2, 4], [-3.4, 28.2, 4.1], [0, 25.8, 4.2], [5, 26.6, 4], [8.4, 26.4, 3.7], [9.0, 22.6, 3], [8.2, 17.6, 2.2], [7.25, 13.6, 1.5]] },
    island('towerA', -5.0, 29.4, 2.5, 5.0, 'building', 5),
    { t: 'drops', id: 'roadblock', a: [-6.1, 24.3], b: [-2.7, 25.9], n: 3, look: 'barricade', lamp: [-3.6, 21.2, 112] },
    island('towerB', 0.3, 34.6, 2.3, 3.6, 'building', 4.2),
    island('towerC', 4.9, 34.2, 2.2, 3.4, 'building', 6),
    { t: 'mover', id: 'patrol', look: 'police', path: [[-1.6, 27.3], [3.0, 27.3]], speed: 9, face: false, parts: [{ tag: 'patrol', ax: -0.75, ay: 0.14, bx: 0.75, by: -0.14, r: 0.55, look: 'police' }], lamp: [0.8, 23.2, 90] },
    { t: 'mover', id: 'johnnyCar', look: 'getaway', path: [[-1.7, 30.6], [3.1, 30.6]], speed: 13, phase: 0.4, parts: [{ tag: 'johnny', ax: -0.7, ay: 0, bx: 0.7, by: 0, r: 0.5, look: 'getaway' }], lamp: [0.8, 25.2, 90] },
    { t: 'scoop', id: 'subway', x: -2.75, y: 33.4, r: 0.75, out: [3, -22], look: 'subway', lamp: [-2.6, 30.2, 90] },
    { t: 'bumper', id: 'hydrant', x: -4.0, y: 37.0, r: 0.95, look: 'hydrant' },
    { t: 'bumper', id: 'hydrant', x: 2.7, y: 37.9, r: 0.95, look: 'hydrant' },
    { t: 'prop', id: 'signs', x: -5, y: 29.4, look: 'neonsign' },
  ],
};

/** INTERCEPT ROUTE: rooftops. Three transmitter masts, a spinning billboard and a jump ramp. */
export const rooftops: EnvDef = {
  id: 'rooftops', name: 'Skyline Rooftops', table: 'neon', tag: 'Forty floors up, Neon District',
  pal: { floor: '#0d1a44', floor2: '#40216e', accent: '#ffd23f', glow: '#ff5a2a', line: '#8fe3ff' },
  art: { key: 'skyline', focus: [0.2, 0.36, 1.3] }, entry: { x: -0.5, y: 21, vx: 6, vy: -4 },
  labels: { leftOrbit: 'Ledge run', rightOrbit: 'Fire escape', center: 'Rooftop jump', towerL: 'West mast', towerR: 'East mast', towerC: 'Crown mast', billboard: 'Spinning billboard', tank: 'Water tanks', chopper: 'Air taxi pad' },
  shots: ['leftOrbit', 'rightOrbit', 'center', 'towerL', 'towerR', 'towerC', 'billboard', 'tank', 'chopper'],
  exit: 'center', skill: 'tank', music: 'pursuit',
  devices: [
    orbitL(130), orbitR(50), ...orbitSensors(),
    { t: 'ramp', id: 'center', look: 'jump', anim: 'fold', lamp: [0, 18.4, 90], path: [[0, 21.4, 0], [0, 23.6, 0.7], [0, 26.4, 2.0], [0, 29.4, 3.0], [-0.6, 32.6, 3.5], [-3.4, 34.6, 3.6], [-6.8, 33.2, 3.6], [-8.8, 29.8, 3.5], ...homeL.slice(1)] },
    { t: 'target', id: 'towerL', x: -5.2, y: 24.6, ang: -50, w: 1.7, look: 'mast', lamp: [-3.9, 20.6, 118] },
    { t: 'block', id: 'ventL', look: 'vent', h: 1.8, anim: 'rise', pts: [[-6.3, 24.0], [-4.6, 25.6], [-4.8, 27.6], [-7.5, 30.2], [-7.5, 23]] },
    { t: 'target', id: 'towerR', x: 5.2, y: 24.6, ang: 230, w: 1.7, look: 'mast', lamp: [3.9, 20.6, 62] },
    { t: 'block', id: 'ventR', look: 'vent', h: 1.8, anim: 'rise', pts: [[6.3, 24.0], [7.5, 23], [7.5, 30.2], [4.8, 27.6], [4.6, 25.6]] },
    { t: 'target', id: 'towerC', x: 0, y: 37.2, ang: -90, w: 1.7, look: 'mast', lamp: [2.6, 29.0, 98] },
    { t: 'wall', id: 'mastBack', mat: 'metal', anim: 'rise', pts: [[-1.0, 37.5], [0, 38.3], [1.0, 37.5]] },
    { t: 'rotor', id: 'billboard', x: 3.4, y: 32.6, w: 1.6, look: 'billboard', segs: [{ tag: 'billboard', ax: -1.5, ay: 0, bx: 1.5, by: 0, r: 0.22 }], lamp: [2.4, 25.2, 74] },
    { t: 'bumper', id: 'tank', x: -3.6, y: 31.0, r: 1.05, look: 'tank' },
    { t: 'bumper', id: 'tank', x: -5.0, y: 35.4, r: 1.05, look: 'tank' },
    { t: 'bumper', id: 'tank', x: 5.4, y: 36.4, r: 1.05, look: 'tank' },
    { t: 'scoop', id: 'chopper', x: 6.55, y: 32.1, r: 0.7, out: [-16, -10], look: 'pad', lamp: [5.4, 29.6, 62] },
  ],
};

/** STAGE: elevated freeway. Two long ramps feed the opposite shot, traffic crosses the middle. */
export const freeway: EnvDef = {
  id: 'freeway', name: 'Ringway 9', table: 'neon', tag: 'Elevated freeway, Neon District',
  pal: { floor: '#131347', floor2: '#4a2a7d', accent: '#ff8a1f', glow: '#ffd23f', line: '#fce9bf' },
  art: { key: 'freeway', focus: [0.62, 0.42, 1.0] }, entry: { x: 0, y: 23, vx: -5, vy: -6 },
  labels: { leftOrbit: 'Shoulder lane', rightOrbit: 'Service road', leftRamp: 'Westbound ramp', rightRamp: 'Eastbound ramp', traffic: 'Traffic', johnny: 'Getaway van', center: 'Spaceport exit', toll: 'Toll booths', spinner: 'Speed camera' },
  shots: ['leftOrbit', 'rightOrbit', 'leftRamp', 'rightRamp', 'traffic', 'johnny', 'center', 'toll', 'spinner'],
  exit: 'center', skill: 'toll', music: 'pursuit',
  devices: [
    orbitL(132), orbitR(48), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: -8.6, y: 25.8, w: 0.95, look: 'spinner' },
    { t: 'ramp', id: 'leftRamp', look: 'highway', anim: 'unroll', lamp: [-4.7, 18.6, 92], path: [[-4.8, 21, 0], [-4.8, 23.2, 0.6], [-4.7, 25.6, 1.6], [-4.0, 29.4, 2.9], [-1.0, 33.6, 3.6], [3.4, 34.6, 3.8], [5.6, 31.4, 3.9], [3.2, 28.6, 4.1], [-1.6, 29.8, 4.3], [-6.2, 31.2, 4.2], [-8.7, 28.6, 3.8], ...homeL.slice(1)] },
    { t: 'ramp', id: 'rightRamp', look: 'highway', anim: 'unroll', at: 0.2, lamp: [4.7, 18.6, 88], path: [[4.8, 21, 0], [4.8, 23.2, 0.6], [4.9, 25.6, 1.6], [5.3, 29.2, 3.2], [4.4, 33.6, 5.0], [0.4, 36.9, 5.4], [-4.0, 35.8, 5.5], [-5.0, 33.0, 5.5], [-1.4, 31.4, 5.4], [3.6, 31.6, 5.2], [8.0, 30.6, 4.8], [9.0, 26, 3.8], ...homeR.slice(1)] },
    { t: 'mover', id: 'trafficA', look: 'car', path: [[-2.4, 26.6], [2.4, 26.6]], speed: 8, parts: [{ tag: 'traffic', ax: -0.7, ay: -0.14, bx: 0.7, by: 0.14, r: 0.5, look: 'car' }], lamp: [-1.3, 23.6, 95] },
    { t: 'mover', id: 'van', look: 'van', path: [[-2.4, 30.2], [2.4, 30.2]], speed: 11, phase: 0.3, parts: [{ tag: 'johnny', ax: -0.9, ay: 0, bx: 0.9, by: 0, r: 0.55, look: 'van' }], lamp: [1.3, 23.6, 85] },
    { t: 'wall', id: 'tollWalls', look: 'toll', mat: 'metal', anim: 'rise', pts: [[-2.0, 33.9], [-1.35, 36.0], [0, 37.1], [1.35, 36.0], [2.0, 33.9]] },
    { t: 'scoop', id: 'center', x: 0, y: 35.2, r: 0.9, out: [0, -26], look: 'tunnel', lamp: [0, 21.4, 90] },
    { t: 'bumper', id: 'toll', x: -4.6, y: 34.6, r: 1.0, look: 'barrel' },
    { t: 'bumper', id: 'toll', x: 4.6, y: 35.6, r: 1.0, look: 'barrel' },
    { t: 'post', id: 'tp1', x: -2.0, y: 33.6, r: 0.22 }, { t: 'post', id: 'tp2', x: 2.0, y: 33.6, r: 0.22 },
  ],
};

/** STAGE: spaceport. Two security banks hold the hangar doors shut. The launch ramp is behind them. */
export const spaceport: EnvDef = {
  id: 'spaceport', name: 'Port Meridian', table: 'neon', tag: 'Spaceport, Neon District',
  pal: { floor: '#16203f', floor2: '#5c2a2a', accent: '#ffd23f', glow: '#ff5a2a', line: '#fce9bf' },
  art: { key: 'skyline', focus: [0.6, 0.6, 1.1] }, entry: { x: 0, y: 23, vx: 4, vy: -5 },
  labels: { leftOrbit: 'Taxiway', rightOrbit: 'Customs', secL: 'Port security', secR: 'Dock security', center: 'Launch ramp', pods: 'Fuel pods', radar: 'Radar dish', spinner: 'Clearance codes', hangar: 'Hangar doors' },
  shots: ['leftOrbit', 'rightOrbit', 'secL', 'secR', 'center', 'pods', 'radar', 'spinner'],
  exit: 'center', skill: 'pods', music: 'combat',
  devices: [
    orbitL(126), orbitR(54), ...orbitSensors(),
    { t: 'spinner', id: 'spinner', x: 8.6, y: 25.8, w: 0.95, look: 'spinner' },
    { t: 'drops', id: 'secL', a: [-6.2, 23.6], b: [-3.0, 26.0], n: 3, look: 'sentry', lamp: [-3.6, 20.8, 116] },
    { t: 'drops', id: 'secR', a: [3.0, 26.0], b: [6.2, 23.6], n: 3, look: 'sentry', lamp: [3.6, 20.8, 64] },
    { t: 'block', id: 'shuttleL', look: 'shuttle', h: 4.6, anim: 'rise', pts: [[-6.1, 26.2], [-3.6, 28.0], [-3.6, 31.0], [-4.7, 33.0], [-6.1, 31.6]] },
    { t: 'block', id: 'shuttleR', look: 'shuttle', h: 4.6, anim: 'rise', at: 0.2, pts: [[6.1, 26.2], [6.1, 31.6], [4.7, 33.0], [3.6, 31.0], [3.6, 28.0]] },
    { t: 'door', id: 'hangarL', a: [-1.75, 27.2], b: [0, 27.2], look: 'hangar' }, { t: 'door', id: 'hangarR', a: [0, 27.2], b: [1.75, 27.2], look: 'hangar' },
    { t: 'wall', id: 'bay', mat: 'metal', anim: 'rise', pts: [[-1.95, 27.2], [-1.3, 28.2]] }, { t: 'wall', id: 'bay2', mat: 'metal', anim: 'rise', pts: [[1.95, 27.2], [1.3, 28.2]] },
    { t: 'ramp', id: 'center', look: 'launch', anim: 'fold', open: true, lamp: [0, 21.6, 90], path: [[0, 28.2, 0], [0, 30.2, 0.7], [0, 32.4, 1.8], [0, 35, 3.2], [1.6, 37.4, 3.8], [4.8, 36.6, 3.9], [8.4, 32, 3.8], ...homeR] },
    { t: 'bumper', id: 'pods', x: -3.4, y: 36.2, r: 1.0, look: 'pod' },
    { t: 'bumper', id: 'pods', x: 3.2, y: 36.0, r: 1.0, look: 'pod' },
    { t: 'bumper', id: 'pods', x: -0.4, y: 38.6, r: 0.9, look: 'pod' },
    { t: 'rotor', id: 'radar', x: -2.45, y: 23.3, w: 1.2, look: 'radar', segs: [{ tag: 'radar', ax: -0.6, ay: 0, bx: 0.6, by: 0, r: 0.2 }], lamp: [-1.7, 20.4, 100] },
  ],
};

/** STAGE: open space. Asteroids are bumpers, a broken satellite ring makes the lanes, the ship flies on its own. */
export const orbit: EnvDef = {
  id: 'orbit', name: 'High Orbit', table: 'space', tag: 'Open space, engines hot',
  pal: { floor: '#050818', floor2: '#141c56', accent: '#ff5a2a', glow: '#ffe27a', line: '#5fd6c9' },
  art: { key: 'orbit', focus: [0.6, 0.35, 1.0] }, entry: { x: 0, y: 23, vx: 6, vy: 0 }, gravity: [0, -31],
  labels: { leftOrbit: 'Port ring', rightOrbit: 'Starboard ring', engineL: 'Port engine', engineR: 'Starboard engine', shield: 'Shield plate', rock: 'Asteroids', slingshot: 'Moon slingshot', airlock: 'Open airlock', beacon: 'Nav beacons' },
  shots: ['leftOrbit', 'rightOrbit', 'engineL', 'engineR', 'shield', 'rock', 'slingshot', 'airlock', 'beacon'],
  exit: 'airlock', skill: 'rock', music: 'combat',
  devices: [
    { t: 'wall', id: 'ringL', mat: 'wire', look: 'ring', anim: 'spin', pts: arc(0, 29.6, 7.6, 212, 128, 10) },
    { t: 'wall', id: 'ringR', mat: 'wire', look: 'ring', anim: 'spin', pts: arc(0, 29.6, 7.6, -32, 52, 10) },
    ...orbitSensors(),
    { t: 'bumper', id: 'rock', x: -4.9, y: 25.4, r: 1.0, look: 'asteroid' },
    { t: 'bumper', id: 'rock', x: 4.9, y: 25.4, r: 1.0, look: 'asteroid' },
    { t: 'mover', id: 'drift', look: 'asteroid', path: [[-4.2, 36.6], [4.6, 37.0]], speed: 3.4, parts: [{ tag: 'rock', ax: 0, ay: 0, r: 1.0, kick: 36, look: 'asteroid' }] },
    { t: 'mover', id: 'ship', look: 'pirate', path: [[-3.6, 32.0], [3.6, 32.0]], speed: 5.5, lamp: [0, 22.6, 90], parts: [
      { tag: 'shield', ax: -1.5, ay: -1.35, bx: 1.5, by: -1.35, r: 0.18, e: 0.5, look: 'shield' },
      { tag: 'engineL', ax: -1.75, ay: 0.1, r: 0.62, look: 'engine' }, { tag: 'engineR', ax: 1.75, ay: 0.1, r: 0.62, look: 'engine' },
      { tag: '', ax: -1.2, ay: 0.5, bx: 1.2, by: 0.5, r: 0.7, look: 'hull' }] },
    { t: 'ramp', id: 'slingshot', look: 'magrail', anim: 'fold', lamp: [-2.2, 19.4, 98], path: [[-2.4, 22, 0], [-2.6, 24.2, 0.7], [-3.0, 26.8, 1.9], [-4.4, 30.6, 3.1], [-7.2, 32.4, 3.5], [-9.0, 29.6, 3.4], ...homeL.slice(1)] },
    { t: 'target', id: 'beacon', x: 2.5, y: 24.2, ang: 250, w: 1.3, look: 'beacon', lamp: [2.0, 20.6, 74] },
    { t: 'block', id: 'beaconPod', look: 'satpod', h: 1.6, anim: 'rise', pts: [[1.95, 24.6], [3.15, 24.2], [3.1, 25.3], [2.5, 25.9]] },
    { t: 'scoop', id: 'airlock', x: 0, y: 28.4, r: 0.85, out: [0, -20], closed: true, look: 'airlock', lamp: [0, 25.4, 90] },
  ],
};

/** STAGE: the pirate ship opens and a second, smaller table with its own flippers rises out of it. */
export const boarding: EnvDef = {
  id: 'boarding', name: 'Inside the Ship', table: 'space', tag: 'Aboard the enemy vessel',
  pal: { floor: '#1c1a2e', floor2: '#5a3512', accent: '#ff5a2a', glow: '#ffb52e', line: '#ffd23f' },
  art: { key: 'boarding', focus: [0.62, 0.55, 1.0] }, entry: { x: -2.6, y: 34, vx: 5, vy: 0, layer: 1 },
  deck: { hull: 'hullFrontM', floor: 'deck', halfW: 7.1, y0: 19, y1: 24.6, top: 36.4, out: [0, 16.2] },
  labels: { liftL: 'Port gangway', liftR: 'Starboard gangway', guard: 'Deckhands', console: 'Security console', vault: 'Blast door', cannon: 'Deck cannons', capture: 'The brig', bilge: 'Bilge drop', leftOrbit: 'Hull run' },
  shots: ['liftL', 'liftR', 'guard', 'console', 'vault', 'cannon', 'capture'],
  exit: 'capture', skill: 'liftL', music: 'capture',
  devices: [
    { t: 'wall', id: 'hull', mat: 'metal', look: 'hull', h: 3.0, anim: 'rise', pts: [[-7.6, 21], [-7.6, 31], ...arc(ARCH.x, ARCH.y, 8.42, 176, 32, 14), [7.65, 34], [7.65, 21]] },
    { t: 'wall', id: 'hullFront', mat: 'metal', look: 'hull', h: 3.0, anim: 'rise', pts: [[-7.6, 21], [-6.2, 19.4]] }, { t: 'wall', id: 'hullFrontM', mat: 'metal', look: 'hull', h: 3, anim: 'rise', pts: [[-3.0, 19.4], [-1.6, 18.5], [1.6, 18.5], [3.0, 19.4]] }, { t: 'wall', id: 'hullFrontR', mat: 'metal', look: 'hull', h: 3, anim: 'rise', pts: [[6.2, 19.4], [7.65, 21]] },
    { t: 'target', id: 'cannon', x: 0, y: 18.0, ang: -90, w: 2.4, look: 'cannon', lamp: [0, 15.6, 90] },
    { t: 'ramp', id: 'liftL', look: 'gangway', anim: 'fold', to: 1, exitK: 0.7, hw: 1.3, lamp: [-4.4, 15.2, 94], path: [[-4.6, 18.4, 0], [-4.8, 19.8, 0.8], [-5.2, 22, 2.2], [-5.8, 26, 3.6], [-5.6, 31, 4.4], [-3.6, 34.2, 4.6], [-1.8, 34.6, 4.4]] },
    { t: 'ramp', id: 'liftR', look: 'gangway', anim: 'fold', to: 1, exitK: 0.7, hw: 1.3, lamp: [4.4, 15.2, 86], path: [[4.6, 18.4, 0], [4.8, 19.8, 0.8], [5.2, 22, 2.2], [5.8, 26, 3.6], [5.6, 31, 4.4], [3.6, 34.2, 4.6], [1.8, 34.6, 4.4]] },
    ...orbitSensors(),
    // upper deck, layer 1
    { t: 'wall', id: 'deck', layer: 1, mat: 'wood', look: 'deck', h: 1.2, anim: 'rise', at: 0.4, pts: [[-1.5, 20.4], [-2.6, 22.5], [-3.25, 23.85], [-6.6, 26.1], [-6.8, 33.5], [-5.2, 37], [-2.4, 38.8], [2.4, 38.8], [5.2, 37], [6.8, 33.5], [6.6, 26.1], [3.25, 23.85], [2.6, 22.5], [1.5, 20.4]] },
    { t: 'minis', id: 'minis', layer: 1, x: 0, y: 23.4, gap: 1.75, len: 2.1, anim: 'rise', at: 0.5 },
    { t: 'bumper', id: 'guard', layer: 1, x: -4.1, y: 30.6, r: 0.85, kick: 30, look: 'deckhand', at: 0.6 },
    { t: 'bumper', id: 'guard', layer: 1, x: 4.1, y: 30.6, r: 0.85, kick: 30, look: 'deckhand', at: 0.6 },
    { t: 'target', id: 'console', layer: 1, x: -6.25, y: 28.0, ang: 0, w: 1.5, look: 'console', at: 0.7, lamp: [-5.1, 27.6, 160] },
    { t: 'target', id: 'console', layer: 1, x: 6.25, y: 28.0, ang: 180, w: 1.5, look: 'console', at: 0.7, lamp: [5.1, 27.6, 20] },
    { t: 'drops', id: 'vault', layer: 1, a: [-1.7, 34.4], b: [1.7, 34.4], n: 3, hold: true, look: 'blastdoor', at: 0.7, zone: [[-1.9, 34], [-1.9, 38], [1.9, 38], [1.9, 34]], lamp: [0, 30.6, 90] },
    { t: 'wall', id: 'brigWalls', layer: 1, mat: 'metal', look: 'brig', h: 1.6, anim: 'rise', at: 0.7, pts: [[-1.9, 34.4], [-1.9, 38.7]] }, { t: 'wall', id: 'brigWalls2', layer: 1, mat: 'metal', look: 'brig', h: 1.6, anim: 'rise', at: 0.7, pts: [[1.9, 34.4], [1.9, 38.7]] },
    { t: 'scoop', id: 'capture', layer: 1, x: 0, y: 36.9, r: 1.0, out: [0, -18], look: 'brig', at: 0.8, lamp: [0, 32.4, 90] },
    { t: 'hole', id: 'bilge', layer: 1, x: 0, y: 20.9, r: 1.0, to: [0, 16.2], tl: 0, look: 'bilge' },
  ],
};

/** SECRET ROUTE: the drain tunnels. A narrow spinner lane, a passing subway train, a smugglers' den. */
export const tunnel: EnvDef = {
  id: 'tunnel', name: 'The Undertow', table: 'neon', tag: 'Drain tunnels under the city',
  pal: { floor: '#0c1a22', floor2: '#17403f', accent: '#9be564', glow: '#ffb52e', line: '#5fd6c9' },
  art: { key: 'boarding', focus: [0.14, 0.3, 1.5] }, entry: { x: 3.8, y: 23, vx: -8, vy: 0 },
  labels: { leftOrbit: 'Flood pipe', rightOrbit: 'Maintenance pipe', spinner: 'Fan blades', center: 'Smugglers’ den', crates: 'Contraband', train: 'Subway train', lantern: 'Lanterns' },
  shots: ['leftOrbit', 'rightOrbit', 'spinner', 'center', 'crates', 'train', 'lantern'],
  exit: 'center', skill: 'lantern', music: 'investigation',
  devices: [
    orbitL(136), orbitR(44), ...orbitSensors(),
    { t: 'block', id: 'rockL', look: 'cave', h: 2.8, anim: 'rise', pts: [[-1.35, 24.2], [-1.35, 31.2], [-2.1, 32.6], [-3.6, 30.6], [-3.6, 25.8]] },
    { t: 'block', id: 'rockR', look: 'cave', h: 2.8, anim: 'rise', pts: [[1.35, 24.2], [3.6, 25.8], [3.6, 30.6], [2.1, 32.6], [1.35, 31.2]] },
    { t: 'spinner', id: 'spinner', x: 0, y: 26.8, w: 1.2, look: 'fan', lamp: [0, 20.4, 90] },
    { t: 'scoop', id: 'center', x: 0, y: 36.6, r: 0.95, out: [-5, -14], look: 'den', lamp: [0, 22.6, 90] },
    { t: 'wall', id: 'den', mat: 'wood', look: 'den', anim: 'rise', pts: [[-1.7, 36.2], [-1.2, 37.6], [0, 38.3], [1.2, 37.6], [1.7, 36.2]] },
    { t: 'drops', id: 'crates', a: [-6.4, 27.6], b: [-3.9, 29.6], n: 2, look: 'crate', lamp: [-4.6, 23.6, 108] },
    { t: 'drops', id: 'crates', a: [3.9, 29.6], b: [6.4, 27.6], n: 2, look: 'crate', lamp: [4.6, 23.6, 72] },
    { t: 'mover', id: 'subwayCar', look: 'subwaycar', path: [[-5.2, 34.2], [5.2, 34.2]], speed: 12, parts: [{ tag: 'train', ax: -1.2, ay: 0, bx: 1.2, by: 0, r: 0.55, look: 'subwaycar' }], lamp: [5.4, 25.4, 75] },
    { t: 'bumper', id: 'lantern', x: -4.6, y: 37.0, r: 0.9, look: 'lantern' },
    { t: 'bumper', id: 'lantern', x: 4.6, y: 37.0, r: 0.9, look: 'lantern' },
  ],
};
