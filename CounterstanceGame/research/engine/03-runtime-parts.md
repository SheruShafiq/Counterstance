# 03 - Runtime parts (everything that is not the renderer or the script layer)

Researched 2026-11-16, web only. Nothing installed, cloned, downloaded or built.
Tags: CONFIRMED = I read the primary source (URL given). UNCONFIRMED = secondary source, forum, inference, or not found.

Project assumptions: one commercial Windows/Steam game, D3D12 renderer on Donut/NVRHI, no editor (Blender is the tool), all code by AI agents, up to ~50 enemies, deterministic replay wanted on one platform. Quality bar given later by the user: Sifu for animation, characters, physics and lighting (stylised); the game's strength is the gameplay loop, effects and sound. So areas 2 (2b), 5 (5b) and 8 are the deepest.

## Picks at a glance
1. Physics: Jolt (MIT). Alt: PhysX 5 (BSD-3).
2. Animation: ozz-animation (MIT) + own data-driven graph, events, motion warping, paired clips, hit reactions; retarget offline in Blender. Alt: ACL (compression only).
3. Assets: Blender -> glTF + JSON sidecar -> own cooker -> cooked binary only at runtime; BC7 via DirectXTex; meshoptimizer. Alt: OpenUSD (not worth it).
4. Cloth/destruction: spring-bone coats (own), Jolt soft body optional for heroes; own pre-fractured chunks on Jolt. Alt: Blast (BSD-3 text, last release May 2024). Avoid NvCloth (proprietary).
5. Audio: miniaudio + own bus/duck/meter/offline-render layer + libebur128; Steam Audio later. Alt: Wwise/FMOD (budget-tiered, terms unverified).
6. Platform: SDL3 (zlib), plain window, HWND to Donut/Streamline. Alt: GLFW.
7. UI/text: own MSDF subtitle renderer, RmlUi for menus, ImGui dev only. Alt: Slug.
8. Effects: own data-driven system (CPU hit pools + GPU ambient), read Wicked Engine (MIT). Alt: Effekseer (MIT).
9. Glue: CMake + vcpkg manifest + pinned vendored libs; Sentry/Crashpad or own minidump + PDB archive; Steamworks; Tracy; DirectStorage only if needed.
10. Realistic view: last section.

---

## 1. Physics

**Pick: Jolt Physics. Alternative: PhysX 5.**

### Jolt
- Licence: MIT. A Steam game can ship it, no royalties, no source-disclosure. CONFIRMED https://github.com/jrouwe/JoltPhysics
- Maturity: shipped in Horizon Forbidden West and Death Stranding 2 (per the repo README). CONFIRMED https://github.com/jrouwe/JoltPhysics
- Version: GitHub releases page shows 5.7.0 as "Latest" (14 Nov, i.e. two days ago), 5.6.0 (11 Jul), 5.5.0 (28 Dec 2025), 5.4.0 (27 Sep 2025). Page shows day and month only, year is my inference. CONFIRMED (dates) https://github.com/jrouwe/JoltPhysics/releases . Release notes: https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Docs/ReleaseNotes.md
- Release cadence is steady (about 2 to 3 per year). A fresh 5.7.0 means "pin the version, do not chase every release".
- Determinism (the part that matters for replay):
  - Same binary + same order of API calls (add/remove/modify bodies and constraints) = same result. Hardware brand does not matter (AMD vs Intel on the same Windows build is fine). CONFIRMED https://jrouwe.github.io/JoltPhysics/ (Deterministic Simulation section)
  - CROSS_PLATFORM_DETERMINISTIC build option makes results match across compilers, OSes, architectures; costs about 8% speed. We do not need it for one platform (Windows x64 only). CONFIRMED same URL.
  - 5.7.0 removed the `mDeterministicSimulation` switch: simulation is now always deterministic (the notes say turning it off hurt stacking). CONFIRMED release notes URL above.
  - 5.6.0 fixed a cross-platform determinism break between ARM64 and x64 in double-precision builds. Irrelevant for us. CONFIRMED release notes.
  - Things that break determinism and that the game code must handle: broadphase queries (non-deterministic because of multithreaded bounds widening), the ORDER of contact-listener/activation-listener callbacks (called from many threads), `GetActiveBodies` order, use of std::sin/cos/sort/hash in game code that feeds physics. Must compile with precise FP (`/fp:precise`, no contraction). CONFIRMED same Jolt docs URL.
  - Save/restore: `PhysicsSystem::SaveState` / `RestoreState` with a `StateRecorder` gives rollback and replay snapshots, and there is a "Check Determinism" mode in the sample app that rewinds and re-runs each step and compares. CONFIRMED same Jolt docs URL.
  - Inference for us: deterministic replay on one platform is a supported, tested feature of Jolt, not an accident. The risks are in OUR code (callback order, query order, float functions, anything that reads wall-clock time).
- Character controller: two kinds. `Character` (rigid body kept upright) and `CharacterVirtual` (collision-query based, updated by you outside the physics step, handles stairs, slopes, moving platforms, character-vs-character). For a parry-combat game with root-motion driven fighters, `CharacterVirtual` is the one; the animation drives the motion and physics only corrects it. CONFIRMED https://jrouwe.github.io/JoltPhysics/
- Ragdolls: hard keying (kinematic), soft keying (velocities), motor-driven to animated pose, mapping a high-detail animation skeleton to a low-detail ragdoll skeleton. `RagdollSettings::CalculateConstraintPriorities` added in 5.5. CONFIRMED https://github.com/jrouwe/JoltPhysics (features list) and release notes.
- Soft bodies: edge, dihedral bend, Cosserat rod, tetrahedron-volume constraints, tethers, pressure; collide with rigid bodies. CONFIRMED README.
  - Skinned constraints: each soft-body vertex can be limited to a `MaxDistance` from a skinned (animated) position, with optional backstop to stop the cloth going through the body. You must call `SkinVertices` every step. This is the mechanism for a coat: animate the coat mesh with the skeleton, let physics add secondary motion inside a leash. CONFIRMED https://jrouwe.github.io/JoltPhysics/
  - Limits: soft bodies do NOT collide with each other; cannot be driven by `AddImpulse`/velocity calls; constraints cannot attach to them (pin by setting inverse mass to 0). Soft bodies only collide with rigid bodies and with "triangle thickness" configurable. CONFIRMED same URL / release notes.
  - Determinism for soft bodies: Jolt says its simulation is deterministic and soft bodies run inside the same step; I found no separate soft-body exception in the determinism section. UNCONFIRMED for soft bodies specifically (the docs I read do not carve them out or promise them).
- GPU: 5.6.0 added a compute-shader interface with DX12, Vulkan and Metal implementations, used for GPU strand-hair simulation (Cosserat rods). Described as work in progress. Not a cloth path today. CONFIRMED release notes.
- Hair: 5.6 GPU hair is interesting for nothing in this game (black figures) - ignore.

### PhysX 5 (alternative)
- Licence: BSD-3-Clause at repo top level (copyright NVIDIA 2008-2025); `physx/` source Apache 2.0 per the repo page; the `ovphysx` prebuilt binaries fall under NVIDIA Omniverse agreements. A game can ship the source-built PhysX. CONFIRMED https://github.com/NVIDIA-Omniverse/PhysX
- Determinism: "limited deterministic simulation". Same scene, same actor insertion order, same time stepping, same PhysX release, same platform = identical results; thread count does not matter. Adding or removing unrelated actors can change results. `eENABLE_ENHANCED_DETERMINISM` makes an island independent of other islands, at a speed cost. Says nothing about GPU determinism. CONFIRMED https://nvidia-omniverse.github.io/PhysX/physx/5.6.1/docs/RigidBodyDynamics.html
- Soft bodies and cloth in PhysX 5 are GPU-only (CUDA, NVIDIA cards only) and NVIDIA's own robotics docs say PhysX does not guarantee determinism with cloth or soft bodies. UNCONFIRMED (secondary: Isaac Lab docs via search snippet, https://docs.nvidia.com/isaaclab/isaac-lab/reproducibility-and-determinism). A Steam game cannot assume an NVIDIA GPU.
- Verdict: PhysX is bigger, heavier to build, has weaker cloth story for a game that must run on any GPU. Jolt is the better fit.

### Rapier (alternative)
- Licence: Apache-2.0 (from memory; not re-checked here). UNCONFIRMED. Irrelevant if Jolt is chosen.
- Determinism: locally deterministic by default (same machine, same Rapier version, same Rust compiler). Cross-platform needs the `enhanced-determinism` feature. CONFIRMED https://rapier.rs/docs/user_guides/rust/determinism/
- It is a Rust library; the docs list C, JS, Python, Bevy bindings, no C++ binding. For a C++ core, it means an FFI layer and a Rust toolchain. Not worth it. CONFIRMED same URL.

### Answer to "best for deterministic replay on one platform"
Jolt. It is documented, tested ("Check Determinism" rewind-and-compare), has snapshot/restore built in, and the always-deterministic change in 5.7.0 removes a way to misconfigure it. PhysX can do it but with caveats about unrelated actors and no promise on GPU/cloth.

### Integration effort
- Jolt core (rigid bodies, character, queries, ragdoll): days to a week for a working integration. Making REPLAY truly deterministic (ordering callbacks, queries, no std float functions, fixed step, snapshot tests in CI): another week of discipline and tests. Estimate, UNCONFIRMED.
- Coat cloth on skinned constraints: weeks of tuning, not days (see area 4).

---

## 2. Animation runtime

**Pick: ozz-animation for sampling/blending/IK/root motion, own small data-driven state machine on top, retargeting OFFLINE in Blender. Alternative: ACL (compression only, add later if memory matters).**

