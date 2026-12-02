// NEON HARVEST — mouse, keyboard and touch input. One job: read the player.
// Mouse X steers the drone; ArrowLeft/ArrowRight (or A/D) do the same.
// Left click (or Space) dashes; click also starts and restarts the game.
// Pointer positions are converted to the game's 960x600 view units, not the
// canvas's 1280x800 pixels, so the drone sits exactly under the cursor.
import { VIEW_H, VIEW_W } from './config.js';

export function createInput(canvas) {
  const state = {
    mouseX: null,      // canvas x of the pointer, null until it moves
    mouseY: null,
    left: false,       // ArrowLeft / A held
    right: false,      // ArrowRight / D held
    clicks: [],        // queued {x, y} clicks, consumed by the game loop
    dashKey: false,    // Space pressed this frame (queued like a click)
  };

  function toCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toCanvas(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return; // primary button only: left click / touch / pen
    const p = toCanvas(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.clicks.push({ x: p.x, y: p.y });
    e.preventDefault();
  });

  canvas.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (!t) return;
    const p = toCanvas(t.clientX, t.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { state.left = true; e.preventDefault(); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { state.right = true; e.preventDefault(); }
    if (e.code === 'Space') { state.dashKey = true; e.preventDefault(); }
    if (e.code === 'KeyR') state.clicks.push({ x: -1, y: -1 }); // R restarts like a click
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') state.right = false;
  });

  // Held keys must not stay stuck when the window loses focus (alt-tab,
  // click outside): clear the held keys and the queued actions.
  function clearHeld() {
    state.left = false;
    state.right = false;
    state.dashKey = false;
    state.clicks.length = 0;
  }
  window.addEventListener('blur', clearHeld);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearHeld(); });

  return state;
}
