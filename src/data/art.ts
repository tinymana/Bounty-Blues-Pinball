/** Painted art supplied in batches. Add a key here once its file is in public/art and the game picks it up. */
export const FLOORS = ['club', 'streets', 'freeway', 'spaceport', 'orbit', 'boarding'];
export const CUTOUTS = ['m-stage', 'm-jukebox', 'm-van', 'm-pirate', 'm-bumper-neon'];
export const PAINTED_FACES: Record<string, string> = { johnny: 'face-johnny' };
export const PAINTED = [...FLOORS.map(k => 'pf-' + k), ...CUTOUTS, ...Object.values(PAINTED_FACES)];
