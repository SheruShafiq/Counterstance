// NOT WORKING (Deno 2.9.8, 2026-11-21): the raw window's surface never becomes presentable on this PC ("Surface is not configured
// for presentation"), and Deno's own minimal example from its docs fails the same way. hosts/deno/sdl.ts is the working Deno host.
// Kept to re-check when Deno moves on.
//
// The Deno host: Deno 2.9's desktop mode with its raw backend, a native window with WebGPU on wgpu and no web engine.
// Build: deno desktop --allow-all main.ts   Run: dist\proof1-deno.exe [--run=measure|play] [--seconds=30] [--hz=120] [--autoquit] [--results=DIR]
// The raw window gives keyboard and mouse events but no gamepad and no pointer lock: the pad is read through Windows' XInput by FFI.
import * as THREE from "three/webgpu";
import { run } from "../../scene.js";
import { createInput } from "../../lib/input.js";

const arg = (k: string, d?: string | boolean) => {
  const a = Deno.args.find((x) => x.startsWith(`--${k}=`));
  return a ? a.slice(k.length + 3) : (Deno.args.includes(`--${k}`) ? true : d);
};

const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
if (!adapter) throw new Error("no WebGPU adapter");
const device = await adapter.requestDevice({ requiredFeatures: [...adapter.features] as GPUFeatureName[] });

const W = 1920, H = 1080;
const win = new Deno.BrowserWindow({ title: "Proof 1 · Deno raw (wgpu)", width: W, height: H, resizable: true });
const surface = win.getNativeWindow();
const real = surface.getContext("webgpu");
let acquired = false;
device.addEventListener("uncapturederror", (e: any) => console.error("GPU error:", e.error?.message));
const context = {
  // three.js also asks for COPY_SRC usage and a tone-mapping mode; Deno's surface takes the plain configuration
  configure: (c: GPUCanvasConfiguration) => {
    console.log(`configure ${c.format} ${surface.width}x${surface.height}`);
    real.configure({ device: c.device, format: c.format, alphaMode: "opaque", usage: GPUTextureUsage.RENDER_ATTACHMENT });
    // Deno applies the configuration when the surface is sized, so size it again after configuring (its docs do it in that order)
    const [w, h] = win.getSize(); surface.width = w; surface.height = h;
  },
  unconfigure: () => real.unconfigure(),
  getCurrentTexture: () => { acquired = true; return real.getCurrentTexture(); },
};
const size = () => { const [w, h] = win.getSize(); return { w, h }; };
let { w: sw, h: sh } = size();
surface.width = sw; surface.height = sh;
const canvas = {
  get width() { return surface.width; }, set width(v: number) { surface.width = v; },
  get height() { return surface.height; }, set height(v: number) { surface.height = v; },
  style: {}, getContext: () => context, addEventListener() {}, removeEventListener() {},
};

// three.js runs its per-frame work from requestAnimationFrame; here a frame is one turn of this loop, presented right after.
// A MessageChannel turn is not clamped like a nested setTimeout(0) and still lets window events through between frames.
const queue = new Map<number, (t: number) => void>(); let seq = 0;
(globalThis as any).requestAnimationFrame = (cb: (t: number) => void) => { queue.set(++seq, cb); return seq; };
(globalThis as any).cancelAnimationFrame = (id: number) => { queue.delete(id); };
const mc = new MessageChannel();
mc.port1.onmessage = () => {
  if (win.isClosed()) return;
  const now = performance.now();
  const cbs = [...queue.values()]; queue.clear();
  for (const cb of cbs) cb(now);
  if (acquired) { surface.present(); acquired = false; }
  mc.port2.postMessage(0);
};
mc.port2.postMessage(0);

