// ORE STORM — input.js
// One job: keyboard + mouse state, with edge detection (pressed this frame)
// so the game never has to poll raw events itself.

export function createInput() {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = 640;
  let mouseY = 360;
  let mouseDown = false;

  const CODE_ALIASES = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'fire', KeyZ: 'fire', KeyX: 'fire',
    ShiftLeft: 'dash', ShiftRight: 'dash', KeyC: 'dash',
    Enter: 'start', KeyR: 'restart', KeyP: 'pause', KeyM: 'mute',
  };

  function onKeyDown(e) {
    const name = CODE_ALIASES[e.code];
    if (!name) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!keys.has(name)) pressed.add(name);
    keys.add(name);
  }
  function onKeyUp(e) {
    const name = CODE_ALIASES[e.code];
    if (name) keys.delete(name);
  }
  function onMouseMove(e) {
    const rect = e.target.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) * (1280 / rect.width);
    mouseY = (e.clientY - rect.top) * (720 / rect.height);
  }
  function onMouseDown(e) { mouseDown = true; pressed.add('fire'); onMouseMove(e); }
  function onMouseUp() { mouseDown = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    attach(canvas) {
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mouseup', onMouseUp);
    },
    down(name) { return keys.has(name); },
    wasPressed(name) { return pressed.has(name); },
    axis() {
      let x = 0; let y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; },
    endFrame() { pressed.clear(); },
  };
}
