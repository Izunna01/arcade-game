// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over. Effects and sound answer the
// world's events: a grab blips, a bank chimes, a mine thuds and shakes the frame.
//
// ?seed=N fixes the falling pattern. ?shot=title|play|frenzy|over (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a shot.
import { BEST_KEY, LIVES, ORE, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BANK, EVENT_GRAB, EVENT_HIT, EVENT_OVER, EVENT_POWER, EVENT_SHIELD, EVENT_WAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const particles = createParticles();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.click();
    world.reset();
    particles.clear();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${LIVES} lives. Catch ore, bank it at the furnace.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.over();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  /** Turn one of the world's event flags into sound, sparks and banners. */
  function react(events) {
    const state = world.state;
    if (events & EVENT_GRAB && state.lastEvent) {
      audio.grab(state.drone.cargo.length);
      const spec = ORE[state.lastEvent.kind];
      particles.burst(state.lastEvent.x, state.lastEvent.y, spec.colour, 10, 170);
    }
    if (events & EVENT_BANK && state.lastBank) {
      audio.bank(state.lastBank.points);
      particles.ring(state.lastBank.x, state.lastBank.y, '#ffb347');
      particles.burst(state.lastBank.x, state.lastBank.y, '#ffd166', 22, 260);
      particles.floatText(state.lastBank.x, state.lastBank.y, `+${state.lastBank.points}`, '#ffd166', 26);
      if (state.lastBank.points >= 300) renderer.shake(4, 0.25);
    }
    if (events & EVENT_POWER && state.lastEvent) {
      audio.power();
      const names = { magnet: 'MAGNET!', shield: 'AEGIS!', slow: 'SLOW FIELD!', doubler: 'DOUBLE ORE!' };
      particles.floatText(state.lastEvent.x, state.lastEvent.y, names[state.lastEvent.kind] || 'POWER!', '#7ef0d4', 22);
    }
    if (events & EVENT_SHIELD && state.lastEvent) {
      audio.shield();
      particles.ring(state.lastEvent.x, state.lastEvent.y, '#7ef0d4');
    }
    if (events & EVENT_HIT && state.lastEvent) {
      audio.hit();
      renderer.flashHit();
      renderer.shake(9, 0.35);
      particles.burst(state.lastEvent.x, state.lastEvent.y, '#ff4d5e', 26, 320);
      particles.ring(state.lastEvent.x, state.lastEvent.y, '#ff4d5e');
    }
    if (events & EVENT_WAVE) {
      audio.wave();
      const shower = world.isShower();
      renderer.setBanner(`WAVE ${state.wave}`, shower ? 'METEOR SHOWER!' : 'FASTER FALLS', 2.2);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0, y: 0 }, null, false, true);
      return;
    }
    const steering = input.mouseSteering();
    const events = world.step(STEP, input.vector(), steering ? input.mouseTarget() : null, steering, false);
    react(events);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    input.tick(dt);
    audio.update(dt);
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    particles.update(dt);
    renderer.draw(world.state, screen, best, dt);
    // Particles ride on top of the painted frame.
    const ctx = canvas.getContext('2d');
    particles.draw(ctx);
  }

  // Leaving the tab pauses a running game rather than letting mines fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starfall Salvage. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
