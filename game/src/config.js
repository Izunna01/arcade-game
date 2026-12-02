// Every tuning number and colour for Starfall Salvage, in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. A wave lasts WAVE_SECONDS; every third wave is a meteor shower.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LIVES = 3;

/** How much the salvage drone can carry before it must bank at the furnace. */
export const CARGO_MAX = 3;

export const DRONE = {
  radius: 20,
  grabRadius: 30,
  accel: 2800,
  maxSpeed: 470,
  drag: 3.2,
  invulnerable: 1.6,
  /** Seconds a gust of ember wind can shove the drone in later waves. */
  gustPush: 260,
};

/** The furnace bay along the bottom: fly in with cargo to bank it. */
export const FURNACE = { width: 300, height: 52, y: FIELD.height - 52 };

export const ORE = {
  iron: { value: 10, radius: 13, speed: 1.0, colour: '#b8c4d6', core: '#e8eefc' },
  amber: { value: 25, radius: 13, speed: 1.15, colour: '#ffb347', core: '#ffe9b8' },
  aurora: { value: 50, radius: 14, speed: 1.35, colour: '#7ef0d4', core: '#d8fff4' },
  comet: { value: 100, radius: 16, speed: 1.9, colour: '#ff7ad9', core: '#ffd7f2' },
};

export const MINE = { radius: 16, colour: '#ff4d5e', core: '#ff9aa5' };

export const SPAWN = {
  interval: 0.85,
  intervalScale: 0.93,
  minInterval: 0.26,
  fallSpeed: 175,
  fallPerWave: 13,
  fallJitter: 55,
  mineChance: 0.1,
  minePerWave: 0.02,
  mineMax: 0.3,
  auroraChance: 0.08,
  auroraPerWave: 0.01,
  cometChance: 0.02,
  /** A power-up drifts down about this often, in seconds. */
  powerInterval: 13,
  /** Meteor-shower waves multiply the spawn rate and the aurora share. */
  showerIntervalScale: 0.55,
  showerAuroraScale: 2,
  showerMineBonus: 0.08,
};

export const WAVE = { seconds: 20, showerEvery: 3, max: 30 };

export const POWER = {
  magnet: { seconds: 8, radiusScale: 2.2 },
  slow: { seconds: 6, fallScale: 0.55 },
  doubler: { seconds: 10, valueScale: 2 },
};

/** Seconds of play before ember wind starts shoving the drone, and how often it gusts. */
export const WIND = { fromWave: 4, interval: 7, duration: 1.6 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#0b0e1a',
  nebulaA: '#1c1440',
  nebulaB: '#0e2a3a',
  ground: '#141828',
  furnace: '#ffb347',
  furnaceGlow: '#ff8a3d',
  drone: '#59d8ff',
  droneCore: '#d8f6ff',
  text: '#f2f5ff',
  muted: '#9aa7c2',
  panel: '#171c2e',
  danger: '#ff4d5e',
  gold: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-salvage.best';
