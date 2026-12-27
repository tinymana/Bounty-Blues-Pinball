export const COMBOS = [
  { n: 2, name: 'Groove', mult: 2 }, { n: 3, name: 'Swing', mult: 3 }, { n: 5, name: 'Bebop', mult: 4 },
  { n: 8, name: 'Improvisation', mult: 6 }, { n: 12, name: 'Standing Ovation', mult: 10 },
] as const;
export const comboFor = (n: number) => { let c: (typeof COMBOS)[number] | null = null; for (const k of COMBOS) if (n >= k.n) c = k; return c; };
