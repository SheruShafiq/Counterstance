# Three.js, WebGPU, and Game-Feel Engineering Field Manual

## Executive summary

The central recommendation is simple:

> **Counterstance should not treat Three.js as the engine. Treat Three.js as the renderer/runtime substrate, then deliberately add the small set of engine conventions that mature games depend on.**

Three.js gives you an excellent scene graph, animation system, loaders, cameras, materials, WebGL/WebGPU backends, TSL, instancing, batching and increasingly capable post-processing. It intentionally does **not** give you the opinionated gameplay architecture of Unreal, Unity or Godot. The expensive mistakes in a serious Three.js game therefore tend not to be “how do I render this mesh?” but “we accidentally invented our own camera language, resource lifecycle, timing model, VFX scheduler, input abstraction, shader warmup strategy, dialogue runtime and debugging tools one feature at a time.” The Three.js renderer itself now exposes precompilation, GPU statistics, compute, occlusion queries and texture pre-initialization; its current WebGPU post stack also supports MRT and effect composition. citeturn14search9turn13search16

**The highest-value things to build are not prettier shaders.** They are a deterministic-enough simulation clock, an explicit update schedule, an action-based input layer, a camera director, a gameplay-event/timeline system, an audio/VFX feedback bus, resource ownership, prewarming, live tuning/debug visualization, and a repeatable asset pipeline. Once those exist, a sword hit can simultaneously drive animation, hit-stop, camera impulse, sound, particles, trails and controller feedback without six systems becoming directly coupled.

Bruno Simon's work is particularly valuable because his public explanations repeatedly demonstrate a principle that native game developers have used forever: **perceived sophistication does not require physically sophisticated rendering**. His 2019 portfolio famously used matcaps rather than conventional scene lighting, baked static shadows, textured planes for moving shadows, a mathematically faked floor bounce, cheap post effects, simplified physics proxies, camera easing, sound variation and extensive parameter tuning. Bruno himself described it as “a bunch of simple techniques.” citeturn20view0

The current portfolio carries that philosophy forward with Three.js, TSL, WebGPU/WebGL support, Rapier, Howler, multiple input methods, quality settings, achievements and a publicly available MIT-licensed source tree. Its public source also exposes something arguably more useful than any individual shader: **an explicit update ordering** from time/input, through pre-physics, physics, post-physics, camera, world systems, instancing, audio/UI, rendering and monitoring. That is engine thinking rather than demo thinking. citeturn18search4turn2view0

For Counterstance, I would therefore prioritize:

**Immediately:** simulation timing, action input, camera director, debug HUD, live tuning, warmup, quality tiers, hit-event timeline, audio voice manager, pooling and renderer telemetry.

**Next:** asset-build pipeline, declarative combat/VFX timelines, dialogue graph/runtime, deterministic replay tooling, resource registry, streaming/activation zones, animation layering, shared post stack and performance budgets.

**Later:** GPU-compute particles, GPU-driven simulation where it genuinely wins, advanced temporal rendering, large-scale visibility systems, automated replay/performance regression testing and bespoke authoring tools.

And several things should **not** be built merely because Claude can build them: a custom physics engine, home-grown audio engine, custom shader-language abstraction, giant ECS framework, generalized render graph, universal node editor or bespoke post-processing framework. Three.js/WebGPU or established libraries already solve most of those problems better.

A second major conclusion concerns WebGPU. As of **October 1, 2026**, WebGPU is mature enough to target seriously, and Three.js's modern renderer/TSL architecture is increasingly designed around it, but MDN still marks WebGPU as not Baseline because support is not universal. Three's `WebGPURenderer` can select WebGPU where available and use WebGL2 as a fallback. That means Counterstance should be **WebGPU-first without becoming WebGPU-only unless its audience data justifies it**. citeturn10search6turn4view0

The practical mantra for Claude should be:

> **Before inventing a solution, identify the name of the problem. Then look for the established game-development, Three.js, WebGPU, cinematography, animation, audio or technical-art solution.**

The rest of this document gives Claude that vocabulary.

## The proven-technique field manual

The tables below are intentionally written as a **decision aid**, not a tutorial. “Cost” means both runtime cost and engineering complexity.

**Camera and visual direction**

| Technique | Problem and why it works | Three.js / WebGPU implementation sketch | Cost, common mistakes, when to use | References |
|---|---|---|---|---|
| **Dead zone + soft zone follow** | A camera rigidly glued to the player transmits every tiny movement as visual noise. Let the target move freely inside a dead zone; begin damped correction in a larger soft zone. This preserves agency while stabilizing composition. | Project target to screen space → measure displacement outside permitted region → convert correction into camera-target motion → damp per axis. Use exponential damping, not fixed `lerp(…, 0.1)`. | Very cheap. Biggest error is excessive lag or using noisy animation bones as the target. Use for nearly every gameplay follow camera. Unity's Cinemachine formalizes dead zones, soft zones, axis damping and look-ahead for exactly this purpose. citeturn12search4 |
| **Predictive look-ahead** | Following where a fast character *is* frames empty space behind them; framing where they are going gives the player information. | `predicted = position + filteredVelocity * lookAheadSeconds`; feed predicted point into camera target. Low-pass velocity separately. | Cheap. Raw velocity exaggerates animation/physics jitter. Suppress vertical look-ahead where appropriate. Cinemachine explicitly warns that prediction can amplify noisy motion. citeturn12search4 |
| **Target-group framing** | Combat with player + enemy cannot be framed correctly by following only one participant. | Compute weighted sphere/AABB around important targets, frame its center, then solve camera distance/FOV from projected bounds. Weight boss/player more than transient entities. | Cheap CPU work. Never let unimportant particles/projectiles enter the group. Prefer dolly first and small FOV compensation rather than wild FOV pumping. Cinemachine exposes weighted target groups and group framing as a first-class camera solution. citeturn12search8 |
| **Camera state/director** | Exploration, lock-on combat, dialogue, finisher, cutscene and inspection need different camera grammar. One giant set of conditions becomes unmaintainable. | Camera states produce `{target, position/FOV constraints, damping, modifiers}`; director chooses state and blends outputs. | Moderate architecture, enormous later payoff. Do not let combat code mutate the camera directly. Unity provides state-driven and mixing cameras for essentially this reason. citeturn12search8 |
| **Impulse camera shake** | `Math.random()` every frame reads as noisy camera failure, not force. Physical events need shaped impulses with frequency, envelope, direction and attenuation. | Event emits `{position, amplitude, frequency, attack, decay, channel}`; camera samples active impulses and adds them *after* base framing. | Tiny. Overuse destroys readability and accessibility. Build separate low-frequency displacement, rotational kick and high-frequency rumble channels. Unreal and Cinemachine both treat camera shake as event-driven impulses with envelopes/spatial attenuation rather than arbitrary jitter. citeturn12search3turn12search8 |
| **Speed/FOV/roll response** | Constant framing undersells acceleration. Small FOV, distance and roll responses make speed legible before particles are added. | Map filtered speed/turn acceleration through authored curves. Apply effects as modifiers atop the base camera, not by changing gameplay state. | Essentially free. FOV pumping and excess roll cause sickness. Bruno's original camera deliberately used easing to communicate speed; his current public portfolio still exposes dedicated camera movement/zoom controls. citeturn20view0turn18search4 |
| **Occluder treatment** | Third-person cameras frequently put walls between player and camera. Merely colliding the camera forward often creates violent zooming. | Sphere/capsule cast camera path. Combine gentle camera displacement with temporary occluder fade, dither or silhouette rendering. | Extra raycasts and transparent rendering. Avoid making whole buildings transparent unnecessarily. Level-design guidance also treats camera visibility as a level-layout problem, not only a camera-code problem. citeturn9search21 |

A useful camera foundation is a **critically damped or exponential response rather than frame-dependent lerps**:

```ts
function expDamp(
  current: THREE.Vector3,
  target: THREE.Vector3,
  responsiveness: number,
  dt: number,
): void {
  // Same behavior at 60 Hz, 120 Hz, or a fluctuating refresh rate.
  const t = 1 - Math.exp(-responsiveness * dt);
  current.lerp(target, t);
}
```

Claude should regard this distinction as important. `value += (target - value) * 0.1` encodes “10% per rendered frame”; the exponential form encodes behavior per unit time.

A clean director then becomes composition rather than mutation:

