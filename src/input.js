const held        = new Set();
const justPressed = new Set();

window.addEventListener('keydown', e => {
  if (!held.has(e.code)) justPressed.add(e.code);  // fire once per press
  held.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
});

window.addEventListener('keyup', e => held.delete(e.code));

export const isDown        = code => held.has(code);
export const wasJustPressed = code => justPressed.has(code);
export function clearJustPressed() { justPressed.clear(); }