### ozz-animation
- Licence: MIT. Shippable. CONFIRMED https://github.com/guillaumeblanc/ozz-animation
- Maturity: 1,648 commits, 3.1k stars, CI on Windows/Linux/macOS/WASM. Latest tag on the releases page is 0.17.0 (01 Aug; the page shows day and month, no year), before it 0.16.0 (19 Jan) and 0.15.0 (13 Apr). CONFIRMED https://github.com/guillaumeblanc/ozz-animation/releases . It is still 0.x and the runtime file format breaks between releases ("requires rebuilding runtime animations", 0.15.0). Pin a version and rebuild assets in the pipeline. CONFIRMED same URL.
- Runtime features: sampling, local-to-model, N-way blending, partial blending (masks), additive blending, matrix-palette skinning, user channels (animated float/vector tracks, usable for per-clip weights or events). CONFIRMED https://guillaumeblanc.github.io/ozz-animation/documentation/features
- Root motion: motion extraction (offline, 0.16.0) and `MotionBlendingJob`, with samples. CONFIRMED releases page. This is what a duel game needs: the clip carries the displacement, physics `CharacterVirtual` applies it.
- IK in ozz: two-bone IK and aim IK (added 0.12.0), samples named Two bone IK, Look-at, Foot IK. 0.17.0 fixed NaNs in two-bone IK. CONFIRMED https://guillaumeblanc.github.io/ozz-animation/documentation/features and the samples list at https://guillaumeblanc.github.io/ozz-animation/ . The two-bone solver works on a 3-joint chain (shoulder-elbow-wrist, hip-knee-ankle) and is applied after sampling and blending: from a search snippet of https://guillaumeblanc.github.io/ozz-animation/documentation/ik, page not opened directly, so that detail is UNCONFIRMED.
- Compression: its own keyframe reduction (per-joint tolerance, hierarchical error). No ACL-class codec. CONFIRMED features page.
- Offline tools: converts glTF/FBX into ozz skeleton and animation archives (`gltf2ozz`, `fbx2ozz`) driven by a JSON config. CONFIRMED README and releases page (0.16.0 notes mention the `*2ozz` JSON config).
- NOT in ozz: retargeting (its own features page lists it as "To be planned"), animation graphs / state machines (not mentioned on any page I read), full-body IK, motion matching. CONFIRMED features page for retargeting; the rest is absence of mention.
- Fit for an AI-agent codebase: a library of "jobs" (SamplingJob, BlendingJob, LocalToModelJob, IKTwoBoneJob...) with plain data in and out. Easy to drive from a data-defined graph. (Inference.)

### ACL (Animation Compression Library)
- Licence: MIT. CONFIRMED https://github.com/nfrechette/acl
- What it is: header-only C++ animation clip compressor/decompressor, used by Unreal Engine (plugin). It does NOT blend, skin or hold a skeleton; it only compresses and decompresses tracks. CONFIRMED README https://github.com/nfrechette/acl
- Releases page: latest tag 2.1.0 (07 Dec, year not shown; I believe 2022, UNCONFIRMED). The develop branch is active (CI lists VS2026 and Clang 22), so it is maintained even if tags are rare. CONFIRMED https://github.com/nfrechette/acl/releases and README.
- Do we need it? Two heroes plus a crowd means a few hundred clips; ozz's own compression is enough. Skip ACL until a profile says otherwise. (Inference.)

### Animation graphs / state machines as text data
- I found no open C++ library giving a ready data-driven animation graph on top of ozz. The norm is to write a small one: states, transitions with conditions and blend times, clip events (parry window, hit frame, footstep), layers/masks. UNCONFIRMED (absence of evidence from searches).
- Recommendation: define the graph as plain text (JSON/TOML next to the clips), evaluate it with ozz jobs. Weeks, not days, but it is the heart of a combat game, so it is right to own it. (Inference.)

### Weapon grips and hands (fingers missing from video mocap)
- Not a library problem; the standard method is: (1) authored finger poses per weapon (open, blade grip, two-hand grip, shotgun pump) stored as small pose clips and blended as a hand-only layer with a per-clip weight; (2) weapon attached to the dominant hand through a socket with an authored grip offset; (3) two-bone IK for the off hand to the weapon's second grip socket; (4) aim IK / look-at for upper body and head. Items 1 to 4 all map onto ozz features (partial blending, user channels, two-bone IK, aim IK) except the hand-pose authoring, which is Blender work. (Inference from the ozz feature list.)

### Full-body IK
- No permissively-licensed, maintained C++ FBIK confirmed. Seen in search: RTIK (MIT, UE4 plugin, not under active development), lux-ik (MIT, Rust, proof of concept), HIK (GPL, so not shippable in a closed game), LoIK (robotics). All UNCONFIRMED (search snippets). Do not plan on FBIK; chained two-bone IK plus aim IK covers hands, feet and head for this game.