```ts
type CameraRigOutput = {
  focus: THREE.Vector3;
  distance: number;
  fov: number;
  yaw: number;
  pitch: number;
};

interface CameraRig {
  evaluate(ctx: CameraContext, dt: number): CameraRigOutput;
}

// Base framing answers "where should we be?"
// Modifiers answer "how should this moment feel?"
const base = activeRig.evaluate(ctx, dt);

const modified = cameraModifiers.apply(base, {
  speed: player.speed,
  impacts: cameraImpulses,
  dialogue: dialogueState,
});

cameraController.follow(modified, dt);
```

The conceptual flow should look like this:

```mermaid
flowchart LR
    Input[Gameplay state] --> Director[Camera Director]

    Director -->|exploration| Follow[Follow Rig]
    Director -->|combat| Combat[Combat / Group Rig]
    Director -->|dialogue| Dialogue[Dialogue Rig]
    Director -->|finisher| Cinematic[Cinematic Rig]
    Director -->|debug| Free[Free Camera]

    Follow --> Blend[State Blend]
    Combat --> Blend
    Dialogue --> Blend
    Cinematic --> Blend
    Free --> Blend

    Blend --> Collision[Collision / Occlusion Correction]
    Collision --> Mods[Additive Modifiers]
    Mods --> Shake[Impact Impulses]
    Mods --> Speed[FOV / Speed / Roll]
    Mods --> Recoil[Recoil / Hit Reaction]
    Shake --> Camera[Final Camera]
    Speed --> Camera
    Recoil --> Camera
```

The subtle but crucial architecture lesson from mature camera middleware is that **framing and perturbation are separate concerns**. Cinemachine even models raw camera state separately from corrections such as noise or obstacle avoidance. citeturn12search8

**Animation, combat timing and game feel**

| Technique | Problem and why it works | Implementation sketch | Cost, mistakes, use | References |
|---|---|---|---|---|
| **Animation state machine + crossfade** | Ad-hoc `play()` calls generate impossible combinations and abrupt transitions. | Own state centrally; request transitions; use `AnimationMixer` actions and controlled crossfades. | Cheap. Avoid making animation state equal gameplay state; an animation can visually lag authoritative combat state. Three's `AnimationMixer` provides action playback, blending and global `timeScale`. citeturn5view3 |
| **Additive layers** | Full-body clips explode combinatorially when locomotion must coexist with recoil, breathing, aim offsets, damage reactions, etc. | Base locomotion + additive upper-body/recoil/lean layers with masks or separately authored tracks. | Bone evaluation cost is usually modest. Bad additive reference poses create grotesque drift. Three supports additive animation blend mode. citeturn5view3 |
| **Procedural secondary motion** | Antennas, cloth-like accessories, weapon follow-through and body lean often need responsiveness that prebaked clips cannot predict. | Spring or critically damped variables driven by velocity/acceleration; apply after primary animation. | Tiny. Never feed unbounded frame delta into springs. Bruno used opposite car acceleration plus restoring force to animate the original portfolio car's antenna rather than adding another physics body. citeturn20view0 |
| **Hit-stop / hit-pause** | Impact can disappear between frames. Briefly delaying visual progression lets the brain register pose and collision. | Freeze or strongly reduce animation/gameplay timescale for authored milliseconds while keeping UI/camera/audio channels selectively alive. | Free-to-cheap. Long pauses feel like frame drops. Separate simulation timescales rather than freezing every subsystem indiscriminately. `AnimationMixer.timeScale` supports animation-level pausing/slowdown. citeturn5view3 |
| **Event-marked attack timeline** | Hard-coded `setTimeout`s make animation, damage, VFX and SFX drift apart. | Attack asset stores normalized/time events: anticipation, trail-on, hitbox-on, contact, hitbox-off, cancel-open, recovery. Runtime emits semantic events. | Small infrastructure cost; huge payoff. Never make rendering FPS determine combat windows. |
| **Input buffer + grace windows** | A valid player intention arriving a few milliseconds before a state becomes legal otherwise gets discarded and feels “unresponsive.” | Timestamp semantic actions. When a transition opens, accept a recent compatible action. Use the same model for jump grace/coyote windows. | Trivial. Do not make windows so broad that controls feel automated. |
| **Fixed simulation + interpolated rendering** | Variable render frame time changes physics and creates jitter; fixed simulation alone can still visually stutter. | Accumulate real time; consume fixed steps; interpolate previous/current visual state with `alpha = accumulator / fixedDt`. | Moderate. Cap accumulated time to avoid spiral-of-death. This is the established fixed-step/interpolation solution described by Glenn Fiedler. citeturn15search11turn17search3 |
| **Pose/VFX/audio exaggeration instead of raw speed** | “The sword doesn't feel fast” is often not an animation-speed problem. | Strong anticipation → accelerated active pose → short held contact silhouette + trail + transient SFX + hit-stop + directional particles + camera impulse. | Mostly artistic. Increasing clip speed alone tends to delete readability. |

A Counterstance loop should therefore look more like this than “everything gets RAF delta”:

```ts
const FIXED_DT = 1 / 60;
const MAX_FRAME = 0.1;
const MAX_STEPS = 5;

let accumulator = 0;
let previous = captureSimulationState();

renderer.setAnimationLoop((timeMs) => {
  timer.update(timeMs);

  const frameDt = Math.min(timer.getDelta(), MAX_FRAME);
  input.sample();                 // Sample as early as possible.
  accumulator += frameDt;

  let steps = 0;

  while (accumulator >= FIXED_DT && steps++ < MAX_STEPS) {
    previous = captureSimulationState();

    input.commitForTick();
    gameplay.prePhysics(FIXED_DT);
    physics.step(FIXED_DT);
    gameplay.postPhysics(FIXED_DT);
    events.flushSimulationEvents();

    accumulator -= FIXED_DT;
  }

  // Avoid an unrecoverable catch-up spiral.
  if (steps === MAX_STEPS) accumulator = 0;

  const alpha = accumulator / FIXED_DT;

  visuals.interpolate(previous, simulation, alpha);
  camera.update(frameDt);         // Visual system.
  vfx.update(frameDt);            // Visual system.
  audio.update(frameDt);
  renderPipeline.render();
});
```

Three's newer `Timer` is useful here because it updates once and returns consistent deltas within a simulation step, and it can integrate with the Page Visibility API to avoid giant deltas after a tab has been hidden. citeturn13search9

The bigger lesson is **do not conflate simulation time, animation time, cinematic time and wall-clock time**. Once hit-stop, pause menus, slow motion, dialogue and background-tab suspension exist, one global `delta` becomes a trap.

**Rendering, VFX, lighting and post effects**

