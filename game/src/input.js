// Keyboard and mouse: WASD/arrows to walk, E gather, B build, C cook,
// 1/2 eat, P pause, Space/Enter confirm. Clicking the garden walks
// toward the click; clicking a nearby resource gathers it.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let confirm = false;
  let pause = false;
  let clickTarget = null;
  let clickGather = false;
  const actions = { gather: false, build: false, cook: false, eatBerry: false, eatMeal: false };

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') { confirm = true; event.preventDefault(); }
    if (event.code === 'KeyP' || event.code === 'Escape') pause = true;
    if (event.code === 'KeyE') actions.gather = true;
    if (event.code === 'KeyB') actions.build = true;
    if (event.code === 'KeyC') actions.cook = true;
    if (event.code === 'Digit1') actions.eatBerry = true;
    if (event.code === 'Digit2') actions.eatMeal = true;
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    clickTarget = { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
    clickGather = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    takeMove(player) {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x === 0 && y === 0 && clickTarget) {
        const dx = clickTarget.x - player.x;
        const dy = clickTarget.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d > 12) { x = dx / d; y = dy / d; }
        else clickTarget = null;
      }
      return { x, y };
    },
    takeActions() {
      const out = { ...actions };
      actions.gather = false;
      actions.build = false;
      actions.cook = false;
      actions.eatBerry = false;
      actions.eatMeal = false;
      if (clickGather) {
        clickGather = false;
        out.gather = true;
      }
      return out;
    },
    takeFlags() {
      const out = { confirm, pause };
      confirm = false;
      pause = false;
      return out;
    },
  };
}
