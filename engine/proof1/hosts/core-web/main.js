// Proof 1 on our engine core inside a browser: the same Rust renderer as cs-core.exe, compiled to WebAssembly and drawing through
// the browser's WebGPU. Built from the same three.js objects and fed by the same bridge as the native core: the object below has
// the native `core`'s shape, so the bridge cannot tell the two apart. Build the core first: bash engine/core/build-web.sh
import * as THREE from 'three/webgpu';
import { run } from '../../scene.js';
import { domInput } from '../../lib/dom-input.js';
import { CoreRenderer } from '/core/js/three-bridge.js';
import init, { Core } from '/core/pkg/cscore.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const size = () => [Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio)];
[canvas.width, canvas.height] = size();
await init();
const wasm = await Core.create(canvas);

let frameCb = null, stats = { waitMs: 0, jsMs: 0, nativeMs: 0 };
const empty = new Float32Array(0);
const core = {
  createMesh: (p, n, uv, idx) => wasm.create_mesh(p, n || empty, uv || empty, idx ? (idx instanceof Uint32Array ? idx : Uint32Array.from(idx)) : new Uint32Array(0)),
  createMaterial: (p) => wasm.create_material(p),
  updateMaterial: (id, p) => wasm.update_material(id, p),
  createTexture: (w, h, data, srgb) => wasm.create_texture(w, h, data, !!srgb),
  updateTexture: (id, data) => wasm.update_texture(id, data),
  submit: (block, n) => wasm.submit(block, n),
  submitLights: (block, n) => wasm.submit_lights(block, n),
  setFrameCallback: (fn) => { frameCb = fn; },
  now: () => performance.now(),
  stats: () => stats,
};

// one frame: the game's update (which ends by handing its frame block to the core), then the core draws
function tick() {
  requestAnimationFrame(tick);
  const t0 = performance.now();
  frameCb?.(t0);
  const t1 = performance.now();
  wasm.render();
  stats = { waitMs: 0, jsMs: t1 - t0, nativeMs: performance.now() - t1 };
}
requestAnimationFrame(tick);

const input = domInput(canvas);
const resizers = [];
addEventListener('resize', () => {
  [canvas.width, canvas.height] = size();
  wasm.resize(canvas.width, canvas.height);
  resizers.forEach((fn) => fn(canvas.width, canvas.height));
});

const ua = navigator.userAgentData?.brands?.find((b) => /Chrom/.test(b.brand));
const electron = /Electron\/([\d.]+)/.exec(navigator.userAgent);
await run({
  name: q.get('name') || `OUR CORE AS WASM IN ${electron ? 'ELECTRON ' + electron[1] : 'CHROMIUM'}`,
  THREE, createRenderer: () => new CoreRenderer(THREE, core),
  width: canvas.width, height: canvas.height, pixelRatio: 1,
  input, now: () => performance.now(),
  get lastNativeMs() { return stats.nativeMs; },
  adapterInfo: { description: wasm.adapter() || 'browser webgpu adapter' },
  info: { js: 'V8 ' + (ua ? 'CHROMIUM ' + ua.version : ''), binding: 'CS-CORE AS WASM + BROWSER WEBGPU', present: 'CHROMIUM COMPOSITOR' },
  mode: q.get('mode') || 'measure', seconds: +(q.get('seconds') || 30), warmup: +(q.get('warmup') || 3),
  refreshHz: +(q.get('hz') || 0), autoQuit: q.has('autoquit'),
  onResize: (fn) => resizers.push(fn),
  save: (result) => fetch('/save?name=' + encodeURIComponent(q.get('tag') || 'core-web'), { method: 'POST', body: JSON.stringify(result) }),
  quit: () => window.close(),
});
