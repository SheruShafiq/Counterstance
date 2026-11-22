// NOT WORKING (Mystral 0.1.6, 2026-11-21): with the two shims below three.js gets further, then Mystral aborts natively: it keeps
// one current command encoder and canvas texture, and three.js records shadow maps and its output pass with a second encoder
// while the first is open (valid WebGPU). Kept to re-check when Mystral moves on.
//
// The Mystral Native host (0.1.6): SDL3 + V8 with Dawn or wgpu-native, browser-like globals (a global canvas, window events,
// the Gamepad API, requestAnimationFrame). Results go to the proof's local server (hosts/serve.mjs), since it has no file API.
//   mystral run hosts/mystral/main.js --width 1920 --height 1080   (the launcher passes the run options in the query of HOST_ARGS)
import * as THREE from '../../node_modules/three/build/three.webgpu.js';
import { run } from '../../scene.js';
import { createInput, fromStandardGamepad } from '../../lib/input.js';

if (typeof self === 'undefined') globalThis.self = globalThis;
const cv = typeof canvas !== 'undefined' ? canvas : document.getElementById('canvas');
const opts = Object.fromEntries((globalThis.process?.argv || []).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const backendName = (globalThis.MYSTRAL_BACKEND || opts.backend || 'dawn').toUpperCase();
const input = createInput();
const on = (t, f) => (typeof window !== 'undefined' ? window : globalThis).addEventListener?.(t, f);
let drag = false;
on('keydown', (e) => { if (!e.repeat) input.keyDown(e.code); });
on('keyup', (e) => input.keyUp(e.code));
on('mousedown', (e) => { input.mouseButton(e.button || 0, true); drag = true; });
on('mouseup', (e) => { input.mouseButton(e.button || 0, false); drag = false; });
// no pointer lock here that we know of: the camera turns while a button is held
on('mousemove', (e) => input.mouseMove(drag ? e.movementX || 0 : 0, drag ? e.movementY || 0 : 0, e.clientX, e.clientY));
on('wheel', (e) => input.wheel(e.deltaY || 0));
input.poll = () => {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = [...(pads || [])].find((p) => p && p.connected !== false);
  if (gp) input.padState(fromStandardGamepad(gp)); else if (input.pad.connected) input.padGone();
};

// Two gaps against the WebGPU spec that three.js r187 runs into, shimmed here and counted against the host:
// no GPURenderBundleEncoder class to test passes against, and writeBuffer reading a typed array's offset and size as bytes
if (typeof GPURenderBundleEncoder === 'undefined') globalThis.GPURenderBundleEncoder = class GPURenderBundleEncoder {};
// (Mystral's window surface belongs to the device it made at start-up, so three.js asks for the device the normal way and the
// fix goes on through requestDevice)
let adapterInfo = {};
const patchQueue = (queue) => {
  const writeBuffer = queue.writeBuffer.bind(queue);
  queue.writeBuffer = (buffer, offset, data, dataOffset = 0, size) => {
    if (!ArrayBuffer.isView(data) || data.BYTES_PER_ELEMENT === 1) return writeBuffer(buffer, offset, data, dataOffset, size);
    // a byte view of exactly the range: elements and bytes are then the same thing, whichever way Mystral counts
    const bpe = data.BYTES_PER_ELEMENT;
    const bytes = new Uint8Array(data.buffer, data.byteOffset + dataOffset * bpe, size !== undefined ? size * bpe : data.byteLength - dataOffset * bpe);
    return writeBuffer(buffer, offset, bytes);
  };
};
const requestAdapter = navigator.gpu.requestAdapter.bind(navigator.gpu);
navigator.gpu.requestAdapter = async (o) => {
  const a = await requestAdapter(o); adapterInfo = a.info || {};
  const requestDevice = a.requestDevice.bind(a);
  a.requestDevice = async (d) => { const dev = await requestDevice(d); patchQueue(dev.queue); return dev; };
  return a;
};

const port = opts.port || 8790;
await run({
  name: `MYSTRAL 0.1.6 (${backendName})`,
  THREE, canvas: cv, get adapterInfo() { return adapterInfo; },
  // Mystral keeps one current command encoder, and three.js records a shadow map with a second one while the first is open
  noShadows: !('shadows' in opts),
  width: cv.width, height: cv.height, pixelRatio: 1,
  input, now: () => performance.now(),
  info: { js: 'V8 (MYSTRAL)', binding: `MYSTRAL ${backendName} SDL3`, present: 'MYSTRAL DEFAULT' },
  mode: opts.run || 'measure', seconds: +(opts.seconds || 30), warmup: +(opts.warmup || 3), refreshHz: +(opts.hz || 120), autoQuit: 'autoquit' in opts,
  onResize: (fn) => on('resize', () => fn(cv.width, cv.height)),
  save: (r) => fetch(`http://127.0.0.1:${port}/save?name=mystral-${backendName.toLowerCase()}`, { method: 'POST', body: JSON.stringify(r) }),
  quit: () => (globalThis.process?.exit ? process.exit(0) : globalThis.close?.()),
});
