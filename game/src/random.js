// Seeded randomness so a screenshot seed always builds the same Reach.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickSeed(query) {
  const raw = Number.parseInt(query.get('seed') ?? '', 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 20261204;
}