const input = createInput();
let drag = false, lx = 0, ly = 0;
win.addEventListener("keydown", (e: any) => { if (!e.repeat) input.keyDown(e.code); });
win.addEventListener("keyup", (e: any) => input.keyUp(e.code));
win.addEventListener("mousedown", (e: any) => { input.mouseButton(e.button ?? 0, true); drag = true; lx = e.clientX; ly = e.clientY; });
win.addEventListener("mouseup", (e: any) => { input.mouseButton(e.button ?? 0, false); drag = false; });
// no pointer lock on this window: the camera turns while a button is held, from the cursor's own movement
win.addEventListener("mousemove", (e: any) => {
  const dx = e.movementX ?? (e.clientX - lx), dy = e.movementY ?? (e.clientY - ly);
  lx = e.clientX; ly = e.clientY;
  input.mouseMove(drag ? dx : 0, drag ? dy : 0, e.clientX, e.clientY);
});
win.addEventListener("wheel", (e: any) => input.wheel(e.deltaY ?? 0));
win.addEventListener("blur", () => input.keys.clear());
const resizers: ((w: number, h: number) => void)[] = [];
win.addEventListener("resize", () => { ({ w: sw, h: sh } = size()); surface.width = sw; surface.height = sh; resizers.forEach((fn) => fn(sw, sh)); });
win.addEventListener("close", () => Deno.exit(0));

// XInput (Windows' own pad API) through FFI: the first connected pad, read once a frame
let xinput: any = null;
try {
  xinput = Deno.dlopen("xinput1_4.dll", { XInputGetState: { parameters: ["u32", "buffer"], result: "u32" } });
} catch (_) { /* no XInput: no pad */ }
const xs = new Uint8Array(16), xv = new DataView(xs.buffer);
input.poll = () => {
  if (!xinput) return;
  for (let i = 0; i < 4; i++) {
    if (xinput.symbols.XInputGetState(i, xs) !== 0) continue;
    const b = xv.getUint16(4, true), lt = xs[6] / 255, rt = xs[7] / 255;
    const ax = (o: number) => { const v = xv.getInt16(o, true) / 32767; return Math.abs(v) < 0.24 ? 0 : Math.max(-1, v); };
    // XInput's buttons to the standard layout's order (A B X Y LB RB, -, -, Back Start LS RS Up Down Left Right)
    const bit = (m: number, i2: number) => (b & m ? 1 << i2 : 0);
    const bits = bit(0x1000, 0) | bit(0x2000, 1) | bit(0x4000, 2) | bit(0x8000, 3) | bit(0x100, 4) | bit(0x200, 5) | bit(0x20, 8) | bit(0x10, 9) | bit(0x40, 10) | bit(0x80, 11) | bit(1, 12) | bit(2, 13) | bit(4, 14) | bit(8, 15);
    input.padState({ id: "XINPUT " + i, lx: ax(8), ly: -ax(10), rx: ax(12), ry: -ax(14), lt, rt, buttons: bits });
    return;
  }
  if (input.pad.connected) input.padGone();
};

const ai: any = (adapter as any).info || {};
const results = (arg("results") as string) || "results";
await run({
  name: `DENO ${Deno.version.deno} RAW (WGPU)`,
  THREE, canvas, context, device, adapterInfo: ai,
  width: sw, height: sh, pixelRatio: 1,
  input, now: () => performance.now(),
  info: { js: `V8 ${Deno.version.v8}`, binding: "DENO_WEBGPU (WGPU 29) RAW WINDOW", present: "DENO DEFAULT" },
  mode: (arg("run", "measure") as string), seconds: +(arg("seconds", "30") as string), warmup: +(arg("warmup", "3") as string),
  refreshHz: +(arg("hz", "120") as string), autoQuit: !!arg("autoquit"),
  onResize: (fn: (w: number, h: number) => void) => resizers.push(fn),
  save: (r: unknown) => {
    Deno.mkdirSync(results, { recursive: true });
    const f = `${results}/deno-raw-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    Deno.writeTextFileSync(f, JSON.stringify(r));
    console.log("saved " + f);
  },
  quit: () => Deno.exit(0),
});
