# Engine status

2026-11-23. Owner of this file: the engine session (on `main` in this folder, as every session works).

**For the game's account:** one ask from the owner (2026-11-22): the club's "MOTOR / OFF" sign (js/town.js, the club's labels,
about line 563) reads tacky to them. Remove it, or do something better with it. Nothing else in the game has to change. The engine is heading for its own core (the owner's call,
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

The same renderer also builds as WebAssembly (`bash engine/core/build-web.sh`: 351 KB of wasm) and draws the same scene in a
browser through its WebGPU (`engine/proof1/hosts/core-web`), fed by the same bridge. So one renderer serves native and web, and
the game still runs in a plain browser.

Numbers, same scene: the game's JavaScript costs 0.2 to 0.3 ms per frame on the core, native or in the browser, against 1.0 to
2.1 ms with three.js's renderer in Chromium. Uncapped in one sitting, the core as WebAssembly in Chromium made 1,926 frames/s
against three.js's 910 in the same Chromium; the native core made 1,580 against Chromium's 652 in another. This PC's screen is the
streaming virtual display, whose vsync cannot be trusted (Vulkan ignores Fifo or is capped by it depending on the streaming state,
D3D12's Fifo stutters, Chromium's cadence moves with the client), so the native core paces itself (`--fps=120`): every backend then
held 120 with nothing late and a spread of 0.04 to 0.07 ms, against Chromium's 0.25 to 0.4. Uncapped numbers wander between
sittings on this display, so they compare only within one.

**Proof 3, DLSS in the core**: `bash engine/core/build.sh` builds it in when NVIDIA's DLSS SDK, the Vulkan headers and libclang
are in `engine/.hosts` (no system installs, no admin rights), then **U** cycles off, DLAA, Quality (from 1280x720), Balanced,
Performance and Ultra Performance (from 640x360) while playing, and the readout says which. The renderer now renders at a render
size, jitters the camera by DLSS's own sequence, writes motion vectors from each object's last transform (the bridge sends three.js's
stable object id), and runs DLSS between the scene and tone mapping; with no upscaler it is exactly as before. Pictures of one held
moment: off shows stair-stepped edges, DLAA and Quality are clean and nearly the same, Ultra Performance is clean and a little soft;
in motion there are no trails, so the motion vectors are right. On the CPU it costs nothing measurable (the game's JavaScript about
0.2 ms, native drawing 0.25 to 0.39 ms in every mode). NGX names 960x540 its "optimal" size for Quality, Balanced and Performance
alike on this PC (an NVIDIA App override, perhaps) while accepting anything up to full size, so the core picks the usual shares.

**GPU timing**: every pass writes timestamps (read back a frame or two later, never stalling), so the readout and each run's
results give the GPU's cost by part. At 1080p on the 4090 the whole proof frame costs 0.10 ms with DLSS off, and about 0.5 ms with
it on in any mode: DLSS's own cost, about 0.4 ms, follows the output size, not the render size.

**HDR output**: the core reads the display's live HDR state at start. This one reports 1,600 nits peak, Rec.2020, 10 bits (the
MacBook's screen, through the streaming display), but Windows has HDR off for it, so the core stays SDR and says why. With Windows
HDR on it switches itself to 16-bit scRGB: paper white at Windows' own SDR-content brightness, highlights rolling off to the
display's peak, the readout at paper white. **H** switches it while playing; forced on here it runs clean, but only an HDR display
can judge the picture.

**Ray-traced reflections** (the owner's pick, 2026-11-22): on GPUs with ray queries (wgpu's experimental feature on Vulkan, here
alongside DLSS on one device) every mesh gets an acceleration structure, the scene gets one rebuilt each frame (an instance per lit
object), and smooth surfaces (roughness under 0.6) send one mirror ray. What it hits is shaded by the same lighting function as
everything else (sun and shadow map, lamps, sky), from that triangle's real normal and texture coordinate, so the reflected floor
keeps its checker; the reflection is weighted by Fresnel and fades as the surface roughens. The proof's floor is now polished. On:
the floor mirrors the pillars, knots, spheres and lamps, and metal that was black (nothing to reflect) shows its surroundings. It is
on by default where available, **R** switches it, `--rt=off` goes without; the browser has no ray queries, so its build leaves it
out. Its cost here is under about 0.1 ms: this scene is so light the 4090 idles at low clocks, and timings at this load drift more
than that between runs. HDR formats come and go with the streaming client (this sitting the surface offered none).

**DLSS Ray Reconstruction** (the owner's pick, 2026-11-22): **G** adds it to whichever DLSS mode is on (from DLAA if DLSS was
off); `--upscaler=rr-quality` and the like start with it. It takes over from Super Resolution: one network that denoises as it
upscales. With it the reflections turn glossy: every surface sends one ray a pixel in a direction drawn from its own roughness
(GGX's visible normals, fresh white noise per pixel and frame), so rough metal blurs what it reflects the way real metal does, and
the lit pass also writes the guide buffers it reads (diffuse and specular albedo, world normal with roughness, each reflection
ray's hit distance; NVIDIA's own formulas and sky values). With no denoiser the core keeps the sharp reflections; `--rt=raw`
shows the raw, grainy rays. Pictures of one held moment: before, the floor was a perfect mirror and rough metal stayed black; one
glossy ray a pixel is grainy; with Ray Reconstruction it is clean, reflections soften with distance from the floor, and rough
metal shows its blurred surroundings. Moving, no smearing. Measured over 15 s, every mode held 120 frames/s with nothing late: the
GPU spends about 2.0 ms a frame at Quality (from 1280x720) and 2.2 at DLAA, against 0.7 for Super Resolution Quality; the rays
themselves cost under 0.1 ms, and single readings swing from 1 to 4 ms with the 4090's clocks at this light load. Ray
Reconstruction has no dynamic resolution, so NGX picks its sizes: 1280x720, 1114x626, 960x540 and 640x360 for Quality to Ultra
Performance. Every switch (G, U, R in any order, all six modes) was run by script without an error. The proof's floor is now
smoother (roughness 0.07), so its reflections read clearly; the readout's lines were shortened to fit.

**Ray-traced shadows and light** (the owner's pick, 2026-11-22): on by default where the GPU ray traces, **L** switches it. Every
light now casts its shadow by ray, the four lamps too (before, only the sun had a shadow map and the lamps cast none). With no
denoiser the shadows are exact and hard: a ray to the sun and to each lamp's centre. With Ray Reconstruction they are soft, since
each pixel's ray aims at a random point on the sun's disk or the lamp's sphere, so shadows are sharp where things touch and blur
with distance; and one more ray a pixel gathers the light bouncing off whatever it hits (shaded like everything else), or the sky
where it escapes, in place of the hemisphere light's flat glow. Corners and undersides darken, lit colours spill onto their
neighbours, and an open surface keeps exactly the glow it had. Light sizes come from the scene, named as Unreal and Unity name
them: `userData.sourceAngle` on the sun (degrees across) and `userData.sourceRadius` on a point light (metres); the layout is in
`engine/core/js/three-bridge.js`. The proof's sun is 2 degrees wide (a hazy sun), its lamps 0.2 m, and its floor is lighter now,
because bounced light barely shows off a near-black floor. This sitting, over 15 s at Ray Reconstruction Quality, the GPU spent
1.39 ms a frame with it and 1.30 without; every run held 120 frames/s (single late frames, up to 4 in 1,800, came with it and
without: the streamed display). Every switch (L, G, R, U) ran by script without an error. `--rt=raw` shows all the rays before
denoising; `--light=off` and `--reflections=off` start without them, and the measuring script passes these on.

**The club in our core** (the owner's ask, 2026-11-22; `engine/club`): `node club/capture.mjs` captures the game's club at one
moment, as the game (webgpu branch, unpacked in `engine/.hosts/game-webgpu`) builds and draws it: 4,064 objects, 422k triangles,
239 lights, its signs, its dance floor's glow, camera, fog, bloom, exposure and haze. `cs-core.exe main.js` in `engine/club`
draws it again through the same three.js bridge (`--still` at the game's camera, otherwise fly), with ray-traced shadows from
every light, bounce light and reflections under Ray Reconstruction, the game's tone curve and bloom. New in the core for it: any
number of lights with spot cones, materials that glow, signs (glowing pictures with alpha), exponential fog, bloom, the game's
tone curve, a depth pre-pass (each pixel shaded once), and **the haze**: the air marched at a quarter of the output size, gathering
the spots' beams with the shadows of the people standing in them (a ray per beam per step) and the room's glow, added before
bloom, as the game does (`renderer.haze` on the bridge; `--air=0` clears it). At Ray Reconstruction Quality it holds 120 frames/s,
GPU about 3.4 ms a frame (the haze 0.3 of it). The beams are stronger and more of them show than in the game, whose 12 steps
run over the whole box of air and so miss most of a thin beam; ours stop at the first surface.

**The game, played, on our core** (2026-11-22; `engine/live`): `node engine/live/serve.mjs`, then
`http://localhost:8790/?gpu=1&core=1`. The game's own page, with one script added only for `?core=1` (no game file changes): the
core's browser build draws the game's live scene in place of three.js, through the same bridge; the game's menus, HUD, sound and
input are the browser's. What the bridge cannot read from three.js (the game's shader graphs: figures, signs, the dance floor, the
LED wall) the adapter (`engine/live/adapter.js`) turns into numbers each frame; the club's show moves, with its beams in the haze.
The browser has no ray tracing, so there the beams cast no shadows. `engine/live/shoot.mjs` takes pictures beside three.js's,
`profile.mjs` says where a frame goes (our part about 7% of it; the game's own logic is most of the rest).

**The stylized look's tools** (the Sifu look is the game's to paint; these are what it paints with): pictures and normal maps on lit
surfaces (normal maps need no tangents), banded light (steps and softness per material), a rim at the outline in the room's colour
(the game's figures), the room's light (bounce light worked out from the place's own lights, where no ray-traced bounce runs), and a
colour grade per scene (split tints, saturation, contrast, vignette). A material sets them in `userData.core`; the renderer takes
`room` and `grade`. `--style` on the club, `&style=1` on the live game show them (a demonstration, not a look).

**Skinning** (`engine/skin`): skinned meshes (three.js's SkinnedMesh and Skeleton) posed on the GPU by a compute pass, into the
mesh's own buffer; the ray tracing rebuilds from the pose, so shadows and reflections follow the bend. Five swaying columns: 120
frames/s, GPU 1.9 ms with Ray Reconstruction.

**Physics** (`engine/physics`; Rapier 0.36 inside the core, native and WebAssembly alike): bodies (boxes, spheres, capsules, a
place's triangles), joints (ball, hinge, fixed, with limits), muscles that drive a joint towards a pose (force-based, in newton
metres a radian: Rapier's default scaled a motor by the two bodies it joins, so hips holding up a torso were as weak as a wrist),
pushes, kinematic bodies, a ragdoll's parts never colliding with each other. Stepped at 120 a second whatever the frame rate.
`engine/core/js/physics.js` ties three.js objects to bodies and builds ragdolls. The scene: a ragdoll tumbling down a flight of
stairs, a stack of crates, and an active ragdoll holding a guard while balls are thrown at it: each hit knocks it and its muscles
bring it back, no clip played. 51 bodies step in about 0.1 ms; 120 frames/s with ray tracing. `cargo test --lib physics` checks
that driven joints reach their targets. (Adding Rapier moved DLSS's bindgen onto syn 3, which it cannot build with; its entry in
Cargo.lock is held at syn 2.)

**The whole game in the native core** (2026-11-22, whole 2026-11-23; `engine/game`): `cs-core.exe engine/game/main.js` from the
repository's root runs the game's own page and scripts unchanged in V8, with a stand-in browser (`engine/game/dom.js`: the page
read from index.html, events, timers, storage, fetch from the folder, form controls as HTML has them, input from the core) and the
renderer taken over as the browser build does (`engine/live/patch.js`, shared by both). The club draws with ray tracing and DLSS;
Vee and Clyde play (`--hero=clyde`), fight and are each other's partner in the story. Everything the game reaches for is in the core:
- **The page** (`page.rs`): Blitz (Stylo, Taffy, Parley) lays out the game's own HTML and CSS: the title and its terminal menu,
  the loading screen, What's new, pause, settings, controls, dialogue, prompts, chapter cards. Skia paints it onto surfaces cut at
  each canvas, over the 3D; shadow roots are emulated (the title is one). It is painted and sent again only where it changed (each
  draw's bounds against the last painting's): about 1 ms a frame through the title's flight (it was 7-8), under 1 ms in play. Two
  fixes to Blitz, vendored at `engine/core/vendor/blitz-dom` and marked "cs-core patch": a fixed box inside a z-indexed panel
  stacks with the panel, and an inline element with edges of its own (margin, padding, border) is laid out as an inline box.
- **Canvas 2D** (`canvas2d.rs`, Skia): the HUD and every canvas the game paints, text with the page's fonts; images decoded.
- **WebGPU** for the page (`gpu.rs`, `engine/game/webgpu.js`): the title's solar system runs on its own three.js WebGPU renderer on
  the core's device, its canvas shown in place.
- **Web Audio** (`audio.rs`, the web-audio-api crate): the music and effects as in Chrome; scripted runs render to no device.
- **Web Workers** (`worker.rs`): a V8 per worker on its own thread, V8's structured clone, SharedArrayBuffer shared: the job
  system's four workers (none of its jobs fall back to the main thread), the audio's rendered takes, the title's Pluto map.
- **Scripted runs** never take the mouse or focus (the owner plays over Moonlight), start once the opening's loading is done as a
  player does, and save the core's own frames: `--keys=Enter@2`, `--clicks=`, `--eval=Game.pause()@6`, `--shot=out.png@8`,
  `--start=fight|club|club:4`, `--hero=clyde`, `--mutations` (the page's cost by phase), `--inspect=#id@s`.
What the game hasn't carried to WebGPU looks here as in the browser's WebGPU build: the arcade's floor and sky and the other
ShaderMaterials the run lists, and the prologue's pencil look (two WebGL passes that never switch on under WebGPU).

**The build to play** (2026-11-24): `bash engine/tools/make-build.sh` makes `D:\code\MeProjects\Counterstance-play`:
`Counterstance.exe` (a launcher with no console: the core on the game, borderless over the whole screen, titled Counterstance with
its icon; F11 or Alt+Enter for a window; `--windowed` to start in one), `core\` (cs-core.exe and DLSS's DLLs), `game\` (the game
as committed, `git archive HEAD`, so other sessions' unfinished edits stay out; the saves in `game\storage.json` are kept from one
build to the next), `log.txt` (what the core said; its end is shown if it stops with an error), and a shortcut on the Desktop. The
stand-in browser's events go the DOM's way now (capture, target, bubble), and Enter or Space press a focused button: a fresh
player's flash notice closes.
The first play (2026-11-24) found four more: the pointer locked on any click (now only when the page asks, and the page told when it
ends, as a browser does); every element one class, so three.js took every canvas and image for a video and made each image texture one
pixel (Earth's photograph flat); `window.CS_GPU` unset, so the game built its old WebGL places with their old light, which the core
can't show (a black world); and GPU errors three.js swallowed (now said once each; `--gpu-trace` lists each image put on the GPU).
`--hash=arcade/20/clyde` gives a run a route, as the address does.

**The world drawn by three.js on the core** (2026-11-24): the native game's 3D world is drawn by the game's own renderer (three r187)
on the core's device, as the browser draws it: every node material (the yard's concrete, the suits' lines, the club's show, the
crowd danced in its vertex stage, the effects, the screen effects). The core's renderer through the bridge knew only plain colours and
the game came out flat. `--core` draws with the core's renderer instead. About 72-75 fps on the 4090, bound by JavaScript (12-14 ms:
three's frame ~7 ms of it, of which our WebGPU calls ~3.5 ms, the submits and encodes the most). Next: three writes the surfaces into
a G-buffer (its MRT: albedo, normal and roughness, emission and metalness, motion) and the core lights it, ray tracing and DLSS, so
the game keeps every look and gets the core's light; and the WebGPU calls cheaper.

**three.js's surfaces lit by the core** (2026-11-24, `--lit`; the build's second shortcut, "Counterstance (core light)";
`engine/live/lit.js`): the game's scene pass writes a G-buffer through its MRT (colour, world normal and roughness, metalness; what a
surface gives off goes to its frame), chosen per material as three.js builds it: opaque surfaces lit by three.js's physical models go
to the core; see-through, blended, unlit, or drawing their own output (the club's ink law) stay three.js's. The bridge sends the scene's
geometry and lights each frame; `core.lightScene` (render.rs `light_external`, shaders_rt.wgsl `fs_deferred`, the same `shade_point`
as the core's own surfaces) adds ray-traced light onto three.js's frame, and the game's post goes on. Works (the yard, the club). Not
yet as the game's look: the club comes out darker, its glossy floors without the room in them, since the game lights with three.js's
image-based light (the place's probe, a cube of the room) and the core doesn't read it yet. 49 fps in the yard against three.js's 72:
the core's bookkeeping for 9,116 instances (prepare ~1.1 ms, the ray-tracing scene ~0.7 ms, submit ~1.4 ms; `CORE_LIT_TIMES=1` prints
them) and the bridge resending them (~1.7 ms). Next: the probe's cube as the core's ambient and reflection light; the bridge and the
ray-tracing scene sent again only where something moved; then DLSS and bounce light on this path. With ray-traced light the core no
longer draws the sun's shadow map (its own renderer too: 77 fps in the yard with `--core`).

**Every part working, and working well** (2026-11-24): a sweep of every place and mode natively (the prologue, all twelve districts'
story, the arcade as each hero, the playground) found no engine errors left in play, and three things the engine did badly:
- Loading three to five times a browser's: the core ran due timers once a frame, so the game's loading, which yields between steps
  with setTimeout(0), went a step a frame. Timers now run in due order, chains included, for up to 10 ms of a frame: the arcade from
  ~60 s to 24 s (Chrome 12 s), the yard 27 s (Chrome 19 s). Of what remains, ~3 s is WGSL translation (naga), to cache on disk.
- The page: a full-screen HUD canvas, cleared and drawn on each frame, was sent whole to its texture each frame (2-3 ms). A canvas now
  keeps where it was drawn on (each draw's bounds through the transform, strokes, text, shadows), where it has content, and sends
  only what changed: 0.1-1 ms. (`CORE_CANVAS_WHY=1` says why a canvas went out whole.)
- The solo partner (js/bot.js: the game again in a hidden iframe, linked to yours, on by default at a desk; the roof and the cycle
  bring Clyde so) never ran: an iframe was an empty element. A frame is now a realm of its own on the core's thread (`core.realmOpen`,
  engine/game/frame.js): its page draws nothing, takes no input, keeps nothing; its scripts run in its realm (`core.runScript`'s
  third argument); the page ticks it each frame. It costs ~5 ms a frame. Also: a `<script src>` added at run time loads and fires its
  load (the co-op's matchmaker comes so), and `--pre=file.js` runs a probe before the game's scripts.
Steady frames are JavaScript-bound (the chapel ~25 ms: the game's logic ~10, three.js's frame ~12, of which our WebGPU calls ~5.5:
wgpu's encoder finish ~1.9, queue writes ~1.5 (batched into one call per submit now; the cost is wgpu's staging), submits ~1.2).
Speed, the same day: the page's WebGPU now holds three.js's submits and sends one queue submit at the frame's end (or at whatever
must see them: a map, a wait, a texture write, the core lighting the G-buffer), its queue writes through one staging belt as copies
in order between them, and each pass's ~100 commands in one call (core.gpuPassBatch): our calls 7.2 -> 5.1 ms a frame in the chapel.
`CORE_V8_FLAGS` passes V8 flags (`--prof --logfile=...` for a tick profile `node --prof-process` reads). A frame in the chapel, 23 ms:
the game's logic ~8.5 (collision queries world.js groundAt/solidAt ~2, the figures' dressing and rigs), three.js's per-frame work
~8.5, ours ~5 (wgpu's encoder finish, where the Vulkan commands are recorded, 2.1 of it). The partner adds ~8 ms, ~1.8 of it ours
(its HUD's canvas calls); the rest is the game's second figure. Next: canvas calls batched as the passes are (~950 a frame in the
yard, 2.3 ms); then the big one, the frame's draws replayed natively from three.js's compiled pipelines (most of three.js's 8.5 ms and
ours), and the WGSL cache.
Measured after (2026-11-24, the chapel): three.js's frame is ~10.5 ms: its scene pass 4.3 (~28 us per mesh: refreshing each object's
uniforms and matrices, binding, drawing), shadow maps 2 (1.4 a frame, each the whole place), post ~1.5. Most per-object cost is the
figures, many parts each, in every pass. Render bundles are native now (core.gpuBundle, a pass's op 17; three.js's BundleGroup), but
bundling the chapel's still meshes saved ~1 ms (moving nested ones made it worse: re-recorded), so a native draw replay is worth ~1 ms
here, not 10. The HUD's canvas calls are queued per canvas and sent in one (core.canvas2dOps; any other call on a canvas sends its
queue first, the frame's end sends all): 880 calls -> 90, but the cost is Skia drawing on the CPU (~1.5 ms + 0.6 text in the yard):
canvases drawn on the GPU would remove it. Loading (the arcade 22.6 s, Chrome 12.3): 21 of 23 s is the game's own JavaScript (its
steps, up to a second each); our calls ~6 s (shader modules 2.4). Our V8 runs compute-bound JavaScript as fast as Node's (three.js's
matrix math 40.5 ms vs 40.0) but allocation-heavy code ~25% slower (V8 heap flags don't change it; likely how the crate builds V8).
The partner's own frame is 0.6 ms; what it costs is the player's game drawing and posing a second figure.
The HUD's canvas time by operation (the yard, per frame, core.canvasProfile, timed per op inside batches): fills 95 (1.35 ms), text
59 (0.84), one full-canvas clear (0.80), strokes 6 (0.46), outlined text 17 (0.31). A whole-canvas clear now clears only where the
canvas has something (it knows): the canvas time 3.7 -> 2.1 ms a frame. The rest is Skia rasterising on the CPU; Skia's Vulkan
backend (ganesh) is published prebuilt for our version (skia-binaries ...-ganesh-jpegd-jpege-pdf-textlayout-vulkan), so GPU canvases
need no Skia build, only sharing our wgpu device's Vulkan queue and the images' layouts with it.
Done, the same day (src/gpu2d.rs): a canvas of 256x256 or more that the page shows is drawn by Skia on the GPU (Ganesh on our
Vulkan device and queue, through wgpu-hal's raw handles) straight into a renderer texture, given back in shader-read layout at each
flush; nothing rasterised on the CPU or sent up. The yard's canvas time ~2.1 -> ~0.8 ms of recording a frame, the frame 14.4 -> 12.7
ms in the same fight. Canvases read back (three.js textures: Earth's maps, signs) stay on the CPU; a GPU canvas used as a source is
read back. `CORE_CPU_CANVAS=1` keeps every canvas on the CPU. (skia-safe features: textlayout, vulkan, ganesh; ash 0.38 for the
handles, the version wgpu-hal uses: the lockfile gained one edge.)
The shader cache (src/gpu.rs shader_module): making a module was ~90% naga parsing WGSL (1.5-1.7 s of a load for 700 shaders, 8 MB;
validating 0.16 s). Each parsed module is kept as naga's own module in JSON under %LOCALAPPDATA%/Counterstance/shaders, keyed by a
hash of the source and naga's version, and given to wgpu parsed on later runs (wgpu still validates it): 691 of the arcade's 700
from the cache, modules 0.45 s instead of ~1.6. `CORE_NO_SHADER_CACHE=1` skips it; `CORE_SHADER_TIMES=1` says hits and times.
(wgpu feature naga-ir; naga 30.0.2 with serialize/deserialize, the version wgpu uses: the lockfile gained edges only.)
The pipeline cache (src/gpu.rs): the device asks for PIPELINE_CACHE, and every page pipeline is made through one Vulkan pipeline
cache kept at %LOCALAPPDATA%/Counterstance/pipelines.bin (written a few seconds after new pipelines stop coming): the arcade's 784
pipelines 1.9 s -> 0.33 s on a later run, the worst one 68 -> 6 ms, so a thing drawn for the first time no longer freezes the frame
once it has been seen. `CORE_NO_PIPELINE_CACHE=1` skips it. Next: V8 with pointer compression (Chrome's V8 runs three.js's scene
graph 27% and object-heavy code 28% faster than our prebuilt one; no prebuilt has it on Windows: the `v8-ptrcomp` feature, built from
source once).
Done (2026-11-26): V8 152.2 built from source with pointer compression, kept in engine/.hosts/rusty_v8-152.2.0-ptrcomp (not in git:
235 MB) and used by build.sh when it is there (RUSTY_V8_ARCHIVE, RUSTY_V8_SRC_BINDING_PATH, the v8-ptrcomp feature); without it, the
stock V8. How it was built is in build.sh's comment (the crates.io source lacks ICU's icudtl.dat, tools/win and Temporal's vendored
crates; Chromium's allocator shim clashes with the CRT: GN_ARGS turn Temporal and the shim off). Measured, alternating, both with DLSS,
on a noisy night: object-heavy JavaScript 8-28% faster, the chapel's frame ~9% faster on average (22.6 vs 25.0 ms, one round of three
the other way). The heap is capped at 4 GB with it (the game uses far less). A first finding that DLSS's runtime slows JavaScript did
not hold up in the game (frames were faster with it loaded): left as it was.
 Still a stand-in: co-op over the
network (WebRTC: RTCPeerConnection and its data channels; PeerJS's WebSocket).

**The game's physics world, in both builds** (2026-11-26, `js/physworld.js`, the system `Phys`). One Rapier world the game loads in
Chrome and natively, the same code: natively it is the core itself (`core.physics*`); in a browser it is the physics alone compiled to
WebAssembly without the renderer (`bash engine/core/build-web.sh physics` → `engine/core/pkg-physics`, 1.66 MB, ~0.47 MB over the
wire with brotli), fetched only when a switch asks for it, so the live site's own load is unchanged. Both are driven through
`engine/core/js/physics.js` (`CorePhysics`), which `engine/game/main.js` hands to the game natively (`globalThis.CorePhysics`).
- **The place** is mirrored from what `world.js` already keeps, never built twice: every box in `World.boxes` (walls, floors, steps,
  crates, a broken wall's blocks) one fixed body each in one call (`physicsCreateBoxes`), a box gone or `off` disabled, one moved made
  again; every slope a convex wedge (`physicsCreateHullBody`); the floor under everything and walls round `World.area` (the verlet
  ragdoll's `clampInside`). The yard is 10,350 boxes (its floor is tiles), the club 1,184; a full sweep of them costs 0.3-0.5 ms, so
  it runs when their number changes, when asked (`Phys.sync(true)`) and every 20th frame.
- **The debug view**, `?phys=debug`: Rapier's own outlines of what it holds, drawn over the scene within 45 m of the camera (fixed
  cyan, moving orange, joints pink; dim asleep or off). `node dev/tools/phys-view.mjs --place club` pictures each view as drawn and
  with the colliders over it.
- **The dead on it**, `?rag=core` (`?ragg=9.8` for Earth's gravity; default `RAG.G`, 30): `CoreRagdoll` (in `js/physworld.js`)
  extends ragdoll.js's `Ragdoll`: the same fifteen points (`RAG_J`), the same start (the blow's speed, the flight's spin), the same
  calls back (`ragLand`, `ragSplat`, through a wall that gives), the same pose written into the rig (`Ragdoll.pose`), so every figure
  kind gets it. A box trunk (hips to neck, rigid as ragdoll.js's core), capsules for the head and limbs; elbows and knees are hinges
  that fold one way from straight to fully folded, the neck and hips ball joints limited about their rest (spine; down-and-forward)
  rather than about the pose they died in (joints now take frames: `create_joint`'s 24-float form). 60 steps a second for it.
  Asleep, its bodies leave the world.
- **Calls a game session uses:** `Phys.want` / `Phys.ready` / `await Phys.load()`; `Phys.P` is the `CorePhysics`: `body(object,
  {shape, size, kind, density, friction, damping, group, fast})`, `boxes([[cx,cy,cz,hx,hy,hz,friction],...])`, `hull(points)`,
  `joint(a, b, {kind, at, frame, frameB, limits | swing, twist})`, `drive(joint, target, stiffness, damping)` (a muscle; for step 3's
  hits that recover), `push(id, impulse, at)`, `setVelocity(id, [lin, ang])`, `damping(id, [lin, ang])`, `posesOf(ids)`,
  `enable(id, on)`, `remove(id)`, `sleeping(id)`, `rate(hz)`, `gravity(g)`, `debugLines(near, radius)`. `Phys.frame(dt)` steps the
  world once a frame from `Enemies.updateCorpses` (only while something lives in it); read poses after it.
- **Measured** (the same kills in the playground, `node dev/tools/ragdoll-compare.mjs` in Chrome, `node dev/tools/ragdoll-native.mjs`
  in the core; clips in `dev/look-2026-11-26/rag-*.mp4`): the dead cost a frame, mean over 2.6 s of four kills: in Chrome the verlet
  0.08-0.12 ms, the core's 0.36-0.42 ms (its step 0.23-0.28 ms of it, nearly all Rapier's fixed cost a step in WebAssembly: ten
  times fewer boxes, the club against the yard, took off only 0.05 ms; optimising for speed instead of size 8%; SIMD and dropping
  continuous collision nothing); natively the verlet 0.09-0.12 ms, the core's 0.15-0.31 ms (its step 0.06-0.14). Loading it from
  the live site: nothing without a switch; with one, 607 KB over the wire (brotli; the glue 8 KB more), fetched in ~50 ms, the world
  ready 1.3-1.5 s after the game's scripts start, alongside the game's own loading and never holding it (local: ~0.9 s). Both start from the same
  blow and land in the same place (hips within ~0.5 m at 30 m/s²); at 9.8 they fly further and float.
- **Not yet:** it does not replace `ragdoll.js`. It costs three to four times the verlet one in Chrome, and at 30 m/s² two of the four kills
  (the light kill, the one killed in the air) end folded into a tight ball, knees to chest, where the verlet one lies stretched out:
  the hips' ball-joint limits (rectangular about down-and-forward) let the thighs fold too far, to be found. The yard has no wall
  near the spot, so the "wall" kill did not test the splat. Next: the hip limits, then the cost (a step of fewer solver iterations, or
  the dead stepped only near the camera), then the owner's eye on the clips.

## What is next (desktop first; the owner parked phone builds, 2026-11-22)

1. The page's 2D on the GPU (Skia on the core's Vulkan device) if canvases grow heavy (about 1 ms a frame now).
2. Hits on the living that knock a body and let it recover (brief point 3's third step): `CoreRagdoll`'s parts with muscles
   (`drive`) holding the animated pose, let go and recovered. Before it, the core ragdoll has to cost less than the verlet one in the
   browser (see "The dead on it").

## What I need

1. To see HDR: in Windows' display settings, Use HDR on for this display, and HDR on in the streaming client; the core then
   switches by itself (or press H).
2. If a monitor can ever go on the 4090: frame pacing and variable refresh are only meaningful on a real display.

## Installed

In `engine/.hosts/` (fetch again with `bash engine/proof1/fetch-hosts.sh`): Deno 2.9.8, Bun 1.4.5, Mystral Native 0.1.6, PresentMon
2.6.0. By npm: three.js r187, @kmamal/gpu 1.0.0-7, @kmamal/sdl 1.0.0-9 (`engine/proof1`), Electron 44.7.0
(`engine/proof1/hosts/electron`; npm 11 skipped its download, so run `node node_modules/electron/install.js` there). Rust 1.100 by
rustup (it added `%USERPROFILE%\.cargo\bin` to the user PATH); the core builds into `%USERPROFILE%\.cargo\target-cs-core`
(set `CARGO_TARGET_DIR` to that): V8's build script needs its output on the same drive as Cargo's crate cache, or it wants to make
a symlink, which Windows only allows with admin rights. Hutch 0.30.0 with Electrobun 2.0.7 in `C:\Users\Sheru\.hutch` (its
installer added `C:\Users\Sheru\.hutch\bin` to the user PATH). Deno's desktop build cached its raw backend (laufey 0.7.0).
For DLSS, in `engine/.hosts/`: NVIDIA's DLSS SDK v310.9.1 (1.6 GB; its licence lets us ship `nvngx_dlss.dll` and Ray
Reconstruction's `nvngx_dlssd.dll`, both copied beside cs-core.exe by build.sh, with the game and its licence text, never the SDK), Khronos's Vulkan headers, and libclang 18.1.1 (pip). Like every DLSS game, the core asks NVIDIA
for newer DLSS models when it starts. `bindgen` 0.73 does not build against `syn` 3, so `bytemuck_derive` is held at 1.10.2 in
`Cargo.lock` to keep `syn` 3 out. For the browser build: the `wasm32-unknown-unknown` target and wasm-bindgen-cli 0.2.130.
For the native page (by Cargo): skia-safe 0.157 (prebuilt Skia, with its text layout), Blitz 0.3.0-beta.4 (blitz-dom vendored with
our patches), AnyRender 0.14, web-audio-api 1.8 (cpal); the Google fonts the page asks for are OFL fonts kept in `engine/game/fonts`
with their licences. Each change to Cargo.toml re-resolves bindgen 0.73.2 onto syn 3, which fails: hold it at syn 2.0.119 in
Cargo.lock again.
