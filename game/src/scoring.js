// What a haul is worth, and how streaks pay for risk. Banking is the only way ore becomes
// score: a full hold pays more per shard than a single one, and banking again and again without
// taking a hit builds a streak that lifts every later bank. A mine hit empties the hold and
// resets the streak, so carrying three shards past a minefield is the gamble the game is about.

import { CARGO_MAX, ORE } from './config.js';

/** The point value of one shard of `kind`. */
export function oreValue(kind) {
  return ORE[kind].value;
}

/** The bank multiplier for a hold of `count` shards: 1.00, 1.25, 1.50. */
export function holdMultiplier(count) {
  return 1 + 0.25 * (count - 1);
}

/** The streak multiplier after `streak` clean banks in a row: 1.00 up to 2.00. */
export function streakMultiplier(streak) {
  return 1 + 0.25 * Math.min(streak, 4);
}

/**
 * What banking `cargo` (an array of ore kinds) pays with `streak` clean banks behind it and
 * the doubler power-up on or off. Returns the points and the pieces the game-over screen and
 * the floating bank text show.
 */
export function bankPayout(cargo, streak, doublerOn) {
  const base = cargo.reduce((sum, kind) => sum + ORE[kind].value, 0);
  const hold = holdMultiplier(cargo.length);
  const streakMult = streakMultiplier(streak);
  const doubler = doublerOn ? 2 : 1;
  const points = Math.round(base * hold * streakMult * doubler);
  return { base, hold, streak: streakMult, doubler, points, count: cargo.length };
}

/** The biggest single bank the hold can pay, for the title screen's tease. */
export function maxBank() {
  const cargo = Array.from({ length: CARGO_MAX }, () => 'comet');
  return bankPayout(cargo, 4, true).points;
}