### Motion matching feasibility
- Open code exists: orangeduck/Motion-Matching (Holden's demos of Motion Matching and Learned Motion Matching; code MIT, but the demo data is the Ubisoft LaForge set under CC BY-NC-ND 4.0, so that data cannot ship). CONFIRMED https://github.com/orangeduck/Motion-Matching
- Fit: motion matching wants a big, dense, clean database of continuous motion. The planned sources are individually generated action clips with timing-critical parry windows. Authored clips plus a state machine is the better tool here; motion matching could be a later layer for crowd locomotion only. (Inference, UNCONFIRMED.)

### Retargeting: runtime or offline?
- No open runtime retargeter that fits. ozz has none (above). Godot does it at IMPORT time with a SkeletonProfile + BoneMap + "Rest Fixer": bakes the rest-pose fix, scales root motion by hips height, has a "fix silhouette" for A-pose models, and warns about poor foot results. CONFIRMED https://docs.godotengine.org/en/4.7/tutorials/assets_pipeline/retargeting_3d_skeletons.html . Wicked Engine does a runtime humanoid bone-map retarget (blog page returned 404 when I tried it, so UNCONFIRMED; the search snippet described the bone-mapping-table method).
- Recommendation: retarget OFFLINE, in Blender, headless, as a build step per (clip, body) pair, giving a baked clip in the target body's own skeleton. Reasons: one skeleton per body at runtime with no per-frame retarget cost; the result can be measured in CI (foot slide, hand-to-weapon distance) and looked at; per-body fixes live in data. (Inference.)
- Blender-side options:
  - "Retarget" extension (KBS-DEV): GPL-3.0-or-later, Blender 5.0+, v5.2.0 dated 23 Aug 2026; presets for Mixamo, Unreal, VRoid, MMD, Daz, Auto Rig Pro; page does not mention BVH nor headless use. CONFIRMED (page read) https://extensions.blender.org/add-ons/retarget/ . GPL on a build-time tool should be fine since we ship its output, not the add-on (inference; not legal advice).
  - From search only: Bone Animation Copy Tool (extensions.blender.org), ReNim (open source, node-based, JSON bone maps), Diffeomorphic BVH retargeter (old), paid Auto-Rig Pro (~$40). UNCONFIRMED.
  - Safest for AI agents: write our own small bpy retarget script (bone map JSON + per-bone rest-pose offset + hips scale + bake). It is a known recipe and fully scriptable. (Inference.) The GEM-X/BVH side belongs to another research file.
  - One 2026 add-on doc says Blender 5.0+ ships the legacy BVH importer disabled by default; check it is enabled in the headless pipeline. UNCONFIRMED (secondary).

### Integration effort (estimates, UNCONFIRMED)
- ozz in the build + skeleton/animation/mesh export: days. Data-driven state machine with events and root motion: 1 to 3 weeks. Offline retarget with measurable QA: weeks (it is where earlier work "keeps missing"). Hand/grip layer per weapon: days each once the framework exists.

---

## 3. Asset pipeline from Blender

**Pick: Blender -> glTF 2.0 (GLB) + a small JSON sidecar written by our own Blender script -> an offline "cooker" -> one cooked binary format that is the ONLY thing the game loads. Textures BC7 (and BC5/BC4/BC6H) in DDS or own container with Zstd. meshoptimizer in the cooker. Alternative: OpenUSD (not recommended).**

### glTF 2.0 vs OpenUSD as the interchange format
- glTF side (Blender's exporter, from the Khronos add-on docs):
  - Licence of the exporter: Apache-2.0. CONFIRMED https://github.com/KhronosGroup/glTF-Blender-IO
  - Exports meshes, materials (Principled BSDF and Unlit), cameras, punctual lights (point, spot, directional), skinning, shape keys (as morph targets), keyframe animation. Custom properties go in the `extras` field (no namespace) when the option is on. Animation export modes: Actions, Active Actions merged, NLA Tracks, Scene. Mesh compression Draco (export) and Meshopt (import and export). WebP and KTX texture options. CONFIRMED https://raw.githubusercontent.com/KhronosGroup/glTF-Blender-IO/main/docs/blender_docs/scene_gltf2.rst
  - Limits: area lights and World lighting are NOT exported; quads and n-gons become triangles; physics, light and material property animation ignored (except experimental Animation Pointer); skin weights per vertex setting (use 4 or 8). CONFIRMED same URL.
  - Headless: `blender -b -P script.py -- args` is the documented pattern (Khronos tutorial). CONFIRMED https://github.khronos.org/glTF-Tutorials/BlenderGltfConverter/ . IMPORTANT caveat from the same page: export options you do not set explicitly fall back to the local Blender settings, so output can differ between machines. For a reproducible build, pass every option explicitly and run with a pinned Blender and `--factory-startup` (the flag is from my own knowledge, UNCONFIRMED here).
  - The exact `bpy.ops.export_scene.gltf` parameter names were not readable from the API page I fetched (page too long for the fetch); get them with `bpy.ops.export_scene.gltf.get_rna_type().properties` in the pinned Blender. UNCONFIRMED.
  - glTF has no way to store "what is a trigger / a streaming cell / a spawn point" except `extras`, so scene logic must come from custom properties (extras) or the sidecar JSON.
- OpenUSD side:
  - Blender's USD export covers meshes, curves, lights (UsdLux), armatures as UsdSkel with skinned meshes, shape keys as blend shapes, perspective cameras (orthographic NOT supported), custom properties as USD attributes (namespace `userProperties`), materials as USD Preview Surface (simple node trees only) or MaterialX. Limits: invisible objects are not exported, layers and variants are not exported, bendy bones unsupported, geometry-subset quirks on animated meshes. CONFIRMED https://docs.blender.org/manual/en/5.1/files/import_export/usd.html
  - OpenUSD itself: licence file on the dev branch is the "Tomorrow Open Source Technology License 1.0", a modified Apache 2.0 whose main difference is a clause on trade names and trademarks; shippable. CONFIRMED https://raw.githubusercontent.com/PixarAnimationStudios/OpenUSD/dev/LICENSE.txt . Needs Intel TBB (and OpenSubdiv for imaging) and a `build_usd.py` build; the README shows a `v26.11` branch. CONFIRMED https://github.com/PixarAnimationStudios/OpenUSD
  - Verdict: USD is an authoring/composition format and a heavy dependency (TBB, big build, custom skeleton path). It gives us nothing glTF cannot, once the scene logic is in extras/sidecar. Not worth it for one game. (Inference.) A secondary source also says USD lacks game-oriented runtime features and is "used earlier in production" while glTF is the delivery format. UNCONFIRMED (search result: https://nickporcino.com/papers/lastmile-v2/).

### Runtime glTF loading, if we ever need it
- Donut (which the renderer is based on) loads glTF 2.0 via cgltf, supports `KHR_lights_punctual`, `KHR_materials_transmission`, `KHR_materials_pbrSpecularGlossiness`, DDS textures through `MSFT_texture_dds`; it does NOT support KTX2 textures or morph targets, and reads images with stb. Licence MIT. Donut uses GLFW (optional submodule) and downloads Streamline 2.14.1 at configure time. CONFIRMED https://github.com/NVIDIAGameWorks/donut
- fastgltf: MIT, C++20, "entirety of glTF 2.0 including many extensions", active. CONFIRMED licence/status https://github.com/spnda/fastgltf ; the extension list (basisu, meshopt, animation pointer) was not on the page: UNCONFIRMED.
- Recommendation: do not load .glb in the shipped game at all. Cook it. That gives ONE load path for dev and shipped builds (the "dev build is not the shipped build" problem): the dev build loads the same cooked files, produced by the same cooker, from the same command. (Design inference.)

### Build-everything-from-scripts pipeline (design, UNCONFIRMED as a whole)
1. Blender scripts (headless, pinned version, all options explicit) turn each `.blend` into `.glb` + `.json` sidecar (scene graph with custom props, streaming cell ids, trigger volumes, cameras, lights, spawn points, grip sockets).
2. Cooker (C++ command-line tool using cgltf/fastgltf, meshoptimizer, DirectXTex/bc7enc_rdo, ozz offline libraries) writes cooked meshes, textures, skeleton/animation archives, scene description.
3. Build is content-addressed: input hash + tool version -> output; CI rebuilds from clean and diffs. A "cook everything from a clean checkout" command is run on every release candidate and the game is tested from only that output.
4. The shipped game has no glTF parser, no Blender dependency, no JSON authoring path: it reads cooked files.

### Texture compression
- Target is Windows desktop only, so all GPUs read BC formats natively. Block-compressed DDS (BC7 for colour, BC5 normals, BC4 single channel, BC6H HDR) is the simplest; KTX2/Basis exists to avoid shipping several GPU formats, which we do not need.
- DirectXTex (Microsoft): MIT, "full-featured DDS reader and writer", mip generation, block compression with CPU (`BC.h`) and DirectCompute (`BCDirectCompute.h`) paths, `texconv` tool; README dated May 2026, 1,257 commits. It does not itself name BC7, but the BC.h/BCDirectCompute.h headers and the texconv tool are the well-known BC7 path (BC7 support: UNCONFIRMED on the page). CONFIRMED (licence, activity) https://github.com/microsoft/DirectXTex
- bc7enc_rdo (Rich Geldreich): encodes BC1 to BC7 with rate-distortion optimisation, post-process makes long LZ matches so Zstd/Deflate files shrink by 10 to 50%; README asks for credit but the licence file was not shown on the page I read (I believe MIT/public domain: UNCONFIRMED). CONFIRMED (features) https://github.com/richgel999/bc7enc_rdo
- Basis Universal (Binomial): Apache-2.0, v2.5 on the page, codecs include ETC1S, UASTC LDR/HDR, XUASTC and "XUBC7" (BC7 with about 0.8 to 3.5 bpp lossy on disk), C++ encoder and a single-file transcoder; can emit KTX2 or DDS. Useful only if download size ever becomes the problem. CONFIRMED https://github.com/BinomialLLC/basis_universal
- NVIDIA Texture Tools 3 (NVTT 3): CUDA-accelerated BC1-7 and ASTC SDK, Windows 10/11 x64. I could NOT find the licence terms for the SDK (the old open-source castano/nvidia-texture-tools was MIT but is a different, older codebase). CUDA means it runs only on the NVIDIA machine that does the cooking, which is fine for a build step, but the licence must be read from the SDK download before redistributing anything linked to it. UNCONFIRMED. Sources: https://developer.nvidia.com/gpu-accelerated-texture-compression , https://docs.nvidia.com/texture-tools/index.html (neither states the licence).
- KTX-Software (Khronos): libktx for reading/writing KTX2, Basis supercompression, Zstd; licence not on the page I fetched (I believe Apache-2.0: UNCONFIRMED). CONFIRMED (features) https://github.com/KhronosGroup/KTX-Software . Donut does not read KTX2, so choosing it costs an adapter. Skip.
- AMD Compressonator: BC1-7 CPU, OpenCL GPU path; licence not shown; page says "build setup update" in progress. UNCONFIRMED, skip. https://github.com/GPUOpen-Tools/compressonator
- Pick: DirectXTex for the first version (MIT, Windows-native, same D3D12 formats, one dependency), add bc7enc_rdo when texture size needs to shrink.

### Mesh optimisation
- meshoptimizer (Arseny Kapoulkine): MIT; vertex cache and overdraw optimisation, simplification (LOD), meshlet generation (for mesh shaders), lossless vertex/index compression, quantisation, `EXT_meshopt_compression`, and `gltfpack`. README shows install via v1.3 tag (the page shows no release date). CONFIRMED https://github.com/zeux/meshoptimizer
- Use inside the cooker: cache optimisation + quantisation + LOD simplification for background buildings and the crowd; meshlets only if we choose mesh shaders in the renderer. Days of integration.

### Integration effort (estimates, UNCONFIRMED)
- glTF export script + cooker skeleton + ozz archives: 1 to 2 weeks. Full reproducibility (pinned Blender, explicit options, hashes, clean-checkout cook in CI): another week and it is the thing that pays off most for "dev build is not the shipped build".

---

## 4. Cloth and destruction

**Pick: coats as bone-chain "spring bone" physics (own, small) for the crowd and as Jolt soft body with skinned constraints only for the two heroes if the chains do not read well; destruction as own pre-fractured chunks authored in Blender, simulated as Jolt rigid bodies. Alternative: NVIDIA Blast (BSD-3, but last release May 2024) if buildings need stress-driven collapse. Avoid NvCloth (proprietary header).**

### Cloth
- Jolt soft body: see area 1. Skinned constraints (added in Jolt 5.0.0 per a release-notes mirror, https://secondhalfgames.github.io/jolt-docs/5.0.0/md__docs_2_release_notes.html : secondary, UNCONFIRMED for the exact version) limit each vertex to a max distance from its skinned position, with a backstop sphere to keep cloth outside the body; max distance 0 = hard skinned. CONFIRMED (behaviour) https://jrouwe.github.io/JoltPhysics/class_soft_body_shared_settings_1_1_skinned.html and https://jrouwe.github.io/JoltPhysics/
  - Limits already listed in area 1: soft bodies collide only with rigid bodies (not each other, not other cloth), no external impulses, no constraints on them. For a long coat with the body in swordplay (arms through the coat), the backstop approximation will clip in some poses; this is the known weak spot. (Inference.)
  - No source gives vertex counts or timings for Jolt cloth; with ~50 enemies, simulating cloth meshes on all of them is not something I can confirm is affordable. UNCONFIRMED. Measure early.
- Spring-bone chains (the cheap standard): the VRM spring bone spec (`VRMC_springBone` 1.0) is a ready data model: nodes in a chain with `stiffness`, `gravityPower`, `gravityDir`, `dragForce`, `hitRadius`, plus sphere/capsule colliders and collider groups. It is a glTF extension spec, licence not stated on the page; as a DATA MODEL to copy it is easy to reimplement (about 300 lines). CONFIRMED (model) https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md
  - Recommendation: build the coat as 6 to 12 bone chains in the coat tails (authored in Blender, exported in the glTF skin), driven by a small own spring-bone solver with capsule colliders on the body; this is cheap, stable, deterministic if written with fixed step, and tunable by data. The crowd gets it too at near-zero cost. Heroes can add Jolt soft-body cloth later as a polish layer. (Inference.)
- NvCloth: NVIDIA's cloth solver. The source header on master says it is NVIDIA Confidential Information disclosed under "a form of NVIDIA software license agreement provided separately", copyright 2008-2020; GitHub licence field is empty; last push 10 Jan 2024; version 1.1.6, compatible with PhysX 4 (PxShared). CONFIRMED (header) https://raw.githubusercontent.com/NVIDIAGameWorks/NvCloth/master/NvCloth/include/NvCloth/Cloth.h ; CONFIRMED (push date, no licence) https://api.github.com/repos/NVIDIAGameWorks/NvCloth . A commercial shipment needs the separate NVIDIA agreement. Treat as BLOCKED unless that agreement is obtained and read. This is the one licence item in this area that could stop a release.
- Own full cloth (XPBD) is the norm for custom engines when the coat is the star. It is a known algorithm, but robust self-collision and body collision for a coat with swords and arms crossing it are weeks of tuning. UNCONFIRMED (experience-based).

### Destruction
- NVIDIA Blast SDK: repo NVIDIAGameWorks/Blast was pushed 29 Sep 2026 (so not dead), `PACKAGE-LICENSES/blast-sdk-LICENSE.md` is BSD-3-Clause text (the text never names the licence but has the three standard clauses): commercial redistribution allowed with notice. CONFIRMED https://api.github.com/repos/NVIDIAGameWorks/Blast and https://raw.githubusercontent.com/NVIDIAGameWorks/Blast/master/PACKAGE-LICENSES/blast-sdk-LICENSE.md . The GitHub licence field is empty, so a lawyer should read the file. Not legal advice.
  - Version 5.0.6, last changelog entry 29 May 2024, docs "last updated May 29, 2024". CONFIRMED https://docs.omniverse.nvidia.com/kit/docs/blast-sdk/latest/docs/CHANGELOG.html and https://nvidia-omniverse.github.io/PhysX/blast/index.html . So: maintained at a low level, stable, no new features for 2.5 years.
  - Structure: low-level NvBlast (standalone, stateless, no physics/graphics), toolkit NvBlastTk (multithreaded damage processing, events), extensions: PhysX integration, ExtAuthoring (splits a mesh hierarchically into a Blast asset), ExtStress (stress solver with no external physics needed), serialization via Cap'n Proto. CONFIRMED same page.
  - Fit: it gives a chunk hierarchy with a bond graph, damage application, and splitting events, with your own physics and graphics. It does not talk to Jolt; we would write the glue. That glue is about the same size as writing our own simple chunk-and-bond system. For a game where destruction is a set piece (breaking props, walls, glass, signs) rather than full structural collapse, own is simpler. (Inference.)
- Pre-fractured in Blender: Blender's Cell Fracture add-on (GPL, credited to ideasman42 and others) is the standard Voronoi fracture tool; the pages I found are manuals for 2.8 to 4.1 describing it as bundled. Whether it ships bundled or as an Extension in 5.1, and whether it runs headless, I could not confirm. UNCONFIRMED. Manual: https://docs.blender.org/manual/en/4.1/addons/object/cell_fracture.html . It is a build-time tool, so the GPL does not touch the shipped game (inference; not legal advice). Alternative if it is missing: write a Voronoi/slice fracture in bpy (boolean or bisect with mathutils), also a known recipe.
- Recommended design (inference): each destructible is authored in Blender as a root plus chunks (named, with `extras`: mass, material class, bond neighbours computed by the cooker from shared faces), cooked to a binary of chunk meshes, convex hulls, bond graph, and sound/effect tags. At runtime: intact = one static/kinematic body; a hit above threshold swaps in chunks as Jolt dynamic bodies, lifetime-limited, with a global cap on live chunks. Determinism: spawn order and impulses are derived from replay inputs only. Debris is capped and faded so 50 enemies plus debris stay in budget.

### Integration effort (estimates, UNCONFIRMED)
- Spring-bone coats: days for a solver, 1 to 2 weeks with tuning for two heroes and a crowd. Pre-fractured destruction (author, cook, runtime, effects, caps): 2 to 4 weeks. Jolt cloth as an extra on heroes: 1 to 2 weeks, tuning-heavy.

---

## 5. Audio

**Pick: miniaudio as the device/mixer/streaming core, plus our own bus layer with ducking and metering built as custom miniaudio nodes, libebur128 for loudness measurement, Steam Audio (Apache-2.0) only if occlusion/reverb from real geometry is wanted later. Alternative: Wwise Indie (free under a budget ceiling) or FMOD, if a sound designer's GUI workflow is wanted.**

### miniaudio
- Licence: public domain OR MIT-0 (your choice). Shippable with no notice. CONFIRMED https://github.com/mackron/miniaudio
- Maturity: 4,046 commits, 7.6k stars; releases 0.11.24 (2026-01-16), 0.11.25 (2026-03-03), 0.11.26 (2026-10-31). CONFIRMED https://api.github.com/repos/mackron/miniaudio/releases . Single-file C library, WASAPI backend on Windows.
- Features (manual): `ma_sound_group` objects act as submixes with volume and effects (group sounds by role: sfx, voice, music); a node graph where custom nodes are "designed to be implemented with relative ease"; 3D spatialization with multiple listeners, position/direction/cones, attenuation (none, inverse, linear, exponential), Doppler; async resource manager with streaming (1 second pages). CONFIRMED https://miniaud.io/docs/manual/index.html
- Limits: no HRTF and no environmental occlusion ("planned"); ABI not guaranteed between versions (only matters if built as a DLL). CONFIRMED same URLs.
- Key for a measurable mix: the engine can be created with `noDevice = true` and pulled with `ma_engine_read_pcm_frames()`, i.e. it can render the mix offline to a buffer, without a sound card, at any speed. CONFIRMED manual. That is what makes an automated, repeatable mix check possible (render scene X for N seconds, measure).
- It has NO built-in ducking, loudness meters or mixer snapshots: those are ours to write as custom nodes. UNCONFIRMED that nothing ready-made exists; the manual text I read describes none.

### SoLoud (alternative)
- Licence: zlib/libpng. Shippable. CONFIRMED https://github.com/jarikomppa/soloud
- Has mixing buses, real-time filters (low/high pass, echo, custom filter interface), 3D positional audio; formats WAV, OGG, MP3. CONFIRMED https://solhsa.com/soloud/index.html . Release version not stated on the pages I read; the repo shows a 2026 copyright line and 1,192 commits. Slower cadence than miniaudio. Offline render and meters: not found, UNCONFIRMED.
- Verdict: both work; miniaudio is the more active and has a documented offline-render path.

### Steam Audio (spatial / occlusion)
- Licence: Apache-2.0; supports Windows (32 and 64 bit), Linux, macOS, Android, iOS. Releases: v4.8.1 (2026-02-11), v4.8.0 (2025-11-26), v4.7.0 (2025-08-11), v4.6.1 (2025-04-11). CONFIRMED https://github.com/valvesoftware/steam-audio and https://api.github.com/repos/ValveSoftware/steam-audio/releases
- C API features: binaural HRTF (custom SOFA HRTFs), ambisonics, raycast occlusion and transmission, real-time or pre-computed reflections, pathing (around corners, through doors), convolution reverb, dynamic geometry updates. Integrations for Unity, Unreal 4.27+, FMOD Studio 2.0+, Wwise 2023.1+. CONFIRMED https://valvesoftware.github.io/steam-audio/doc/capi/index.html
- Not confirmed: scene backends (default/Embree/Radeon Rays) and how to feed buffers into a custom engine; those are in its Programmer's Guide. UNCONFIRMED.
- Fit: for a night-town duel with fights in streets and alleys, occlusion and reverb from level geometry is a real audio quality gain but it costs a geometry export for the audio scene and CPU time next to 50 enemies. Phase 2, not day one. Day-one alternative: our own per-zone reverb sends chosen by data. (Inference.)

### FMOD and Wwise (licence terms for an indie)
- I could not read either official licensing page: fmod.com/licensing returned no content to the fetcher, audiokinetic.com/pricing/for-games returned 403. So everything below is UNCONFIRMED (search snippets, some of which quote the official pages).
- FMOD Studio: search snippet quoting fmod.com/licensing says the Indie tier is free for development budget under $600k (older sources say $500k) with a company revenue condition under $200k; Basic for $600k to $1.8M ($6,000 per title); Premium above $1.8M ($18,000 per title). Definitions of "revenue" and "development budget" are in FAQ answers I could not read. Credit/logo requirements: UNCONFIRMED. Verify at https://fmod.com/licensing before depending on it.
- Wwise: snippet of audiokinetic.com/pricing/for-games says the licence cost is set by total production budget; Indie ceiling $250,000, price "Free", extra platforms free under Indie; DLC tiers (Pro $2,000, Premium $6,000 for 12 months). UNCONFIRMED. Verify at https://audiokinetic.com/pricing/for-games .
- Either one is free to start for a small game but the terms are tied to budget/revenue, and a successful Steam release can cross the line. A budget crossing a threshold turns a free tool into a per-title fee; that is a cost, not a block.
- Workflow fit: both have Windows GUI authoring tools. Wwise has a scriptable WebSocket API (WAAPI) and built-in loudness meters; FMOD Studio has JavaScript scripting. For an all-agent, no-editor project, middleware adds a GUI-first authoring path and a bank build step that agents cannot see. The upside: mature ducking, snapshots, profilers. (Inference, UNCONFIRMED.)

### What a measurable, scriptable mix needs (design)
1. Fixed bus tree in data (master, music, dialog/subtitle voice, weapons, impacts, foley, ambience, UI) with gain, mute, limiter per bus, defined as text. In miniaudio: `ma_sound_group` per bus plus custom nodes.
2. Ducking as a node: reads the level of a sidechain bus (e.g. dialog or parry-hit) and attenuates target buses with attack/release; parameters in data.
3. Metering in-engine: per bus peak and RMS each block, plus loudness (momentary/short-term/integrated LUFS and true peak) from libebur128 (MIT, C, momentary, short-term, integrated, loudness range, true peak; v1.2.6). CONFIRMED https://github.com/jiixyj/libebur128
4. A deterministic offline render mode (miniaudio `noDevice`) driven by a replay (area 1's deterministic physics + input replay), writing a WAV and a JSON of per-bus meters. A CI test asserts "dialog stays above music by N LU", "master true peak below -1 dBTP", "ducking depth is X dB within Y ms". (Design inference; the pieces are CONFIRMED above, the combination is UNCONFIRMED.)
5. Everything the same in the dev and shipped build: one audio code path, banks are plain cooked files.

### Integration effort (estimates, UNCONFIRMED)
- miniaudio playback with 3D positions and streaming: days. Bus tree, ducking, meters, offline render and mix tests: 1 to 2 weeks. Sound DESIGN (the layered effects the project wants) is content work and the largest cost, not the engine. Steam Audio integration: 1 to 2 weeks plus the audio-geometry export.

---

## 6. Platform layer (window, input, gamepad, haptics, HDR)

**Pick: SDL3 for window + input + gamepad + haptics, creating a plain window (no SDL graphics API) and handing its HWND to Donut/NVRHI and Streamline. Alternative: GLFW (what Donut already uses) or raw Win32 + Raw Input/GameInput.**

### SDL3
- Licence: zlib. Shippable, no notice needed in the binary. CONFIRMED https://github.com/libsdl-org/SDL
- Maturity: 23,042 commits, 17k stars. Release line is 3.4.x with a point release about monthly: 3.4.14 (2026-08-03), 3.4.16 (2026-09-02), 3.4.18 (2026-10-02), 3.4.20 (2026-11-03). CONFIRMED https://api.github.com/repos/libsdl-org/SDL/releases
- Window handle for D3D12: `SDL_GetWindowProperties` gives `SDL_PROP_WINDOW_WIN32_HWND_POINTER` (plus HDC and HINSTANCE). CONFIRMED https://wiki.libsdl.org/SDL3/SDL_GetWindowProperties . SDL's overview says it can "give you the window handles you need to use Vulkan, Direct3D, Metal" directly without SDL rendering. CONFIRMED https://wiki.libsdl.org/SDL3/CategoryVideo
- HDR: window properties report `SDL_PROP_WINDOW_HDR_ENABLED_BOOLEAN`, `SDL_PROP_WINDOW_SDR_WHITE_LEVEL_FLOAT` (on Windows the SDR white level in scRGB) and `SDL_PROP_WINDOW_HDR_HEADROOM_FLOAT` (max brightness as a multiple of SDR white). CONFIRMED https://wiki.libsdl.org/SDL3/SDL_GetWindowProperties . SDL only REPORTS these; the HDR swapchain format and tone mapping stay in our renderer. Whether SDL emits an event when the user toggles HDR in Windows: UNCONFIRMED (I believe a window HDR-state-changed event exists).
- Gamepad: rumble, trigger rumble, LED colour, touchpad, gyro/accelerometer, hot-plugging, and `SDL_SendGamepadEffect(gamepad, data, size)` (raw effect packet to the controller, since SDL 3.2.0, callable from any thread). CONFIRMED https://wiki.libsdl.org/SDL3/CategoryGamepad and https://wiki.libsdl.org/SDL3/SDL_SendGamepadEffect . The wiki does NOT say the packet format or that it is for DualSense adaptive triggers: SDL gives the pipe, we build the DualSense output bytes ourselves. That adaptive-trigger use is common but UNCONFIRMED here.
- DualSense adaptive triggers elsewhere: Ohjurot/DualSense-Windows (C++, adaptive trigger control with three effect types; its release is called a preview) and Dualsense-Multiplatform (C++20, direct HID, listed MIT in one listing). Licences UNCONFIRMED. Source: web search only.
- Steam rule: for Steam games, call `SteamAPI_InitEx()` before `SDL_Init` with the gamepad subsystem (Steam Input may remap the controller). CONFIRMED https://wiki.libsdl.org/SDL3/CategoryGamepad . Streamline says the same for the overlay: call `SteamAPI_Init()` before any D3D/DXGI call. CONFIRMED https://github.com/NVIDIA-RTX/Streamline/blob/main/docs/ProgrammingGuide.md . So the init order is: Steam, then Streamline `slInit`, then SDL window/input, then D3D12 device.
- Mouse: relative mode (`SDL_SetWindowRelativeMouseMode`) hides and grabs the cursor and keeps reporting motion; per-device mouse IDs and add/remove events. CONFIRMED https://wiki.libsdl.org/SDL3/CategoryMouse . Windows raw input: `SDL_HINT_WINDOWS_RAW_MOUSE_NOLEGACY`, `SDL_HINT_WINDOWS_RAW_KEYBOARD` (SDL 3.2.0), and GameInput (`SDL_HINT_WINDOWS_GAMEINPUT`, default on per search snippet) used for raw keyboard/mouse. CONFIRMED (hint names) via search results from https://wiki.libsdl.org/SDL3/SDL_HINT_WINDOWS_RAW_MOUSE_NOLEGACY and SDL_HINT_WINDOWS_RAW_KEYBOARD pages; the default-on state is UNCONFIRMED.
- High-rate polling for a parry game: SDL queues events as they arrive and hands them out when we pump. If the game loop pumps once per frame at 60 fps, a 1000 Hz mouse or a button press is still seen up to one frame late. The usual fix is to pump (or read raw input) at the START of the frame after the wait, and keep the sampled timestamp so the parry window is judged on press time, not on frame time. Event timestamps in SDL3 are nanoseconds; I did not read that page, so UNCONFIRMED. For tighter control, an input thread that reads Raw Input / GameInput directly and timestamps with QueryPerformanceCounter is a few days of work. (Inference.)
- Coexistence with Donut and Streamline: Streamline needs the D3D12 device and DXGI factory created through its exports, and it hooks the first swapchain; it never mentions SDL or GLFW. The only warning is that other libraries pulling in `dxgi`/`d3d12` import libraries can break it (check with `dumpbin /dependents`: `dxgi.dll` and `d3d12.dll` must not appear, `sl.interposer.dll` must). CONFIRMED https://github.com/NVIDIA-RTX/Streamline/blob/main/docs/ProgrammingGuide.md . Since we create the window with SDL and no SDL graphics API, SDL should not touch the swapchain. Whether the SDL build we link imports dxgi: UNCONFIRMED, check once.
- Donut itself uses GLFW (optional submodule, `DONUT_WITH_NVRHI`) for windowing in its DeviceManager and downloads Streamline 2.14.1 at configure time. CONFIRMED https://github.com/NVIDIAGameWorks/donut . Swapping GLFW for SDL3 means replacing Donut's window/device-manager glue (not its renderer). Small, a day or two. (Inference.)

### GLFW (alternative)
- Licence zlib (from memory, UNCONFIRMED here). Release 3.5.1 published 2026-07-31 (3.5 skipped because of a wrongly published tag); before it 3.4 (2024-02-23). CONFIRMED https://api.github.com/repos/glfw/glfw/releases
- GLFW has gamepad mapping (via the SDL controller database) but no rumble, no LEDs, no gyro, no HID effect pipe, and no HDR reporting (from memory, UNCONFIRMED). For a game that wants DualSense features and HDR, SDL3 is the better fit.

### Raw Win32 (alternative)
- Total control (Raw Input, GameInput API, DXGI HDR queries) and no library, but we then own: windowing, DPI, fullscreen/borderless transitions, device hotplug, gamepad mapping database, IME and text input. All code is written by agents so cost is not the issue; BUGS in the corners are (alt-tab, multi-monitor, hot-plug, display mode changes). SDL has done those for years. Use SDL, and drop to Win32 calls only for the one thing SDL lacks (latency-critical input thread). (Inference.)

### Integration effort (estimates, UNCONFIRMED)
- SDL3 window + keyboard/mouse/gamepad + rumble: 2 to 4 days. DualSense adaptive-trigger effects and LED/haptics: 1 week with a real controller to test (hardware needed). HDR path: days in the renderer; SDL only reports. A proper input-latency path: another 2 to 4 days plus a measurement rig.

---

## 2b. Animation: the Sifu bar (added after the coordinator's note: quality bar = Sifu for animation, characters, physics, lighting; strength = gameplay loop, effects, sound)

### What is publicly known about how Sloclap made Sifu's animation
I found NO GDC talk, no Unreal Fest talk and no postmortem by Sloclap on Sifu's animation (searched GDC Vault and general web; the closest is a podcast, Action Talks #47 with Jordan Layani and Kevin Roger, which I cannot read: https://open.spotify.com/episode/2iZ0HlX6wIktec7XxVVbye). Everything below is from interviews and Sloclap's own blog posts. Nothing public describes their animation-graph structure, hit-reaction selection, pair alignment, or hit-stop numbers.

- The gameplay animation is hand-keyframed in Maya, poses set frame by frame from reference; motion capture used sparingly. CONFIRMED (animation director Kevin Roger) https://www.pointnthink.fr/en/interview-kevin-roger-sifu/
- About 200 Pak Mei movements were keyframed from video references, "didn't motion capture them". Mocap was used only for takedowns and finishers, where two bodies make complex synchronised contact. Sloclap's executive director Pierre Tarno: raw mocap cannot go straight into the game because of "so many gameplay constraints"; keyframes let them tune timing and power (a fast attack here, a heavier one there) while keeping the style. CONFIRMED https://www.digitaltrends.com/gaming/sloclap-sifu-animation-interview/
- The takedown mocap was reworked by hand "by roughly 80%". CONFIRMED https://www.pointnthink.fr/en/interview-kevin-roger-sifu/
- Impacts were added after capture because the mocap actors were not allowed to actually hit each other ("real impacts" added in animation). Secondary (GamesRadar and Digital Trends snippets, UNCONFIRMED in detail). Search result: https://www.gamesradar.com/sifu-developers-talk-about-its-160-moves-each-was-designed-for-a-particular-situation
- Attack structure used by the animators: build-up (signals which limb and direction), force generation up to impact, release (shows commitment and signals when the player regains control). Silhouette and timing carry the readability. Impact can be stylised and snappy because the anticipation is clear. CONFIRMED https://www.pointnthink.fr/en/interview-kevin-roger-sifu/
- Readability problem: Pak Mei is extremely fast ("nine strikes in less than one second"); they kept authenticity over telegraphing and reworked attacks "dozens of times". Fast combos start as a blur and become a clear sequence. CONFIRMED (Digital Trends, Point'n Think).
- Tooling: Unreal Live Link previews Maya animation in-engine, Control Rig, Sequencer; a custom combo editor builds move sequences as connected nodes; animation tools were built in pre-production to remove repetitive work and errors. CONFIRMED https://www.pointnthink.fr/en/interview-kevin-roger-sifu/
- Scale: "about 160 martial arts moves for the main character alone", each "designed for a particular situation" (headline and subhead of a GamesRadar piece; body not readable). Partially CONFIRMED (headline only).
- Systems around the animation (Sloclap's PlayStation blog): structure gauge on both sides; block, dodge, parry (deflects and unbalances), avoid (duck/jump); techniques can knock enemies down, push them into allies, stun or disarm; focus slows time to pick a weak point; environmental throws and takedowns; dynamic lock-on for quick target switching. CONFIRMED https://blog.playstation.com/2021/11/18/how-sifus-kung-fu-combat-works/
- Camera on impact: Jordan Layani, "We use a very animated camera to really focus on the impact" (interview snippet, scope unclear: takedowns or all hits). UNCONFIRMED (search snippet of https://nc.inputmag.com/gaming/sloclap-talks-movies-that-inspired-sifu-kung-fu-beat-em-up).
- Environment-dependent takedowns (stairs: tumble; wall: head into wall). Secondary press description, UNCONFIRMED.
- Fan analysis, not Sloclap: at most two enemies attack at once unless the player is cornered; enemy attacks have short wind-ups; high dodge can be animation-cancelled; pushed enemies trip others. UNCONFIRMED as design intent. https://steventus.substack.com/p/deep-design-dive-sifu
- Engine: Unreal Engine (so their animation runtime was UE's montages, root motion and Motion Warping; the UE interview page itself returned 403 to me).

What this means for us (inference):
1. Sifu's feel came from HAND-AUTHORED timing, with mocap as reference only for the two-body takedowns, and even those reworked 80%. Our source is video-to-motion with no impacts, no fingers, foot slide and no authored anticipation/release. The runtime cannot make that look like Sifu by itself. A Blender "keying pass" per clip (foot locks, anticipation and impact frames emphasised, hand poses, silhouette checks) is part of the plan, and the runtime must make those tweaks DATA (time-warp curves, event frames), not code.
2. The runtime's job is to carry the animators' intent faithfully and add what a player needs on top: timing control, alignment to the opponent, paired clips, reactions, IK. List below.

### What an animation runtime needs for that level (checklist)
1. Event/marker track per clip, authored in Blender and cooked: anticipation start, impact frame(s), hitbox-active window, parry window, cancel window, release/recovery start, warp windows, footstep, sound/VFX tags, hit-stop request. The structure build-up / impact / release from the Sifu animators maps directly to three marker ranges. ozz user channels or a sidecar event list can carry them. (ozz user channels: CONFIRMED on its features page; sidecar is a design choice.)
2. Per-clip playback-rate curve and hit-stop: slower anticipation, fast impact, hold at contact. Hit-stop = freeze or near-freeze of BOTH participants (not the whole world) for N frames at the impact marker, with sound/VFX/camera tied to the same event. (Design inference; no source gives Sifu's numbers.)
3. Blending and transitions: ozz gives N-way, partial and additive blending, and it samples every clip it blends. The modern cheaper alternative for transitions is inertialization (Gears of War 4: cut to the target pose and decay the offset instead of evaluating two clips; the talk says worst-case blending costs roughly double animation time when everyone transitions at once). The Gears talk is public: https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions (GDC Vault listing seen via search; I did not open the video, UNCONFIRMED in detail). ozz has no inertialization job; it is small to write on top of ozz output (about a day of code, weeks of tuning). (Inference.)
4. Root motion + motion warping / target alignment: clip root motion is authored for a nominal distance, then in marked windows the runtime scales/skews the root translation and turns the facing so the attack lands where the opponent actually is. Unreal's Motion Warping is exactly this: notify-state windows in a montage, a named warp target set at runtime, Skew Warp and Scale modifiers, translation and rotation options. CONFIRMED https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine . ozz has motion extraction and `MotionBlendingJob` (CONFIRMED, releases page, area 2) to produce the root track; the warp itself is ours: a pure function of (clip time, window, target pose) so replay stays deterministic. The other well-known refinement is a dynamic lock-on to choose the target (Sifu: dynamic lock system, CONFIRMED PS blog).
5. Paired / synchronised animations (takedowns, throws, parries that grab): both characters get a clip authored in ONE Blender scene around a shared pair-origin. At runtime the pair-origin is placed relative to attacker and victim (with the same warp as above), the victim's controller is switched to kinematic/animation-driven, and both play locked to one clock; at the end control returns, optionally into a Jolt ragdoll. When body proportions differ (two heroes, crowd body types), hand/foot contacts are corrected with two-bone IK to the other body's contact points. A game-engine doc describing the same idea ("Sync Reaction": a synchronised animation is played on the target with the skill) is a secondary source (Game Creator docs, search snippet, UNCONFIRMED). Sloclap's own method is not public. Variations per environment (stairs, wall, table) are separate pair clips chosen by a ground/wall query, as in Sifu's press descriptions.
6. Hit reactions, layered (inference; no Sloclap source): (a) additive flinch layers by direction/height/strength, applied on top of whatever the victim is playing; (b) full-body reactions (stagger, knock-back, knockdown, get-up, disarmed) chosen from a data table keyed on move strength, direction, victim state and posture ("structure"); (c) physics for deaths, props and being pushed into others (Jolt ragdoll with motor-driven keyframed blend: CONFIRMED area 1 list "driving constraint motors to an animated pose, soft keying"); (d) hit-stop, camera impulse, VFX and sound from the same event. A UE4 paper on IK-based reactive melee driven by raycast hit normal and force exists (https://assets.ctfassets.net/y4twieuxp19i/2wqlZuwkIgg86cCckQcQYY/25e752b714b77289fa2262400a3c99db/Paper.pdf): I could not read it (PDF came back as binary), so its content is UNCONFIRMED.
7. IK: foot IK for stairs and slopes (stair takedowns need it), look-at for head/eyes, aim IK for the shotgun, two-bone IK for the off hand on the weapon and for contact correction in paired clips. All have ozz samples (Two bone IK, Look-at, Foot IK) CONFIRMED area 2.
8. Motion matching (For Honor used it for locomotion/melee, Clavet GDC 2016: mocap database searched at runtime for the best pose match, with markup for attack types and defence stances: CONFIRMED https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road). Fits locomotion and crowd movement; not what Sifu did for its authored moves. Keep as a later layer for walking/running only. (Inference.)
9. Crowd level of detail: far or off-screen enemies sample at lower rate and skip IK; ozz jobs are parallelisable (it ships a multi-threading sample, CONFIRMED). Budget numbers for 50 enemies are UNCONFIRMED; measure early.
10. Tests the runtime needs: a "move lab" that plays each move against a dummy at several distances/angles and records foot slide, hand-to-target error, warp amount and hit-frame position as numbers, plus frame grabs. This is how a no-editor, agent-written pipeline reaches animator-level polish: measure, show pictures, tweak data.

### Effort for the Sifu-level extras (estimates, UNCONFIRMED)
- Event tracks + time curves + hit-stop plumbing: 3 to 5 days. Motion warping with lock-on: 1 to 2 weeks. Paired clips (alignment, kinematic victim, IK contact fix, exit to ragdoll): 2 to 3 weeks. Hit reaction table + additives: 1 to 2 weeks. Inertialization: 1 week. The authoring of the clips themselves is the dominant cost.

---

## 5b. Audio: depth (the game's strength is sound; added after the coordinator's note)

### What is public about Sifu's audio
- Lead sound designer Lucas Rousselot; composer Howie Lee (Beijing electronic producer, first game; blends traditional Chinese music inspirations with electronic elements). Each level has its own sound identity from materials and environment alongside the music. Weapon collisions, destruction and character attack sounds were recorded. Sources: https://mp1st.com/news/sifu-behind-the-scenes-video-explores-the-games-soundtrack and https://sound.krotosaudio.com/?p=501 (both read; both high level, no technical detail). CONFIRMED (the facts above), nothing deeper.
- No source I found names the middleware (Wwise/FMOD) or gives loudness targets, voice caps or ducking settings for Sifu. UNCONFIRMED / not public.
- A podcast with Rousselot on SIFU sound exists (listing only; I cannot read audio).

### What combat audio needs (design; mostly inference)
1. Hit sound events are data, not code: one event per hit with inputs weapon, target material, strength, body part, parry/block/clean. Each plays LAYERS: a short transient (the click), a body (thud/cloth/flesh), a tail (room/air), a sweetener (blade ring, metal), a vocal (grunt/pain), with per-layer gain, pitch spread and start offset. Variation: several recordings per layer, no immediate repeat, random pitch and gain within tight ranges, and strength layers (velocity layers) chosen by hit force.
2. Swing/whoosh timing: tied to the blade's speed and to the clip's anticipation/impact markers (same marker track as animation, 2b above), so sound lands on the impact frame including during hit-stop. Parry gets a signature, highest-priority sound.
3. Voice management is a must with up to ~50 enemies: categories with caps (impacts, vocals, foley, ambience), priority and distance-based culling, steal the quietest. Only the few enemies fighting you get full layers; the crowd gets simplified events. Engine-side feature: miniaudio does not do this for us; we write it. (miniaudio gives sound groups, a node graph and async streaming: CONFIRMED area 5.)
4. Mix states (snapshots) swapped by gameplay: hit-stop (brief low-pass and duck on ambience/music), slow-motion focus (pitch-down, low-pass, music duck), structure break, dialogue/subtitle line (duck music and effects a few dB). Implemented as named sets of bus gains and filters with attack/release in data. miniaudio provides the filter building blocks: biquad, low-pass, high-pass, band-pass, notch, peaking EQ, low and high shelf, splitter, custom nodes with a documented vtable. CONFIRMED https://miniaud.io/docs/manual/index.html
5. Reverb/space: the manual excerpt I could read lists no reverb or delay node (UNCONFIRMED whether one exists in extras; I believe a Freeverb port exists as an example). Options: own small feedback-delay-network reverb as a custom node (a known algorithm), or Steam Audio reverb/reflections (Apache-2.0, area 5). Per-zone reverb send settings authored in the Blender sidecar (street, alley, interior).
6. Music: stems/layers with transitions on bar boundaries; sample-accurate scheduling is available in miniaudio ("start/stop time in PCM frames" is my recollection of the API, UNCONFIRMED here). Cue sketches and composition belong to the music work, not the engine.
7. Subtitles-style text and voice: text timing events come from the same event system as audio (line start, word/phrase cues) so text and voice never drift. See area 7.
8. Formats: miniaudio decodes WAV, FLAC and MP3 built in (CONFIRMED README). For shipping, cook short SFX to PCM or FLAC (fast, exact) and long music/ambience to a streamable lossy format; Vorbis/Opus decoding needs an extra library (stb_vorbis/libopus); UNCONFIRMED here.
9. Loudness: console reference is -24 LUFS integrated (+-2 LU) with true peak not above -1 dBTP (GANG guideline and Sony recommendation as quoted by Audiokinetic); portable -18 LUFS; I found NO standard for PC desktop. Sources: https://audiokinetic.com/en/mastering-a-game-with-wwise-part1 (snippet) and the ITU report https://www.itu.int/dms_pub/itu-r/opb/rep/R-REP-BS.2434-2018-PDF-E.pdf (snippet). UNCONFIRMED (not opened). Pick a target (for example -20 to -24 LUFS short-term for combat) and enforce it with libebur128 in CI (area 5 design).
10. Measurable mix, extended: log every sound event with tick, bus, layer, gain after ducking and voice-steal decisions; render the replay offline (miniaudio `noDevice`) to WAV; assert on LUFS per bus, ducking depth and timing, peak, silence gaps and clipping; produce a spectrogram and loudness-over-time picture per scene for human review. The pieces exist (miniaudio offline render, libebur128); the combination is ours.
11. Haptics is part of "sound feel": per-hit controller rumble patterns from the same event table (SDL rumble, area 6).

### Effort (estimates, UNCONFIRMED)
- Event/layer/variation system + voice manager + snapshots + meters + offline render: 3 to 5 weeks of code. Sound DESIGN for the game (hundreds of layered assets, mix passes) is longer than all of the code and is where Sifu-level quality actually comes from.

---

## 7. UI and text

**Pick: own MSDF text renderer for the story/subtitle text (per-glyph animation, timing tied to the audio event system), RmlUi for menus/settings if a full menu system is wanted, Dear ImGui as a dev overlay only (compiled out of Shipping). Alternative: Slug for resolution-independent vector text.**

### Dear ImGui (dev overlay only)
- Licence: MIT (from memory; the page I read did not state it, UNCONFIRMED). Releases: v1.93.0 (2026-10-14, reworks ImDrawList anti-aliasing, removes the legacy DX12 `ImGui_ImplDX12_Init` signature, docking branch tagged v1.93.0-docking), v1.92.9b (2026-07-31). CONFIRMED https://api.github.com/repos/ocornut/imgui/releases
- Donut already bundles it (optional submodule). Keep it for tuning panels, move lab, mix meters, profiler views; compile out of Shipping. Days.

### RmlUi (menus, settings, rebinding)
- Licence MIT. HTML/CSS-like documents (`.rml`, `.rcss`), CSS3 transitions/animations, transforms, flexbox, filters, data binding (MVC), Lua plugin, FreeType font engine (replaceable), DirectX 12 renderer with GLFW, Win32 and SDL backends (`GLFW_DX12`, `Win32_DX12`, `SDL_DX12`). C++17. 2,759 commits, about 4.6k stars, active. CONFIRMED https://github.com/mikke89/RmlUi . vcpkg port is 6.3. CONFIRMED https://raw.githubusercontent.com/microsoft/vcpkg/master/ports/rmlui/vcpkg.json
- Text is plain text layout with FreeType; HarfBuzz appears only as an optional sample dependency on the page (not confirmed as part of the core). Per-glyph animation and effects (type-on, shake, per-word timing) are not what it is built for. UNCONFIRMED in detail.
- Good for pause/settings/credits/key rebinding with text data files that agents can edit, and it avoids writing a layout engine. It brings a layout engine, a font engine and a Lua option you may not want. Decision for later; weeks if built, about a week to integrate.

### Text that tells the story (the central piece)
- Needs: subtitle-style lines with exact timing, per-glyph or per-word reveal, emphasis (colour, shake, weight), line wrapping, safe areas, large sizes, scaling with resolution, and good legibility over a busy neon scene. In-world and screen-space text, possibly both.
- MSDF: msdf-atlas-gen (Chlumsky), MIT, generates MSDF/MTSDF/SDF atlases from TTF/OTF as a CLI or C++ library with JSON/CSV/Artery Font layout output; builds with CMake and vcpkg. CONFIRMED https://github.com/Chlumsky/msdf-atlas-gen . No text shaping, sizes and limitations are not documented on the page. The usual weakness of MSDF is very small text and some sharp-corner artefacts; for large cinematic subtitles it is excellent. (Inference.) Build atlases in the cooker, one quad per glyph, shader does outline/glow/shadow, per-glyph transform and colour come from the animation of the line. Days to a week for a working renderer; 1 to 2 weeks with the timing/effects system.
- Slug (Eric Lengyel): GPU vector text/curve rendering from glyph outlines with no atlas, any scale and rotation. The repo has reference HLSL vertex and pixel shaders; the README says the code "may be freely used by anyone for any purpose", MIT and Apache-2.0 license files are included, and "the patent has been dedicated to the public domain"; credit is requested. CONFIRMED https://github.com/EricLengyel/Slug . The date of the patent dedication and the exact licence file to rely on: UNCONFIRMED, have a lawyer read the repo's LICENSE files. It is a reference shader set, not a library; you still build the glyph curve/band data pipeline. Weeks. Worth it only if text must look perfect at every size and be used in 3D space.
- FreeType (rasteriser), stb_truetype and HarfBuzz (shaping): HarfBuzz is a text shaping engine, licence not shown on the page I read (known MIT-style, UNCONFIRMED). For Latin-only subtitles, shaping is unnecessary (kerning from the font is enough); it matters only if non-Latin scripts (Arabic, Devanagari, Thai) or complex ligatures are required. CONFIRMED (what HarfBuzz is) https://github.com/harfbuzz/harfbuzz
- Localisation: decide early. Right-to-left, CJK and shaping change the text renderer architecture; a Latin-only first release makes the MSDF route simple. UNCONFIRMED as a recommendation, it is a scope decision.
- Design: lines are data (id, text, speaker, voice event, start offsets, per-word timing, style); the renderer and the audio event system read the same data so voice and text never drift (see 5b).

### Effort (estimates, UNCONFIRMED)
- ImGui overlay: days. MSDF subtitle renderer with timing and effects: 1 to 3 weeks. RmlUi menu system: about 1 to 2 weeks plus UI content. Controller/keyboard navigation, rebinding, accessibility options: weeks (usually underestimated).

---

## 8. Particles and effects (depth added per the coordinator's note)

**Pick: own-built, text-data-driven effect system on compute and indirect draw on top of Donut/NVRHI; CPU-simulated small pools for hit effects, GPU for high-count ambient; read Wicked Engine (MIT) as the reference code. Alternative: Effekseer (MIT, DX12 runtime, GUI editor).**

### What exists (late 2026)
- Wicked Engine: MIT, DX12 default on Windows, about 5,265 commits. Its feature list includes GPU particles (emit from point, mesh, animated mesh), particle collisions with the depth buffer, animation retargeting, humanoid rig (VRMC_vrm_humanoid), inverse kinematics, spring bones (VRMC_springBone) with colliders, physics (rigid, soft body, ragdoll, vehicle, character), tiled decals, Forward+ and GPU occlusion queries, Lua; ribbon trails and root motion are not listed. CONFIRMED https://github.com/turanszkij/WickedEngine and https://raw.githubusercontent.com/turanszkij/WickedEngine/master/features.txt . Use: a readable, MIT-licensed D3D12 reference for GPU particle emit/sim/sort/draw, retargeting and spring bones, to be read and re-implemented for our renderer rather than adopted as an engine.
- Effekseer: MIT, active (releases 1806 on 2026-07-12, 1807 on 2026-08-07, 1808 on 2026-10-30); runtimes for DirectX 9/11/12, Metal, Vulkan, OpenGL, WebGL; integrations for Unity, Godot, Unreal; it is an effect editing tool with a GUI; the README warns master (1.8 WIP) is not for production. GPU particles and ribbons: not mentioned on the page; file format and any text/scriptable authoring path: not stated. CONFIRMED (what the page says) https://github.com/effekseer/Effekseer and https://api.github.com/repos/effekseer/Effekseer/releases . Fit: effects authored in a GUI that agents cannot operate, and a determinism/replay story is unknown. Treat as a fallback or a source of ideas. (Inference.)
- Sorting for transparent particles: b0nes164/GPUSorting (OneSweep and DeviceRadixSort in D3D12 compute shaders); its own licence text was not visible to me, an older companion repo is MIT. UNCONFIRMED. https://github.com/b0nes164/GPUSorting . AMD FidelityFX SDK is MIT but its page lists upscaling, frame generation and denoising, not a parallel sort. CONFIRMED https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK . A bitonic sort of a few thousand particles is simple to write yourself if only the closest/largest batches need sorting.
- No open Niagara-class system (graph authoring, event handlers, GPU scripting, ribbons, mesh emitters) that is both permissively licensed and code-first. UNCONFIRMED (absence in searches). So custom engines write their own; the "norm" is own-built.

### What Sifu-like stylised effects actually need (inference; no Sloclap VFX source found)
- No Sloclap source describes how Sifu's effects were made (I searched; the results were general Niagara tutorials). I therefore treat the following as design inference. Stylised hit effects are short, strongly shaped and timed to the impact frame: flash and spark bursts, streaks, shockwave rings with screen distortion, dust and debris, slash and blade trails, speed lines, glow pulses on parry and structure break, time-slow post effects. Most of that is NOT heavy simulation: pooled billboards, ribbons and authored meshes driven by curves and a few shader parameters.
- So: effect = authored meshes (made in Blender, exported through the same glTF cook path as everything else: slash arcs, rings, shards) + curve-driven materials (dissolve, fresnel, UV scroll, emissive over life) + small particle emitters. GPU compute matters for high counts (rain, embers, neon haze, ambient debris), not for hit sparks. (Inference.)

### Components to build
1. Effect definition in text (JSON/TOML): emitters; spawn rules (burst, rate, on-event); lifetime curves (size, colour, alpha, emissive); velocity modules (initial, drag, gravity, noise/curl turbulence, attractor); texture/flipbook; sub-emitters; ribbon and mesh emitters; light emission; sound/camera/rumble hooks; per-effect time scale (some freeze in hit-stop, some continue).
2. Runtime: pooled emitters bound to gameplay events (id + transform + seed derived from the replay tick, so a replay produces the same effects), global and per-effect budgets, priority and distance LOD, so 50 enemies cannot blow the frame.
3. Rendering: additive and alpha-blended passes, soft particles with depth, velocity-stretched billboards, a distortion (refraction) buffer, optional lighting from scene lights for fog/dust in the neon street, and MOTION VECTORS and a transparency/reactive mask for upscalers: DLSS-class upscaling smears fast bright particles unless they are masked (Streamline has such hints; the exact setting names are UNCONFIRMED here and belong to the renderer researcher).
4. Blade trails: ribbon between two sockets (tip and base) sampled at sub-frame intervals because blades move far per frame; spline-smoothed; fade by age; shader-driven. Own code. About 3 to 5 days.
5. Authoring and QA: a look-dev scene that plays each effect over standard backdrops and captures frames headless; regression screenshots; budget numbers per effect (particles, overdraw area, GPU ms). Matches the project's "show pictures early" rule.
6. Time control shared with animation and audio: hit-stop, slow-motion focus, and camera impulse all fire from the same impact event (see 2b, 5b).

### Effort (estimates, UNCONFIRMED)
- Core system (data format, pools, CPU+GPU emitters, ribbons, sorting, distortion pass): 3 to 5 weeks. Each signature effect (parry, structure break, slash, takedown finish, blood-less impact cues): days of look-dev iteration. Look-dev, not code, is the cost.

---

## 9. Glue

### Build system
- vcpkg: latest releases 2026.10.16 (published 2026-10-20) and 2026.07.29. Ports that exist and their versions: joltphysics 5.6.0 (one release behind Jolt 5.7.0 of 14 Nov), sdl3 3.4.20 (current), miniaudio 0.11.26 (current), rmlui 6.3. CONFIRMED https://api.github.com/repos/microsoft/vcpkg/releases and the four port manifests under https://raw.githubusercontent.com/microsoft/vcpkg/master/ports/ . I could not find a port named `ozz-animation` (404); it may be named differently or absent: UNCONFIRMED.
- Donut itself uses git submodules (cgltf, JsonCpp, stb, NVRHI, ImGui, glfw, ShaderMake) and downloads Streamline 2.14.1 at configure time. CONFIRMED https://github.com/NVIDIAGameWorks/donut
- Recommendation (inference): CMake presets + vcpkg manifest with a pinned baseline for stable libraries, and FetchContent/vendored copies (pinned by commit hash, checksum verified) for ozz, Jolt 5.7.0, meshoptimizer and single-file libs (miniaudio, stb, cgltf). One preset family: `dev` and `shipping` differ only by a documented list of macros (overlay, profiler, asserts), same compiler flags, same `/fp:precise` and no fast-math for deterministic physics (Jolt requirement: CONFIRMED area 1). CI builds `shipping` every commit and runs the replay + mix + move-lab tests on THAT binary; this is the main defence against "the dev build is not the shipped build".

### Crash reporting with symbolised text stacks
- Sentry Native SDK (C/C++): MIT, pushed today (2026-11-16). CONFIRMED https://api.github.com/repos/getsentry/sentry-native . Default desktop backend is Sentry's Crashpad fork (Apache-2.0). CONFIRMED https://github.com/getsentry/crashpad . Cost/limits of the Sentry service (cloud or self-host): UNCONFIRMED, not read.
- Own minimal path (recommended for control): in-process handler writes a minidump (`MiniDumpWriteDump`) plus a small JSON (build id, git hash, last log lines, replay input log, GPU/driver, HDR state), keeps the PDB of EVERY shipped build in private storage, and a script on our side symbolises. Symbolisation tools: Mozilla rust-minidump `minidump-stackwalk` reads Breakpad .sym files (made from PDBs by `dump_syms`) and newer builds can use native debug info with `--use-local-debuginfo`. CONFIRMED (via search, secondary) https://docs.rs/crate/minidump-stackwalk/0.9.2 ; its own licence line was not visible (related crates are MIT/Apache-2.0): UNCONFIRMED.
- Steam also has a legacy minidump route in the Steamworks API; I could not confirm it in the docs I could read: UNCONFIRMED.
- The part teams forget: archive PDBs and a build-id to commit map for every release, or the text stacks cannot be produced later. Days to build, discipline forever.

### Steamworks SDK
- Terms: the Steamworks SDK Access Agreement (accepted by downloading/using the SDK); software must reach Steam services only through the SDK's API; `steam_api64.dll` ships next to the executable. CONFIRMED (snippets of) https://partner.steamgames.com/documentation/sdk_access_agreement and https://partner.steamgames.com/doc/sdk/api . A Steamworks partner account is needed to download the SDK (fee question: UNCONFIRMED).
- OPEN SOURCE RULE, important: Valve's page lists MIT, BSD, Apache-2.0 as acceptable and says any copyleft licence "will be problematic", GPL being the best-known; if the shipped application includes incompatible third-party code, "YOU MUST NOT DISTRIBUTE YOUR APPLICATION VIA STEAM". CONFIRMED https://partner.steamgames.com/doc/sdk/uploading/distributing_opensource . LGPL is not mentioned by name. This is the licence rule that can block a Steam release; the ledger below flags what to keep out of the shipped binary.
- Init order: `SteamAPI_Init` before any D3D/DXGI call (overlay) and before SDL's gamepad init (Steam Input). CONFIRMED (Streamline guide and SDL wiki, area 6).
- Features we likely use: achievements, cloud saves, Steam Input, overlay, rich presence. Each is days. Details UNCONFIRMED.

### Profiling
- Tracy (wolfpld): BSD-3-Clause, v0.15.0 published 2026-11-05 (pin/thread plots, rewritten lock processing, deadlock detection, GPU zones searchable), v0.14.1 on 2026-08-22. CONFIRMED https://raw.githubusercontent.com/wolfpld/tracy/master/LICENSE and https://api.github.com/repos/wolfpld/tracy/releases . D3D12 GPU zone support is a Tracy feature I know of but the release notes I read did not state it: UNCONFIRMED. Jolt also has its own profiler build feature (vcpkg feature `profiler`, CONFIRMED port manifest). Keep Tracy in `dev` and an opt-in `shipping-profile` build; never leave it on in Shipping.

### Streaming a connected world with no load screens
- Pieces with confirmed support:
  - Jolt: `BodyInterface::AddBodiesPrepare` / `AddBodiesFinalize` / `AddBodiesAbort`; Prepare and Abort can run on a background thread, Finalize does the add; adding bodies one by one makes the broadphase inefficient until `OptimizeBroadPhase`. CONFIRMED https://jrouwe.github.io/JoltPhysics/class_body_interface.html . So streaming colliders in is supported.
  - miniaudio: async resource manager with a job thread pool and streaming (1-second pages). CONFIRMED area 5.
  - DirectStorage (Microsoft): MIT; fast NVMe reads, GPU decompression via GDeflate reference implementation; read only; Zstd GPU decompression is flagged "under active development and not for production use". CONFIRMED https://github.com/microsoft/DirectStorage . Redistribution details (dstorage.dll) and minimum Windows version: UNCONFIRMED. Start with plain async file IO + Zstd; add DirectStorage only if loading is the measured bottleneck.
  - meshoptimizer compressed vertex/index streams reduce IO (CONFIRMED area 3).
- Design (inference): author the town in Blender collections as cells; the cooker emits one package per cell (meshes, textures with mip tail resident and higher mips streamed, colliders, lights, audio zones, nav, spawn points) plus a cell graph; the runtime drives each cell through unloaded > loading (IO thread) > uploaded (copy queue, bounded bytes per frame) > active; the physics world adds cell colliders with the Prepare/Finalize pair at deterministic ticks (replay-safe) and only away from the fight. Keep a hard GPU memory budget with a pool and eviction.
- The usual hitch sources on D3D12, all UNCONFIRMED here but well known: pipeline state compile (precompile or cache all PSOs, since a first-use compile mid-fight is a visible stutter), shader permutation explosion, resource creation and descriptor heap churn, upload heap spikes, and GC-like pauses in our own allocators. Plan a "stutter test": scripted run through the town with frame-time capture and a hard fail on any frame over budget.
- Donut's scene graph is not documented as supporting dynamic add/remove of streamed content at scale: UNCONFIRMED; the renderer researcher should cover it. This is the single biggest integration risk between this file and the renderer.

### Effort (estimates, UNCONFIRMED)
- CMake/vcpkg with presets: 2 to 4 days. Crash pipeline (handler, JSON, symbol archive, stackwalk script): 3 to 5 days. Steamworks basics: 2 to 4 days. Tracy: 1 day. World streaming across IO, GPU upload, physics, audio, AI and PSOs: 4 to 8 weeks and the main uncertainty.

---

## 10. A realistic view

### Days of integration (library exists, API is small)
SDL3 window/keyboard/mouse/gamepad/rumble; miniaudio playback and streaming; Jolt rigid bodies, queries, CharacterVirtual; ozz sampling/blending/two-bone IK; meshoptimizer and DirectXTex inside the cooker; Dear ImGui overlay; Tracy; Sentry or own minidump; Steamworks init/achievements/cloud; msdf-atlas-gen in the cooker; libebur128 meters.

### Weeks (known recipe, but real work and tuning)
- Data-driven animation graph, events, root motion and the retarget pipeline with measurable QA: 4 to 8 weeks together.
- Sifu-level extras (motion warping with lock-on, paired takedowns, hit-reaction layers, hit-stop, inertialization): 5 to 9 weeks of code, plus the authoring.
- Weapon grip / hand pose layers per weapon and per body: 1 to 2 weeks plus Blender work.
- Deterministic replay discipline (callback ordering, query ordering, no float functions, snapshot tests, CI): 1 to 2 weeks and it never fully ends.
- Audio system: events/layers/voices/snapshots/meters/offline render: 3 to 5 weeks.
- Effects system: 3 to 5 weeks.
- Pre-fractured destruction: 2 to 4 weeks. Coat spring-bone solver: 1 to 2 weeks (cloth on Jolt, extra 1 to 2).
- Cooker and reproducible pipeline (pinned Blender, explicit export options, content hashes, clean-checkout cook in CI): 2 to 3 weeks.
- Text/subtitle system with per-glyph timing: 1 to 3 weeks. Menus/rebinding/accessibility: 2 to 4 weeks.
- World streaming (all layers): 4 to 8 weeks.

### What custom-engine teams usually underestimate (my ranking, inference, UNCONFIRMED as a ranking)
1. Content pipeline parity: "the dev build is not the shipped build". A cooker plus a single load path plus CI that runs the shipped binary is what prevents it; teams treat it as plumbing and pay for it at the end.
2. Feel tuning of combat: hit-stop, impact timing, camera, warping, reactions, sound and effects are data-tuning loops that need measurement and pictures; Sifu's published process is animators iterating "dozens of times" on moves (CONFIRMED, Point'n Think) and reworking mocap 80%. The engine can only make the loop fast.
3. Stutter: PSO compiles, streaming uploads and allocator spikes on D3D12; plus input latency and frame pacing for a parry game.
4. Sound content and mix: code is weeks, assets are months; measurable mix needs a deterministic offline render, which is cheap if designed in, impossible to bolt on.
5. Crash symbol archive and telemetry: easy to build, impossible to recover if PDBs were not kept.
6. Determinism in the presence of threads and callbacks (Jolt listeners are called from many threads and their order is not fixed: CONFIRMED area 1).
7. HDR/display edge cases, device hot-plug, alt-tab, multi-monitor, controller quirks (DualSense on PC, Steam Input remaps).
8. Accessibility and settings UI (rebinding, subtitle size/background, controller navigation).
9. Licence hygiene: a single GPL or unclear-licence file linked into the shipped binary blocks Steam distribution (CONFIRMED Steam doc).

### Licence ledger (can a commercial Steam game ship it?)
Shippable, permissive (confirmed from the repo or doc I read unless noted):
- MIT: Jolt, ozz-animation, ACL, DirectXTex, meshoptimizer, fastgltf, RmlUi, msdf-atlas-gen, libebur128, sentry-native, Effekseer, Wicked Engine, DirectStorage, Donut, FidelityFX SDK samples (MIT per page).
- Public domain / MIT-0: miniaudio. zlib: SDL3, SoLoud. Apache-2.0: Steam Audio, Basis Universal, Sentry's Crashpad fork, glTF-Blender-IO (build time).
- BSD-3: PhysX 5 (top-level; `ovphysx` binaries fall under NVIDIA Omniverse agreements), Tracy, Blast SDK (BSD-3 text in PACKAGE-LICENSES; GitHub licence field is empty, so have the file read).
- OpenUSD: "Tomorrow Open Source Technology License 1.0" (modified Apache-2.0, trademark clause); not needed anyway.
- Slug: code freely usable, patent dedicated to the public domain, credit requested; verify the licence file.
Would block or needs action:
- NvCloth: proprietary header, "NVIDIA software license agreement provided separately"; do not ship without that agreement. CONFIRMED (header of Cloth.h).
- NVTT 3 SDK: licence terms not found; the SDK is CUDA-only for compression. Only a risk if we link it; as a build-time tool run on our own machine the risk is lower, but read the EULA first. UNCONFIRMED.
- Any GPL code in the shipped binary (HIK full-body IK is GPL; SmartBody is LGPL; Blender add-ons are GPL but only run at build time and their OUTPUT, not code, ships). Steam rule: copyleft is "problematic", incompatible code means you must not distribute via Steam. CONFIRMED Steam doc. FFmpeg-style LGPL builds also need review.
- Data licences: Ubisoft LaForge motion data used by orangeduck's demo is CC BY-NC-ND 4.0, cannot ship. CONFIRMED.
- FMOD / Wwise: not a block but budget/revenue-tiered terms (see area 5); terms UNCONFIRMED.
- Streamline/DLSS, GEM-X and model weights: other researchers' topics; their licences were not checked here.
- FreeType (FTL or GPLv2 choice) and Dear ImGui (MIT): not read here, UNCONFIRMED.
- Rapier licence (Apache-2.0 / MIT?) not verified: UNCONFIRMED; irrelevant if Jolt is used.

---
