# The engine: a brief for the account that builds it (2026-11-21)

## 2026-11-26: the aim now, from the owner's review of the week

The owner asked for a review of the whole project, agreed to it ("Okay fair, all of it") and had the sessions reorganised. Where
this section and the older ones below differ, this one and `../CLAUDE.md` hold (you work on `main` in the game's folder now; the
game draws with three.js r187 on WebGPU; tools from official sources need no asking).

1. **The game's aim** is the opening in story order, one minute at a time: New Game to the window first (the fall and Pod Row),
   then the life flash, Chapel Square, the Long Streets, the club, the fight. A minute is done when it holds up beside its target
   picture, the owner plays it through without a note, and it meets its frame time.
2. **Your one test is the minute the game is on.** Natively it looks at least as good as in Chrome beside the same target picture,
   and runs faster, on the 4090 and on the RTX 4060 laptop. Check it yourself with pictures of the same moment, browser beside
   native, before the owner is asked to play a native build. (Your words, 2026-11-26: "right now, in the default mode, the game
   runs about the way it does in Chrome".)
3. **Most valuable first, not easiest first.** That is physics and animation, built so the browser build runs the same code (Rapier
   is in the core, native and WebAssembly). The game wrote its own ragdoll for the dead on 2026-11-25 (`js/ragdoll.js`) without
   looking at yours; `CLAUDE.md` now says physics is the engine's in both builds. Wanted: one physics world the game loads in the
   browser too, the dead falling on it, then hits that knock a living body and let it recover. Nothing needs it before the club's
   fight, so there is time to do it properly. Say in `STATUS.md` how a game session calls it.
4. **These wait until the test in 2 passes:** Steamworks, haptics, Reflex, FSR, Steam Audio, frame generation, RTXDI. Frame
   generation would hide the frame's JavaScript cost. Your own profile of the chapel (23 ms: the game's logic 8.5, three.js 8.5,
   the core's calls 5) says the cost is in the game's code and in three.js's per-object work, and that is where it gets fixed.
5. **One question is open, and it is the owner's:** which renderer draws the final game. Every look is now written as three.js node
   materials. Until they decide (after the target pictures: a simpler look changes what it costs), three.js draws and the core
   hosts and lights. Don't move scenes onto the core's own renderer.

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
