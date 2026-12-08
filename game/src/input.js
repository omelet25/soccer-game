// Keyboard state for the human player. Movement keys are read as a held set;
// the shoot key is edge-triggered so one press means one shot.

const MOVE_KEYS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

export function createInput(target) {
  const held = new Set();
  let shootQueued = false;
  let startQueued = false;

  target.addEventListener('keydown', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) {
      held.add(move);
      event.preventDefault();
    }
    if (event.code === 'Space') {
      shootQueued = true;
      startQueued = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') startQueued = true;
    if (event.code === 'KeyR') startQueued = true;
  });
  target.addEventListener('keyup', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) held.delete(move);
  });
  target.addEventListener('pointerdown', () => {
    startQueued = true;
  });

  return {
    /** Current movement direction, each axis in -1..1 (not normalised). */
    axis() {
      return {
        x: (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0),
        y: (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0),
      };
    },
    /** True once per Space press; reading it consumes the press. */
    takeShoot() {
      const was = shootQueued;
      shootQueued = false;
      return was;
    },
    /** True once per start/restart gesture; reading it consumes it. */
    takeStart() {
      const was = startQueued;
      startQueued = false;
      return was;
    },
  };
}
