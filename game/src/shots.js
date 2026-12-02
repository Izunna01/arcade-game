// The screenshot scenes behind ?shot=title|play|frenzy|over. Each one plays the real rules
// forward from a fresh world for a fixed stretch, steered by a simple autopilot (fly toward the
// nearest ore, or the furnace with a full hold; keep clear of mines when it can), so the frame
// is what a short game really looks like and the same seed always gives the same frame.

import { FIELD, FURNACE, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 26;
const FRENZY_LIMIT_SECONDS = 70;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer the drone toward (tx, ty) at `speed` (1 is full tilt), as a move vector. */
function steerToward(state, tx, ty, speed) {
  const drone = state.drone;
  const dx = tx - drone.x;
  const dy = ty - drone.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 10) return { x: 0, y: 0 };
  const scale = (speed || 1) * Math.min(1, distance / 90);
  return { x: (dx / distance) * scale, y: (dy / distance) * scale };
}

/**
 * Where the autopilot wants to go: the furnace with a full hold, else the nearest shard (aurora
 * and comets first). With `avoid` set it veers away from any mine closing in on the drone. With
 * `noBank` set it keeps chasing ore even with a full hold, for a mid-field frame.
 */
function autopilot(state, avoid, noBank) {
  const drone = state.drone;
  let tx;
  let ty;
  if (drone.cargo.length >= 3 && !noBank) {
    tx = FIELD.width / 2;
    ty = FURNACE.y - 50;
  } else {
    let target = null;
    let bestScore = Infinity;
    for (const fall of state.falls) {
      if (!fall.active || fall.sort !== 'ore') continue;
      const distance = Math.hypot(fall.x - drone.x, fall.y - drone.y);
      const bonus = fall.kind === 'aurora' ? 90 : fall.kind === 'comet' ? 130 : fall.kind === 'amber' ? 30 : 0;
      const score = distance - bonus;
      if (score < bestScore) {
        bestScore = score;
        target = fall;
      }
    }
    if (target === null) {
      tx = FIELD.width / 2;
      ty = 300;
    } else {
      tx = target.x;
      ty = target.y - 12;
    }
  }
  if (avoid) {
    for (const fall of state.falls) {
      if (!fall.active || fall.sort !== 'mine') continue;
      const px = fall.x + fall.drift * 0.5;
      const py = fall.y + fall.speed * 0.5;
      const distance = Math.hypot(px - drone.x, py - drone.y);
      if (distance < 150) {
        const away = Math.atan2(drone.y - py, drone.x - px);
        tx = drone.x + Math.cos(away) * 180;
        ty = drone.y + Math.sin(away) * 130;
      }
    }
  }
  return steerToward(state, tx, ty, 1);
}

/** The reckless pilot behind the game-over scene: it chases ore, ignores mines, flies slower. */
function reckless(state) {
  let target = null;
  let best = Infinity;
  for (const fall of state.falls) {
    if (!fall.active || fall.sort !== 'ore') continue;
    const distance = Math.hypot(fall.x - state.drone.x, fall.y - state.drone.y);
    if (distance < best) {
      best = distance;
      target = fall;
    }
  }
  if (target === null) return steerToward(state, FIELD.width / 2, 300, 0.7);
  return steerToward(state, target.x, target.y - 12, 0.7);
}

/**
 * Set `world` to the named scene (title, play, frenzy or over; any other name is title) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'frenzy' && name !== 'over') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0 }, null, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'over') {
    for (let index = 0; index < OVER_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, reckless(world.state), null, false, false) & 8) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'frenzy') {
    for (let index = 0; index < FRENZY_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, true), null, false, false);
      if (events & 8) break;
      if (world.state.wave >= 3 && world.state.waveElapsed > 8) break;
    }
    // Then a few seconds chasing ore without banking, so the frame catches the drone mid-field
    // with a full hold in the middle of the shower, not parked on the furnace.
    for (let index = 0; index < 150; index += 1) {
      if (world.step(STEP, autopilot(world.state, true, true), null, false, false) & 8) break;
    }
    // And a power-up chip showing, so the frame names a feature the game really has.
    if (world.state.magnet <= 0 && world.state.slow <= 0 && world.state.doubler <= 0 && !world.state.drone.shield) {
      world.state.doubler = 8;
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, true), null, false, false) & 8) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
