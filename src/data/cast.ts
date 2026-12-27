import type { Face } from '../art/portrait';

export const FACES: Record<string, Face> = {
  johnny: { img: 'face-johnny', skin: '#e2a878', hair: 'pomp', hc: '#ff8a1f', eyes: 'tint', iris: '#ffd23f', mouth: 'grin', coat: '#7a2f8f', trim: '#ffd23f', acc: ['phones', 'mic'], bg: '#1b2366', bg2: '#ff3d6e', motif: 'record' },
  ruby: { img: 'face-ruby', skin: '#d99a78', hair: 'sweep', hc: '#b3121f', eyes: 'normal', iris: '#3fb8a0', mouth: 'lips', coat: '#a0142c', trim: '#ffd23f', collar: 'fur', acc: ['earring'], bg: '#0f3f45', bg2: '#ffd23f', motif: 'dice' },
  undertaker: { img: 'face-undertaker', skin: '#b9b4a4', hair: 'long', hc: '#e8e2d0', eyes: 'glow', iris: '#9be564', mouth: 'frown', hat: 'tophat', hatc: '#1a1c2c', coat: '#1a1c2c', trim: '#7a1f2b', collar: 'suit', jaw: 8, wide: -3, bg: '#23303a', bg2: '#4f6f5f', motif: 'moon' },
  midnight: { img: 'face-midnight', skin: '#8a5a48', hair: 'afro', hc: '#c9cfda', eyes: 'round', iris: '#7de0ff', mouth: 'smirk', coat: '#3a2a7a', collar: 'lab', beard: 'goatee', bg: '#1a1440', bg2: '#5a4ac8', motif: 'stars' },
  mercury: { img: 'face-mercury', skin: '#a8643c', hair: 'buzz', hc: '#f4ead0', eyes: 'goggles', iris: '#ff8a1f', mouth: 'pick', coat: '#f4ead0', trim: '#e0281c', collar: 'high', acc: ['halo'], bg: '#c9582a', bg2: '#ffd23f', motif: 'rays' },
  conductor: { img: 'face-conductor', skin: '#7a4a36', hair: 'slick', hc: '#e8e2d0', eyes: 'monocle', iris: '#e0281c', mouth: 'neutral', beard: 'full', coat: '#12142c', trim: '#e0281c', collar: 'suit', jaw: 3, wide: 3, brow: 2, bg: '#5a0f1c', bg2: '#12142c', motif: 'bars' },
  // Neon District
  lola: { img: 'face-lola', skin: '#f0c49a', hair: 'bob', hc: '#2b4ba0', eyes: 'narrow', iris: '#ff3d6e', mouth: 'cig', coat: '#ff3d6e', bg: '#13245a', bg2: '#39a8d8', motif: 'city' },
  fingers: { img: 'face-fingers', skin: '#caa07a', hair: 'receding', hc: '#3a2a20', eyes: 'round', iris: '#9be564', mouth: 'grin', beard: 'moustache', coat: '#4f6f3f', collar: 'suit', trim: '#ffd23f', bg: '#3a1750', bg2: '#ff8a1f', motif: 'grid' },
  twins: { img: 'face-twins', skin: '#e8b890', hair: 'mohawk', hc: '#39d8c8', eyes: 'normal', iris: '#ff3d6e', mouth: 'shout', coat: '#1a1c2c', trim: '#39d8c8', acc: ['tattoo', 'earring'], bg: '#ff5a2a', bg2: '#ffd23f', motif: 'rays' },
  velvet: { img: 'face-velvet', skin: '#6e4230', hair: 'bun', hc: '#1c1a2e', eyes: 'closed', mouth: 'lips', coat: '#5a1f6e', trim: '#ffd23f', collar: 'robe', acc: ['earring'], bg: '#a0142c', bg2: '#ff8a5a', motif: 'record' },
  ghostwire: { img: 'face-ghostwire', skin: '#dcd0c0', hair: 'sweep', hc: '#e8e2d0', eyes: 'visor', iris: '#39ff88', mouth: 'neutral', coat: '#14342c', trim: '#39ff88', hat: 'hood', hatc: '#14342c', bg: '#0a1a1c', bg2: '#1f5f4a', motif: 'grid' },
  // Red Dust
  dynah: { skin: '#a8643c', hair: 'curls', hc: '#7a2412', eyes: 'normal', iris: '#ffb52e', mouth: 'grin', hat: 'goggles', trim: '#ffb52e', coat: '#8b3a1a', acc: ['freckles'], bg: '#f2a03f', bg2: '#e0281c', motif: 'flame' },
  sixgun: { skin: '#c98a5a', hair: 'long', hc: '#4a2a18', eyes: 'patch', iris: '#7de0ff', mouth: 'cig', beard: 'stubble', hat: 'cowboy', hatc: '#5a3212', trim: '#ffc247', coat: '#7a4422', collar: 'scarf', bg: '#c9582a', bg2: '#ffb870', motif: 'moon' },
  boxcar: { skin: '#8a5438', hair: 'bald', eyes: 'narrow', iris: '#ffc247', mouth: 'gold', beard: 'full', hc: '#2a1a14', coat: '#3a4158', trim: '#ff8a1f', collar: 'armor', wide: 7, jaw: 4, hat: 'captain', hatc: '#3a4158', bg: '#7a2412', bg2: '#d8652a', motif: 'bars' },
  coyote: { skin: '#b87848', hair: 'spiky', hc: '#c9a878', eyes: 'normal', iris: '#9be564', mouth: 'smirk', coat: '#8a5524', collar: 'fur', trim: '#c9a878', acc: ['scar'], bg: '#3a1c34', bg2: '#ff8a4a', motif: 'moon' },
  preacher: { skin: '#d8b090', hair: 'receding', hc: '#c9cfda', eyes: 'shades', iris: '#e0281c', mouth: 'shout', hat: 'bowler', hatc: '#12142c', coat: '#12142c', trim: '#fbe8c0', collar: 'suit', jaw: 9, wide: -4, bg: '#8b2a14', bg2: '#ffd23f', motif: 'rays' },
  marrow: { skin: '#9a6a4a', hair: 'braids', hc: '#1c1a2e', eyes: 'cyber', iris: '#ff3b2a', mouth: 'frown', coat: '#5b4a38', trim: '#c9cfda', collar: 'armor', bg: '#d8803a', bg2: '#8b3a1a', motif: 'city' },
  // Graveyard
  tinker: { skin: '#c9a080', hair: 'spiky', hc: '#9be564', eyes: 'goggles', iris: '#5fd6c9', mouth: 'grin', coat: '#46506b', trim: '#9be564', bg: '#1c2a44', bg2: '#46707a', motif: 'grid' },
  widow: { skin: '#e8d8d0', hair: 'long', hc: '#12142c', eyes: 'normal', iris: '#b88aff', mouth: 'lips', hat: 'veil', hatc: '#12142c', coat: '#1a1430', trim: '#b88aff', collar: 'robe', bg: '#3a2a5a', bg2: '#8a6ac8', motif: 'moon' },
  rustbucket: { skin: '#b86a3a', hair: 'bald', eyes: 'glow', iris: '#ffd23f', mouth: 'grill', coat: '#5b4a38', trim: '#c9582a', collar: 'armor', robot: true, acc: ['plate'], bg: '#26324f', bg2: '#5f6c8c', motif: 'city' },
  echo: { skin: '#a8c8c8', hair: 'sweep', hc: '#5fd6c9', eyes: 'glow', iris: '#ffffff', mouth: 'neutral', coat: '#14304a', trim: '#5fd6c9', acc: ['tears'], bg: '#0a1230', bg2: '#2a5a8a', motif: 'waves' },
  bishop: { skin: '#5e3828', hair: 'buzz', hc: '#1c1a2e', eyes: 'monocle', iris: '#ffc247', mouth: 'smirk', beard: 'soul', coat: '#7a6a2a', trim: '#12142c', collar: 'suit', acc: ['earring'], bg: '#2c3550', bg2: '#c9a83f', motif: 'grid' },
  // Blue Paradise
  baccarat: { skin: '#e8c0a0', hair: 'slick', hc: '#12142c', eyes: 'narrow', iris: '#3fb8a0', mouth: 'smirk', beard: 'handlebar', coat: '#f4ead0', trim: '#12142c', collar: 'suit', bg: '#0f6f7a', bg2: '#ff6f61', motif: 'dice' },
  pearl: { skin: '#8a5a48', hair: 'curls', hc: '#f4ead0', eyes: 'normal', iris: '#39d8c8', mouth: 'lips', coat: '#ff6f61', trim: '#f4ead0', collar: 'fur', acc: ['earring'], bg: '#1f8f98', bg2: '#8fe8f0', motif: 'waves' },
  commodore: { skin: '#d8a088', hair: 'receding', hc: '#f4ead0', eyes: 'normal', iris: '#2b4ba0', mouth: 'shout', beard: 'moustache', hat: 'captain', hatc: '#f4ead0', trim: '#ffc247', coat: '#17335f', collar: 'suit', wide: 5, bg: '#0f4f7a', bg2: '#ffb870', motif: 'rays' },
  eel: { skin: '#b0a890', hair: 'slick', hc: '#1f5f4a', eyes: 'glow', iris: '#9be564', mouth: 'grin', coat: '#123a3f', trim: '#9be564', collar: 'scarf', wide: -5, jaw: 6, bg: '#0a2a3a', bg2: '#1f7f7a', motif: 'waves' },
  goldie: { skin: '#f0c8a0', hair: 'ponytail', hc: '#ffd23f', eyes: 'tint', iris: '#ff6f9a', mouth: 'grin', coat: '#ffd23f', trim: '#ff6f9a', acc: ['earring'], bg: '#ff6f61', bg2: '#ffe9a8', motif: 'rays' },
  // Black Sun
  warden: { skin: '#c9a890', hair: 'buzz', hc: '#59637f', eyes: 'cyber', iris: '#ff3b2a', mouth: 'frown', hat: 'captain', hatc: '#2a1420', trim: '#ff3b2a', coat: '#2a1420', collar: 'armor', wide: 6, jaw: 4, acc: ['scar'], bg: '#5a0f1c', bg2: '#a0142c', motif: 'bars' },
  isotope: { skin: '#c8e0a0', hair: 'mohawk', hc: '#9be564', eyes: 'goggles', iris: '#ffd23f', mouth: 'gold', coat: '#3a4a2a', trim: '#9be564', collar: 'lab', bg: '#1f3f1a', bg2: '#7fd84a', motif: 'flame' },
  cadenza: { skin: '#e8b8a0', hair: 'bun', hc: '#a0142c', eyes: 'narrow', iris: '#ffc247', mouth: 'lips', coat: '#12142c', trim: '#a0142c', collar: 'robe', acc: ['tattoo'], bg: '#3a0f2a', bg2: '#d8232c', motif: 'record' },
  cipher: { skin: '#c9cfda', hair: 'bald', eyes: 'visor', iris: '#ff3b2a', mouth: 'grill', coat: '#1a1c2c', trim: '#59637f', collar: 'armor', robot: true, bg: '#12142c', bg2: '#59637f', motif: 'grid' },
  fortissimo: { skin: '#a8643c', hair: 'curls', hc: '#2a1a14', eyes: 'normal', iris: '#ffb52e', mouth: 'shout', beard: 'full', coat: '#7a1f2b', trim: '#ffc247', collar: 'suit', wide: 9, jaw: 6, bg: '#e6421c', bg2: '#ffd23f', motif: 'rays' },
  // crew
  marlowe: { img: 'face-marlowe', skin: '#b07a58', hair: 'slick', hc: '#8a8478', eyes: 'narrow', iris: '#7de0ff', mouth: 'neutral', beard: 'stubble', hat: 'fedora', hatc: '#5a4a38', trim: '#2a1a14', coat: '#8a7250', bg: '#23303a', bg2: '#5f7f8f', motif: 'bars' },
  gasket: { img: 'face-gasket', skin: '#7a4a36', hair: 'locs', hc: '#e6421c', eyes: 'normal', iris: '#ffc247', mouth: 'grin', hat: 'goggles', coat: '#2f8f88', trim: '#ffc247', acc: ['bandage'], bg: '#ff8a1f', bg2: '#ffd23f', motif: 'grid' },
  pixel: { img: 'face-pixel', skin: '#e8c0a0', hair: 'bob', hc: '#39d8c8', eyes: 'round', iris: '#ff6f9a', mouth: 'smirk', coat: '#5a3a9a', trim: '#39d8c8', acc: ['phones', 'freckles'], bg: '#12142c', bg2: '#5a3a9a', motif: 'grid' },
  suture: { img: 'face-suture', skin: '#caa088', hair: 'receding', hc: '#c9cfda', eyes: 'monocle', iris: '#5fd6c9', mouth: 'neutral', beard: 'goatee', coat: '#8b2a2a', collar: 'lab', bg: '#14504f', bg2: '#5fd6c9', motif: 'waves' },
  lucky: { img: 'face-lucky', skin: '#d8a070', hair: 'pomp', hc: '#1c1a2e', eyes: 'tint', iris: '#9be564', mouth: 'pick', coat: '#1f7f5a', trim: '#ffd23f', collar: 'suit', acc: ['scar'], bg: '#a0142c', bg2: '#fbe8c0', motif: 'dice' },
  bolt: { img: 'face-bolt', skin: '#ffc247', hair: 'bald', eyes: 'round', iris: '#7de0ff', mouth: 'grill', coat: '#c9cfda', trim: '#e0281c', collar: 'armor', robot: true, wide: 10, jaw: -8, bg: '#23307a', bg2: '#5fd6c9', motif: 'stars' },
  // rivals
  jackal: { img: 'face-jackal', skin: '#a86a48', hair: 'spiky', hc: '#12142c', eyes: 'shades', iris: '#ff3b2a', mouth: 'smirk', beard: 'stubble', coat: '#3a3f4e', trim: '#ff3b2a', acc: ['scar'], bg: '#5a1a1a', bg2: '#ff5a2a', motif: 'moon' },
  sable: { img: 'face-sable', skin: '#5a3426', hair: 'ponytail', hc: '#c9cfda', eyes: 'narrow', iris: '#ffd23f', mouth: 'lips', coat: '#f4ead0', trim: '#12142c', acc: ['earring', 'tattoo'], bg: '#17335f', bg2: '#ffd23f', motif: 'rays' },
  brick: { img: 'face-brick', skin: '#d8a888', hair: 'buzz', hc: '#c9582a', eyes: 'patch', iris: '#7de0ff', mouth: 'gold', beard: 'handlebar', coat: '#4f6f3f', trim: '#c9cfda', collar: 'armor', wide: 9, jaw: 5, bg: '#2a3a1f', bg2: '#8fae4f', motif: 'bars' },
  mirage: { img: 'face-mirage', skin: '#caa8d8', hair: 'long', hc: '#ff6fb0', eyes: 'visor', iris: '#8fe8f0', mouth: 'grin', coat: '#2b1f63', trim: '#ff6fb0', bg: '#14304a', bg2: '#b88aff', motif: 'waves' },
  // others
  broker: { img: 'face-broker', skin: '#c98a6a', hair: 'bald', eyes: 'round', iris: '#ffc247', mouth: 'gold', beard: 'moustache', coat: '#3a2a5a', trim: '#ffc247', collar: 'suit', wide: 8, bg: '#12142c', bg2: '#7a5a1f', motif: 'record' },
  anchor: { img: 'face-anchor', skin: '#e8c0a0', hair: 'bob', hc: '#ff8a1f', eyes: 'normal', iris: '#3fb8a0', mouth: 'shout', coat: '#2b4ba0', trim: '#fbe8c0', collar: 'suit', bg: '#e0281c', bg2: '#ffd23f', motif: 'rays' },
};

