// Proof 1 on our own engine core: the same scene, built from the same three.js objects, drawn by cs-core (Rust + wgpu) instead
// of three.js's WebGPU renderer. The game's JavaScript only hands over scene data; it makes no GPU calls.
//   cs-core.exe hosts/core/main.js [--backend=vulkan|dx12] [--present=fifo|mailbox|immediate] [--run=measure|play] [--seconds=30]
import * as THREE from '../../node_modules/three/build/three.webgpu.js';
import { run } from '../../scene.js';
import { createInput } from '../../lib/input.js';
import { CoreRenderer } from '../../../core/js/three-bridge.js';

const arg = (k, d) => { const a = core.args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (core.args.includes(`--${k}`) ? true : d); };
const info = core.getInfo();
const input = createInput();
const resizers = [];
let held = new Set(), w = info.width, h = info.height, frames = 0;
// U cycles DLSS's modes; G adds Ray Reconstruction to whichever is on (from DLAA if DLSS was off), so reflections turn glossy
const modes = ['off', 'dlaa', 'quality', 'balanced', 'performance', 'ultra'];
const startUp = String(arg('upscaler', 'off'));
let rr = startUp.startsWith('rr-');
let mode = Math.max(0, modes.indexOf(startUp.replace(/^rr-/, '')));
const setUpscaler = () => core.setUpscaler((rr && mode ? 'rr-' : '') + modes[mode]);
input.poll = () => {
  const s = core.pollInput();
  const now = new Set(s.keys);
  for (const k of now) if (!held.has(k)) {
    input.keyDown(k);
    if (k === 'KeyU') { mode = (mode + 1) % modes.length; setUpscaler(); }
    if (k === 'KeyG') { rr = !rr; if (rr && !mode) mode = 1; setUpscaler(); }
    if (k === 'KeyH') core.setHdr(!core.hdr().startsWith('HDR ON'));
    if (k === 'KeyR') core.setRayTracing(core.rayTracing().endsWith('OFF'));
    if (k === 'KeyL') core.setRayTracedLight(core.rayTracedLight().endsWith('OFF'));
  }
  for (const k of held) if (!now.has(k)) input.keyUp(k);
  held = now;
  if (s.dx || s.dy) input.mouseMove(s.dx, s.dy, s.x, s.y);
  input.mouse.buttons = s.buttons; input.mouse.locked = s.locked;
  if (s.wheel) input.wheel(s.wheel);
  if (s.pad) input.padState(s.pad); else if (input.pad.connected) input.padGone();
  if ((++frames & 15) === 0) { // the window's size, a few times a second
    const i = core.getInfo();
    if (i.width !== w || i.height !== h) { w = i.width; h = i.height; resizers.forEach((fn) => fn(w, h)); }
  }
};

await run({
  name: `OUR CORE (WGPU ${info.backend}) + V8`,
  THREE, createRenderer: () => new CoreRenderer(THREE, core),
  width: info.width, height: info.height, pixelRatio: 1,
  input, now: () => core.now(),
  get lastWaitMs() { return core.stats().waitMs; },
  get lastNativeMs() { return core.stats().nativeMs; },
  get lastGpuMs() { const s = core.stats(); return s.gpuKnown ? s.gpuMs : undefined; },
  statusLines: () => {
    const s = core.stats();
    const gpu = s.gpuKnown ? `GPU ${s.gpuMs.toFixed(2)} MS: SCENE ${(s.gpuShadowMs + s.gpuMainMs).toFixed(2)}  DLSS ${s.gpuUpscaleMs.toFixed(2)}  OUTPUT ${s.gpuPostMs.toFixed(2)}` : 'GPU TIME NOT KNOWN HERE';
    return [core.upscaler(), gpu, core.rayTracing(), core.rayTracedLight(), core.hdr(), 'U DLSS MODE  G RAY RECONSTRUCTION  R REFLECTIONS  L LIGHT  H HDR'];
  },
  stillAt: arg('still') !== undefined ? +arg('still') : undefined, // --still=SECONDS holds the scene at that moment
  adapterInfo: { description: info.adapter },
  info: { js: 'V8 IN CS-CORE', binding: `CS-CORE RUST + WGPU ${info.backend}, SCENE DATA ONLY`, present: info.present },
  mode: arg('run', 'measure'), seconds: +arg('seconds', 30), warmup: +arg('warmup', 3), refreshHz: +arg('hz', 120), autoQuit: !!arg('autoquit'),
  onResize: (fn) => resizers.push(fn),
  save: (r) => {
    const f = `results/core-${info.backend.toLowerCase()}-${info.present.toLowerCase()}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    core.writeFile(f, JSON.stringify(r));
    console.log('saved ' + f);
  },
  quit: () => core.quit(),
});
