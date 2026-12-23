// Keyboard (arrows / WASD), mouse and touch buttons, all feeding one
// plain keys object the race update reads each frame.
export function createInput(canvas, onAction) {
  const keys = { left: false, right: false, up: false, down: false, drift: false };
  const map = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'drift', ShiftRight: 'drift', KeyK: 'drift',
  };
  window.addEventListener('keydown', (e) => {
    if (map[e.code]) { keys[map[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space' || e.code === 'KeyJ') { onAction('item'); e.preventDefault(); }
    if (e.code === 'Enter') onAction('confirm');
    if (e.code === 'KeyR') onAction('restart');
    if (e.code === 'KeyP' || e.code === 'Escape') onAction('pause');
    if (e.code === 'KeyM') onAction('mute');
  });
  window.addEventListener('keyup', (e) => {
    if (map[e.code]) keys[map[e.code]] = false;
  });
  window.addEventListener('blur', () => Object.keys(keys).forEach((k) => { keys[k] = false; }));

  // Hold the left or right half of the screen with the mouse to steer,
  // hold with both pedals implied: mouse down also accelerates.
  let mouseSteer = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    onAction('confirm');
    const rect = canvas.getBoundingClientRect();
    mouseSteer = (e.clientX - rect.left) < rect.width / 2 ? -1 : 1;
  });
  window.addEventListener('pointerup', () => { mouseSteer = 0; });

  // Touch buttons declared in index.html carry data-key / data-action.
  document.querySelectorAll('[data-key]').forEach((btn) => {
    const key = btn.getAttribute('data-key');
    const on = (e) => { e.preventDefault(); keys[key] = true; btn.classList.add('held'); };
    const off = (e) => { e.preventDefault(); keys[key] = false; btn.classList.remove('held'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('pointercancel', off);
  });
  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); onAction(btn.getAttribute('data-action')); });
  });

  return {
    keys,
    get steer() {
      let s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (s === 0) s = mouseSteer;
      return s;
    },
  };
}
