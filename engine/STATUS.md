# Engine status

2026-11-21. Owner of this file: the engine account (checkout `Counterstance-engine`, branch `engine`).

**For the game's account:** nothing in the game has to change. The engine is heading for its own core (the owner's call,
2026-11-21): a native renderer of ours (Rust on wgpu, also to be compiled to WebAssembly for browsers) that the game's JavaScript
feeds with scene data, instead of a patched Chromium. The game keeps three.js until ours draws the club better; then scenes move
over one at a time. The first bridge reads three.js scene graphs, so scenes built from three.js objects carry over.

## What runs

**Proof 1**, `engine/proof1/run.cmd`: one three.js r187 WebGPU scene (a hall of pillars, 120 moving PBR objects, a shadowed sun,
four lamps; about 200 draws plus shadows, close to iteration 6) on five hosts, in play mode (keyboard, mouse, gamepad) or measured.
Uncapped, Chromium (Electron 44) made 769 frames/s at 1.2 ms of JavaScript per frame; Node + Dawn and Deno + wgpu about 275 at
3.4 ms; Bun + Electrobun 109 at 9.1 ms; Deno's desktop raw window and Mystral Native did not run it. A WebGPU call in Chromium only
queues a command for its GPU process; the other runtimes do the GPU work on the game's thread. So a JavaScript runtime with WebGPU
is not the shell to build.

**Proof 2 (in progress), the engine core**, `engine/core` (`cs-core.exe`): a winit window, wgpu (Vulkan or D3D12), V8 for the
game's JavaScript, and a renderer of ours. JavaScript sends meshes, materials and textures once and one block of numbers per frame
(`engine/core/js/three-bridge.js` reads a three.js scene graph into it); objects sharing a mesh draw in one instanced call. The
lighting is three.js's own math ported to WGSL (GGX, Smith, Schlick, light falloff, hemisphere light, AgX), so the proof scene
looks the same. Keyboard, mouse with real pointer lock, and gamepads (gilrs) work. Run it from `engine/proof1`:
`node measure.mjs core --play` (or `core-dx12`).

First numbers, same scene, same sitting: uncapped, the core made 1,580 frames/s with 0.19 ms of JavaScript per frame, against
Chromium's 652 at 1.39 ms. At 120 Hz the core's JavaScript takes 0.2 to 0.3 ms and its native drawing 0.3 ms. This PC's screen is
the streaming virtual display, whose vsync cannot be trusted (Vulkan ignores Fifo there, D3D12's Fifo stutters, and Chromium's
cadence moves with the streaming client), so the core paces itself (`--fps=120`): every backend then held 120 with nothing late and
a spread of 0.06 ms, against Chromium's 0.4. Uncapped numbers also wander between sittings on this display (a later run gave 504),
so they compare only within one sitting.

## What is next

1. Finish proof 2: the same core compiled to WebAssembly, drawing the proof scene in Chrome through the browser's WebGPU; then a
   phone build (Android first; the iPhone build needs the owner's Mac, and on iPhone the game's JavaScript runs without a JIT).
2. Proof 3: DLSS in the core (`dlss_wgpu`, Vulkan: Super Resolution and Ray Reconstruction), switched on and off in the scene.
3. Then HDR output (wgpu 30 has surface colour spaces), and the game's menus and sound in the core's world.

## What I need

1. For the phone step: whether there is an Android phone to test on, and a way to build on the Mac for the iPhone.
2. If a monitor can ever go on the 4090: frame pacing is only meaningful on a real display.

## Installed

In `engine/.hosts/` (fetch again with `bash engine/proof1/fetch-hosts.sh`): Deno 2.9.8, Bun 1.4.5, Mystral Native 0.1.6, PresentMon
2.6.0. By npm: three.js r187, @kmamal/gpu 1.0.0-7, @kmamal/sdl 1.0.0-9 (`engine/proof1`), Electron 44.7.0
(`engine/proof1/hosts/electron`; npm 11 skipped its download, so run `node node_modules/electron/install.js` there). Rust 1.100 by
rustup (it added `%USERPROFILE%\.cargo\bin` to the user PATH); the core builds into `%USERPROFILE%\.cargo\target-cs-core`
(set `CARGO_TARGET_DIR` to that): V8's build script needs its output on the same drive as Cargo's crate cache, or it wants to make
a symlink, which Windows only allows with admin rights. Hutch 0.30.0 with Electrobun 2.0.7 in `C:\Users\Sheru\.hutch` (its
installer added `C:\Users\Sheru\.hutch\bin` to the user PATH). Deno's desktop build cached its raw backend (laufey 0.7.0).
