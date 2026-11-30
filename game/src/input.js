// Keyboard (two players on one keyboard) and mouse input. Held keys steer
// and block; attack/jump presses are one-shot edges taken once per frame,
// so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MODE_2P = 4;
export const ACTION_MODE_CPU = 8;
export const ACTION_REMATCH = 16;
export const ACTION_MUTE = 32;

// P1: A/D move, W jump, S block, F jab, G kick, H special.
// P2: arrows move/jump/block, J jab, K kick, L special.
const P1 = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' };
const P2 = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'KeyJ', kick: 'KeyK', special: 'KeyL' };

export function createInput(canvas) {
  const held = new Set();
  const edges = new Set();
  let actions = 0;
  let clicks = [];

  function logicalPoint(event) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - r.left) / r.width) * 1280,
      y: ((event.clientY - r.top) / r.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    edges.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'Digit1') actions |= ACTION_MODE_2P;
    else if (event.code === 'Digit2') actions |= ACTION_MODE_CPU;
    else if (event.code === 'KeyR') actions |= ACTION_REMATCH;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    edges.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(logicalPoint(event));
    actions |= ACTION_CONFIRM;
  });

  function fighter(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      jump: edges.has(map.jump),
      block: held.has(map.block),
      jab: edges.has(map.jab),
      kick: edges.has(map.kick),
      special: edges.has(map.special),
    };
  }

  return {
    /** One frame of input for both fighters, plus queued actions/clicks. */
    frame() {
      const out = { p1: fighter(P1), p2: fighter(P2), actions, clicks };
      actions = 0;
      clicks = [];
      edges.clear();
      return out;
    },
  };
}
