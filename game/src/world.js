// The game's rules and state, with no drawing and no browser in it: the salvage drone, the
// pool of falling ore, mines and power-ups, the furnace, spawning, collisions, banking, waves,
// lives and the wind that shoves the drone in later waves. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (sound, particles, screens)
// without the world knowing about them. Nothing here allocates after createWorld returns.

import {
  CARGO_MAX, DRONE, FIELD, FURNACE, LIVES, MINE, ORE, POOL_SIZE, POWER, SPAWN, WAVE, WIND,
} from './config.js';
import { bankPayout } from './scoring.js';
import { range } from './random.js';

export const KIND_ORE = 'ore';
export const KIND_MINE = 'mine';
export const KIND_POWER = 'power';

export const EVENT_GRAB = 1;
export const EVENT_BANK = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_POWER = 16;
export const EVENT_WAVE = 32;
export const EVENT_SHIELD = 64;

const POWER_KINDS = ['magnet', 'shield', 'slow', 'doubler'];

function overlapsCircle(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const reach = ar + br;
  return dx * dx + dy * dy < reach * reach;
}

export function createWorld(random) {
  const drone = {
    x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0,
    invulnerable: 0, cargo: [], shield: false,
  };
  const falls = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    falls.push({ active: false, kind: 'iron', sort: KIND_ORE, x: 0, y: 0, radius: 0, speed: 0, drift: 0, spin: 0, phase: 0 });
  }
  const state = {
    drone, falls, score: 0, lives: LIVES, wave: 1, elapsed: 0, waveElapsed: 0,
    streak: 0, banks: 0, bestBank: 0, oreGrabbed: 0, oreBanked: 0,
    magnet: 0, slow: 0, doubler: 0, wind: 0, windDirection: 1,
    oreTimer: 0, powerTimer: 0, windTimer: 0,
    lastBank: null, lastEvent: null,
  };

  function reset() {
    drone.x = FIELD.width / 2;
    drone.y = FIELD.height * 0.45;
    drone.vx = 0;
    drone.vy = 0;
    drone.invulnerable = 0;
    drone.cargo.length = 0;
    drone.shield = false;
    for (const fall of falls) fall.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.waveElapsed = 0;
    state.streak = 0;
    state.banks = 0;
    state.bestBank = 0;
    state.oreGrabbed = 0;
    state.oreBanked = 0;
    state.magnet = 0;
    state.slow = 0;
    state.doubler = 0;
    state.wind = 0;
    state.windDirection = 1;
    state.oreTimer = SPAWN.interval;
    state.powerTimer = SPAWN.powerInterval;
    state.windTimer = WIND.interval;
    state.lastBank = null;
    state.lastEvent = null;
  }

  function isShower() {
    return state.wave % WAVE.showerEvery === 0;
  }

  function fallSpeed() {
    return SPAWN.fallSpeed + SPAWN.fallPerWave * (state.wave - 1);
  }

  function oreInterval() {
    const base = Math.max(SPAWN.minInterval, SPAWN.interval * SPAWN.intervalScale ** (state.wave - 1));
    return isShower() ? base * SPAWN.showerIntervalScale : base;
  }

  function freeFall() {
    for (let index = 0; index < falls.length; index += 1) {
      if (!falls[index].active) return falls[index];
    }
    return null;
  }

  function pickOreKind() {
    const roll = random();
    const aurora = Math.min(0.3, SPAWN.auroraChance + SPAWN.auroraPerWave * (state.wave - 1)) * (isShower() ? SPAWN.showerAuroraScale : 1);
    const comet = state.wave >= 2 ? SPAWN.cometChance : 0;
    if (roll < comet) return 'comet';
    if (roll < comet + aurora) return 'aurora';
    if (roll < comet + aurora + 0.35) return 'amber';
    return 'iron';
  }

  function spawnFall(sort, kind) {
    const fall = freeFall();
    if (fall === null) return;
    const spec = sort === KIND_MINE ? MINE : sort === KIND_POWER ? { radius: 17, speed: 0.8 } : ORE[kind];
    fall.active = true;
    fall.sort = sort;
    fall.kind = kind;
    fall.radius = spec.radius;
    fall.x = range(random, fall.radius + 8, FIELD.width - fall.radius - 8);
    fall.y = -fall.radius - 4;
    fall.speed = fallSpeed() * (sort === KIND_MINE ? 0.9 : spec.speed) * range(random, 0.9, 1.15);
    fall.drift = range(random, -22, 22);
    fall.spin = range(random, -2.4, 2.4);
    fall.phase = random() * Math.PI * 2;
  }

  function spawnWave() {
    const mineChance = Math.min(SPAWN.mineMax, SPAWN.mineChance + SPAWN.minePerWave * (state.wave - 1))
      + (isShower() ? SPAWN.showerMineBonus : 0);
    if (random() < mineChance) spawnFall(KIND_MINE, 'mine');
    else spawnFall(KIND_ORE, pickOreKind());
  }

  function spawnPower() {
    spawnFall(KIND_POWER, POWER_KINDS[Math.floor(random() * POWER_KINDS.length)]);
  }

  function applyPower(kind) {
    if (kind === 'magnet') state.magnet = POWER.magnet.seconds;
    else if (kind === 'slow') state.slow = POWER.slow.seconds;
    else if (kind === 'doubler') state.doubler = POWER.doubler.seconds;
    else if (kind === 'shield') drone.shield = true;
  }

  function grabRadius() {
    return DRONE.grabRadius * (state.magnet > 0 ? POWER.magnet.radiusScale : 1);
  }

  function bankCargo() {
    const payout = bankPayout(drone.cargo, state.streak, state.doubler > 0);
    state.score += payout.points;
    state.oreBanked += payout.count;
    state.banks += 1;
    state.streak += 1;
    state.bestBank = Math.max(state.bestBank, payout.points);
    state.lastBank = { ...payout, x: drone.x, y: drone.y - 30 };
    drone.cargo.length = 0;
    return payout;
  }

  function hitMine(fall) {
    fall.active = false;
    state.lastEvent = { type: 'hit', x: fall.x, y: fall.y };
    if (drone.shield) {
      drone.shield = false;
      return EVENT_SHIELD;
    }
    state.lives -= 1;
    state.streak = 0;
    drone.cargo.length = 0;
    drone.invulnerable = DRONE.invulnerable;
    if (state.lives === 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  /**
   * One fixed step. `move` is the keyboard vector {x, y} in [-1, 1]; `target` is the mouse
   * point in field coordinates (or null), chased only when `mouseSteering` is true. With
   * `harmless` set (the title screen's backdrop) things fall but nothing is grabbed, banked
   * or hit, and nothing scores.
   */
  function step(dt, move, target, mouseSteering, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.waveElapsed += dt;
    if (state.waveElapsed >= WAVE.seconds && state.wave < WAVE.max) {
      state.wave += 1;
      state.waveElapsed = 0;
      events |= EVENT_WAVE;
    }
    if (state.magnet > 0) state.magnet = Math.max(0, state.magnet - dt);
    if (state.slow > 0) state.slow = Math.max(0, state.slow - dt);
    if (state.doubler > 0) state.doubler = Math.max(0, state.doubler - dt);
    if (drone.invulnerable > 0) drone.invulnerable = Math.max(0, drone.invulnerable - dt);

    // Ember wind: from wave 4 it gusts sideways and shoves the drone.
    if (state.wave >= WIND.fromWave) {
      state.windTimer -= dt;
      if (state.windTimer <= 0) {
        state.wind = WIND.duration;
        state.windDirection = random() < 0.5 ? -1 : 1;
        state.windTimer = WIND.interval + random() * 3;
      }
    }
    if (state.wind > 0) {
      state.wind = Math.max(0, state.wind - dt);
      drone.vx += state.windDirection * DRONE.gustPush * dt;
    }

    // Steering: keys push with acceleration; the mouse pulls toward the cursor; drag steadies.
    let ax = move.x * DRONE.accel;
    let ay = move.y * DRONE.accel;
    if (mouseSteering && target !== null) {
      const dx = target.x - drone.x;
      const dy = target.y - drone.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 6) {
        const pull = Math.min(1, distance / 120) * DRONE.accel;
        ax += (dx / distance) * pull;
        ay += (dy / distance) * pull;
      }
    }
    if (harmless) {
      // The title screen's backdrop: the drone drifts in a slow loop off to the right, clear
      // of the centred title text.
      const cx = 980 + Math.sin(state.elapsed * 0.5) * 140;
      const cy = 300 + Math.cos(state.elapsed * 0.34) * 70;
      ax = (cx - drone.x) * 6 - drone.vx * 2;
      ay = (cy - drone.y) * 6 - drone.vy * 2;
    }
    drone.vx += ax * dt;
    drone.vy += ay * dt;
    const drag = Math.max(0, 1 - DRONE.drag * dt);
    drone.vx *= drag;
    drone.vy *= drag;
    const speed = Math.hypot(drone.vx, drone.vy);
    if (speed > DRONE.maxSpeed) {
      drone.vx = (drone.vx / speed) * DRONE.maxSpeed;
      drone.vy = (drone.vy / speed) * DRONE.maxSpeed;
    }
    drone.x = Math.min(FIELD.width - DRONE.radius, Math.max(DRONE.radius, drone.x + drone.vx * dt));
    drone.y = Math.min(FIELD.height - DRONE.radius, Math.max(DRONE.radius, drone.y + drone.vy * dt));

    // Spawning.
    state.oreTimer -= dt;
    if (state.oreTimer <= 0) {
      spawnWave();
      state.oreTimer += oreInterval();
    }
    state.powerTimer -= dt;
    if (state.powerTimer <= 0) {
      spawnPower();
      state.powerTimer += SPAWN.powerInterval + random() * 4;
    }

    // Falling things: drift down, past the floor they fizzle; near the drone they are caught,
    // banked, or bite.
    const slowScale = state.slow > 0 ? POWER.slow.fallScale : 1;
    for (let index = 0; index < falls.length; index += 1) {
      const fall = falls[index];
      if (!fall.active) continue;
      fall.y += fall.speed * slowScale * dt;
      fall.x += fall.drift * dt;
      fall.phase += fall.spin * dt;
      if (fall.x < fall.radius) fall.x = fall.radius;
      if (fall.x > FIELD.width - fall.radius) fall.x = FIELD.width - fall.radius;
      if (fall.y - fall.radius > FIELD.height) {
        fall.active = false;
        continue;
      }
      if (harmless) continue;
      if (!overlapsCircle(fall.x, fall.y, fall.radius, drone.x, drone.y, grabRadius())) continue;
      if (fall.sort === KIND_ORE) {
        if (drone.cargo.length >= CARGO_MAX) continue;
        fall.active = false;
        drone.cargo.push(fall.kind);
        state.oreGrabbed += 1;
        state.lastEvent = { type: 'grab', x: fall.x, y: fall.y, kind: fall.kind };
        events |= EVENT_GRAB;
      } else if (fall.sort === KIND_POWER) {
        fall.active = false;
        applyPower(fall.kind);
        state.lastEvent = { type: 'power', x: fall.x, y: fall.y, kind: fall.kind };
        events |= EVENT_POWER;
      } else if (drone.invulnerable === 0) {
        events |= hitMine(fall);
        if (events & EVENT_OVER) break;
      }
    }

    // Banking: the drone inside the furnace bay with a hold pays out.
    if (!harmless && drone.cargo.length > 0
      && drone.y + DRONE.radius > FURNACE.y
      && Math.abs(drone.x - FIELD.width / 2) < FURNACE.width / 2) {
      bankCargo();
      events |= EVENT_BANK;
    }
    return events;
  }

  reset();
  return { state, reset, step, isShower };
}
