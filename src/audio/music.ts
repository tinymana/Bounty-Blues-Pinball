/** Original jazz, composed as chord charts and riffs and played live by the synth band. */
export interface Section { bpm: number; swing: number; chords: string[]; bass: 'walk' | 'two' | 'riff' | 'pedal'; drums: 'swing' | 'brush' | 'rock' | 'bop' | 'half' | 'shuffle' | 'none'; comp: 'piano' | 'stabs' | 'guitar' | 'both' | 'pads'; lead: 'sax' | 'brass' | 'guitar' | 'none'; density: number; riff?: (number | null)[]; bassRiff?: number[]; key: number }
export const SECTIONS: Record<string, Section> = {
  title: { bpm: 138, swing: 0.64, key: 0, chords: ['Cm7', 'Cm7', 'Fm7', 'Cm7', 'Ab7', 'G7', 'Cm7', 'G7'], bass: 'walk', drums: 'swing', comp: 'both', lead: 'sax', density: 0.4, riff: [7, null, 10, 12, null, 10, 7, null, 6, 5, null, 3, null, 0, null, null, 7, null, 10, 12, null, 15, 14, null, 12, null, 10, null, 7, null, null, null] },
  travel: { bpm: 78, swing: 0.62, key: -2, chords: ['Cm9', 'Abmaj7', 'Fm9', 'G7', 'Ebmaj7', 'Abmaj7', 'Dm7b5', 'G7'], bass: 'two', drums: 'brush', comp: 'pads', lead: 'sax', density: 0.3 },
  hub: { bpm: 92, swing: 0.66, key: 3, chords: ['Cm7', 'F7', 'Bbmaj7', 'Ebmaj7', 'Abmaj7', 'Dm7b5', 'G7', 'Cm7'], bass: 'two', drums: 'brush', comp: 'piano', lead: 'sax', density: 0.25 },
  investigation: { bpm: 116, swing: 0.65, key: 0, chords: ['Cm6', 'Cm6', 'Ab7', 'G7', 'Cm6', 'Fm7', 'Dm7b5', 'G7'], bass: 'walk', drums: 'brush', comp: 'piano', lead: 'sax', density: 0.34 },
  pursuit: { bpm: 188, swing: 0.58, key: 5, chords: ['Cm7', 'Cm7', 'Fm7', 'Bb7', 'Ebmaj7', 'Ab7', 'Dm7b5', 'G7'], bass: 'walk', drums: 'bop', comp: 'stabs', lead: 'sax', density: 0.62, riff: [0, 3, 5, 7, null, 10, null, 7, 12, 10, 7, 5, 3, null, 0, null] },
  combat: { bpm: 154, swing: 0.5, key: -3, chords: ['Cm7', 'Cm7', 'Eb7', 'F7', 'Cm7', 'Cm7', 'Ab7', 'G7'], bass: 'riff', drums: 'rock', comp: 'guitar', lead: 'brass', density: 0.42, bassRiff: [0, 0, 12, 10, 0, 3, 5, 6], riff: [0, null, 0, 3, null, 5, null, 6, 7, null, 6, 5, 3, null, 0, null] },
  multiball: { bpm: 212, swing: 0.55, key: 2, chords: ['Cm7', 'F7', 'Cm7', 'F7', 'Ab7', 'G7', 'Cm7', 'G7'], bass: 'walk', drums: 'bop', comp: 'both', lead: 'brass', density: 0.7, riff: [12, 12, null, 10, 12, null, 7, 10, null, 12, 15, 14, 12, 10, 7, null] },
  capture: { bpm: 126, swing: 0.5, key: 1, chords: ['Cm6', 'Cm6', 'Dbmaj7', 'Cm6', 'Cm6', 'Fm7', 'G7', 'G7'], bass: 'pedal', drums: 'half', comp: 'guitar', lead: 'brass', density: 0.26 },
  extraction: { bpm: 204, swing: 0.6, key: 3, chords: ['Cmaj7', 'A7', 'Dm7', 'G7', 'Em7', 'A7', 'Dm7', 'G7'], bass: 'walk', drums: 'bop', comp: 'both', lead: 'sax', density: 0.75, riff: [7, 9, 12, null, 11, 12, 14, null, 16, 14, 12, 9, 7, null, 4, null] },
  blues: { bpm: 68, swing: 0.67, key: -5, chords: ['Cm7', 'Fm7', 'Cm7', 'Cm7', 'Fm7', 'Fm7', 'Cm7', 'G7'], bass: 'two', drums: 'none', comp: 'none' as never, lead: 'sax', density: 0.42 },
  failure: { bpm: 62, swing: 0.67, key: -5, chords: ['Cm7', 'Ab7', 'Dm7b5', 'G7'], bass: 'two', drums: 'brush', comp: 'pads', lead: 'sax', density: 0.3 },
};
const Q: Record<string, number[]> = { m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], m6: [0, 3, 7, 9], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7b5: [0, 3, 6, 10] };
const N: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
export function chord(s: string): { root: number; tones: number[] } { const m = /^([A-G]b?)(.*)$/.exec(s)!; return { root: N[m[1]], tones: Q[m[2]] ?? Q['7'] }; }
export const scale = (s: string) => { const c = chord(s); const q = c.tones; const base = q[1] === 3 ? (q[2] === 6 ? [0, 1, 3, 5, 6, 8, 10] : q[3] === 9 ? [0, 2, 3, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 9, 10]) : q[3] === 11 ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 4, 5, 7, 9, 10]; return base.map(x => (x + c.root) % 12); };
