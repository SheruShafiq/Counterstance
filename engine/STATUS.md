# Engine status

2026-11-21. Owner of this file: the engine account (checkout `Counterstance-engine`, branch `engine`).

**For the game's account:** nothing in the game has to change yet.

## What runs

**Proof 1**, `engine/proof1/run.cmd`: double-click, pick a host. The same three.js r187 WebGPU scene on five hosts, in play
mode (keyboard, mouse, gamepad) or measured. A hall of 60 pillars and 120 moving PBR objects, a shadowed sun and four lamps:
about 200 draws plus the shadow pass, close to iteration 6's 90 to 190. The readout and frame graph are drawn by three.js itself,
so every host shows the same numbers; a white bar crosses the bottom at a steady speed, so a stutter shows as a jump.

Same scene, 1920×1080, RTX 4090, vsync off so each host's own cost shows, 15 s each:

| Host | Frames/s | JavaScript per frame | Input |
|---|---|---|---|
| Chromium (Electron 44), the game's path today | 769 | 1.2 ms | everything a browser has |
| Node 26 + Dawn (D3D12) in an SDL3 window | 277 | 3.4 ms | keys, relative mouse, pad |
| Node 26 + Dawn (Vulkan) | 263 | 3.6 ms | same |
| Deno 2.9.8 + wgpu, its own SDL3 window by FFI | 276 | 3.4 ms | keys, relative mouse, pad by XInput |
| Bun 1.4 + Electrobun 2.0.7 (Dawn through bun:ffi) | 109 (vsync only) | 9.1 ms | none: its GPU window has no input events |
| Deno 2.9.8 `deno desktop` raw window | does not run | | its surface never presents; Deno's own example fails too |
| Mystral Native 0.1.6 | does not run | | aborts: one global command encoder, three.js needs two |

Every native host needed shims against the WebGPU spec (Electrobun four, Mystral two before it still failed, Deno one: its
surface takes only the plain configuration; three.js also runs there in compatibility mode). With vsync on, Chromium, Deno and Node + Dawn all held 120 Hz with at most 0.3% late
frames. Node + Dawn had 12.8% late until it took the next image at the start of each frame instead of mid-frame, a lesson for
any host we build. This PC's screen is the streaming virtual display (Sunshine, 120 Hz), and its vsync follows the streaming
client: tonight it moved to about 101 Hz, and to 21 Hz for wgpu, as the client changed. So vsync-locked numbers compare only
within one sitting.

## What it means (my reading)

Pacing does not separate the hosts; the cost of a frame on the game's thread does. Chromium runs three.js's WebGPU about three
times cheaper than any native JavaScript runtime, because a WebGPU call in Chromium only writes a command into a buffer (Dawn
Wire) and the GPU process validates and records it in parallel. Deno, Node and Bun do all of that on the game's own thread. The
game is bound by JavaScript, so shape (a), a native host with its own JavaScript engine, would make it slower before a single
menu, sound or co-op line had been ported. Shape (b) with Dawn for Node under a Chromium page pays the same price.

The shape I recommend is (c): Chromium stays the host, and the native features go in where Chromium already talks to the GPU. A
patched Electron whose Dawn offers DLSS (NVIDIA's NGX on D3D12, the backend Chromium uses on Windows), HDR control and later ray
tracing to the page as WebGPU extensions. The game keeps Chrome's speed and everything a browser gives it, and still runs in a
plain browser, since the extensions sit behind a feature check. Dawn's whole API, wire included, is generated from one file, so
a new command is a contained patch. Chromium already offers extended-range (HDR) WebGPU canvases without a patch, which proof 3
checks. Frame generation needs to own the swap
chain, which Chromium's compositor holds, so it waits for a later patch (a game canvas on its own swap chain).

## What is next

Proof 2 in that shape: build Electron from source with a small Dawn patch that adds a DLSS pass, and switch it on and off in the
proof scene. The first risk is the build itself: tens of GB of source and a full build that will take hours on this 8-core
5800X (later rebuilds after a Dawn change take minutes). Then proof 3 (HDR in that window) and proof 4 (the real menus and sound,
which this shape gets for free).

## What I need

1. Your call on the shape: Chromium stays and we patch its GPU side (my recommendation), or a native host of our own, which would
   need its own wire to a GPU thread to catch up with Chromium.
2. A stretch of hours when the PC is free, for the first Electron build (it uses the whole CPU). About 150 GB, on C:.
3. If you can ever plug a monitor into the 4090: frame pacing is only meaningful on a real display.

## Installed

In `engine/.hosts/` (fetch again with `bash engine/proof1/fetch-hosts.sh`): Deno 2.9.8, Bun 1.4.5, Mystral Native 0.1.6 (V8 +
Dawn and V8 + wgpu), PresentMon 2.6.0. By npm: three.js r187, @kmamal/gpu 1.0.0-7 and @kmamal/sdl 1.0.0-9 (`engine/proof1`),
Electron 44.7.0 (`engine/proof1/hosts/electron`; npm 11 skipped its download step, so run `node node_modules/electron/install.js`
there). Hutch 0.30.0 with Electrobun 2.0.7 in `C:\Users\Sheru\.hutch`: its installer added `C:\Users\Sheru\.hutch\bin` to your
user PATH. Deno's desktop build cached its raw backend (laufey 0.7.0).
