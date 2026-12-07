// input.js — keyboard and mouse, turned into one small controls object the
// game loop reads each frame. Also converts a screen click into world
// coordinates so the player can set a navigation target by clicking the map.

/** Fresh input state; call attach() once with the canvas. */
export function createInput() {
  return {
    keys: new Set(),
    click: null, // { x, y } in canvas pixels, consumed by the game loop
    navTarget: null, // { x, y } in world coordinates, or null
    _canvas: null,
  };
}

/** Wire keyboard and mouse listeners onto the canvas. */
export function attachInput(input, canvas) {
  input._canvas = canvas;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    input.keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
}

/** Read the held keys as flight controls for this frame. */
export function readControls(input) {
  const k = input.keys;
  return {
    thrust: k.has('w') || k.has('arrowup'),
    brake: k.has('s') || k.has('arrowdown'),
    left: k.has('a') || k.has('arrowleft'),
    right: k.has('d') || k.has('arrowright'),
    scan: k.has('e') || k.has(' '),
  };
}

/** True only on the frame the key was first pressed (edge trigger). */
export function pressed(input, key) {
  if (!input.keys.has(key)) return false;
  input.keys.delete(key);
  return true;
}
