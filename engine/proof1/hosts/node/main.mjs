// The Node host: plain Node.js, three.js drawing through Dawn (Chromium's own WebGPU library, @kmamal/gpu) into an SDL3 window
// (@kmamal/sdl). No browser at all. It is also the GPU half of the Electron+Dawn shape (hosts/electron/dawn.html).
//   node hosts/node/main.mjs [--run=measure|play] [--seconds=30] [--hz=120] [--backend=d3d12|vulkan] [--present=fifo|mailbox|immediate] [--autoquit]
import sdl from '@kmamal/sdl';
import gpu from '@kmamal/gpu';
import * as THREE from 'three/webgpu';
import { run } from '../../scene.js';
import { createInput } from '../../lib/input.js';
import { codeFromHid } from '../../lib/keys.js';
import { saveResult } from '../serve.mjs';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (process.argv.includes(`--${k}`) ? true : d); };
const backend = arg('backend', 'd3d12'), presentMode = arg('present', 'fifo');

export async function createDawnWindow({ title, pixelWidth = 1920, pixelHeight = 1080, x, y, borderless = false }) {
  const display = sdl.video.displays[0];
  const scale = display.scale || 1;
  const window = sdl.video.createWindow({ title, width: Math.round(pixelWidth / scale), height: Math.round(pixelHeight / scale), webgpu: true, borderless, ...(x !== undefined ? { x, y } : {}) });
  if (window.pixelWidth !== pixelWidth || window.pixelHeight !== pixelHeight) window.setSizeInPixels(pixelWidth, pixelHeight);

  const { create, renderGPUDeviceToWindow, ...globals } = gpu;
  Object.assign(globalThis, globals); // GPUTextureUsage, GPUBufferUsage, GPUShaderStage, GPUMapMode ...
  const instance = create([`backend=${backend}`]);
  if (!globalThis.navigator) globalThis.navigator = {};
  Object.defineProperty(globalThis.navigator, 'gpu', { value: instance, configurable: true });
  const adapter = await instance.requestAdapter({ powerPreference: 'high-performance' });
  const device = await adapter.requestDevice({ requiredFeatures: [...adapter.features] });
  device.addEventListener?.('uncapturederror', (e) => console.error('GPU error:', e.error?.message));
  const format = instance.getPreferredCanvasFormat ? instance.getPreferredCanvasFormat() : 'bgra8unorm';
  const surface = renderGPUDeviceToWindow({ device, window, presentMode, format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });

  // three.js asks a canvas for a 'webgpu' context: this one hands it the window's surface, one texture per frame
  let current = null;
  const context = {
    configure() {}, unconfigure() {},
    getCurrentTexture() { return current || (current = surface.getCurrentTexture()); },
  };
  const canvas = { width: window.pixelWidth, height: window.pixelHeight, style: {}, getContext: () => context, addEventListener() {}, removeEventListener() {} };
  const present = () => { if (current) { surface.swap(); current = null; } };

  // three.js runs its per-frame work from requestAnimationFrame; here a frame is one turn of this loop, and the swap chain's
  // wait for a free image (vsync in fifo) is what paces it
  const queue = new Map(); let seq = 0;
  globalThis.self = globalThis;
  globalThis.requestAnimationFrame = (cb) => { queue.set(++seq, cb); return seq; };
  globalThis.cancelAnimationFrame = (id) => { queue.delete(id); };
  let running = true;
  const stats = { lastWaitMs: 0 };
  const tick = () => {
    if (!running || window.destroyed) return;
    // take the next image first, so the frame's own time is only JavaScript and the wait for the display is counted apart
    const w0 = performance.now(); context.getCurrentTexture(); stats.lastWaitMs = performance.now() - w0;
    const now = performance.now();
    const cbs = [...queue.values()]; queue.clear();
    for (const cb of cbs) cb(now);
    present();
    setImmediate(tick);
  };
  setImmediate(tick);

  const resizers = [];
  window.on('resize', () => { surface.resize(); canvas.width = window.pixelWidth; canvas.height = window.pixelHeight; resizers.forEach((fn) => fn(window.pixelWidth, window.pixelHeight)); });

  const ai = adapter.info || {};
  return { window, device, adapter, adapterInfo: ai, canvas, context, format, scale, resizers, stats, stop: () => { running = false; } };
}