| Technique | Problem and why it works | Implementation sketch | Cost, mistakes, use | References |
|---|---|---|---|---|
| **GPU particles** | Thousands of independently updated JS objects overwhelm CPU/object-management long before the GPU is full. | Store position/velocity/life in storage buffers; advance with WebGPU compute/TSL; draw instances from GPU data. | Excellent at large counts. More complexity and harder readback/debugging. TSL explicitly integrates compute functionality, and Three's renderer can compile and dispatch compute nodes. citeturn2view2turn14search9 |
| **Instanced VFX particles** | You need hundreds or low thousands, but compute would be overengineering. | One geometry/material, instance transforms/attributes, optional CPU pool. | Often the browser-game sweet spot. `InstancedMesh` exists specifically to reduce draw calls for identical geometry/material. citeturn4view1 |
| **Trails/ribbons** | Fast blades/projectiles disappear between frames. Motion needs a continuous visual history. | Keep recent attachment-point pairs in a ring buffer; generate strip vertices or GPU-expand segments; age opacity/width. | Low to moderate. Never allocate geometry every frame; reuse buffers. |
| **Selective bloom** | Global bloom destroys contrast; bright VFX and emissive accents benefit from controlled glow. | Use emissive/MRT data or material masks, threshold intentionally, then composite. | Moderate fill/bandwidth cost. Bloom should communicate energy/light, not become universal Vaseline. Three provides WebGPU emissive bloom examples and MRT-friendly post infrastructure. citeturn7search15turn13search16 |
| **GTAO / SSAO** | Objects lack contact and creases, especially in simple lighting. | Derive AO from depth/normals; denoise; use temporal data only where stability warrants it. | Screen-space bandwidth and artifacts near offscreen geometry. GTAO is the more physically grounded option, but it remains limited by screen-space depth representation. citeturn6search0 |
| **Baked/contact/blob shadows** | Full dynamic shadow maps are frequently an expensive way to achieve “this object touches the floor.” | Bake static shadowing; use small projected/blob quads beneath dynamic objects; reserve true dynamic maps for heroes if needed. | Extremely efficient. Fake shadows fail on complex receiving geometry. Bruno's original portfolio combined baked static shadows and textured dynamic shadow planes. citeturn20view0 |
| **Matcaps / stylized material cheats** | Physically based lighting is unnecessary when the art direction wants stable graphic shading. | Matcap or custom view-normal mapping, gradient/ramp lighting, authored rim terms. | Very cheap. Lighting remains camera-relative and won't respond realistically to lights. Bruno explicitly chose matcaps and described the lack of conventional lights/shadows as an illusion. citeturn20view0turn20view2 |
| **Fake bounce / ground tint** | Characters look detached because the scene lacks bounced environment color. | Based on height above ground and downward-facing normal, mix in floor/environment tint. | Nearly free. Limit range and strength. Bruno used this exact style of fake floor bounce rather than expensive indirect lighting. citeturn20view0 |
| **LUT / intentional color grade** | A pile of individually attractive materials often lacks image-level cohesion. | Apply color grade late in post, after physically meaningful HDR operations and before/with correct output transform. | Small. Do not use it to hide broken exposure/color-management. Three's new post stack explicitly manages tone mapping and color-space conversion. citeturn13search16 |
| **Fog/atmospheric depth** | Large scenes look flat and distant detail wastes fill/clarity. | Height/distance fog; optionally tint with environment/light direction. | Cheap to moderate. Excessive transparent volumetrics become expensive quickly. |
| **Decals/projected marks** | Impact marks, blood, scorch and environmental history need attachment without duplicating authored meshes. | Decal geometry or projected material technique; pool marks and cap lifetime/count. | Overdraw and z-fighting. Use bounded budgets. |
| **Shader deformation** | CPU-updating hundreds of grass blades, flags, snow or foliage is wasteful. | Shared TSL vertex deformation from time, world position, wind texture/noise and local interaction fields. | Excellent GPU trade. Avoid unique uniforms/materials per object. |

Bruno's old portfolio is a particularly useful case study in **spending GPU budget on what the eye needs, not what the real world contains**. In 2019 he explicitly chose no conventional lights/shadows, matcaps, baked and fake shadows, fake bounce and cheap postprocessing while retaining physics and interaction—the features users actually touched. citeturn20view0

That philosophy is more valuable than copying the exact shaders.

**Audio, UI and interaction**

| Technique | Problem and why it works | Implementation sketch | Cost, mistakes, use | References |
|---|---|---|---|---|
| **Collision sound variation** | Replaying one identical impact sample exposes the simulation immediately. | Choose from a sample family; derive gain from impulse/relative velocity; apply modest random pitch/rate; enforce cooldown and global voice cap. | Very cheap. Excessive random pitch becomes cartoonish. Bruno publicly describes essentially this system: collision velocity, random samples, randomized volume/rate and simultaneous-sound limits. citeturn20view0 |
| **Layered transients** | One sample usually cannot simultaneously communicate material, weapon identity, weight and cinematic impact. | Trigger layers such as transient crack + material body + low-frequency thump + sweetener; vary by event magnitude. | More voices/assets. Implement voice priority and ducking. GDC audio material repeatedly emphasizes dynamic mixing and focus/clarity in interactive sound. citeturn9search6turn9search12 |
| **Spatial audio where spatial information matters** | UI sounds and combat sweeteners do not all benefit from world attenuation, but positional threats do. | Attach Three `PositionalAudio` or Web Audio panners to emitters; listener usually follows camera; use distance/cone models deliberately. | Usually modest. Over-spatializing everything muddies important cues. Three supports positional panning, distance models and directional cones. citeturn13search5turn13search23 |
| **Audio buses and ducking** | Twenty independently loud sounds produce noise rather than impact. | Route SFX/music/dialogue/ambience into buses; semantic events temporarily duck competing categories. | Tiny CPU cost. Avoid extreme compressor pumping. Interactive mixes need prioritization because the player cannot predict what events overlap. citeturn9search12 |
| **Semantic action mapping** | Keyboard, gamepad, touch and accessibility mappings should not leak into gameplay logic. | Devices → normalized controls → actions (`Attack`, `Parry`, `Interact`) → input buffer. | Small upfront cost. Never scatter `KeyboardEvent.code` through game systems. Bruno's current portfolio maps keyboard/mouse, touch and gamepad to equivalent game functionality. citeturn18search4 |
| **Diegetic affordances + fallback UI** | Experimental 3D interfaces fail when users cannot discover what is interactive. | Environment communicates path/boundary/interaction, but explicit prompts appear contextually when needed. | Design work rather than runtime cost. Bruno's original portfolio used floor paths, physical boundaries, panels and expanding interactive areas, then added instructions when testing showed non-gamers missed controls. citeturn20view0 |
| **DOM for text-heavy UI** | Rendering every label/dialogue element as textured 3D geometry creates accessibility, layout and typography problems. | Project 3D anchor into screen coordinates; keep actual dialogue/menu/UI in DOM unless it genuinely belongs in-world. | Minor synchronization cost. Avoid thousands of DOM labels. |
| **Audio activation gate** | Browsers can block audible autoplay before a permitted user gesture. | First meaningful interaction resumes `AudioContext` and starts audio systems; make activation part of onboarding rather than an error state. | No meaningful runtime cost. Autoplay rules vary, so treat audio activation as lifecycle state. citeturn11search16 |

Bruno turned a browser constraint into presentation: his old portfolio's start interaction also became an opportunity for a loader and intro sequence. citeturn20view0 That is a useful design principle in general:

> **When the platform forces a pause, handshake or loading state, make it feel authored.**

## Bruno Simon: what is actually worth copying

Bruno's work is often reduced to “cute car + Three.js.” That misses almost everything useful.

His 2019 case study says his initial goals were for the project to be **original, entertaining, playable and understandable**. The experience introduces the car by dropping it into the world with a bounce, places it where the user is likely to collide with the portfolio title, uses tiles as paths, walls as boundaries and interaction zones that respond visibly. In other words, the opening is a tutorial without looking like a tutorial. citeturn20view0

That gives us the first principle:

**Teach mechanics through consequence, not documentation.**

Counterstance should look for similar opportunities. The first parryable attack should *teach parry timing through staging*. The first destructible prop should invite destruction. The first interactable should react before the player presses interact. A tutorial overlay is the fallback—not the only pedagogy.

The second principle is even more important:

**Make the interaction model itself part of the identity.**

In Bruno's portfolio, navigating the information is the technical demonstration. Driving is not a minigame bolted onto a portfolio; it is the portfolio's navigation language. The current version preserves that identity and expands it with boost, braking, jumping, hydraulics, racing, achievements, gamepad/mobile controls and discoverable world elements. citeturn18search4

For Counterstance, this translates to: do not reserve satisfying systems for combat-only “content.” If movement, parrying, stance changes, destruction or traversal are core pleasures, let them manipulate menus, environments, transitions and narrative beats where appropriate.

The third principle is:

**Fake what players cannot interrogate; simulate what they can touch.**

Bruno spent relatively little on physically correct lighting in the original portfolio and considerably more on physics, reactions, camera feel and sound. Static shadows were baked. Moving ones were textured planes. Bounce light was a normal/height cheat. Matcaps replaced conventional lighting. But when the player smashed into a wall, the wall actually reacted. citeturn20view0

That gives Claude a strong decision rule:

> If the player can manipulate it and judge cause/effect, favor coherent simulation.  
> If it is primarily perceived as an image, first ask whether an illusion produces the same perceptual result.

For a browser game, this is an extraordinarily powerful budget allocation strategy.

The fourth principle is:

**Tune systems in context, continuously.**

Bruno says he maintained a debug GUI throughout development to tune color, gravity, speed, mass and other values, and kept tweaking until the end. He recommended disabling such tooling for normal production use while retaining a debug activation path. citeturn20view0

This is not a minor workflow detail. The difference between a mediocre and beloved camera often consists of numbers: damping, lag, threshold, impulse frequency, FOV response, recovery speed. The difference between satisfying combat and mush may be a 50 ms buffer, a 35 ms hit-stop, a different particle cone and a 2 dB transient change. These values need to be changed **while playing**, not buried in source constants requiring a rebuild.

