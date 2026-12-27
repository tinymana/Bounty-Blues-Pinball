import { B, act, alt, each, hit, hp, live, seq, st } from './kit';

export const ruby = B({
  id: 'ruby', name: 'Ruby Roulette', alias: 'The House', ep: 'The House Always Wins', table: 'blue', d: 2, pay: 75000, crime: 'Fraud, rigged games, one stolen submarine',
  history: 'Runs the only casino on the ocean floor where nobody has ever won. When a tourist finally did, she bought the tourist.', last: 'The Tidal Room, Blue Paradise',
  cond: 'Every shot in the wheel is a wager. Miss your timer and the house takes ground back.', cap: 'Alive, with her ledgers.', opt: ['fast', 'combo5', 'shortcut'],
  lines: ['Welcome to the Tidal Room, darling. Everyone leaves lighter.', ['Double or nothing, sweetheart?', 'I never gamble. I own the table.', 'You have a tell. It is your whole face.'], ['That was my good chandelier!', 'Cheating! She is cheating!'], 'Cash out, darling. You are done.', 'Hm. First time the house has lost. I hate it.'],
  start: 'casino', x: { featured: true, chapter: 2 },
  stages: {
    casino: st('casino', 'The Tidal Room', 1, [hit('slots', 3, 'Hit the slots until they talk'), hit('wheel', 2, 'Land the roulette pocket twice', { time: 60, say: 'Two in the pocket. No pressure.' }), hit('chips', 6, 'Scatter her chips')], 'Take the VIP door', { next: 'marina', short: 'reef', quote: 'Security? There is a woman winning.' }),
    marina: st('marina', 'Millionaire’s Row', 2, [hit('jetty', 3, 'Clear the jetty guards'), hit(['speedboat', 'yacht'], 3, 'Ram her boats', { time: 60 })], 'Jump the boat launch', { next: 'reef', quote: 'Not the yacht. ANYTHING but the yacht.' }),
    reef: st('reef', 'Below the Waterline', 3, [hp({ sub: 4 }, 'Crack the submarine hull', ['dash', 'fire'], 12), each(['leftRamp', 'rightRamp'], 'Block both tunnels')], 'Force the sub hatch', { quote: 'Dive! Dive, you beautiful idiots!' }),
  },
});

export const undertaker = B({
  id: 'undertaker', name: 'The Undertaker', alias: 'Mr. Mould', ep: 'Rest in Pieces', table: 'yard', d: 3, pay: 120000, crime: 'Salvage piracy, grave robbing, impersonating a priest',
  history: 'Buries ships with the crew still arguing. Polite about it. Sends flowers.', last: 'The Breakers, a salvage field in The Graveyard',
  cond: 'His armour comes off in layers, and he fights best with company: expect several balls at once.', cap: 'Dead or alive. He says he does not mind which.', opt: ['noDrain', 'secret', 'combo5'],
  lines: ['I have a plot reserved for you, Miss Vale. Lovely view of nothing.', ['Do lie down. You look tired.', 'Everyone comes to me eventually.', 'Shall I measure you now?'], ['That casket was antique.', 'How very rude.'], 'Another day, then. I am patient.', 'Ah. So this is what it is like from the inside.'],
  start: 'scrap', x: { featured: true, chapter: 2 },
  stages: {
    scrap: st('scrapyard', 'The Breakers', 1, [each(['satL', 'satR'], 'Read both satellites'), hit('hulls', 3, 'Tear off the hull plates', { say: 'Tear off those plates.' }), hit('crane', 2, 'Feed the salvage crane', { start: act({ magnet: ['magnet', true] }), done: act({ magnet: ['magnet', false] }) })], 'Breach the ship hatch', { next: 'liner', quote: 'Mind the dead. They are inventory.' }),
    liner: st('derelict', 'The Long Sleep', 3, [hit('pods', 6, 'Wake the cryo pods', { done: act({ balls: 2 }, { say: 'Salvage multiball' }) }), hit(['panel', 'leftRamp'], 5, 'Survive the wake: hit panels and crawlways', { say: 'They are awake. Keep them moving.' })], 'Reach the bridge', { next: 'space', secret: 'space', secretHint: 'That sealed locker is warm. Crank the emergency spinner.', secretNeed: { shot: 'spinner', n: 70 } }),
    space: st('orbit', 'Funeral Procession', 3, [hp({ shield: 3 }, 'Break the coffin plate', ['shield', 'dash'], 10), hp({ engineL: 2, engineR: 2 }, 'Silence both engines', ['fire', 'dash'], 10)], 'Board the hearse', { ship: 'hearse', next: 'board', doa: true }),
    board: st('boarding', 'The Viewing Room', 4, [hit('guard', 8, 'Put down the pallbearers'), hit('vault', 3, 'Open the vault')], 'Close the lid on him'),
  },
});