const pickOf = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];
/** faces for generated contracts */
export function randomFace(r: () => number): Face {
  return { skin: pickOf(r, ['#e2a878', '#c98a5a', '#a8643c', '#8a5438', '#6e4230', '#f0c49a', '#b9b4a4', '#a8c8c8']), hair: pickOf(r, ['bald', 'buzz', 'slick', 'pomp', 'bob', 'long', 'afro', 'mohawk', 'bun', 'braids', 'spiky', 'curls', 'locs', 'ponytail', 'sweep', 'receding']), hc: pickOf(r, ['#1c1a2e', '#7a2412', '#ffd23f', '#e8e2d0', '#39d8c8', '#ff3d6e', '#4a2a18', '#5a3a9a', '#e6421c']), eyes: pickOf(r, ['normal', 'narrow', 'shades', 'tint', 'round', 'monocle', 'visor', 'patch', 'goggles', 'cyber']), iris: pickOf(r, ['#ffb52e', '#ff3b2a', '#7de0ff', '#9be564', '#ff6f9a']), mouth: pickOf(r, ['smirk', 'grin', 'frown', 'neutral', 'cig', 'pick', 'gold', 'lips']), beard: r() < 0.4 ? pickOf(r, ['stubble', 'goatee', 'full', 'moustache', 'handlebar', 'soul']) : '', hat: r() < 0.35 ? pickOf(r, ['fedora', 'bowler', 'cowboy', 'captain', 'beret', 'bandana', 'goggles', 'hood']) : undefined, hatc: pickOf(r, ['#5a4a38', '#12142c', '#7a1f2b', '#17335f']), coat: pickOf(r, ['#7a2f8f', '#a0142c', '#17335f', '#4f6f3f', '#8a5524', '#1a1c2c', '#2f8f88']), trim: pickOf(r, ['#ffd23f', '#fbe8c0', '#e0281c', '#5fd6c9']), collar: pickOf(r, ['high', 'suit', 'robe', 'armor', 'scarf', 'fur']), acc: [pickOf(r, ['scar', 'earring', 'freckles', 'tattoo', '', ''])], bg: pickOf(r, ['#1b2366', '#5a0f1c', '#0f3f45', '#3a1750', '#c9582a', '#23303a']), bg2: pickOf(r, ['#ff3d6e', '#ffd23f', '#ff8a1f', '#5fd6c9', '#e6421c', '#7a5ac8']), motif: pickOf(r, ['rays', 'record', 'bars', 'waves', 'moon', 'grid', 'dice', 'city', 'flame', 'stars']) };
}
