import type { Bounty } from '../../missions/types';

export const johnny: Bounty = {
  id: 'johnny', name: 'Johnny Static', alias: 'The Voice of Channel Zero', table: 'neon', episode: 'Dead Air', face: 'johnny', featured: true, chapter: 1,
  crime: 'Pirate broadcasting, theft of 40 million private calls', difficulty: 1, reward: 25000, weeks: 3, pace: 0.2,
  history: 'Ran a late-night request show until the station folded. Now he taps every phone in the district and plays the best parts on air. Sells the rest.',
  last: 'The Blue Comet, a basement jazz club in Neon District',
  conditions: 'Three transmission towers keep his show on the air. Take the rooftops and you can silence them.', capture: 'Alive. The phone company wants a word.',
  optional: [{ id: 'shortcut', text: 'Cut him off with an interception route', bonus: 4000 }, { id: 'noDrain', text: 'Finish on a single ball', bonus: 6000 }, { id: 'combo5', text: 'Reach a Bebop combo', bonus: 3000 }],
  lines: {
    intro: 'Good evening, night owls. We have a caller on the line with no idea she is on the air.',
    taunt: ['You are listening to Nova Vale, live, losing.', 'This next one goes out to the lady in the orange jacket.', 'Do not touch that dial, sweetheart.', 'Traffic report: she is still behind me.'],
    hurt: ['Hey! That was a vintage antenna!', 'We are experiencing technical difficulties!', 'Not the microphone!', 'Cut to music, cut to music!'],
    escape: 'And that is our show. Same time tomorrow, Vale.', caught: 'Well, folks. Looks like we are going off the air.',
  },
  start: 'club',
  stages: {
    club: {
      env: 'club', title: 'The Jazz Club', phase: 1, quote: 'Somebody buy that woman a drink. Somebody else, lock the doors.',
      steps: [
        { need: ['juke'], n: 3, text: 'Hit the jukebox for clues', say: 'Hit the jukebox. Somebody here knows his frequency.' },
        { need: ['guards'], n: 3, text: 'Drop the bodyguards', say: 'Bodyguards at the stage. Put them down.', start: [{ raise: 'guards' }] },
      ],
      exitText: 'Shoot the backstage door', next: 'streets', short: 'rooftops', secret: 'tunnel', slip: undefined,
      secretHint: 'The doorman keeps glancing at the cellar. Spin him enough and he will crack.', secretNeed: { shot: 'spinner', n: 95 },
    },
    streets: {
      env: 'streets', title: 'City Streets', phase: 2, quote: 'Taxi! And step on it!',
      steps: [
        { need: ['roadblock'], n: 3, text: 'Smash the roadblock', say: 'He has put up a roadblock. Go through it.' },
        { need: ['johnny'], n: 2, text: "Ram Johnny's getaway car", say: 'There he is. Hit the getaway car.', time: 45 },
      ],
      exitText: 'Take the on-ramp', next: 'freeway', secret: 'tunnel', secretHint: 'There is a subway entrance behind the towers. Listen to the traffic scanner.', secretNeed: { shot: 'spinner', n: 95 },
    },
    rooftops: {
      env: 'rooftops', title: 'Rooftops', phase: 2, quote: 'Nobody ever comes up here! Get off my roof!',
      steps: [
        { need: ['towerL', 'towerR', 'towerC'], n: 3, mode: 'each', text: 'Disable three transmission towers', say: 'Three towers. Take him off the air.' },
      ],
      exitText: 'Make the rooftop jump', next: 'spaceport',
    },
    tunnel: {
      env: 'tunnel', title: 'The Undertow', phase: 2, quote: 'Wait. How do you know about the tunnel?',
      steps: [{ need: ['crates'], n: 3, text: 'Search the contraband', say: 'Smugglers. Check the crates for his ticket.' }],
      exitText: 'Hit the smugglers’ den', next: 'orbit',
    },
    freeway: {
      env: 'freeway', title: 'The Freeway', phase: 2, quote: 'Rush hour, baby! Every lane is mine!',
      steps: [
        { need: ['leftRamp', 'rightRamp'], n: 3, mode: 'alt', text: 'Alternate the freeway ramps', say: 'Swing left, swing right. Alternate the ramps.', time: 70 },
        { need: ['johnny'], n: 1, text: "Clip Johnny's van", say: 'Clip that van before the spaceport.' },
      ],
      exitText: 'Take the spaceport exit', next: 'spaceport',
    },
    spaceport: {
      env: 'spaceport', title: 'The Spaceport', phase: 3, quote: 'Security! There is a crazy woman on the tarmac!',
      steps: [
        { need: ['secL', 'secR'], n: 5, text: 'Break port security', say: 'Security on both sides. Clear them out.', done: [{ open: 'hangarL' }, { open: 'hangarR' }, { say: 'Hangar doors opening' }] },
      ],
      exitText: 'Shoot the launch ramp', next: 'orbit',
    },
    orbit: {
      env: 'orbit', title: 'Orbital Pursuit', phase: 3, doa: true, quote: 'You followed me into SPACE?',
      steps: [
        { need: ['shield'], n: 0, hp: { shield: 2 }, text: 'Break the shield plate', say: 'Shields first.', boss: { name: 'ship', attacks: ['dash'], every: 9 } },
        { need: ['engineL', 'engineR'], n: 0, hp: { engineL: 2, engineR: 2 }, text: 'Disable both engines', say: 'Now the engines. Both of them.', boss: { name: 'ship', attacks: ['fire', 'dash', 'shield'], every: 11 }, done: [{ speed: ['ship', 0.15] }] },
      ],
      exitText: 'Dock at the airlock', next: 'boarding',
    },
    boarding: {
      env: 'boarding', title: 'Boarding Action', phase: 4, quote: 'This is a private studio! ON AIR means KEEP OUT!',
      steps: [
        { need: ['console'], n: 2, text: 'Kill the security consoles', say: 'Take out the security consoles.' },
        { need: ['vault'], n: 3, text: 'Break the blast door', say: 'One door left. Break it.', start: [{ raise: 'vault' }] },
      ],
      exitText: 'Throw him in the brig',
    },
  },
};
