/** Painted art supplied in batches. Add a key here once its file is in public/art and the game picks it up. */
export const FLOORS = ['club', 'streets', 'freeway', 'rooftops', 'tunnel', 'spaceport', 'orbit', 'boarding'];
export const CUTOUTS = ['m-stage', 'm-jukebox', 'm-van', 'm-pirate', 'm-bumper-neon', 'm-building', 'm-guard', 'm-police', 'm-car', 'm-shuttle', 'm-asteroid'];
export const PAINTED_FACES: Record<string, string> = Object.fromEntries(['johnny', 'ruby', 'undertaker', 'midnight', 'mercury', 'conductor'].map(k => [k, 'face-' + k]));
export const PAINTED = [...FLOORS.map(k => 'pf-' + k), ...CUTOUTS, ...Object.values(PAINTED_FACES)];