Every feel-sensitive Counterstance feature should therefore expose tunables:

```ts
export const combatFeel = liveConfig.group("Combat Feel", {
  lightHitStopMs:  { value: 32,  min: 0, max: 100 },
  heavyHitStopMs:  { value: 58,  min: 0, max: 140 },
  cameraKick:      { value: 0.16, min: 0, max: 1 },
  parryPitch:      { value: 1.05, min: 0.5, max: 2 },
  trailFadeMs:     { value: 95,  min: 20, max: 400 },
});
```

The fifth principle is:

**Performance decisions can become art direction.**

The original no-light/matcap aesthetic was not simply “optimization”; it became the recognizable visual language. On mobile Bruno removed blur, capped pixel ratio and disabled automatic matrix updating where appropriate. citeturn20view0

His current portfolio is substantially more ambitious technically: the public site identifies Three.js + TSL with WebGPU/WebGL rendering, Rapier physics and Howler audio, and makes the source and Blender files available publicly. citeturn18search4 The course's current public curriculum likewise covers WebGPU/TSL, post-processing, instances, particle physics and GPU-oriented techniques rather than treating WebGPU as a peripheral experiment. citeturn19search12turn18search5

The sixth principle, visible particularly in the current source, is:

**Order is architecture.**

The public repository documents an unusually explicit frame schedule: time and inputs first; vehicle/player pre-physics work; physics; object/vehicle/player post-physics updates; camera/view; world/cycles/weather/zones; environment effects; instancing; audio/notifications; rendering; and finally monitoring. citeturn2view0

Claude should internalize this. A game update loop is **a dependency graph disguised as a sequence of functions**.

Bad:

```ts
player.update(dt);
enemy.update(dt);
particles.update(dt);
camera.update(dt);
physics.step(dt);
// ...whatever happened to be added next
```

Better:

```ts
scheduler.stage("input",           0, sampleInputs);
scheduler.stage("gameplay.pre",   10, gameplayPrePhysics);
scheduler.stage("physics",        20, stepPhysics);
scheduler.stage("gameplay.post",  30, gameplayPostPhysics);
scheduler.stage("animation",      40, resolveAnimation);
scheduler.stage("camera",         50, updateCamera);
scheduler.stage("vfx",            60, updateVfx);
scheduler.stage("audio",          70, updateAudio);
scheduler.stage("renderPrep",     80, prepareRendering);
scheduler.stage("render",         90, render);
scheduler.stage("telemetry",     100, collectTelemetry);
```

Now camera never sometimes sees last frame's physics and sometimes this frame's physics simply because a developer moved an `update()` call.

The seventh principle is:

**Polish emerges from coordinated micro-feedback.**

Bruno's collision system combined actual physics contact, velocity-dependent sound, multiple sample variants, playback-rate/volume variation and voice limiting. His intro synchronized an unusual sound with the world rising into view. Reversing and braking altered car lights. Tiles were varied to avoid obvious repetition. Easter eggs rewarded curiosity. citeturn20view0

None of those individually explains why people remember the experience. Their **agreement** does.

For Claude, define “game feel” as:

\[
\text{Feel} \approx
\text{input response}
+ \text{motion}
+ \text{camera}
+ \text{visual reaction}
+ \text{audio}
+ \text{timing}
+ \text{environmental consequence}
\]

A mediocre implementation usually tries to compensate for weak coordination by making one term enormous—giant screenshake, gigantic bloom, excessive particles, deafening SFX.

A good implementation makes all six or seven terms say the same thing.

**A Bruno-inspired impact recipe for Counterstance**

```ts
combatEvents.on("hitConfirmed", (hit) => {
  // Authoritative gameplay.
  damage.apply(hit);

  // Perception layers react to the same semantic event.
  hitStop.request(hit.weight === "heavy" ? 0.055 : 0.030);
  cameraImpulses.emit(fromHit(hit));
  trails.punch(hit.weaponTrailId);
  impactVfx.spawn(hit.material, hit.point, hit.normal, hit.energy);
  decals.request(hit.material, hit.point, hit.normal);
  audio.playImpact({
    material: hit.material,
    intensity: hit.energy,
    position: hit.point,
  });
});
```

The important part is not the functions. It is that **damage code does not manually manipulate bloom, camera quaternion, Howler instances and particle meshes**. One semantic event is interpreted by specialized presentation systems.

One final Bruno lesson comes from something less glamorous: his current public asset process includes a build/compression step rather than asking artists to hand-optimize every final file. The repository documents post-export processing for GLB/textures and uses GPU-oriented compressed texture tooling. citeturn2view0

That is the mature pattern:

> **Artists export source-quality assets. Build tooling produces runtime-quality assets.**

Do not force Blender authors to remember fifteen engine-specific optimization rituals manually.

## WebGPU, post-processing and performance decisions

WebGPU changes some old web-graphics recommendations, but it does **not** repeal the fundamentals: draw calls matter, bandwidth matters, overdraw matters, synchronization matters, memory lifetime matters and pixels remain expensive.

The WebGPU specification is explicitly designed around modern GPU rendering and compute APIs. Three's modern renderer can expose WebGPU or WebGL2 backends, and Three's TSL system lets material/shader graphs target the appropriate shading language rather than requiring applications to own separate WGSL and GLSL implementations. citeturn10search12turn4view0turn2view2

**WebGPU-era rules Claude should know**

| Older habit | Better modern default | Why |
|---|---|---|
| Hack shader strings through `onBeforeCompile()` whenever a material needs customization | Prefer **TSL / NodeMaterial** for new WebGPURenderer work | String injection becomes brittle as material complexity grows; TSL provides composable graph expressions and can produce renderer-appropriate shader output. citeturn2view2 |
| Build every WebGPU post effect as another handcrafted render target/pass | Prefer **WebGPURenderer's `RenderPipeline` + TSL composition** | The current post stack has built-in MRT support and can combine compatible effects to reduce passes. citeturn13search16 |
| Emulate general computation through fullscreen fragment-shader ping-pong because WebGL has no compute | Use **storage buffers + WebGPU compute/TSL compute** when the workload justifies it | WebGPU exposes actual compute; Three's renderer exposes compute dispatch. citeturn10search12turn14search9 |
| Upload/compile a shader or texture the first time an enemy/VFX appears | **Prewarm it** | Three provides `compileAsync()`, `compileComputeAsync()` and texture initialization specifically to prevent first-use stutters. citeturn14search9 |
| Use a separate `Mesh` for every repeated prop | `InstancedMesh` or `BatchedMesh` | Both exist to reduce draw calls; choose based on whether geometry is shared. citeturn4view1turn4view2 |
| Assume WebGPU means “all browsers now support it” | Keep a feature/fallback strategy | As of October 1, 2026, MDN still does not classify WebGPU as Baseline. citeturn10search6 |
| Treat GPU output attachments as “free” | Pack MRT formats deliberately | Three's WebGPU post guide explicitly calls out attachment precision and bandwidth; using RGBA8 rather than RGBA16 where precision is unnecessary can substantially reduce attachment bandwidth/storage. citeturn13search16 |

One old “hack” that is **not obsolete** is baking. WebGPU gives you a better GPU; it does not make it rational to dynamically calculate something that never changes.

### Post-processing choices

| Technique | Strength | Weakness | Counterstance default |
|---|---|---|---|
| **FXAA** | Extremely simple and cheap; catches geometric edge aliasing in screen space. | Can soften fine detail; does not solve temporal shimmer. | Low quality / fallback tier. Three's WebGPU post docs specifically support FXAA and note its required placement relative to output color conversion. citeturn13search16 |
| **SMAA** | Better morphological edge reconstruction than very simple post AA and remains lightweight. | Still primarily spatial; cannot reconstruct missing temporal samples the way temporal techniques can. | Good non-temporal “crisp” option. SMAA's authors designed it as a practical image-based antialiasing family. citeturn6search6 |
| **MSAA** | Excellent geometric-edge quality without temporal history; predictable. | Multisampling costs memory/bandwidth and does not solve every shader/alpha/temporal alias. | Strong default where renderer sample budget permits it; Three's renderer exposes MSAA options directly. citeturn14search9 |
| **TRAA / temporal AA** | Uses history plus depth/velocity, allowing much better temporal stability on subpixel geometry and motion. | Ghosting, disocclusion handling, motion vectors, history rejection and camera jitter become engineering concerns. | High tier after motion-vector correctness is proven. Three's WebGPU post system exposes velocity MRT data and a TRAA node path. citeturn13search16 |
| **SSAA / render-scale supersampling** | Conceptually simple and very high quality. | Brutally pixel-expensive. | Screenshot mode or powerful desktop tier, not baseline. Three ships WebGPU SSAA examples. citeturn7search19 |

