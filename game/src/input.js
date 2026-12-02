// Keyboard and mouse, read as a movement vector plus one-shot actions. The drone answers both:
// arrow keys or WASD push it, and moving the mouse steers it toward the cursor. Clicking, Space
// or Enter confirms (start, restart); P or Escape pauses; R restarts at once from anywhere.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

/** Which keys count as movement, and the vector each one adds. */
const KEY_MOVES = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouse = null;
  let mouseFresh = 0;

  function press(event) {
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_RESTART;
    }
    keys.add(event.code);
    if (event.code.startsWith('Arrow')) event.preventDefault();
  }

  function release(event) {
    keys.delete(event.code);
  }

  function move(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
    mouseFresh = 0.6;
  }

  function click(event) {
    move(event);
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', press);
  window.addEventListener('keyup', release);
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('mousedown', click);

  /** The movement vector from the keys held now, each axis in [-1, 1]. */
  function vector() {
    let x = 0;
    let y = 0;
    for (const code of keys) {
      const move = KEY_MOVES[code];
      if (move) {
        x += move[0];
        y += move[1];
      }
    }
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  /** Where the mouse last pointed, in field coordinates, or null when it never moved. */
  function mouseTarget() {
    return mouse;
  }

  /** Seconds since the mouse last moved; the drone stops chasing a stale cursor. */
  function tick(dt) {
    if (mouseFresh > 0) mouseFresh = Math.max(0, mouseFresh - dt);
  }

  /** True while the mouse steers: it moved recently and no movement key is held. */
  function mouseSteering() {
    return mouse !== null && mouseFresh > 0 && vector().x === 0 && vector().y === 0;
  }

  /** The actions pressed since the last call, then cleared. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { vector, mouseTarget, mouseSteering, tick, takeActions };
}
