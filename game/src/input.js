// Keyboard and mouse for Starfall Drift. WASD or the arrow keys thrust the
// ship; E or Space scans the nearest site in range; P pauses; Enter or Space
// confirms on the title and end screens. Clicking open space sets a fly-to
// target the ship steers toward until a thrust key is pressed. The input
// object keeps only edges (actions pressed since the last read) and levels
// (keys held now), so the world never sees the DOM.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;

const THRUST_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let navTarget = null;

  function keyCode(event) {
    return event.code;
  }

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(keyCode(event));
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    // Space scans during play and starts the game on the title screen.
    if (event.code === 'Space') actions |= ACTION_SCAN;
    if (event.code === 'KeyP') actions |= ACTION_PAUSE;
    if (event.code === 'KeyE') actions |= ACTION_SCAN;
    if (THRUST_KEYS.has(event.code)) navTarget = null;
  }

  function onKeyUp(event) {
    held.delete(keyCode(event));
  }

  function onBlur() {
    held.clear();
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    if (event.target === canvas) {
      navTarget = { x, y };
      actions |= ACTION_CONFIRM;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  /** The thrust vector from the keys held now, each component in -1..1. */
  function thrustVector() {
    let x = 0;
    let y = 0;
    if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
    if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
    if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
    return { x, y };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return {
    thrustVector,
    takeActions,
    get navTarget() {
      return navTarget;
    },
    clearNav() {
      navTarget = null;
    },
  };
}