Do not choose TAA because “modern games use TAA.” Choose it when **temporal aliasing is actually your dominant image defect and you are prepared to maintain correct motion/history data**. An action game with sharp stylized art may legitimately prefer MSAA/SMAA at native resolution if that produces the intended look.

### Ambient-occlusion choices

| Technique | Best use | Cost/artifacts | Recommendation |
|---|---|---|---|
| **Baked AO** | Static environments/assets | No dynamic contact response; almost free runtime | Use aggressively where geometry is static. |
| **Simple SSAO** | Broad cheap screen-space grounding | Halo/noise; screen-space limitations | Low/mid tier when adequate. |
| **GTAO / XeGTAO-style approach** | Higher-quality dynamic screen-space grounding | More bandwidth/work; still cannot know hidden/offscreen geometry | Preferred dynamic AO if profiling says it is affordable. Intel's reference XeGTAO implementation emphasizes both physical improvements and the bandwidth/depth-buffer limitations inherent to the technique. citeturn6search0 |
| **Contact/blob shadow** | Feet, wheels, props, stylized characters | Local rather than global AO | Often gives more perceptual value per millisecond than full-screen AO. |

Do not reflexively stack AO + contact shadows + heavy shadow maps. **Grounding is the objective; three overlapping algorithms are not.**

### Particles

| Strategy | CPU | GPU | Flexibility | Use when |
|---|---:|---:|---|---|
| Individual `Mesh` objects | High | Moderate | Easy initially | Almost never beyond tiny decorative counts |
| CPU pool + `InstancedMesh` | Moderate-low | Low/moderate | Excellent | Dozens to low thousands; CPU collision/event logic matters |
| CPU data + `BufferGeometry` | Low/moderate | Low | Good | Custom billboard/trail systems |
| GPU compute + instances/storage | Very low per-particle CPU | Potentially high but scalable | Excellent for massive simulations | Snow, sparks, fields, debris visuals, flock-like VFX, tens of thousands+ |
| GPU compute with frequent CPU readback | **Bad** | Bad synchronization | Misleading | Avoid unless readback is genuinely necessary |

WebGPU compute does not mean “put all gameplay physics on GPU.” The CPU needs authoritative combat data. GPU compute is ideal when **the CPU does not need every particle's answer back each frame**. Three explicitly supports GPU compute and storage-buffer workflows through its current renderer/TSL stack. citeturn14search9turn2view2

### Instancing, batching and merging

| Technique | Objects | Geometry | Material | Per-object transform | Culling | Best case |
|---|---|---|---|---|---|---|
| `InstancedMesh` | Many | Same | Same | Yes | Manageable | Trees, grass clumps, repeated props, particles |
| `BatchedMesh` | Many | Can differ | Same | Yes | Per-object culling/sorting support | Many related static/semi-static objects sharing a material |
| Merged geometry | Effectively one | Combined | Usually constrained | No independent transform afterward | Whole merged region | Truly static chunks |
| Individual meshes | Few | Any | Any | Yes | Natural | Unique heroes/interactables |

Three's documentation specifically describes `InstancedMesh` as reducing draw calls for repeated geometry/material and `BatchedMesh` as reducing draw calls while allowing different geometries sharing a material. `BatchedMesh` also provides per-object frustum-culling/sorting behavior. citeturn4view1turn4view2

The mistake Claude should avoid is asking:

> “How can I reduce the number of objects?”

Ask instead:

> “How many render submissions, material/program changes, vertices, pixels and bytes am I paying for?”

Scene-graph object count and draw-call count are correlated but not identical.

### Asset compression and runtime memory

Three's loader stack already supports the important pieces:

`GLTFLoader` supports glTF extensions including Draco, Meshopt, KTX2/Basis, GPU instancing, WebP and AVIF-related workflows; `KTX2Loader` handles GPU-friendly KTX2/Basis textures; `DRACOLoader` trades decoding work for smaller geometry payloads. citeturn5view0turn5view1turn5view2

The critical distinction is:

> **Download size is not VRAM size.**

A beautifully compressed PNG may decode to a large uncompressed GPU texture. GPU-native compressed textures are therefore particularly valuable on memory/bandwidth-constrained devices. KTX2/Basis exists specifically to transport and transcode texture data into formats supported by the target GPU. citeturn5view0

Also note the runtime lifecycle trap: Three's `GLTFLoader` documentation explicitly warns that image bitmaps are not automatically garbage-collected merely because object references disappear; GPU/browser resources require deliberate disposal/lifetime management. citeturn5view2

### Dynamic resolution and quality scaling

Never blindly do:

```ts
renderer.setPixelRatio(window.devicePixelRatio);
```

A device-pixel ratio above one increases physical render dimensions in both axes; therefore, as a geometric consequence, pixel workload can rise roughly with the square of render scale. Browser devices commonly report DPR values above one. citeturn11search9

Use a quality policy:

```ts
const quality = detectInitialQuality();

const pixelRatio = Math.min(
  window.devicePixelRatio,
  quality === "high" ? 2.0 :
  quality === "medium" ? 1.5 :
  1.0
);

renderer.setPixelRatio(pixelRatio);
```

Then adapt based on **frame-time history**, not one bad frame:

```ts
qualityGovernor.observe({
  cpuMs,
  gpuMs,
  frameMs,
});

if (qualityGovernor.sustainedGpuPressure()) {
  qualityGovernor.reduceRenderScale();
} else if (qualityGovernor.longStableWindow()) {
  qualityGovernor.tryIncreaseRenderScale();
}
```

A good browser game cares about **sustained thermals and frame pacing**, not merely the FPS displayed during the first ten seconds.

## Unknown unknowns: the infrastructure you notice only after you need it

This is where I would most strongly steer Claude away from “just implement the feature.”

### Explicit simulation and presentation worlds

Three.js objects should not automatically become authoritative gameplay state.

A combatant can have:

```text
SimulationTransform
    authoritative position/orientation for gameplay

PhysicsTransform
    rigid-body/collider representation

RenderTransform
    interpolated/smoothed visual state

AnimationPose
    visual skeletal state

CameraPresentation
    may lag, anticipate or exaggerate all of the above
```

This separation prevents one of the ugliest game bugs: gameplay data reading an intentionally smoothed visual transform.

The fixed-timestep literature explicitly motivates separating simulation rate from render rate, with interpolation producing visual state between simulation ticks. citeturn15search11

### The update scheduler is an engine feature

Bruno's current source is unusually instructive here because its ordered stages expose dependencies rather than letting every class subscribe arbitrarily to `requestAnimationFrame`. citeturn2view0

Counterstance should establish ordering early:

```text
Collect raw input
↓
Resolve semantic actions / input buffer
↓
Gameplay decisions / AI
↓
Pre-physics movement
↓
Physics
↓
Post-physics gameplay / collisions / hit confirmation
↓
Animation state
↓
Gameplay event dispatch
↓
Camera
↓
VFX + audio
↓
Render interpolation / visibility
↓
Render
↓
Telemetry
```

Random event-listener registration order is not a game loop.

### Resource ownership and disposal

Three.js does not magically know when your level no longer needs a geometry, material, render target or texture. Its modern renderer itself exposes `dispose()`, while loaders and textures have their own lifecycle concerns. citeturn14search9turn5view2

Create explicit ownership:

```ts
class ResourceScope {
  private disposables = new Set<{ dispose(): unknown }>();

  own<T extends { dispose(): unknown }>(value: T): T {
    this.disposables.add(value);
    return value;
  }

  dispose(): void {
    for (const resource of this.disposables) {
      resource.dispose();
    }

    this.disposables.clear();
  }
}
```

A level/zone/VFX family owns a scope. Unloading it disposes the scope.

Claude should never assume:

```ts
scene.remove(mesh);
// therefore memory is free
```

It often is not.

### Warmup is part of loading

Shader compilation and texture GPU upload are runtime operations unless you intentionally move them earlier. Three's current renderer explicitly exposes `compileAsync()` for avoiding shader compilation stutter, `compileComputeAsync()` for compute programs and texture initialization to prevent first-use decode/upload lag. citeturn14search9

