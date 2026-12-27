import type { EnvDef } from '../../playfield/types';
import * as neon from './neon'; import * as dust from './dust'; import * as yard from './yard'; import * as blue from './blue'; import * as sun from './sun';
const all: EnvDef[] = [neon.club, neon.streets, neon.rooftops, neon.tunnel, neon.freeway, neon.spaceport, dust.colony, dust.mine, dust.train, yard.scrapyard, yard.derelict, blue.casino, blue.marina, blue.reef, sun.gates, sun.core, neon.orbit, neon.boarding];
export const ENVS: Record<string, EnvDef> = Object.fromEntries(all.map(e => [e.id, e]));
export const TABLES = [
  { id: 'neon', name: 'Neon District', blurb: 'An orbital city of jazz bars, elevated highways and hideouts.', envs: ['club', 'streets', 'rooftops', 'tunnel', 'freeway', 'spaceport'], fuel: 600 },
  { id: 'dust', name: 'Red Dust', blurb: 'A desert mining colony where the law stops at the airlock.', envs: ['colony', 'mine', 'train'], fuel: 1400 },
  { id: 'yard', name: 'The Graveyard', blurb: 'A thousand dead ships, and the people who live in them.', envs: ['scrapyard', 'derelict'], fuel: 2000 },
  { id: 'blue', name: 'Blue Paradise', blurb: 'An ocean resort owned by the worst people you know.', envs: ['casino', 'marina', 'reef'], fuel: 2600 },
  { id: 'sun', name: 'Black Sun', blurb: 'The syndicate’s station. Nobody has ever left with a prisoner.', envs: ['gates', 'core'], fuel: 3600 },
];