export const midnight = B({
  id: 'midnight', name: 'Dr. Midnight', alias: 'Professor Ansel Knight', ep: 'Weightless', table: 'yard', d: 3, pay: 175000, crime: 'Unlicensed gravity, theft of a moon',
  history: 'Proved that down is a matter of opinion. Four cities disagreed, briefly.', last: 'A derelict liner, The Graveyard',
  cond: 'Gravity drifts from side to side while he works. The table tells you: watch the ball, not the plan.', cap: 'Alive. Several universities are suing.', opt: ['combo5', 'fast', 'spins'],
  lines: ['Down is a habit, Miss Vale. Let me help you break it.', ['Observe: the subject flails.', 'Would you like up to be left?', 'Fascinating. Do that again, but worse.'], ['My oscillator!', 'That was calibrated!'], 'The experiment continues elsewhere.', 'A negative result is still a result.'],
  start: 'liner', x: { featured: true, chapter: 3 },
  stages: {
    liner: st('derelict', 'The Laboratory', 1, [hit('panel', 3, 'Trip the breaker panels'), hit(['leftRamp', 'pods'], 5, 'Shut down the experiments', { start: act({ drift: 11 }, { say: 'Gravity is drifting' }) })], 'Reach the bridge', { next: 'scrap', short: 'space', quote: 'Please do not touch the floor. Or the ceiling. They swap.' }),
    scrap: st('scrapyard', 'Falling Sideways', 2, [hit('core', 5, 'Vent the dead reactors', { start: act({ drift: 14 }, { magnet: ['magnet', true] }) }), each(['satL', 'satR', 'crane'], 'Knock out his gravity array')], 'Breach the ship hatch', { next: 'space', quote: 'I have turned the crane on. It is very excited.' }),
    space: st('orbit', 'Event Horizon', 3, [hit(['beacon', 'slingshot'], 3, 'Bend his field: beacons and slingshot', { start: act({ drift: 16 }) }), hp({ shield: 2, engineL: 2, engineR: 2 }, 'Collapse the generator ship', ['dash', 'shield'], 9, { start: act({ drift: 12 }) })], 'Fall into the airlock', { ship: 'lab', next: 'board' }),
    board: st('boarding', 'Zero Hour', 4, [hit('console', 3, 'Restore gravity at the consoles', { start: act({ drift: 9 }), done: act({ drift: 0 }, { say: 'Gravity restored' }) }), hit('vault', 3, 'Break the blast door')], 'Escort the doctor to the brig'),
  },
});

export const mercury = B({
  id: 'mercury', name: 'Saint Mercury', alias: 'Patron of Getaways', ep: 'Terminal Velocity', table: 'neon', d: 4, pay: 250000, crime: 'Eighty-one getaways, zero parking tickets paid',
  history: 'Drives for whoever is leaving. Has never been seen from the front.', last: 'Ringway 9, doing three times the limit',
  cond: 'Everything is timed and nearly everything alternates. Left, right, left, right, breathe.', cap: 'Alive. He would like his licence back.', opt: ['fast', 'combo5', 'noDrain'],
  lines: ['Bless you for trying. Try faster.', ['Was that you, back there?', 'Peace be with you. Also: exhaust.', 'I have time for a sandwich.'], ['Ooh! Nice line!', 'She drafted me!'], 'Go in peace. Slowly.', 'You know what? Fair. That was a beautiful corner.'],
  start: 'ring', x: { featured: true, chapter: 3 },
  stages: {
    ring: st('freeway', 'Ringway 9', 2, [alt('leftRamp', 'rightRamp', 3, 'Alternate the ramps', 90, { say: 'He is weaving. Weave with him.' }), hit('johnny', 2, 'Trade paint with him', { time: 45, start: act({ speed: ['van', 1.6] }) })], 'Take the spaceport exit', { next: 'desert', short: 'space', quote: 'Oh good. Company.' }),
    desert: st('train', 'Beat the Train', 2, [alt('leftRamp', 'rightRamp', 3, 'Alternate the canyon ramps', 90), hit('engine', 2, 'Clip the locomotive', { time: 50 })], 'Jump the caboose', { next: 'tunnels' }),
    tunnels: st('reef', 'Hydroplane', 2, [alt('leftRamp', 'rightRamp', 3, 'Alternate the glass tunnels', 90)], 'Follow him through the hatch', { next: 'space' }),
    space: st('orbit', 'Terminal Velocity', 3, [alt('leftOrbit', 'rightOrbit', 3, 'Swing around both rings', 80), hp({ engineL: 3, engineR: 3 }, 'Take both engines', ['dash'], 6, { start: act({ speed: ['ship', 1.5] }) })], 'Match speed and dock', { ship: 'racer', next: 'board' }),
    board: st('boarding', 'Pit Stop', 4, [alt('liftL', 'liftR', 3, 'Alternate the gangways', 90), hit('vault', 3, 'Open the cockpit')], 'Take the keys'),
  },
});

