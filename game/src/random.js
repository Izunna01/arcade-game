// A small seeded random source, so a screenshot seed always plays the same falling pattern.
// Mulberry32: short, fast, and good enough for spawn jitter. The game takes its randomness only
// from a function returned here, never from Math.random directly.

/**
 * A function that returns a fresh float in [0, 1) each call, seeded by `seed`. Two sources made
 * from the same seed produce the same sequence.
 */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from a random source. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** One of `choices`, picked by a random source. */
export function pick(random, choices) {
  return choices[Math.floor(random() * choices.length)];
}