Build a **warmup manifest**:

```ts
await assets.loadZone("arena-01");

await Promise.all([
  renderer.compileAsync(zoneRoot, gameplayCamera),
  renderer.compileAsync(vfxLibrary.warmupScene, gameplayCamera),
]);

for (const texture of zoneTextures) {
  renderer.initTexture(texture);
}

await vfxLibrary.prewarm([
  "sword-spark",
  "parry-flash",
  "heavy-hit",
  "dust-kick",
]);
```

The most important effect in the game should not be compiled for the first time during the boss finisher.

### Pool transient objects, not everything

Object pooling is a mature optimization pattern specifically for frequently created/destroyed entities such as particles and sounds. It reduces allocation/deallocation churn, though overlarge pools waste memory and pooled objects must clear stale references correctly. citeturn17search4

Pool:

- impact instances,
- transient lights,
- audio voices,
- decals,
- projectile presentation,
- ribbon/trail segments,
- frequently reused scratch vectors/arrays in hot loops.

Do **not** create a universal pool abstraction for every class in the game. Pool based on measured lifecycle pressure.

### Debug visualization is gameplay infrastructure

A serious Counterstance debug HUD should be capable of showing:

```text
Simulation
  fixed tick rate
  accumulator
  simulation step count
  event count
  dropped/capped catch-up frames

Combat
  current state
  buffered input
  cancel windows
  active hitboxes / hurtboxes
  hit-stop
  invulnerability
  target lock

Animation
  active actions
  weights
  normalized times
  root-motion delta

Camera
  state
  focus target
  dead/soft zones
  look-ahead point
  collision rays
  FOV
  active impulses

Renderer
  frame time
  GPU/CPU timing
  draw calls
  triangles
  render scale
  active lights/shadows
  texture/resource counts

Physics
  active bodies
  sleeping bodies
  contacts
  collider shapes

Audio
  active voices
  bus levels
  dropped low-priority sounds
```

Three exposes renderer statistics specifically for debugging/monitoring through `renderer.info`. citeturn14search9

Bruno's own 2019 retrospective identifies live debug controls as essential to finding the right gravity, speed, mass, colors and other feel values. citeturn20view0

This is one of the highest-return “unknown unknowns” in the entire document.

### Record inputs and replay bugs

Counterstance should eventually be able to save:

```ts
type ReplayTick = {
  tick: number;
  actions: PackedActionState;
};

type Replay = {
  version: number;
  initialSeed: number;
  initialStateId: string;
  ticks: ReplayTick[];
  checkpoints?: StateHash[];
};
```

Then a bug report can become:

> load scene + seed + input sequence → reproduce.

Fully deterministic floating-point physics across browsers/hardware is a much harder promise; Glenn Fiedler's work explicitly distinguishes fixed stepping from the stronger requirements of deterministic lockstep. citeturn15search11turn15search21

So the goal need not initially be “perfect lockstep.” The immediate value is:

- repeatable inputs,
- deterministic PRNG where practical,
- periodic state hashes,
- event logs,
- rewindable test encounters.

That gives Claude a way to debug actual behavior instead of interpreting descriptions like “sometimes the enemy teleports after the third parry.”

### Physics needs cheap proxies and sleep

Render geometry is usually terrible collision geometry.

Bruno's original portfolio used simple physical primitives corresponding to richer render models, then synchronized visuals from those bodies. He also discovered a long-session slowdown because Cannon bodies were not sleeping as he expected and remained involved in collision work. citeturn20view0

This translates directly:

> **Collision representation is authored for gameplay and physics cost, not visual fidelity.**

Counterstance needs debug rendering for collider proxies so bad collision authoring is immediately visible.

### Device and page lifecycle are engine states

A web game can:

- lose focus,
- be backgrounded,
- resume after seconds or minutes,
- have audio suspended,
- lose/recreate graphics resources,
- change orientation,
- change viewport,
- encounter memory pressure,
- change input devices.

Three's `Timer` explicitly addresses huge deltas from page inactivity through the Page Visibility API. citeturn13search9 WebGPU itself has explicit device-loss semantics, and applications should not assume a GPU device remains valid forever. citeturn10search12

Model lifecycle explicitly:

```text
BOOTING
LOADING
READY
PLAYING
PAUSED
BACKGROUND
RESTORING
DEVICE_LOST
ERROR
```

Do not scatter `document.hidden` checks through gameplay classes.

### GPU synchronization is dangerous

A powerful GPU compute system can become slower than a CPU system if every frame does:

```text
CPU → dispatch GPU → wait → read GPU → CPU decision → GPU render
```

Three exposes GPU readback operations and synchronization APIs precisely because those are asynchronous GPU workflows, not ordinary local-memory accesses. citeturn14search9

The rule:

> **Keep GPU-owned simulation GPU-owned whenever possible. Read back summaries, not oceans of per-particle state.**

Gameplay-critical enemies belong on CPU unless there is an extremely compelling architecture.

### WebGPU capability negotiation should be intentional

The WebGPU API exposes adapter/device features and limits rather than promising identical capabilities everywhere. citeturn10search6turn10search12

Therefore avoid:

```ts
if (navigator.gpu) {
  // maximum everything
}
```

Prefer quality/capability policy:

```ts
type RenderCapabilities = {
  backend: "webgpu" | "webgl2";
  highTier: boolean;
  computeVfx: boolean;
  temporalAA: boolean;
  highPrecisionPost: boolean;
};

const caps = await detectCapabilities();
const profile = chooseQualityProfile(caps, savedUserPreference);
```

Three's own current renderer allows feature queries and backend selection/fallback behavior. citeturn14search9turn4view0

### Native engines are a checklist of missing conveniences

Counterstance does not need to recreate Unity or Unreal. But Claude should notice when it is accidentally recreating one of their mature systems badly.

| Native-engine convenience | Counterstance-sized equivalent |
|---|---|
| Cinemachine virtual cameras | `CameraDirector + CameraRig + CameraModifier` |
| Cinemachine dead/soft zones | Reusable screen-space framing constraint |
| Cinemachine target groups | Weighted `CameraTargetGroup` |
| Cinemachine/Unreal impulses | `CameraImpulseBus` |
| Animator/AnimationTree | Gameplay animation state + layered mixer controller |
| Sequencer/Timeline | Lightweight authored event timeline |
| Unreal Niagara / Unity VFX Graph | VFX library + pooled emitters + GPU particle backend |
| Audio mixer | Bus graph + priorities + ducking + voice caps |
| Asset importer | `tools/build-assets.ts` |
| Profiler | Debug HUD + sampled frame subsystem timings |
| Render pipeline assets | Declarative quality/post profile |
| Engine object lifetime | Resource scopes / asset-reference management |
| Replay/network tooling | Fixed ticks + input recorder + state hash |
| Editor gizmos | Debug geometry overlay and browser dev panel |
| LOD groups | `THREE.LOD` + hysteresis + authored thresholds |

Three's own `LOD` supports hysteresis specifically to reduce annoying transitions around boundaries. citeturn4view3 Camera systems such as Cinemachine already prove the usefulness of dead zones, soft zones, predictive framing, groups, state cameras and impulses; those ideas are engine-agnostic and worth reproducing in a small, purpose-built form. citeturn12search4turn12search8

The lesson is not “port Unity to JavaScript.”

It is:

> **When native engines independently converge on the same abstraction, assume there is probably a reason.**

## Authoring, narrative and runtime architecture

The biggest architecture upgrade I would make for Counterstance is to stop treating animation, audio, VFX, camera and combat timing as separate authoring problems.

They are all **time-based presentation of gameplay semantics**.

Build one vocabulary.

An attack definition might be:

```ts
const heavyCounter: AttackDefinition = {
  id: "heavy-counter",
  animation: "counter_heavy_01",

  windows: {
    movementLock: [0.00, 0.62],
    hitbox:       [0.31, 0.38],
    cancel:       [0.51, 0.68],
  },

  events: [
    { at: 0.08, type: "sfx",        id: "blade-whoosh-pre" },
    { at: 0.24, type: "trail",      id: "sword", action: "start" },
    { at: 0.31, type: "hitbox",     id: "weapon-main", action: "enable" },
    { at: 0.31, type: "cameraKick", preset: "heavy-forward" },
    { at: 0.38, type: "hitbox",     id: "weapon-main", action: "disable" },
    { at: 0.42, type: "trail",      id: "sword", action: "stop" },
  ],
};
```