/** the final contract: every table, then the man himself */
export const conductor = B({
  id: 'conductor', name: 'The Conductor', alias: 'Cassius Reed', ep: 'Coda', table: 'sun', d: 5, pay: 1000000, weeks: 6, pace: 0.34, crime: 'Founder of the Orchestra. Everything, everywhere, in time',
  history: 'Nobody has heard his voice and worked again. He writes his orders as sheet music. He taught you to fly.', last: 'Black Sun, by way of everywhere you have ever been',
  cond: 'Five movements across all five worlds. He rotates armour, closes ramps, launches drones and wrecks the table under you.', cap: 'Alive. You have questions.', opt: ['noDrain', 'combo5', 'score'],
  lines: ['Hello, Nova. You are flat. You were always a little flat.', ['From the top. Slower.', 'I put that bounty on you to keep you moving. You are welcome.', 'Watch my hands, not my face. First thing I ever taught you.', 'Every debt you paid, you paid to me.'], ['Good. GOOD. Again.', 'There she is.', 'You practised.'], 'You rushed the ending. Come back when you can hear it.', 'You came in exactly on the beat. I could not be prouder. Put the cuffs on.'],
  start: 'one', x: { featured: true, boss: true, chapter: 5 },
  stages: {
    one: st('club', 'First Movement: Neon', 1, [hit('drums', 6, 'Drown out his drummer'), hit('guards', 3, 'Drop the string section', { start: act({ raise: 'guards' }) })], 'Take the stage door', { next: 'two', quote: 'You always did practise in bars.' }),
    two: st('train', 'Second Movement: Dust', 2, [hp({ engine: 2, armor: 3 }, 'Break the armoured convoy', ['block', 'dash'], 11, { start: act({ dust: 25 }) }), alt('leftRamp', 'rightRamp', 2, 'Alternate the ramps', 70)], 'Board the caboose', { next: 'three' }),
    three: st('scrapyard', 'Third Movement: The Dead', 3, [hit('hulls', 3, 'Strip the hulls', { start: act({ drift: 10 }, { magnet: ['magnet', true] }), done: act({ balls: 2 }) }), hit(['satL', 'satR', 'core'], 8, 'Silence the relays', { start: act({ drift: 0 }) })], 'Breach the hatch', { next: 'four' }),
    four: st('casino', 'Fourth Movement: The Tide', 2, [hit('wheel', 1, 'Bet it all on the wheel', { time: 60 }), hit(['slots', 'chips'], 8, 'Break his bank')], 'Take the VIP door', { next: 'five', quote: 'I taught you never to gamble. Did you listen to any of it?' }),
    five: st('gates', 'Fifth Movement: Black Sun', 3, [hp({ barrier: 5 }, 'Batter the shield ring', ['drones', 'block'], 10), hit('turret', 8, 'Silence the turrets', { start: act({ deploy: 'droneA' }, { deploy: 'droneB' }, { balls: 1 }) })], 'Through the docking core', { next: 'heart' }),
    heart: st('core', 'Cadenza', 3, [hit('override', 2, 'Throw the overrides upstairs', { say: 'Get up to the control deck.' }), hp({ reactor: 6 }, 'Overload the reactor', ['wreck', 'fire', 'block'], 9)], 'Take the lift to his ship', { next: 'chase', doa: true, quote: 'Mind the reactor, child. It is older than your ship.' }),
    chase: st('orbit', 'The Last Call', 3, [hp({ shield: 3 }, 'Break his armour', ['shield', 'fire', 'dash'], 8), hp({ engineL: 3, engineR: 3 }, 'Burn both engines', ['fire', 'dash', 'shield', 'wreck'], 8)], 'Board the flagship', { ship: 'cruiser', next: 'coda' }),
    coda: st('boarding', 'Coda', 4, [hit('console', 3, 'Cut the orchestra off', { start: act({ balls: 1 }) }), hit('vault', 3, 'Break the last door', { start: act({ raise: 'vault' }) }), hit('guard', 6, 'Clear the podium')], 'Take the baton'),
  },
});
void live; void seq;
