// Input: keyboard state plus mouse clicks that pick a survey target.
export const KEY = { thrust: false, left: false, right: false, brake: false, survey: false };

const KEYMAP = {
  KeyW: 'thrust', ArrowUp: 'thrust',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyS: 'brake', ArrowDown: 'brake',
  KeyE: 'survey',
};

/** One-frame key presses (pause, autopilot, mute, restart, start). */
export const PRESSED = new Set();

export function attachInput(canvas, onClick) {
  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action) {
      KEY[action] = true;
      event.preventDefault();
    }
    if (['KeyP', 'KeyT', 'KeyM', 'KeyR', 'Enter', 'Space'].includes(event.code)) {
      if (!event.repeat) PRESSED.add(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) KEY[action] = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    onClick(event.clientX - rect.left, event.clientY - rect.top);
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(KEY)) KEY[k] = false;
  });
}

export function consumePress(code) {
  if (PRESSED.has(code)) {
    PRESSED.delete(code);
    return true;
  }
  return false;
}
