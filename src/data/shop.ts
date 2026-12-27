export interface Upgrade { id: string; name: string; text: string[]; cost: number[]; cat: 'Table' | 'Ship' | 'Style' }
export const UPGRADES: Upgrade[] = [
  { id: 'save', name: 'Ball Saver Relay', cat: 'Table', cost: [4000, 12000, 30000], text: ['Ball save lasts 14 seconds', 'Ball save lasts 18 seconds', 'Ball save lasts 23 seconds'] },
  { id: 'timer', name: 'Long-Range Tracker', cat: 'Table', cost: [5000, 14000, 32000], text: ['Mission timers +15%', 'Mission timers +30%', 'Mission timers +50%'] },
  { id: 'locks', name: 'Capture Clamps', cat: 'Table', cost: [9000, 24000], text: ['Fugitives gain ground 12% slower', 'Fugitives gain ground 25% slower'] },
  { id: 'scanner', name: 'Intelligence Scanner', cat: 'Table', cost: [6000, 16000], text: ['Shows the full route map in a hunt', 'Hidden routes open 40% sooner'] },
  { id: 'pegs', name: 'Outlane Pegs', cat: 'Table', cost: [7000, 18000, 40000], text: ['Rubber peg narrows both outlanes', 'Bigger pegs', 'Biggest pegs'] },
  { id: 'kick', name: 'Twin Kickback', cat: 'Table', cost: [15000], text: ['Adds a kickback coil to the right outlane'] },
  { id: 'insure', name: 'Multiball Insurance', cat: 'Table', cost: [8000, 20000], text: ['One free ball if a multiball ends badly', 'Two per hunt'] },
  { id: 'extra', name: 'Emergency Extra Ball', cat: 'Table', cost: [18000, 48000], text: ['One reserve ball per hunt', 'Two reserve balls per hunt'] },
  { id: 'reward', name: 'Guild Broker', cat: 'Ship', cost: [12000, 34000, 80000], text: ['Bounties pay 8% more', 'Bounties pay 16% more', 'Bounties pay 25% more'] },
  { id: 'travel', name: 'Solar Sails', cat: 'Ship', cost: [6000, 15000], text: ['Travel costs 30% less', 'Travel costs 55% less'] },
  { id: 'repair', name: 'Repair Drones', cat: 'Ship', cost: [7000, 19000], text: ['Hull mends 6 points a week by itself', 'Hull mends 12 points a week'] },
];
export const BALLS = [{ id: 'chrome', name: 'House Chrome', cost: 0 }, { id: 'gold', name: 'Goldie', cost: 6000 }, { id: 'ember', name: 'Ember', cost: 4000 }, { id: 'jade', name: 'Jade', cost: 4000 }, { id: 'midnight', name: 'Midnight', cost: 5000 }, { id: 'eightball', name: 'Eight Ball', cost: 3000 }];
export const FLIPS = [{ id: 'red', name: 'Classic Red', c: '#e0281c', t: '#fbe8c0', cost: 0 }, { id: 'teal', name: 'Teal Racer', c: '#1f9a90', t: '#8fe8e0', cost: 3500 }, { id: 'gold', name: 'Brass Section', c: '#e0a02a', t: '#fff1cf', cost: 6000 }, { id: 'violet', name: 'Blue Note', c: '#4a3ac8', t: '#a89aff', cost: 3500 }, { id: 'black', name: 'Black Tie', c: '#23263c', t: '#ffd23f', cost: 5000 }];
export const RANKS = [[0, 'Rookie'], [100, 'Runner'], [280, 'Tracker'], [600, 'Hunter'], [1100, 'Ace'], [1900, 'Legend']] as const;
