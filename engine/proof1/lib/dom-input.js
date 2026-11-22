// A page's input (keyboard, mouse with pointer lock on click, the Gamepad API) into lib/input.js's state. Every host that runs in
// a browser uses this one, so they read input the same way.
import { createInput, fromStandardGamepad } from './input.js';

export function domInput(target) {
  const input = createInput();
  addEventListener('keydown', (e) => { if (!e.repeat) input.keyDown(e.code); if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); });
  addEventListener('keyup', (e) => input.keyUp(e.code));
  addEventListener('mousemove', (e) => input.mouseMove(document.pointerLockElement ? e.movementX : 0, document.pointerLockElement ? e.movementY : 0, e.clientX, e.clientY));
  addEventListener('mousedown', (e) => {
    input.mouseButton(e.button, true);
    if (!document.pointerLockElement) target.requestPointerLock?.({ unadjustedMovement: true })?.catch?.(() => target.requestPointerLock());
  });
  addEventListener('mouseup', (e) => input.mouseButton(e.button, false));
  addEventListener('wheel', (e) => input.wheel(e.deltaY), { passive: true });
  addEventListener('blur', () => input.keys.clear());
  document.addEventListener('pointerlockchange', () => { input.mouse.locked = !!document.pointerLockElement; });
  input.poll = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = [...pads].find((p) => p && p.connected);
    if (gp) input.padState(fromStandardGamepad(gp)); else if (input.pad.connected) input.padGone();
  };
  return input;
}
