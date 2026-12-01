// Keyboard and pointer input. One-shot presses (select a seed, grab the can, end the
// day) are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. The pointer is tracked in client
// pixels; the caller maps it into the playfield.

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_CAN = 4;
export const ACTION_MUTE = 8;
export const ACTION_PAUSE = 16;
export const ACTION_RESTART = 32;
export const ACTION_BUY = 64;
/** Seed keys 1-5 arrive as ACTION_SEED_1 .. ACTION_SEED_5, one flag each. */
export const ACTION_SEED_1 = 128;
export const ACTION_SEED_2 = 256;
export const ACTION_SEED_3 = 512;
export const ACTION_SEED_4 = 1024;
export const ACTION_SEED_5 = 2048;

const SEED_KEYS = {
  Digit1: ACTION_SEED_1, Digit2: ACTION_SEED_2, Digit3: ACTION_SEED_3,
  Digit4: ACTION_SEED_4, Digit5: ACTION_SEED_5,
  Numpad1: ACTION_SEED_1, Numpad2: ACTION_SEED_2, Numpad3: ACTION_SEED_3,
  Numpad4: ACTION_SEED_4, Numpad5: ACTION_SEED_5,
};

export function createInput(target, hooks) {
  let actions = 0;
  const pointer = { x: 0, y: 0, inside: false };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (SEED_KEYS[event.code] !== undefined) actions |= SEED_KEYS[event.code];
    else if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyE' || event.code === 'KeyN') actions |= ACTION_END_DAY;
    else if (event.code === 'KeyW') actions |= ACTION_CAN;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'KeyB') actions |= ACTION_BUY;
    else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup; this game holds no keys,
  // so there is nothing stale to clear.

  function track(event) {
    const rect = target.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.inside = true;
  }
  target.addEventListener('pointermove', track);
  target.addEventListener('pointerdown', (event) => {
    track(event);
    // Answer at once: the click is handled here, with the tool in hand at this
    // moment, never after a key pressed a frame later has switched it.
    if (hooks !== undefined && hooks.onPointerDown !== undefined) hooks.onPointerDown(pointer.x, pointer.y);
  });
  target.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });

  return {
    pointer,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
