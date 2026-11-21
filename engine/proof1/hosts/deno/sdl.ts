// The Deno host on wgpu, with its own window: SDL3 through Deno's FFI for the window, keyboard, mouse and relative mouse,
// Deno.UnsafeWindowSurface for WebGPU on that window, XInput for the pad. Same Deno, same wgpu as `deno desktop`, without its
// raw backend (whose surface never becomes presentable on this PC, its own minimal example included).
//   deno run --allow-all hosts/deno/sdl.ts [--run=measure|play] [--seconds=30] [--hz=120] [--autoquit]   (from engine/proof1/hosts/deno)
import * as THREE from "three/webgpu";
import { run } from "../../scene.js";
import { createInput } from "../../lib/input.js";
import { codeFromHid } from "../../lib/keys.js";
import { xinputReader } from "./xinput.ts";

const arg = (k: string, d?: string | boolean) => {
  const a = Deno.args.find((x) => x.startsWith(`--${k}=`));
  return a ? a.slice(k.length + 3) : (Deno.args.includes(`--${k}`) ? true : d);
};
const cstr = (s: string) => new TextEncoder().encode(s + "\0");
const presentMode = arg("present", "") as string; // Deno takes a present mode in configure (not in the spec); unset = its default

const sdlPath = new URL("../../node_modules/@kmamal/sdl/dist/SDL3.dll", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const S = Deno.dlopen(sdlPath, {
  SDL_Init: { parameters: ["u32"], result: "bool" },
  SDL_CreateWindow: { parameters: ["buffer", "i32", "i32", "u64"], result: "pointer" },
  SDL_GetWindowProperties: { parameters: ["pointer"], result: "u32" },
  SDL_GetPointerProperty: { parameters: ["u32", "buffer", "pointer"], result: "pointer" },
  SDL_GetWindowSizeInPixels: { parameters: ["pointer", "buffer", "buffer"], result: "bool" },
  SDL_GetPrimaryDisplay: { parameters: [], result: "u32" },
  SDL_GetDisplayContentScale: { parameters: ["u32"], result: "f32" },
  SDL_PollEvent: { parameters: ["buffer"], result: "bool" },
  SDL_SetWindowRelativeMouseMode: { parameters: ["pointer", "bool"], result: "bool" },
  SDL_GetError: { parameters: [], result: "pointer" },
  SDL_SetHint: { parameters: ["buffer", "buffer"], result: "bool" },
  SDL_SetWindowSize: { parameters: ["pointer", "i32", "i32"], result: "bool" },
});
// deno.exe does not declare itself DPI-aware, so Windows would hand it a stretched quarter-size window on a 200% display
S.symbols.SDL_SetHint(cstr("SDL_WINDOWS_DPI_AWARENESS"), cstr("permonitorv2"));
if (!S.symbols.SDL_Init(0x20)) throw new Error("SDL_Init failed"); // SDL_INIT_VIDEO
const scale = S.symbols.SDL_GetDisplayContentScale(S.symbols.SDL_GetPrimaryDisplay()) || 1;
const HIGH_DPI = 0x2000n, RESIZABLE = 0x20n;
const rw = Math.round(1920 / scale), rh = Math.round(1080 / scale);
const win = S.symbols.SDL_CreateWindow(cstr("Proof 1 · Deno + wgpu (SDL3 window)"), rw, rh, HIGH_DPI | RESIZABLE);
if (!win) throw new Error("SDL_CreateWindow failed");
const props = S.symbols.SDL_GetWindowProperties(win);
const hwnd = S.symbols.SDL_GetPointerProperty(props, cstr("SDL.window.win32.hwnd"), null);
const hinst = S.symbols.SDL_GetPointerProperty(props, cstr("SDL.window.win32.instance"), null);
const pw = new Int32Array(1), ph = new Int32Array(1);
const pixels = () => { S.symbols.SDL_GetWindowSizeInPixels(win, new Uint8Array(pw.buffer), new Uint8Array(ph.buffer)); return [pw[0], ph[0]]; };
let [width, height] = pixels();
if (width !== 1920 || height !== 1080) { // whatever the scale, the drawable is 1920x1080 pixels on every host
  const density = width / rw; // pixels per point as the window actually came out
  S.symbols.SDL_SetWindowSize(win, Math.round(1920 / density), Math.round(1080 / density));
  [width, height] = pixels();
}
console.log(`window ${width}x${height} pixels, scale ${scale}`);

const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
if (!adapter) throw new Error("no WebGPU adapter");
const device = await adapter.requestDevice({ requiredFeatures: [...adapter.features] as GPUFeatureName[] });
device.addEventListener("uncapturederror", (e: any) => console.error("GPU error:", e.error?.message));
const surface = new Deno.UnsafeWindowSurface({ system: "win32", windowHandle: hwnd, displayHandle: hinst, width, height });
const real: any = surface.getContext("webgpu");
let acquired = false, configured = false;
const context = {
  configure: (c: any) => (configured = true) && real.configure({ device: c.device, format: c.format, alphaMode: "opaque", usage: GPUTextureUsage.RENDER_ATTACHMENT, ...(presentMode ? { presentMode } : {}) }),
  unconfigure: () => real.unconfigure(),
  getCurrentTexture: () => { acquired = true; return real.getCurrentTexture(); },
};
const canvas = {
  get width() { return surface.width; }, set width(v: number) { surface.width = v; },
  get height() { return surface.height; }, set height(v: number) { surface.height = v; },
  style: {}, getContext: () => context, addEventListener() {}, removeEventListener() {},
};

const input = createInput();
const ev = new Uint8Array(128), dv = new DataView(ev.buffer);
const resizers: ((w: number, h: number) => void)[] = [];
let relative = false;
function pump() {
  while (S.symbols.SDL_PollEvent(ev)) {
    const type = dv.getUint32(0, true);
    switch (type) {
      case 0x100: case 0x210: Deno.exit(0); break; // quit, window close requested
      case 0x207: { [width, height] = pixels(); surface.width = width; surface.height = height; resizers.forEach((fn) => fn(width, height)); break; }
      case 0x20f: input.keys.clear(); break; // focus lost
      case 0x300: case 0x301: {
        const sc = dv.getUint32(24, true), down = type === 0x300, repeat = ev[37] !== 0;
        if (down && !repeat) input.keyDown(codeFromHid(sc)); else if (!down) input.keyUp(codeFromHid(sc));
        if (down && sc === 41 && relative) { relative = false; S.symbols.SDL_SetWindowRelativeMouseMode(win, false); input.mouse.locked = false; }
        break;
      }
      case 0x400: input.mouseMove(relative ? dv.getFloat32(36, true) : 0, relative ? dv.getFloat32(40, true) : 0, dv.getFloat32(28, true), dv.getFloat32(32, true)); break;
      case 0x401: case 0x402: {
        const b = ev[24], down = type === 0x401;
        input.mouseButton(b === 1 ? 0 : b === 2 ? 1 : b === 3 ? 2 : b, down);
        if (down && !relative) { relative = S.symbols.SDL_SetWindowRelativeMouseMode(win, true); input.mouse.locked = relative; }
        break;
      }
      case 0x403: input.wheel(-dv.getFloat32(28, true)); break;
    }
  }
}
const pad = xinputReader(input);
input.poll = pad;

const queue = new Map<number, (t: number) => void>(); let seq = 0;
(globalThis as any).requestAnimationFrame = (cb: (t: number) => void) => { queue.set(++seq, cb); return seq; };
(globalThis as any).cancelAnimationFrame = (id: number) => { queue.delete(id); };
const mc = new MessageChannel();
let lastWaitMs = 0;
mc.port1.onmessage = () => {
  pump();
  // take the next image first, so the frame's own time is only JavaScript and the wait for the display is counted apart
  const w0 = performance.now(); if (configured) context.getCurrentTexture(); lastWaitMs = performance.now() - w0;
  const now = performance.now();
  const cbs = [...queue.values()]; queue.clear();
  for (const cb of cbs) cb(now);
  if (acquired) { surface.present(); acquired = false; }
  mc.port2.postMessage(0);
};
mc.port2.postMessage(0);

const results = (arg("results") as string) || new URL("../../results", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
await run({
  name: `DENO ${Deno.version.deno} + WGPU (SDL3 WINDOW)`,
  THREE, canvas, context, device, adapterInfo: (adapter as any).info || {},
  width, height, pixelRatio: 1,
  input, now: () => performance.now(), get lastWaitMs() { return lastWaitMs; },
  info: { js: `V8 ${Deno.version.v8}`, binding: "DENO_WEBGPU (WGPU 29) UNSAFEWINDOWSURFACE", present: presentMode ? presentMode.toUpperCase() : "WGPU DEFAULT" },
  mode: arg("run", "measure") as string, seconds: +(arg("seconds", "30") as string), warmup: +(arg("warmup", "3") as string),
  refreshHz: +(arg("hz", "120") as string), autoQuit: !!arg("autoquit"),
  onResize: (fn: (w: number, h: number) => void) => resizers.push(fn),
  save: (r: unknown) => {
    Deno.mkdirSync(results, { recursive: true });
    const f = `${results}/deno-wgpu-${presentMode || "default"}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    Deno.writeTextFileSync(f, JSON.stringify(r));
    console.log("saved " + f);
  },
  quit: () => Deno.exit(0),
});
