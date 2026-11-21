# The engine: a brief for the account that builds it (2026-11-21)

You are building the shell that Counterstance will run in outside a browser. Its owner calls the shell and the engine "the same
project to me, both are means to a far superior build". The game itself is another account's work. Read `../CLAUDE.md` first: it
is one page.

Your checkout is `D:\code\MeProjects\Counterstance-engine` (branch `engine`), and it holds only `engine/` and `native/`. The game's
code is in `D:\code\MeProjects\Counterstance` (`js/`, `index.html`): read it there, never write there.

## What the owner wants (their words)

- "a shell (I know ambitious) that lets me support my threeJS build with all the RTX features and benefit from per platform native APIs"
- "eventually we are just gonna have to make our own game engine perfected and optimized specifically for Counterstance."
- "I don't think we can switch to any existing engine as none of them are truly Agent ready."
- Of DLSS (2026-11-16): "Must have for sure, RTX HDR, and so much more, I want every single possible thing to be there." And: "I
  still want ray tracing, ray traced reflections especialy ... Raytraced lighting too."
- The look bar is Sifu's, "not GTA 6 levels of fidelity".
- "everytime I'd describe a feature or functionality, I'd get a hacky solution rather than a reusable system".
- Agreed with them on 2026-11-16: no engine feature exists until a scene needs it.

## The rules

1. Work only in `engine/`, on the branch `engine`, in your own checkout. Never edit the game. If the game has to change for the
   shell, say what and why at the top of `engine/STATUS.md`; the game's account will do it.
2. Never hold the game up. Until its WebGPU build exists, build against three.js's own WebGPU examples and a small scene of your own.
3. The same game code must still run in an ordinary browser. Anything only the shell can do sits behind a feature check.
4. Each step ends in something the owner can start and see. They judge by looking and playing, not by reading.
5. One file of your own, `engine/STATUS.md`: what runs, what is next, what you need. No other documents.
6. Ask the owner before installing toolchains or downloading anything. Never load their PC while they play.

## What is known (checked 2026-11-21; check again before relying on it)

- The game is plain JavaScript on three.js r170 with the old WebGL renderer. The other account is moving it to three.js r187's
  WebGPU renderer, starting with one scene (the club).
- **The hard part is not WebGPU. It is everything else a browser gives the game:** HTML and CSS menus and a 2D-canvas HUD
  (`document.` is used 402 times in 42 files; `getContext('2d')` in 15 files), sound synthesised with WebAudio, gamepads, pointer
  lock, workers with shared memory, storage, and co-op over WebRTC (peerjs).
- Today's shell is `native/desktop` (Electron) and `native/mobile` (Capacitor). They load the live site and can do none of the
  RTX work.
- JavaScript with WebGPU in a native window: Deno 2.9's desktop mode (on wgpu; behind an unstable flag;
  https://docs.deno.com/runtime/desktop/webgpu/), Mystral Native (SDL3 with Dawn or wgpu, V8; three.js tested at basics only),
  Electrobun (Bun with Dawn). All early. Nobody has shipped a JavaScript game this way.
- DLSS on wgpu exists: https://github.com/bevyengine/dlss_wgpu (Vulkan only, Super Resolution and Ray Reconstruction, wgpu 30,
  maintained). Frame generation exists only in an experimental DX12 fork that needs a patched wgpu; Streamline has to own the
  swap chain and does not support scRGB.
- "RTX HDR" is a driver filter for any native DX or Vulkan game and needs no integration. True HDR10 and scRGB output are in
  wgpu 30. Ray queries are experimental in wgpu (Vulkan and Metal) and absent from Dawn; browsers have none.
- DLSS needs colour, depth, motion vectors, jitter and exposure from the renderer. three.js's temporal anti-aliasing path produces
  jitter and velocity.
- AMD FSR, Intel XeSS and Apple MetalFX need the same inputs. Do not build an NVIDIA-only shell.

## The first question, and the proofs that answer it

**Which shape:** (a) a native host with its own JavaScript engine and WebGPU, where the game's HTML menus have to be replaced or
emulated; (b) a native WebGPU window with a web view drawn over it for the menus; (c) something better that you find. Decide by
proof, in the order that kills a bad idea soonest:

1. A three.js r187 WebGPU example in a native window at a steady frame rate, with keyboard, mouse and gamepad, on the candidate
   hosts. Measure frame pacing.
2. DLSS (as anti-aliasing and as upscaling) switched on and off in that window.
3. True HDR output and variable refresh in that window.
4. The game's real menus and sound running in the chosen shape.

Not yet: frame generation, ray tracing, Steam, consoles, macOS. Each waits until a scene needs it.