export function sdlInput(window, input) {
  window.on('keyDown', (e) => { if (!e.repeat) input.keyDown(codeFromHid(e.scancode)); if (e.scancode === 41) window.setRelativeMouseMode(false); });
  window.on('keyUp', (e) => input.keyUp(codeFromHid(e.scancode)));
  window.on('mouseMove', (e) => input.mouseMove(window.relativeMouseMode ? e.dx : 0, window.relativeMouseMode ? e.dy : 0, e.x, e.y));
  const btn = (b) => (b === sdl.mouse.BUTTON.LEFT ? 0 : b === sdl.mouse.BUTTON.MIDDLE ? 1 : b === sdl.mouse.BUTTON.RIGHT ? 2 : b);
  window.on('mouseButtonDown', (e) => { input.mouseButton(btn(e.button), true); if (!window.relativeMouseMode) window.setRelativeMouseMode(true); input.mouse.locked = window.relativeMouseMode; });
  window.on('mouseButtonUp', (e) => input.mouseButton(btn(e.button), false));
  window.on('mouseWheel', (e) => input.wheel(e.flipped ? -e.dy : e.dy));
  window.on('blur', () => input.keys.clear());
  let pad = null;
  const open = () => { const d = sdl.gamepad.devices[0]; if (d && !pad) { try { pad = sdl.gamepad.openDevice(d); pad.name = d.name; } catch (err) { console.error(err); } } };
  sdl.gamepad.on('deviceAdd', open);
  sdl.gamepad.on('deviceRemove', () => { pad = null; input.padGone(); open(); });
  open();
  const order = ['south', 'east', 'west', 'north', 'leftShoulder', 'rightShoulder', null, null, 'back', 'start', 'leftStick', 'rightStick', 'dpadUp', 'dpadDown', 'dpadLeft', 'dpadRight', 'guide'];
  const dz = (v) => (Math.abs(v) < 0.12 ? 0 : v);
  input.poll = () => {
    if (!pad || pad.closed) return;
    const a = pad.axes, b = pad.buttons; let bits = 0;
    order.forEach((n, i) => { if (n && b[n]) bits |= 1 << i; });
    input.padState({ id: pad.name || 'gamepad', lx: dz(a.leftStickX), ly: dz(a.leftStickY), rx: dz(a.rightStickX), ry: dz(a.rightStickY), lt: a.leftTrigger, rt: a.rightTrigger, buttons: bits });
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const w = await createDawnWindow({ title: `Proof 1 · Node + Dawn (${backend})` });
  const input = createInput();
  sdlInput(w.window, input);
  w.window.on('close', () => process.exit(0));
  await run({
    name: `NODE ${process.versions.node} + DAWN ${backend.toUpperCase()}`,
    THREE, canvas: w.canvas, context: w.context, device: w.device, adapterInfo: w.adapterInfo,
    width: w.canvas.width, height: w.canvas.height, pixelRatio: 1,
    input, now: () => performance.now(), get lastWaitMs() { return w.stats.lastWaitMs; },
    info: { js: `V8 ${process.versions.v8}`, binding: `DAWN.NODE (@KMAMAL/GPU) ${backend.toUpperCase()} SDL3`, present: presentMode.toUpperCase() },
    mode: arg('run', 'measure'), seconds: +arg('seconds', 30), warmup: +arg('warmup', 3), refreshHz: +arg('hz', 120), autoQuit: !!arg('autoquit'),
    onResize: (fn) => w.resizers.push(fn),
    save: async (r) => { console.log('saved ' + saveResult(`node-dawn-${backend}-${presentMode}`, r)); },
    quit: () => { w.stop(); w.window.destroy(); process.exit(0); },
  });
}
