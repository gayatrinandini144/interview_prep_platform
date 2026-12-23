// Scores map to martial-arts belts, PrepDojo's progression system.
export const BELTS = [
  { name: 'White Belt', short: 'White', min: 0, ring: '#94A3B8' },
  { name: 'Yellow Belt', short: 'Yellow', min: 40, ring: '#F2B705' },
  { name: 'Green Belt', short: 'Green', min: 60, ring: '#12A362' },
  { name: 'Brown Belt', short: 'Brown', min: 75, ring: '#B0662B' },
  { name: 'Black Belt', short: 'Black', min: 90, ring: 'rgb(var(--c-ink))' }
];

export function beltIndex(score) {
  let idx = 0;
  BELTS.forEach((b, i) => {
    if (score >= b.min) idx = i;
  });
  return idx;
}

export const beltFor = (score) => BELTS[beltIndex(score)];
