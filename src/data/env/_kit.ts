import type { P, Spec } from '../../playfield/types';
import { ARCH, arc } from '../../playfield/PlayfieldManager';

/** Left orbit lane: inner wall from the lane mouth up and along the arch. `to` is how far it wraps (degrees). */
export const orbitL = (to = 122, y0 = 20.5, x = -7.65): Spec => ({ t: 'wall', id: 'orbitWallL', mat: 'metal', anim: 'left', pts: [[x, y0], [x, 31], ...arc(ARCH.x, ARCH.y, 8.42, 176, to, 7)] });
export const orbitR = (to = 60, y0 = 20.5, x = 7.65): Spec => ({ t: 'wall', id: 'orbitWallR', mat: 'metal', anim: 'right', pts: [[x, y0], [x, 34.2], ...arc(ARCH.x, ARCH.y, 8.42, 32, to, 5)] });

/** sensors and logic for both orbits */
export const orbitSensors = (): Spec[] => [
  { t: 'lane', id: 'oL1', x: -8.6, y: 22.5, r: 0.75 }, { t: 'lane', id: 'oL2', x: -8.55, y: 30.5, r: 0.8 },
  { t: 'lane', id: 'oR1', x: 8.6, y: 22.5, r: 0.75 }, { t: 'lane', id: 'oR2', x: 8.6, y: 29.4, r: 0.8 },
  { t: 'path', id: 'leftOrbit', seq: ['oL1', 'oL2'], within: 1.4, lamp: [-8.6, 18.6, 90] },
  { t: 'path', id: 'rightOrbit', seq: ['oR1', 'oR2'], within: 1.4, lamp: [8.6, 18.6, 90] },
];

/** A chunky island (building, rock, hull) with sloped shoulders so a ball can never rest on it. */
export const island = (id: string, x: number, y: number, w: number, d: number, look: string, h = 3, extra: Partial<Spec> = {}): Spec => ({
  t: 'block', id, look, h, anim: 'rise', pts: [[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2 - w * 0.2], [x, y + d / 2 + w * 0.12], [x - w / 2, y + d / 2 - w * 0.2]], ...extra,
} as Spec);

export const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y]);

/** wire habitrail that brings a ball back to the left or right inlane */
export const homeL: [number, number, number][] = [[-9.0, 26, 3.2], [-8.7, 20, 2.6], [-7.6, 16.2, 1.9], [-7.25, 13.6, 1.5]];
export const homeR: [number, number, number][] = [[9.0, 26, 3.2], [8.7, 20, 2.6], [7.6, 16.2, 1.9], [7.25, 13.6, 1.5]];
