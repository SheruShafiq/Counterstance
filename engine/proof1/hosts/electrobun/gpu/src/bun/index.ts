// The Electrobun host (2.0.7): Bun (JavaScriptCore) with Electrobun's TypeScript WebGPU layer over Dawn through bun:ffi, drawing
// into a GpuWindow. GpuWindow has no keyboard or mouse events: Electrobun's way is a webview over the window that sends input
// to Bun by RPC (two JavaScript worlds), which proof 1 does not build. So this host measures drawing and pacing only.
// Run: hutch electrobun dev   (options through PROOF_ARGS, e.g. PROOF_ARGS="--seconds=30 --autoquit")
import { GpuWindow, webgpu } from "electrobun/main";
import * as THREE from "../../../../../node_modules/three/build/three.webgpu.js";
import { run } from "../../../../../scene.js";
import { createInput } from "../../../../../lib/input.js";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

const argv = (process.env.PROOF_ARGS || "").split(/\s+/);
const arg = (k: string, d?: string | boolean) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (argv.includes(`--${k}`) ? true : d); };

webgpu.install();
const g = globalThis as any;
// the WebGPU constants three.js reads from the global scope, which this layer does not define
g.GPUBufferUsage ??= { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 };
g.GPUTextureUsage ??= { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16 };
g.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 };
g.GPUMapMode ??= { READ: 1, WRITE: 2 };
g.GPUColorWrite ??= { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 };
g.GPURenderBundleEncoder ??= class GPURenderBundleEncoder {};
g.self ??= globalThis;

const win = new GpuWindow({ title: "Proof 1 · Bun + Electrobun (Dawn)", frame: { width: 960, height: 540, x: 80, y: 80 } });
const canvas: any = webgpu.utils.createCanvasShim(win);
const ctx: any = canvas.getContext("webgpu");
console.log(`window ${JSON.stringify(win.getSize())} canvas ${canvas.width}x${canvas.height}`);

const queue = new Map<number, (t: number) => void>(); let seq = 0;
g.requestAnimationFrame = (cb: (t: number) => void) => { queue.set(++seq, cb); return seq; };
g.cancelAnimationFrame = (id: number) => { queue.delete(id); };
let lastWaitMs = 0;
const tick = () => {
  const w0 = performance.now(); try { ctx.getCurrentTexture(); } catch (_) {} lastWaitMs = performance.now() - w0;
  const now = performance.now();
  const cbs = [...queue.values()]; queue.clear();
  for (const cb of cbs) cb(now);
  try { ctx.present(); } catch (e) { /* nothing was drawn this turn */ }
  setImmediate(tick);
};
setImmediate(tick);

// three.js swallows a failed WebGPU start and falls back to WebGL2, so the device is made here where a failure shows
const adapter: any = await g.navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
console.log("adapter features", adapter && [...(adapter.features || [])].join(","), "info", JSON.stringify(adapter?.info || {}));
const device: any = await adapter.requestDevice({ requiredFeatures: [...(adapter.features || [])] });
// three.js waits on device.lost (a promise in the spec), and counts features: this layer has neither
if (!device.lost?.then) Object.defineProperty(device, "lost", { value: new Promise(() => {}), configurable: true });
if (!device.features) Object.defineProperty(device, "features", { value: new Set(), configurable: true });
if (!device.limits) Object.defineProperty(device, "limits", { value: adapter.limits || {}, configurable: true });
// and its writeBuffer writes the whole array, ignoring the data offset and size three.js passes for partial updates
const writeBuffer = device.queue.writeBuffer.bind(device.queue);
device.queue.writeBuffer = (buffer: any, offset: number, data: any, dataOffset = 0, size?: number) => {
  if (!ArrayBuffer.isView(data)) data = new Uint8Array(data);
  const bpe = (data as any).BYTES_PER_ELEMENT || 1;
  const bytes = new Uint8Array(data.buffer, data.byteOffset + dataOffset * bpe, size !== undefined ? size * bpe : data.byteLength - dataOffset * bpe);
  return writeBuffer(buffer, offset, bytes);
};
console.log("device ok", !!device, "features", device.features.size);

const results = process.env.PROOF_RESULTS || join(process.cwd(), "results"); // the dev build runs from build/, so the launcher says where
await run({
  name: `BUN ${Bun.version} + ELECTROBUN 2.0.7 (DAWN)`,
  THREE, canvas, device, adapterInfo: adapter?.info || {},
  // the window is sized in points; the drawable is 1920x1080 pixels like every other host's
  width: canvas.width, height: canvas.height, pixelRatio: 1920 / canvas.width,
  input: createInput(), now: () => performance.now(), get lastWaitMs() { return lastWaitMs; },
  info: { js: `JSC (BUN ${Bun.version})`, binding: "ELECTROBUN TS WEBGPU OVER BUN:FFI + DAWN", present: "FIFO" },
  mode: arg("run", "measure") as string, seconds: +(arg("seconds", "30") as string), warmup: +(arg("warmup", "3") as string),
  refreshHz: +(arg("hz", "120") as string), autoQuit: !!arg("autoquit"),
  save: (r: unknown) => { mkdirSync(results, { recursive: true }); const f = join(results, `electrobun-${new Date().toISOString().replace(/[:.]/g, "-")}.json`); writeFileSync(f, JSON.stringify(r)); console.log("saved " + f); },
  quit: () => process.exit(0),
});
