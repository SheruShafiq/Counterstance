# Independent review of the proposed Counterstance engine

2026-11-16. Asked: "We are exploring a new approach for this game, take a look, do your research as well".

Read: this folder's RULES, VISION, REOPENED and the four engine research files as they stood during this review; the old build's migration, digest, systems map and November 10 plan; the relevant engine, animation and failure sections of UnrealGameJam/docs/LESSONS_FOR_COUNTERSTANCE.md. The four research files were still being extended during this review. This is a separate assessment, not an edit to that work or an engine decision.

**Recommendation:** pursue a bounded proof of a game-specific runtime built for agents. The promising part is the complete edit, run, inspect, replay and correct loop. A renderer and a scripting language alone do not deliver that. The next evidence should be a playable combat exchange and an actual edit to it, with its failure diagnosed through the tools.

The November 10 vision draft makes the intended result clear: a playable movie, precise staged combat, two protagonists and a neon night. The jam's retrospective reports substantial editor/build friction, but also repeated failures of animation authoring, inspection and scope. Those last failures can recur in any engine. This review does not settle the vision draft or override current user instructions.

**What the independent source check changes**

| Area | Verified finding | Consequence for this game |
|---|---|---|
| NVIDIA rendering | RTXPT documents GPU skinning, previous vertex positions and updates to ray-tracing structures for animated characters. Donut itself explicitly lacks gameplay systems and ray-tracing passes. [RTXPT design](https://github.com/NVIDIA-RTX/RTXPT/blob/main/Docs/Design.md), [Donut](https://github.com/NVIDIA-RTX/Donut) | Character path tracing has a real starting point. Adopting Donut alone does not give us RTXPT or a finished game runtime. |
| Fast lighting changes | NVIDIA documents delayed lighting changes and smearing from temporal filtering, plus confidence signals to reduce them. [RTXDI confidence](https://github.com/NVIDIA-RTX/RTXDI/blob/main/Doc/Confidence.md) | A parry blackout, white sword trail and immediate return to neon are the first renderer test. This source concerns the NRD path; it does not establish identical behaviour in DLSS Ray Reconstruction. Test both intended paths rather than declaring a measured defect. |
| Animation | ozz provides sampling, blending, masks, additive poses, root-motion extraction and short-chain IK; retargeting remains listed as planned. [ozz features](https://guillaumeblanc.github.io/ozz-animation/documentation/features/) | A good foundation, with contact correction, cancellation, weapon grips and retargeted motion still ours to integrate and judge. |
| Replay | Jolt specifies deterministic simulation under ordering/build conditions. Its save state does not automatically restore added/removed objects or arbitrary properties changed by game code. [Jolt architecture](https://jrouwe.github.io/JoltPhysics/#deterministic-simulation) | Replay must include entity lifetime, constraints and changed settings. Broken scenery and detached limbs make this relevant immediately. |
| Scripting | QuickJS-NG supports Windows/MSVC and remains an interpreter. Its proposed debugger PR #1421 was open and unmerged when checked. [NG differences](https://quickjs-ng.github.io/quickjs/diff/), [debugger PR](https://github.com/quickjs-ng/quickjs/pull/1421) | Reasonable to prototype; performance and diagnosability have not been proved for our workload. The draft's 10–50x speed claim is explicitly unverified and should not decide the choice. |

**The rendering test must be specific to Counterstance.** My design recommendation is to give the parry's world darkening and the bright combat marks explicit compositing control. The transient should not depend solely on indirect illumination converging after a light is switched off. Separate world and combat contributions may let the darkening land immediately while sparks remain bright; bloom, exposure, reflections and reconstruction still need checking. This is a proposal, not a tested implementation.

There is a useful additional reference: RTXPT now includes an Intro Sample that progresses from deferred rendering to ray-traced lighting. Its own documentation says clarity takes priority over performance and image quality. It is a way to study where to separate contributions, not a ready production fallback. The main sample also lists AMD-specific issues; NVRHI's API portability does not prove identical rendering quality across GPU vendors. [Intro Sample](https://github.com/NVIDIA-RTX/RTXPT/blob/main/Docs/intro-sample.md), [requirements and known issues](https://github.com/NVIDIA-RTX/RTXPT#requirements).

**The missing middle option is Wicked Engine.** It can be used as a C++ framework and already lists skeletal/morph animation, IK, retargeting, physics, input, audio, particles, streaming and ray-traced effects. I also read its Jolt integration source. This warrants comparison before independently joining all those systems together. It does not establish that Wicked has RTXPT-equivalent lighting, deterministic whole-game replay, suitable hot reload, or the observation tools we want. Those remain untested. [Framework](https://github.com/turanszkij/WickedEngine), [features](https://github.com/turanszkij/WickedEngine/blob/master/features.txt), [Jolt integration](https://github.com/turanszkij/WickedEngine/blob/master/WickedEngine/wiPhysics_Jolt.cpp).

The earlier retargeting link failed because its URL had moved. The author's [working article](https://wickedengine.net/category/devblog/2022/09/23/animation-retargeting/index.html) describes an offline method and distinguishes runtime retargeting; it does not by itself verify today's runtime implementation. Keep those claims separate.

**The jam is evidence about one Unreal workflow.** Epic identifies 5.9 as a Preview. Its automated packaged-game testing is documented, and Hazelight's Unreal AngelScript integration demonstrates hot-reloaded gameplay in shipped games. Thus C++ compilation and mandatory editor-driven testing are not the only possible Unreal workflow. AngelScript requires engine modifications and was not tested here. A custom engine needs to demonstrate a better complete working loop, rather than win against only the particular jam setup. [5.9 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes), [Gauntlet](https://dev.epicgames.com/documentation/en-us/unreal-engine/running-gauntlet-tests-in-unreal-engine), [Hazelight](https://angelscript.hazelight.se/).

**Three boundaries I would establish in the proof**

1. **Game state belongs to the simulation.** Scripts request changes through validated handles and commands. Native code owns physics, animation processing and rendering. Host-backed typed arrays require explicit lifetime rules; zero-copy access does not guarantee memory safety. QuickJS-NG's header supports external buffers, but it cannot keep storage alive after an erroneous host free or reallocation. [Header](https://github.com/quickjs-ng/quickjs/blob/master/quickjs.h).
2. **An action owns its timing.** One action definition schedules the clip, contacts, sound, effects and permitted movement/cancellation. Root motion supplies a trajectory that gameplay can redirect or interrupt. Importing a polished clip must not force the player to wait for it to finish. This is my architecture recommendation, not an ozz feature claim.
3. **Observation uses the real game.** The interactive run and automated run should share simulation and asset loading. Read back edits, report delivered input ticks, save short sequences and detailed crops, expose skeletons/colliders/render buffers, and return the first divergent state. A small inspector is necessary even if authoring stays in text and Blender. This follows the jam's inspection failures and the tool-design emphasis on meaningful results and realistic evaluations. [Anthropic tool design](https://www.anthropic.com/research/writing-tools-for-agents).

QuickJS collection controls need a qualification: scheduling cycle collection does not remove reference-count disposal, allocator costs or host finalizers from script execution. The upstream manual explicitly distinguishes reference counting from cycle removal. Measure worst-frame cost under spawn/despawn and reload stress before claiming predictable pauses. [QuickJS internals](https://bellard.org/quickjs/quickjs.html#Garbage-collection). Luau is a credible alternative with a gameplay-oriented interpreter, native vectors and controllable collection work, but has not been benchmarked against our scripts. [Luau performance](https://luau.org/performance/).

Hot reload should stage new code, validate it and any state migration, then swap at a tick boundary. Failure must retain the previous running version. Resetting a fight is acceptable when an incompatible change cannot migrate; silently retaining stale callbacks or partly applying the change is not. These are proposed acceptance behaviours.

**One proof that would change my confidence**

A short playable exchange in one neon-lit corner: move, strike, parry, recover and interrupt into movement; two animated fighters; one breakable object. Use the actual prospective character/weapon assets and one carefully reviewed clip. Compare the same exchange and assets with the existing engine baseline before attributing better art to a better engine.

| Question | Evidence required |
|---|---|
| Does the action read? | Full-speed playback, a frame strip and close views of blade contact, hands and feet; the user's play. |
| Does the blackout land? | Frames immediately before, during and after parry, including bloom and reflections; test a moving camera and repeated parries. |
| Is iteration better? | Edit the parry timing while running; record save-to-visible-change latency and prove a failed edit leaves the previous game usable. |
| Can the agent diagnose faults? | Deliberately break a grip offset and a script expression; recover using the real inspector and source-linked error output. |
| Is replay trustworthy? | Repeat identical input and compare state hashes; rewind across the breakable's destruction, including body creation/removal. |
| Is it fast enough? | CPU/GPU frame times, p95/p99 and memory, with frame generation off for the baseline. State resolution, upscaler, hardware and asset load. |
| Does it survive delivery? | Launch a self-contained build with the editor closed and without the development asset paths. |

Visual replay needs its own protocol: a simulation snapshot does not restore TAA/denoiser history, exposure, particles or audio playback. Re-run a defined lead-in or explicitly rebuild/reset presentation state before comparing frames. Exact state equality and image similarity are different checks. A changed build may intentionally change the result; build, script and asset identifiers belong in the recording.

GameDevBench provides supporting evidence for sequential visual feedback helping agents, but does not prove that tiny contact sheets suffice for hands or combat. Use an overview strip to locate a problem and full-size crops to inspect it. [Paper, version 1](https://arxiv.org/html/2602.11103v1).

**Checked:** primary documentation and selected source/API responses, including the QuickJS-NG header, debugger PR status, Wicked's Jolt integration and NVIDIA's temporal-filtering explanation. Existing project notes are attributed evidence, not independently replayed results.

**Not checked:** compilation, gameplay, hot reload, measured latency/frame rate, visual quality, audio, shipping licence compliance or cross-vendor performance of any candidate. No engine was installed or built, no game files changed, and no commit or push made. This research note is the only authored project file from this review.