On confirmed contact, a *second* semantic sequence can play:

```ts
const heavyHitFeedback: FeedbackPreset = {
  hitStopMs: 55,
  cameraImpulse: "heavy-contact",
  impactVfx: "steel-heavy",
  sound: "blade-heavy-contact",
  timeScalePunch: 0.18,
};
```

That distinction is important:

**attack timeline** = what the attacker attempts.

**contact response** = what happens only if something was actually hit.

Otherwise, Claude will accidentally play impact sounds and hit-stop when the sword misses.

The architecture should flow like this:

```mermaid
flowchart TD
    subgraph Authoring
        Blender[Blender Source Assets]
        Textures[Source Textures]
        Anim[Animation Clips]
        Combat[Combat Definitions]
        Dialogue[Dialogue Graphs]
        VFX[VFX Presets]
        Audio[Audio Events]
        Quality[Quality Profiles]
    end

    subgraph Build
        GLTF[glTF Export]
        Validate[Asset Validation]
        Compress[Mesh / Texture Compression]
        Pack[Manifest + Hashing]
        Generate[Generated Runtime Metadata]
    end

    subgraph Runtime
        Loader[Asset Loader / Streaming]
        Registry[Asset & Resource Registry]
        Sim[Fixed-Tick Simulation]
        Events[Semantic Event Bus]
        Presentation[Animation / VFX / Audio / Camera]
        Visibility[LOD / Culling / Quality Governor]
        Render[Three.js WebGPU Renderer]
        Telemetry[Telemetry / Debug HUD / Replay]
    end

    Blender --> GLTF
    Textures --> Compress
    Anim --> GLTF
    GLTF --> Validate
    Compress --> Validate
    Validate --> Pack
    Combat --> Generate
    Dialogue --> Generate
    VFX --> Generate
    Audio --> Generate
    Quality --> Generate
    Generate --> Pack

    Pack --> Loader
    Loader --> Registry
    Registry --> Sim
    Sim --> Events
    Events --> Presentation
    Registry --> Visibility
    Presentation --> Render
    Visibility --> Render
    Sim --> Telemetry
    Render --> Telemetry
```

This is consistent with Bruno's current separation of source assets and post-export compression rather than making the runtime ingest whatever happens to leave Blender. citeturn2view0 Three's loaders already provide the necessary glTF/Draco/KTX2 infrastructure for such a pipeline. citeturn5view0turn5view1turn5view2

**Dialogue should be a graph, presentation should be a separate layer.**

Do not make:

```ts
if (npc.id === "kael" && quest === 12 && choice === 3) {
  camera.position.set(...);
  npc.playAnimation(...);
  ...
}
```

A more reusable structure is:

```ts
type DialogueNode =
  | LineNode
  | ChoiceNode
  | ConditionNode
  | CommandNode
  | JumpNode
  | EndNode;

type LineNode = {
  type: "line";
  speaker: string;
  textKey: string;
  emotion?: string;
  shot?: string;
  next: string;
};
```

Then visual presentation is interpreted separately:

```mermaid
flowchart TD
    Start[Dialogue Start] --> Condition{Condition}
    Condition -->|relationship high| Warm[Warm Greeting]
    Condition -->|relationship low| Cold[Guarded Greeting]

    Warm --> ShotA[Shot: Two-Shot]
    Cold --> ShotB[Shot: Over Shoulder]

    ShotA --> Choice{Player Choice}
    ShotB --> Choice

    Choice -->|Ask about mission| Mission[Mission Branch]
    Choice -->|Personal question| Personal[Character Branch]
    Choice -->|Leave| End[Exit]

    Mission --> CommandA[Set Quest Flag]
    CommandA --> Return[Return to Conversation]

    Personal --> CommandB[Change Relationship]
    CommandB --> Return

    Return --> Choice
```

The camera's dialogue system should interpret a **shot vocabulary**, not authored world coordinates for every line:

```ts
type DialogueShot =
  | "twoShot"
  | "speakerClose"
  | "listenerClose"
  | "overShoulderSpeaker"
  | "overShoulderListener"
  | "establishing"
  | "reaction";
```

Each shot resolves against current speaker/listener transforms, eye positions, collision and environment. This imports cinematographic grammar without requiring every conversation to become custom camera code.

Then allow bespoke overrides for important story moments.

**Author semantic events, not implementation calls.**

Bad timeline:

```json
{ "time": 0.3, "function": "particles.spawnRedThing4()" }
```

Better:

```json
{ "time": 0.3, "event": "weapon.activeFrame.begin" }
```

or, for presentation data:

```json
{ "time": 0.3, "event": "vfx.emit", "preset": "katana_arc_heavy" }
```

Semantic data survives implementation changes.

### A small event vocabulary can coordinate the whole game

Counterstance likely needs only a bounded vocabulary such as:

```text
combat.attack.started
combat.activeFrame.started
combat.hit.confirmed
combat.block.confirmed
combat.parry.confirmed
combat.dodge.perfect
combat.stagger
combat.kill

movement.land
movement.hardLand
movement.dash
movement.wallContact

weapon.trail.begin
weapon.trail.end

dialogue.line.started
dialogue.choice.opened

world.interaction
world.destructible.hit
world.zone.entered
```

Camera, audio, VFX, UI and achievements can subscribe without combat owning those systems.

Avoid the other extreme: an event bus for every internal function call. Events are best at **subsystem boundaries**.

### Performance should be authored too

Every asset category should have a budget.

For example:

```ts
const mobileBudget = {
  maxDynamicLights: 2,
  maxShadowedLights: 1,
  maxImpactDecals: 24,
  maxAudioVoices: 24,
  maxGpuParticles: 12_000,
  maxCpuParticles: 300,
  maxRenderScale: 1.25,
  ao: "low",
  bloom: "low",
  temporalAA: false,
};
```

Then content creators can know when they exceed policy.

A quality system is dramatically easier to build when effects have semantic knobs:

```ts
vfx.setDensity(0.65);
shadows.setTier("low");
post.setAO("off");
foliage.setDensity(0.5);
```

rather than when every effect internally decides what “mobile” means.

## Counterstance roadmap and the “before you reinvent it” checklist

My strongest recommendation is to resist the seductive order:

> shaders → particles → prettier shaders → post-processing → more particles → optimization panic.

Build the systems that make every future feature cheaper.

**Short-term: highest return per day**

| Priority | Build | Why now |
|---|---|---|
| **Critical** | Fixed simulation clock + interpolated presentation | Everything involving physics, hitboxes, replay, input and camera becomes easier to reason about. The underlying pattern is well established. citeturn15search11 |
| **Critical** | Explicit frame scheduler | Prevent hidden ordering bugs before the project grows. Bruno's current portfolio demonstrates the usefulness of deliberate ordered update stages. citeturn2view0 |
| **Critical** | Semantic input/action layer + buffering | Gives keyboard/gamepad/touch one gameplay vocabulary and enables responsive combat. |
| **Critical** | Camera director | Implement follow soft zone, look-ahead, combat group framing, state blending, collision correction and additive impulses before camera hacks proliferate. Mature native camera systems validate these abstractions. citeturn12search4turn12search8 |
| **Critical** | Developer HUD + live parameter panel | Makes every subsequent feel/performance task dramatically faster; Bruno used this workflow extensively. citeturn20view0 |
| **High** | Central gameplay event vocabulary | Decouples combat from camera/VFX/audio/UI. |
| **High** | Declarative attack/event timeline | Prevents hard-coded timings from spreading everywhere. |
| **High** | Hit-feedback coordinator | Hit-stop + camera impulse + particles + sound + trail + UI from one confirmed contact. |
| **High** | Renderer telemetry | Expose `renderer.info`, CPU stage timings, quality state and frame-time percentiles. Three already surfaces renderer statistics. citeturn14search9 |
| **High** | Prewarm service | Shader/compute/texture first-use stutters are avoidable using the APIs Three already provides. citeturn14search9 |
| **High** | Audio manager | Buses, voice cap, positional/non-positional distinction, pitch/sample variation, priorities. Bruno's collision-audio system demonstrates how much perceived realism simple variation adds. citeturn20view0 |
| **High** | DPR cap + quality profiles | Prevent high-DPR/mobile devices from spending most of the budget on invisible pixel density. citeturn11search9 |

