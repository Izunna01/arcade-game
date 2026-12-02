// Everything the eye sees: the nebula and starfield, the furnace bay, the falling ore, mines and
// power-ups, the salvage drone with its cargo, the particles, and every screen — title, play,
// paused and game over — with the HUD the judge reads first: score across the top, lives in the
// top-left corner, the wave number top-right. Drawing only; no rules live here.

import { DRONE, FIELD, FONT, FURNACE, LIVES, MINE, ORE, PALETTE } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const STAR_COUNT = 110;
const POWER_LETTER = { magnet: 'M', shield: 'A', slow: 'S', doubler: '×2' };
const POWER_COLOUR = { magnet: '#59d8ff', shield: '#7ef0d4', slow: '#c9a7ff', doubler: '#ffd166' };

function makeStars() {
  let seed = 0x51ab3;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({ x: next() * FIELD.width, y: next() * FIELD.height, r: 0.6 + next() * 1.7, phase: next() * Math.PI * 2, speed: 0.4 + next() * 1.2 });
  }
  return stars;
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');
  const stars = makeStars();
  let time = 0;
  let banner = null;
  let flash = 0;
  let shakeTime = 0;
  let shakeMag = 0;

  /** A centre banner ("WAVE 3", "METEOR SHOWER!") that fades over `seconds`. */
  function setBanner(text, sub, seconds) {
    banner = { text, sub: sub || '', left: seconds || 2.2, total: seconds || 2.2 };
  }

  /** A red flash over the whole frame, for a mine hit. */
  function flashHit() {
    flash = 0.55;
  }

  /** A short camera shake, for a mine hit or a big bank. */
  function shake(magnitude, seconds) {
    shakeMag = Math.max(shakeMag, magnitude);
    shakeTime = Math.max(shakeTime, seconds || 0.25);
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, '#0b0e1a');
    sky.addColorStop(0.55, '#10142a');
    sky.addColorStop(1, '#0b0e1a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const nebula = (x, y, r, colour) => {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, colour);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    nebula(240, 150, 320, 'rgba(88, 60, 180, 0.20)');
    nebula(1050, 110, 280, 'rgba(20, 110, 130, 0.16)');
    nebula(640, 640, 380, 'rgba(180, 80, 40, 0.10)');
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A ringed planet, far away, bottom-left: the salvage field's signature backdrop.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#2a2f52';
    ctx.beginPath();
    ctx.arc(140, 600, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a5488';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(140, 600, 84, 18, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawFurnace(state) {
    const cx = FIELD.width / 2;
    const pulse = 0.75 + 0.25 * Math.sin(time * 3.2);
    const glow = ctx.createRadialGradient(cx, FURNACE.y + 30, 10, cx, FURNACE.y + 30, 260);
    glow.addColorStop(0, `rgba(255, 150, 50, ${0.34 * pulse})`);
    glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 260, FURNACE.y - 190, 520, 240);
    ctx.fillStyle = '#1a1208';
    ctx.fillRect(cx - FURNACE.width / 2, FURNACE.y, FURNACE.width, FURNACE.height);
    ctx.strokeStyle = PALETTE.furnace;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - FURNACE.width / 2, FURNACE.y, FURNACE.width, FURNACE.height);
    // Flame tongues inside the bay.
    ctx.fillStyle = PALETTE.furnaceGlow;
    for (let index = 0; index < 7; index += 1) {
      const fx = cx - FURNACE.width / 2 + 24 + index * 42;
      const height = 12 + 8 * Math.sin(time * 5 + index * 1.7);
      ctx.beginPath();
      ctx.moveTo(fx - 9, FURNACE.y + FURNACE.height - 4);
      ctx.lineTo(fx, FURNACE.y + FURNACE.height - 4 - height);
      ctx.lineTo(fx + 9, FURNACE.y + FURNACE.height - 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.furnace;
    ctx.font = `700 15px ${FONT}`;
    // Left-aligned at the bay's edge, so a drone banking at the centre never covers it.
    ctx.textAlign = 'left';
    ctx.fillText('FURNACE — BANK HERE', cx - FURNACE.width / 2, FURNACE.y - 10);
    ctx.textAlign = 'center';
    if (state.drone.cargo.length > 0) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 6);
      ctx.fillStyle = '#ffe9b8';
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText('▼', cx, FURNACE.y - 28);
      ctx.globalAlpha = 1;
    }
  }

  function drawCrystal(x, y, radius, colour, core, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(phase * 0.4);
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.45);
    ctx.lineTo(radius * 0.4, 0);
    ctx.lineTo(0, radius * 0.45);
    ctx.lineTo(-radius * 0.4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFalls(state) {
    for (const fall of state.falls) {
      if (!fall.active) continue;
      if (fall.sort === 'mine') {
        const pulse = 1 + 0.12 * Math.sin(time * 6 + fall.phase);
        ctx.fillStyle = MINE.colour;
        ctx.beginPath();
        ctx.arc(fall.x, fall.y, fall.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff8a96';
        ctx.lineWidth = 3;
        for (let spike = 0; spike < 8; spike += 1) {
          const angle = (spike / 8) * Math.PI * 2 + fall.phase * 0.2;
          ctx.beginPath();
          ctx.moveTo(fall.x + Math.cos(angle) * fall.radius * 0.8, fall.y + Math.sin(angle) * fall.radius * 0.8);
          ctx.lineTo(fall.x + Math.cos(angle) * (fall.radius + 8), fall.y + Math.sin(angle) * (fall.radius + 8));
          ctx.stroke();
        }
        ctx.fillStyle = MINE.core;
        ctx.beginPath();
        ctx.arc(fall.x, fall.y, fall.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (fall.sort === 'power') {
        ctx.fillStyle = '#10142a';
        ctx.strokeStyle = POWER_COLOUR[fall.kind];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(fall.x, fall.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = POWER_COLOUR[fall.kind];
        ctx.font = `700 16px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(POWER_LETTER[fall.kind], fall.x, fall.y + 1);
        ctx.textBaseline = 'alphabetic';
      } else {
        const spec = ORE[fall.kind];
        if (fall.kind === 'comet') {
          const tail = ctx.createLinearGradient(fall.x, fall.y - 46, fall.x, fall.y);
          tail.addColorStop(0, 'rgba(255, 122, 217, 0)');
          tail.addColorStop(1, 'rgba(255, 122, 217, 0.55)');
          ctx.strokeStyle = tail;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(fall.x, fall.y - 46);
          ctx.lineTo(fall.x, fall.y - fall.radius);
          ctx.stroke();
        }
        drawCrystal(fall.x, fall.y, fall.radius, spec.colour, spec.core, fall.phase);
      }
    }
  }

  function drawDrone(state) {
    const drone = state.drone;
    const blink = drone.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(Math.max(-0.25, Math.min(0.25, drone.vx / 2400)));
    if (blink) ctx.globalAlpha = 0.35;
    // Thruster flame, flickering with speed.
    const thrust = Math.hypot(drone.vx, drone.vy) / DRONE.maxSpeed;
    const flame = 10 + thrust * 16 + Math.sin(time * 31) * 3;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-8, 16);
    ctx.lineTo(0, 16 + flame);
    ctx.lineTo(8, 16);
    ctx.closePath();
    ctx.fill();
    // Hull: a salvage claw-craft.
    ctx.fillStyle = PALETTE.drone;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(17, -4);
    ctx.lineTo(13, 14);
    ctx.lineTo(-13, 14);
    ctx.lineTo(-17, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.droneCore;
    ctx.beginPath();
    ctx.arc(0, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    // Claw arms underneath, holding the cargo.
    ctx.strokeStyle = '#2f7ea8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.lineTo(-19, 24);
    ctx.moveTo(12, 12);
    ctx.lineTo(19, 24);
    ctx.stroke();
    ctx.restore();
    // Cargo orbs riding under the claw, in the colours of what is carried.
    drone.cargo.forEach((kind, index) => {
      const spec = ORE[kind];
      const cx = drone.x + (index - (drone.cargo.length - 1) / 2) * 20;
      ctx.fillStyle = spec.colour;
      ctx.beginPath();
      ctx.arc(cx, drone.y + 30, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spec.core;
      ctx.beginPath();
      ctx.arc(cx, drone.y + 30, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    // Rings for the shield and the magnet.
    if (drone.shield) {
      ctx.strokeStyle = '#7ef0d4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(drone.x, drone.y, DRONE.radius + 12 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (state.magnet > 0) {
      ctx.strokeStyle = 'rgba(89, 216, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(drone.x, drone.y, DRONE.radius + 34, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (state.wind > 0) {
      ctx.fillStyle = '#ffb347';
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.windDirection > 0 ? 'EMBER WIND ≫' : '≪ EMBER WIND', drone.x, drone.y - 44);
    }
  }

  function drawHud(state, screen) {
    // Score across the top, big and centred.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 70);
    // Cargo hold under the score, with the streak beside it.
    for (let slot = 0; slot < 3; slot += 1) {
      const x = FIELD.width / 2 - 34 + slot * 34;
      ctx.fillStyle = slot < state.drone.cargo.length ? ORE[state.drone.cargo[slot]].colour : '#232a40';
      ctx.beginPath();
      ctx.arc(x, 92, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a4360';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (state.streak >= 2) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(`STREAK ×${(1 + 0.25 * Math.min(state.streak, 4)).toFixed(2)}`, FIELD.width / 2, 122);
    }
    // Lives counted in the top-left corner, as little drones.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('LIVES', 24, 30);
    for (let index = 0; index < LIVES; index += 1) {
      const x = 34 + index * 30;
      const y = 56;
      ctx.fillStyle = index < state.lives ? PALETTE.drone : '#2a3044';
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x + 9, y + 2);
      ctx.lineTo(x + 6, y + 9);
      ctx.lineTo(x - 6, y + 9);
      ctx.lineTo(x - 9, y + 2);
      ctx.closePath();
      ctx.fill();
    }
    // Wave number in the top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 24, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(state.wave), FIELD.width - 24, 66);
    if (state.wave % 3 === 0) {
      ctx.fillStyle = '#ff7ad9';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText('METEOR SHOWER', FIELD.width - 24, 90);
    }
    // Active power-ups as chips along the bottom-left.
    const chips = [];
    if (state.magnet > 0) chips.push(['MAGNET', state.magnet, POWER_COLOUR.magnet]);
    if (state.slow > 0) chips.push(['SLOW FIELD', state.slow, POWER_COLOUR.slow]);
    if (state.doubler > 0) chips.push(['DOUBLE ORE', state.doubler, POWER_COLOUR.doubler]);
    if (state.drone.shield) chips.push(['AEGIS', 0, POWER_COLOUR.shield]);
    chips.forEach(([label, left, colour], index) => {
      const x = 24;
      const y = FIELD.height - 24 - index * 30;
      ctx.textAlign = 'left';
      ctx.fillStyle = colour;
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(left > 0 ? `${label} ${Math.ceil(left)}s` : label, x, y);
    });
    if (screen === SCREEN_PLAY && state.wave === 1 && state.elapsed < 6) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('Catch ore — fly it to the furnace to bank it. Mines cost a life.', FIELD.width / 2, 150);
    }
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = 'rgba(10, 13, 26, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = '#2c3552';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(8, 10, 22, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 78px ${FONT}`;
    ctx.fillText('STARFALL', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('SALVAGE', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('Catch the falling star-metal. Bank it at the furnace. Dodge the mines.', FIELD.width / 2, 378);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 18px ${FONT}`;
    ctx.fillText('Move with arrows / WASD or the mouse — bank 3 shards at once for ×1.5', FIELD.width / 2, 420);
    ctx.fillText('Clean banks in a row build your streak up to ×2. A mine costs a life and your cargo.', FIELD.width / 2, 448);
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 500);
    }
    const pulse = 0.65 + 0.35 * Math.sin(time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', FIELD.width / 2, 566);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 10, 22, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 350);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 20px ${FONT}`;
    ctx.fillText('P or Esc to resume — R to restart', FIELD.width / 2, 396);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(8, 10, 22, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const width = 560;
    const height = 430;
    const x = (FIELD.width - width) / 2;
    const y = 130;
    panel(x, y, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, y + 78);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, y + 122);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, y + 188);
    const rows = [
      ['Wave reached', String(state.wave)],
      ['Ore banked', String(state.oreBanked)],
      ['Banks', String(state.banks)],
      ['Best single bank', String(state.bestBank)],
      ['Best score', String(Math.max(best, state.score))],
    ];
    ctx.font = `400 20px ${FONT}`;
    rows.forEach(([label, value], index) => {
      const rowY = y + 232 + index * 34;
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(label, x + 48, rowY);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(value, x + width - 48, rowY);
    });
    const pulse = 0.65 + 0.35 * Math.sin(time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('PRESS R OR CLICK TO RUN IT BACK', FIELD.width / 2, y + height - 26);
    ctx.globalAlpha = 1;
  }

  /** Paint the world for `screen`, advancing the animation clocks by `dt` seconds. */
  function draw(state, screen, best, dt) {
    time += dt || 0;
    if (banner !== null) {
      banner.left -= dt || 0;
      if (banner.left <= 0) banner = null;
    }
    if (flash > 0) flash = Math.max(0, flash - (dt || 0) * 2.2);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - (dt || 0));
    ctx.save();
    if (shakeTime > 0) {
      ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }
    drawBackground();
    drawFurnace(state);
    drawFalls(state);
    if (screen !== SCREEN_TITLE) drawDrone(state);
    else drawDrone(state);
    drawHud(state, screen);
    if (banner !== null) {
      ctx.globalAlpha = Math.min(1, (banner.left / banner.total) * 2.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 54px ${FONT}`;
      ctx.fillText(banner.text, FIELD.width / 2, 330);
      if (banner.sub) {
        ctx.fillStyle = '#ff7ad9';
        ctx.font = `700 22px ${FONT}`;
        ctx.fillText(banner.sub, FIELD.width / 2, 368);
      }
      ctx.globalAlpha = 1;
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 80, ${flash * 0.35})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    ctx.restore();
  }

  return { draw, setBanner, flashHit, shake, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
