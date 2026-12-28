/** Painted art supplied in batches, grouped by the world that needs it so a phone only waits for what it is about to play. */
const pf = (a: string) => a.split(' ').map(k => 'pf-' + k), m = (a: string) => a.split(' ').map(k => 'm-' + k);
export const WORLD_ART: Record<string, string[]> = {
  neon: ['club', 'club-s', 'freeway', 'freeway-s', 'skyline-s', ...pf('club streets rooftops tunnel freeway spaceport'), ...m('stage jukebox van bumper-neon building guard police car shuttle sentry watertank vent billboard asteroid freight subway rock crate barricade lantern lamp neonsign radar target')],
  space: ['orbit-s', 'boarding', 'boarding-s', ...pf('orbit boarding'), ...m('pirate asteroid deckhand hearse racer labship cruiser engine shieldplate beacon blastdoor cannon console target')],
  blue: ['club-s', 'orbit-s', 'low-blue', ...pf('casino marina reef'), ...m('roulette bumper-blue slots yacht submarine guard coral target')],
  yard: ['orbit-s', 'boarding-s', 'low-yard', ...pf('scrapyard derelict'), ...m('bumper-yard wreck crane cryopod cryomachine satellite hullplate target')],
  dust: ['orbit-s', 'boarding-s', 'freeway-s', 'low-dust', ...pf('colony mine train'), ...m('cactus saloon mesa convoy freight bumper-dust asteroid crate target')],
  sun: ['orbit-s', 'boarding-s', 'low-sun', ...pf('gates core'), ...m('turret reactor bumper-sun drone barrier target')],
};
/** the title screen and the cabinet itself; everything else streams in behind the menus */
export const BOOT = ['title', 'clip-title', 'logo', 'ball', 'orbit', 'skyline', 'nova-cool'];
export const FACES_PAINTED = ['johnny', 'ruby', 'undertaker', 'midnight', 'mercury', 'conductor', 'marlowe', 'gasket', 'pixel', 'suture', 'lucky', 'bolt', 'jackal', 'sable', 'brick', 'mirage', 'broker', 'anchor', 'lola', 'fingers', 'twins', 'velvet', 'ghostwire', 'dynah', 'sixgun', 'boxcar', 'coyote', 'preacher', 'marrow', 'tinker', 'widow', 'rustbucket', 'echo', 'bishop', 'baccarat', 'pearl', 'commodore', 'goldie', 'warden', 'isotope', 'cadenza', 'cipher', 'fortissimo', 'eel', 'extra1', 'extra2', 'extra3', 'extra4', 'extra5', 'extra6', 'extra7', 'extra8', 'extra9', 'extra10'].map(k => 'face-' + k);
export const PAINTED = [...new Set(Object.values(WORLD_ART).flat())];
/** pictures shown by the page itself (ship rooms, story scenes); warmed in the background */
export const ROOMS = ['window', 'cockpit', 'tv', 'computer', 'kitchen', 'comms', 'garage', 'cabin'].map(k => 'room-' + k);
export const SCENE_ART = ['intro-1', 'intro-2', 'intro-3', 'ch2-1', 'ch2-2', 'ch3-1', 'ch4-1', 'ch4-2', 'ch5-1', 'end-1', 'end-2', 'end-3'].map(k => 'cut-' + k);
/** scenes that have an animated version in public/art/<key>.mp4; the still is its first frame */
export const CLIPS = new Set<string>([...SCENE_ART, 'clip-transform', 'clip-title', 'clip-captured', 'clip-boarding']);
/** a painted arrest for each headline fugitive, by bounty id */
export const GOT: Record<string, string> = Object.fromEntries(['johnny', 'ruby', 'undertaker', 'midnight', 'mercury', 'conductor'].map(k => [k, 'cut-got-' + k]));
export const PLANETS = ['neon', 'dust', 'yard', 'blue', 'sun'].map(k => 'planet-' + k).concat('ship-sky', 'ship-exterior', 'ship-wall');
