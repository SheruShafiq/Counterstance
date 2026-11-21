// The browser host: Chromium's own WebGPU, DOM events, pointer lock and the Gamepad API. This is what the game has today, and
// the line every native host is measured against. It also runs in a plain Chrome tab (npm run serve, then open the page).
import * as THREE from 'three/webgpu';
import { run } from '../../scene.js';
import { createInput, fromStandardGamepad } from '../../lib/input.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const input = createInput();

addEventListener('keydown', (e) => { if (!e.repeat) input.keyDown(e.code); if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', (e) => input.keyUp(e.code));
addEventListener('mousemove', (e) => input.mouseMove(document.pointerLockElement ? e.movementX : 0, document.pointerLockElement ? e.movementY : 0, e.clientX, e.clientY));
addEventListener('mousedown', (e) => { input.mouseButton(e.button, true); if (!document.pointerLockElement) canvas.requestPointerLock?.({ unadjustedMovement: true })?.catch?.(() => canvas.requestPointerLock()); });
addEventListener('mouseup', (e) => input.mouseButton(e.button, false));
addEventListener('wheel', (e) => input.wheel(e.deltaY), { passive: true });
addEventListener('blur', () => input.keys.clear());
document.addEventListener('pointerlockchange', () => { input.mouse.locked = !!document.pointerLockElement; });
input.poll = () => {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = [...pads].find((p) => p && p.connected);
  if (gp) input.padState(fromStandardGamepad(gp)); else if (input.pad.connected) input.padGone();
};

const resizers = [];
addEventListener('resize', () => resizers.forEach((fn) => fn(innerWidth, innerHeight)));

const ua = navigator.userAgentData?.brands?.find((b) => /Chrom/.test(b.brand));
const electron = /Electron\/([\d.]+)/.exec(navigator.userAgent);
await run({
  name: q.get('name') || (electron ? 'CHROMIUM (ELECTRON ' + electron[1] + ')' : 'CHROMIUM TAB'),
  THREE, canvas,
  width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio,
  input, now: () => performance.now(),
  info: { js: 'V8 ' + (ua ? 'CHROMIUM ' + ua.version : navigator.userAgent.slice(0, 40)), binding: 'CHROMIUM DAWN (GPU PROCESS)', present: 'CHROMIUM COMPOSITOR' },
  mode: q.get('mode') || 'measure', seconds: +(q.get('seconds') || 30), warmup: +(q.get('warmup') || 3),
  refreshHz: +(q.get('hz') || 0), autoQuit: q.has('autoquit'),
  onResize: (fn) => resizers.push(fn),
  save: (result) => fetch('/save?name=' + encodeURIComponent(q.get('tag') || 'chromium'), { method: 'POST', body: JSON.stringify(result) }),
  quit: () => window.close(),
});
