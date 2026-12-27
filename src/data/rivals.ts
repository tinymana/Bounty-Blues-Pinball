import type { RivalInfo } from '../missions/GameSession';
export const RIVALS: (RivalInfo & { bio: string; win: string; lose: string })[] = [
  { id: 'jackal', name: 'Jackal Voss', style: 'trap', ship: 'The Bad Debt', bio: 'Never finds a fugitive himself. Finds whoever did.', line: 'Thanks for the legwork, Vale. I will take it from here.', ally: '', win: 'Finders keepers.', lose: 'You will hear from me.' },
  { id: 'sable', name: 'Captain Sable', style: 'ally', ship: 'Queen’s Gambit', bio: 'The best hunter working. Knows it. Polite about it.', line: 'We could race for it, or we could both eat tonight.', ally: 'Sable covers your flank', win: 'You fly well. Come and lose to me again.', lose: 'Well hunted.' },
  { id: 'brick', name: 'Brick Halloran', style: 'race', ship: 'The Doorstop', bio: 'Kicks doors. If there is no door, kicks a wall until there is.', line: 'RACE YOU, VALE! LOSER BUYS LUNCH!', ally: '', win: 'HA! STEAK! BIG ONE!', lose: 'AW. FINE. SANDWICHES.' },
  { id: 'mirage', name: 'Mirage', style: 'duel', ship: 'Unregistered', bio: 'Nobody agrees on what she looks like. She thinks that is funny.', line: 'Two hunters, two balls. Let us see who is real.', ally: '', win: 'Was I ever even here?', lose: 'Oh, you are fun.' },
];
