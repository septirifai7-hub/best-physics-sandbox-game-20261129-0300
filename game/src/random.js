// Gravity Workshop — tiny seeded random number generator (mulberry32).
// Scenes and screenshot shots use it so a given seed always builds the
// same world, which makes the screenshots reproducible frame for frame.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function jitter(rng, amount) {
  return (rng() * 2 - 1) * amount;
}