**Mid-term: stop content growth from becoming technical debt**

Build a source→build→runtime asset pipeline around glTF, compressed meshes and KTX2 textures rather than optimizing manually. Three's loaders already support the relevant formats. citeturn5view0turn5view1turn5view2

Add animation layers and procedural secondary motion rather than exploding the clip count. Add VFX presets backed by pools/instances. Build the dialogue graph and shot vocabulary. Add deterministic input recording and replay. Create resource scopes with explicit disposal. Build activation/streaming zones. Establish LOD thresholds with hysteresis. Create a performance-budget validator. Implement camera/debug gizmos for targets, collision rays, hitboxes and framing zones. Use the WebGPU `RenderPipeline` rather than recreating the old WebGL `EffectComposer` architecture for a new renderer. citeturn4view3turn13search16

At this point, Counterstance starts behaving like a small game engine specifically designed for Counterstance rather than an application that happens to render Three.js objects.

**Long-term: only when evidence justifies it**

Move high-count decorative VFX to GPU compute. Add temporal AA only after stable motion vectors are available. Develop automated replay-driven performance regression tests. Add visibility/occlusion systems for truly large levels. Introduce streaming based on measured memory/loading problems. Build dedicated authoring tooling only where JSON/code editing becomes the content bottleneck. Consider GPU-driven generation/simulation for snow, grass, debris and ambient fields where CPU interaction is unnecessary. WebGPU/TSL and Three's renderer now expose the building blocks for this class of work. citeturn2view2turn14search9

Do **not** treat those features as maturity badges.

A game with 5,000 GPU-compute sparks and a bad camera is still a game with a bad camera.

### Claude's pre-implementation gate

Before Claude creates a new subsystem, it should explicitly run this mental checklist.

| “I need to…” | Check these established solutions first |
|---|---|
| Make the camera follow the player | Dead zone, soft zone, exponential damping, look-ahead, axis-specific damping |
| Keep player and enemy visible | Weighted target group, bounding sphere/AABB framing, dolly-before-FOV |
| Make camera react to combat | Additive impulse system, envelope, frequency bands, spatial attenuation |
| Stop camera entering walls | Sweep/cast, soft collision, occluder fading, silhouette fallback |
| Make movement feel faster | Look-ahead, FOV response, distance response, speed lines, environment motion, audio pitch—not just higher movement speed |
| Make a sword feel faster | Anticipation, pose exaggeration, trail/ribbon, transient SFX, hit-stop, camera impulse |
| Make an impact feel heavier | Coordinated hit-stop + low/high-frequency camera response + transient sound + reaction pose + directional VFX |
| Play animation transitions | `AnimationMixer`, crossfades, state machine |
| Combine locomotion and recoil | Additive/layered animation rather than every-combination clips |
| Add dangling/lagging motion | Spring/secondary animation before adding a full physics body |
| Spawn hundreds of effects | Pool + `InstancedMesh` |
| Spawn tens of thousands of decorative particles | WebGPU compute/storage-buffer simulation |
| Render many copies of one prop | `InstancedMesh` |
| Render many different geometries sharing a material | `BatchedMesh` |
| Reduce distant detail | `THREE.LOD`, hysteresis, simplified materials/shadows |
| Make objects feel grounded | Contact/blob shadows, baked AO, GTAO/SSAO, fake bounce—choose the cheapest sufficient answer |
| Add glow | Selective/emissive bloom before global bloom |
| Improve image cohesion | Exposure, tone mapping, color grade, fog before adding more lights |
| Customize a material under WebGPU | TSL/NodeMaterial before `onBeforeCompile` string surgery |
| Build post-processing for WebGPU | `RenderPipeline` + TSL composition before a custom composer |
| Avoid first-use frame hitch | `compileAsync`, compute compile, texture pre-initialization, VFX prewarm |
| Load smaller 3D assets | glTF + Meshopt/Draco; measure decode tradeoff |
| Reduce texture bandwidth/VRAM | KTX2/Basis/GPU compression rather than only PNG/JPEG download compression |
| Unload a level | Resource ownership + explicit `dispose()`, not merely `scene.remove()` |
| Fix physics instability | Fixed timestep before tuning constants around variable `dt` |
| Fix visual physics jitter | Interpolate render transforms between fixed simulation states |
| Support pause/background tabs | Explicit lifecycle state + visibility-aware timer |
| Reproduce intermittent bugs | Input recording + seed + event/state hashes |
| Make collision sound less repetitive | Sample families + impulse-driven gain + subtle pitch variation + cooldown/voice caps |
| Make dialogue cameras interesting | Shot vocabulary, eyelines, two-shot, over-shoulder, close/reaction framing—not random camera positions |
| Handle dialogue branching | Graph/state data + commands/conditions, separate from presentation |
| Support mobile | DPR/render-scale policy, quality tiers, touch input, lifecycle/audio activation, thermal thinking |
| Optimize performance | Measure CPU/GPU/frame-stage/draw-call/bandwidth pressure before “optimizing” |
| Add a new framework | First ask whether Three.js, TSL, Rapier, Web Audio/Howler or a tiny project-specific abstraction already solves it |

### Rules Claude should keep at the top of its context

**Do not optimize an abstraction you have not measured.**

**Do not solve a camera problem with level geometry alone, or a level-design problem with camera code alone.**

**Do not use render transforms as authoritative gameplay state.**

**Do not let presentation effects modify combat truth.**

**Do not use rendered frame count as gameplay time.**

**Do not allocate transient objects every frame when a pool or fixed buffer is natural.**

**Do not create one draw call per visually repeated thing when instancing/batching applies.** Three provides dedicated instancing/batching primitives for these cases. citeturn4view1turn4view2

**Do not dynamically calculate static information merely because the GPU is faster now.**

**Do not read GPU simulation data back to CPU every frame unless the gameplay genuinely needs it.**

**Do not compile critical shaders for the first time during critical gameplay.** Three provides precompilation specifically to prevent this. citeturn14search9

**Do not blindly render at full device pixel ratio.**

**Do not make every sound spatial.**

**Do not make every light cast shadows.**

**Do not make every effect physically correct. Make its perceptual job correct.**

**Do not create random screenshake. Author impulses.** Unreal and Cinemachine's camera systems are useful reference models here. citeturn12search3turn12search8

**Do not add bloom to make weak VFX exciting.**

**Do not solve “needs impact” by increasing everything. Coordinate multiple subtle channels.**

**Do not encode attack timings in `setTimeout()`.**

**Do not let input devices enter combat logic. Combat receives actions.**

**Do not make dialogue graph logic know camera coordinates.**

**Do not make content creators memorize optimization rituals that a build pipeline can enforce.**

**Do not create a generalized engine feature merely because Claude can imagine future uses for it. Build the smallest reusable abstraction demonstrated by current needs.**

**Do not throw away simple cheats.** Bruno's own public breakdown is a sustained demonstration that matcaps, fake bounce, shadow planes, baked lighting, easing, simplified physics and subtle sound randomization can collectively produce something more memorable than a much more physically expensive renderer. citeturn20view0turn20view2

And, above all:

> **When a problem sounds novel, stop and name it.**
>
> “Camera doesn't know what to look at” may be **target-group framing**.  
> “Movement feels jittery” may be **fixed-step/render interpolation**.  
> “First explosion freezes” may be **shader/texture warmup**.  
> “The environment feels flat” may be **contact grounding / atmospheric perspective / value hierarchy**.  
> “Combat ignores fast input” may be **input buffering**.  
> “Sword is visually slow” may be **anticipation + smear/trail + hit timing**, not animation speed.  
> “Five thousand effects are expensive” may be **instancing or GPU compute**.  
> “Dialogue camera feels random” may be **missing shot grammar**.  
> “GC randomly spikes” may be **hot-path allocation and missing pools**.  
> “Mobile runs fine for two minutes and then tanks” may be **thermal/load policy**, not one slow function.  
> “Everything is tightly coupled” may be **missing semantic events and authored timelines**.
>
> **Find the established name, inspect the established solution, then decide whether Counterstance actually needs something different.**

That is the most important lesson to give Claude. Bruno Simon, Three.js, WebGPU and decades of native game development should not become a bag of effects to copy. They should become a **library of solved problem shapes**.

Once Claude recognizes the shape, Counterstance stops reinventing wheels—and starts spending engineering time on the things that can actually make it distinctive.