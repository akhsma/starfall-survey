// Keyboard and mouse input. Keys are tracked as a held set; one-shot actions
// (survey, refit, patch, scan, pause, sound) are queued for the shell to take.

export const ACT_SURVEY = 1;
export const ACT_REFIT = 2;
export const ACT_PATCH = 4;
export const ACT_SCAN = 8;
export const ACT_PAUSE = 16;
export const ACT_SOUND = 32;
export const ACT_CONFIRM = 64;

const ACTION_KEYS = {
  KeyE: ACT_SURVEY,
  KeyF: ACT_REFIT,
  KeyG: ACT_PATCH,
  KeyQ: ACT_SCAN,
  KeyP: ACT_PAUSE,
  Escape: ACT_PAUSE,
  KeyM: ACT_SOUND,
  Space: ACT_CONFIRM,
  Enter: ACT_CONFIRM,
};

export function createInput(canvas, onClick) {
  const held = new Set();
  let actions = 0;

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    const act = ACTION_KEYS[e.code];
    if (act) {
      actions |= act;
      if (e.code === 'Space') e.preventDefault();
    }
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    onClick(e.clientX - rect.left, e.clientY - rect.top);
  });

  return {
    thrust() {
      let x = 0;
      let y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      return { x, y };
    },
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
  };
}
