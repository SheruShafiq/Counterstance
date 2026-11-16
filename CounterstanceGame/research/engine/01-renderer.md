# 01 - The renderer base (research notes)

Researched 2026-11-16. Web only; nothing installed, cloned or built.
Marks: CONFIRMED = read in the primary source (URL given). UNCONFIRMED = not read at source, or read only second-hand.
Method note: GitHub pages and raw files were read through a fetch tool that summarises the page, so "CONFIRMED" here means the primary URL was read and the claim comes from it, not that I read every line by eye. Where a claim matters for a decision, I say so and it should be re-read at the source before we commit.

---

## Q1. Donut and NVRHI today

Where they live now
- CONFIRMED: both repos are under the **NVIDIA-RTX** GitHub org (not NVIDIAGameWorks any more). https://github.com/NVIDIA-RTX/Donut and https://github.com/NVIDIA-RTX/NVRHI
- CONFIRMED: Donut = "a real-time rendering framework built by NVIDIA DevTech for use in various prototype renderers and code samples", and the README says it is **not a game engine**. 453 commits. Platforms: Windows or Linux (x64 or ARM64). https://github.com/NVIDIA-RTX/Donut
- CONFIRMED: NVRHI = "a common abstraction layer over multiple graphics APIs: Direct3D 11, Direct3D 12, and Vulkan 1.3". 463 commits, ~2.1k stars, 250 forks. Has a "Meshlet pipelines" and "Ray Tracing" pipeline abstraction, optional NVAPI, optional RTXMU, and a preview "DXR clusters" path. https://github.com/NVIDIA-RTX/NVRHI

Activity (both are alive; NVIDIA staff commit weekly)
- CONFIRMED: Donut latest commits 2026-10-26 to 2026-10-28 (Chris Dannemiller, Calvin Hsu). Messages: "Support DXR cluster operations with the preview Agility SDK", "Add DLSS SR, RR and FG memory tracking for StreamlineInterface", "Update to latest NVRHI to fix D3D12 acceleration-structure flags for virtual buffers". https://api.github.com/repos/NVIDIA-RTX/Donut/commits
- CONFIRMED: NVRHI latest commits 2026-10-26 to 2026-10-28 (Chris Dannemiller, Calvin Hsu, Michael Murphy): "Add native DXR cluster operations to the D3D12 backend", "Fix D3D12 acceleration-structure flags for virtual buffers". https://api.github.com/repos/NVIDIA-RTX/NVRHI/commits
- CONFIRMED: neither repo shows any GitHub "Releases". You pin a commit (or use RTXPT's submodule pins). Neither has a stable API promise.
- Maintainers (from commit authors): NVIDIA DevTech engineers - Chris Dannemiller, Calvin Hsu, Michael Murphy (Donut/NVRHI); Filip Strugar and Oli Wright (RTXPT).

What Donut provides
- CONFIRMED (README): scene import and a scene graph; animations; materials; texture cache; descriptor-table manager; JSON scene files that add lights, cameras, animations; passes: forward shading, G-buffer fill, deferred shading, TAA, adaptive tone mapping, SSAO, procedural sky. Also in include/donut/render: BloomPass, CascadedShadowMap, PlanarShadowMap, DepthPass, EnvironmentMapPass, LightProbeProcessingPass, MipMapGenPass, DLSS.h, JointsRenderPass. https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/README.md and https://github.com/NVIDIA-RTX/Donut/tree/main/include/donut/render
- CONFIRMED: include/donut/engine also has AudioEngine.h/AudioCache.h, KTX2File.h, KeyframeAnimation.h, GltfImporter.h, Scene.h, SceneGraph.h, ShadowMap.h. (So the README line "No KTX2 textures" may be stale: a KTX2File.h exists on main. UNCONFIRMED whether it is wired into the importer.) https://github.com/NVIDIA-RTX/Donut/tree/main/include/donut/engine
- CONFIRMED: Donut's own README says it is for "prototype renderers and code samples". No editor, no physics, no gameplay layer, no input-mapping layer to speak of. (ImGui is there for UI.)

Skinned meshes and skeletal animation in Donut
- The README is silent on skinning (it only says "No morph targets"). **The source says otherwise: skinning is supported.**
- CONFIRMED (source): `src/engine/GltfImporter.cpp` reads glTF skins: builds a `SkinnedMeshInstance`, reads `joints` and `inverseBindMatrix`, reads JOINTS_n / WEIGHTS_n attributes (8-bit, 16-bit or float weights). Animation channels: translation, rotation, scale, with linear (slerp) and cubic-spline interpolation. https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/src/engine/GltfImporter.cpp
- CONFIRMED (source): `include/donut/engine/SceneGraph.h` defines `SkinnedMeshJoint`, `SkinnedMeshInstance` (joints, jointBuffer, skinningBindingSet), `SkinnedMeshReference`. https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/include/donut/engine/SceneGraph.h
- CONFIRMED (source): `src/engine/Scene.cpp` runs a GPU **compute skinning pass** (`shaders/skinning_cs.hlsl`, `UpdateSkinnedMeshes`, one dispatch per skinned instance, writes a SkinnedVertexBuffer with Position, PrevPosition, Normal, Tangent, TexCoord). The skinned buffer is flagged as acceleration-structure build input, but Scene.cpp itself does no BLAS build or refit. https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/src/engine/Scene.cpp
- Limits:
  - CONFIRMED: **morph targets - weight animation is not supported** (the importer logs "Unsupported glTF animation target" for `weights` channels). Morph vertex data is loaded into the mesh (a flag `isMorphTargetAnimationMesh`), but nothing plays it. README: "No morph targets."
  - UNCONFIRMED: number of bone influences per vertex. The importer matches joint/weight attributes by type, not by name; I did not check whether a second set (8 influences) is read or whether the skinning shader uses 4.
  - CONFIRMED (inference from the file read): no animation state machine, blending, IK or retargeting. Donut animation = play keyframes on scene-graph nodes. Anything like parry blend trees, root motion, layered blending would be our own code. (UNCONFIRMED that nothing like blending exists in KeyframeAnimation.h; I did not read that file.)

What RTXPT adds on top of Donut
- CONFIRMED: RTXPT README says "support for a subset of glTF extensions including animation". https://raw.githubusercontent.com/NVIDIA-RTX/RTXPT/main/README.md
- CONFIRMED: RTXPT `Docs/Design.md`: "Animated (skinned) characters are posed on the GPU by a skinning compute pass", the previous frame's positions are kept for motion vectors, **BLASes for animated characters are refitted in place only on frames where the skeleton moves**, static BLASes are built once, TLAS is rebuilt from scratch on the GPU every frame, and emissive triangles are extracted on the GPU "from the current geometry, including skinned meshes". https://raw.githubusercontent.com/NVIDIA-RTX/RTXPT/main/Docs/Design.md
- CONFIRMED: RTXPT has `Rtxpt/SampleGame/` and `Rtxpt/SceneRenderCache.*`, with `MeshInstanceEx / SkinnedMeshInstanceEx` types. So **skinned characters in a ray-traced scene already work in RTXPT**: that is the exact thing we need (two black-figure fighters lit by neon). https://github.com/NVIDIA-RTX/RTXPT/tree/main/Rtxpt
- UNCONFIRMED: how good the skinned-character path is in practice (is there a sample asset with a real skinned character in RTXPT-Assets? did not check).

---

## Q2. Licences - can a game sold on Steam ship with each?

Short answer: **yes for all of them, as far as the licence texts go.** Two groups. (A) MIT: Donut, NVRHI, Streamline's own code. (B) The custom "NVIDIA RTX SDKs License" + "RTX Supplement": RTXDI, NRD, RTXPT, RTXMG, RTXNTC, RTXNS, RTXCR, DLSS SDK, Reflex SDK, NGX (and probably RTXGI v2). I am not a lawyer; this is a plain reading of the texts. Re-read the exact version bundled with whatever we pin.

### Group A - MIT
- CONFIRMED: **Donut = MIT**, "Copyright (c) 2014-2021, NVIDIA CORPORATION". Keep the notice in the distribution. https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/LICENSE.txt
- CONFIRMED: **NVRHI = MIT**, same copyright line. https://raw.githubusercontent.com/NVIDIA-RTX/NVRHI/main/LICENSE.txt
- CONFIRMED: **Streamline source = MIT** ("Copyright (c) 2023 NVIDIA CORPORATION"), with one carve-out: `sl_nvperf.h` / `sl_nvperf.dll` are under the Nsight Perf SDK licence (a profiling piece we would not ship). https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/license.txt
- CONFIRMED: **Streamline's DLSS Frame Generation plugin is prebuilt DLL only** (no source). Since 2.7.32 binaries are not in the git repo, they come in the release zip. Use NVIDIA-signed "production" DLLs or your own signing. https://github.com/NVIDIA-RTX/Streamline (README)
- CONFIRMED: Streamline latest release is **v2.14.16 (2026-10-16)**. v2.14.1 (2026-09-08) added V-Sync and a frame-rate limiter to Dynamic MFG, and VK_NV_low_latency2. v2.11.1 (2026-04-21) added Dynamic MFG. https://api.github.com/repos/NVIDIA-RTX/Streamline/releases
- UNCONFIRMED: the exact licence on the DLSS DLLs (nvngx_dlss.dll, nvngx_dlssd.dll, nvngx_dlssg.dll) inside the Streamline zip. I expect the RTX SDKs licence (the NVIDIA/DLSS repo's LICENSE.txt is that licence) but did not open the zip's licence file.

### Group B - NVIDIA RTX SDKs License + RTX Supplement
Which repo carries which version (CONFIRMED by reading the LICENSE file or the GitHub licence API):
- RTXDI: v. January 31, 2025. https://raw.githubusercontent.com/NVIDIA-RTX/RTXDI/main/LICENSE.txt
- NRD: v. April 12, 2021 (older text). https://raw.githubusercontent.com/NVIDIA-RTX/NRD/master/LICENSE.txt
- RTXPT: v. January 23, 2023. https://raw.githubusercontent.com/NVIDIA-RTX/RTXPT/main/LICENSE.txt (README adds: NVAPI is under its own terms)
- RTXMG (Mega Geometry): v. January 31, 2025. https://raw.githubusercontent.com/NVIDIA-RTX/RTXMG/main/LICENSE.txt
- RTXNTC: v. February 23, 2024. https://raw.githubusercontent.com/NVIDIA-RTX/RTXNTC/main/LICENSE.txt
- RTXNS: v. February 23, 2024. https://github.com/NVIDIA-RTX/RTXNS/blob/main/LICENSE.MD
- RTXCR (Character Rendering): v. January 31, 2025. https://github.com/NVIDIA-RTX/RTXCR/blob/main/License.txt
- DLSS SDK (NVIDIA/DLSS repo): v. March 14, 2024. https://raw.githubusercontent.com/NVIDIA/DLSS/main/LICENSE.txt
- Reflex SDK (NVIDIA-RTX/REFLEX): older SDK licence dated December 9, 2020 plus a Reflex supplement; NVIDIA-GPU-only. https://github.com/NVIDIA-RTX/REFLEX/blob/main/license.txt (only the GitHub licence API summary read, not the full text)
- RTXGI v2 (SHaRC, NRC): licence file not read (404 on the paths I tried); GitHub labels it "Other". UNCONFIRMED. https://github.com/NVIDIA-RTX/RTXGI

What the texts say (CONFIRMED in the RTXDI, RTXMG, RTXNTC, RTXNS, NRD, RTXPT and DLSS files; wording is the same across versions):
- Grant: non-exclusive, non-transferable, no right to sublicense. You may use the SDK, modify the sample source, and **distribute SDK materials in object code inside your application.** Commercial use is not banned.
- Conditions: the application must have "material additional functionality, beyond the included portions of the SDK"; you may not distribute the SDK stand-alone; you may not use it in a way that puts it under an open-source licence (matters if we ever open-source the engine: RTX-licensed parts cannot go under GPL etc.); you may not say NVIDIA sponsors or endorses the game; you must tell NVIDIA in writing if you learn of non-compliant distribution; distribute on terms at least as protective as the licence (the game's EULA does this).
- Modified or derived NVIDIA **source** that you distribute must carry: "This software contains source code provided by NVIDIA Corporation." (We ship binaries, so this rarely triggers.)
- DLSS, Reflex and NGX are licensed only for systems with NVIDIA GPUs. Fine for an RTX-only Windows game.

**Notification, attribution, approval - the part that matters for Steam** (CONFIRMED, Supplement in https://raw.githubusercontent.com/NVIDIA-RTX/RTXDI/main/LICENSE.txt):
- Supplement section 4: "You are required to notify NVIDIA prior to commercial release of an application" that uses **DLSS, Reflex, NGX or Dynamic Vibrance**. It is a **notification form** at https://developer.nvidia.com/sw-notification (company, SDK, app name, platform, scheduled ship date). The text says notify, **not** "get approval". That page is behind an NVIDIA developer login; I could not read the form.
- DLSS Frame Generation is part of the DLSS SDK, so the same rule covers it. I found **no text anywhere** saying Frame Generation needs a separate NVIDIA sign-off or whitelist. UNCONFIRMED in practice whether NVIDIA ever refuses a notified title. (NVIDIA staff on the forum gave no answer, only "consult counsel": https://forums.developer.nvidia.com/t/inquiry-regarding-commercialization-requirements-for-an-unreal-engine-5-6-project-with-dlss/357335 )
- The notification clause does not name RTXDI, NRD, RTXGI, RTXMG, RTXNTC etc. Those only carry the attribution rule below.
- Attribution (Supplement 7.1): apps using DLSS, Reflex or NGX must "attribute the use of the applicable SDK and include the NVIDIA Marks on splash screens", in the about box (if any) and in the game credits. For the other SDKs (RTXDI, NRD, RTXMG, RTXNTC...) attribute and show the marks on the credit screen (or in the manual if there is no credit screen). Naming NVIDIA as supplier in marketing needs NVIDIA's prior written approval (not to be unreasonably withheld). Proposed uses of the NVIDIA Marks must be sent for approval at least two weeks ahead.
- Game-content licence (Supplement 2) is optional; if you give NVIDIA game content, it can use it to improve the SDKs.
- Unusual clause (Supplement 6): NVIDIA may push over-the-air updates to systems with the SDK installed; if a released DLSS or Reflex integration has significant problems you must fix it promptly; "as a last resort" NVIDIA may temporarily disable the DLSS integration in a title.
- **App ID:** Streamline `sl::Preferences.applicationId` = "Id provided by NVIDIA, if not specified then engine type and version are required". The DLSS guide says it is "Provided by NVDA, required if using NGX components (DLSS 2/3)". The guides never say how to get one, nor whether Frame Generation needs one. CONFIRMED text: https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuide.md and .../ProgrammingGuideDLSS.md . UNCONFIRMED: how to obtain an app ID (docs give StreamlineSupport@nvidia.com). The documented alternative for a custom engine is to set `engine`, `engineVersion` and a `projectId` GUID.
- **Shipping signed DLLs:** ship the NVIDIA-signed Streamline DLLs and verify `sl.interposer.dll` with WinVerifyTrust at start-up; development or self-built DLLs "should be used ONLY in development/debugging situations and never shipped". CONFIRMED (ProgrammingGuide.md).

### Status per item (for a Steam release)
| Item | Licence | Ship on Steam? | Extra duty |
|---|---|---|---|
| Donut | MIT | Yes | keep notice |
| NVRHI | MIT | Yes | keep notice |
| Streamline (code) | MIT | Yes | keep notice; ship signed DLLs |
| DLSS SDK (SR, RR, DLAA, FG, MFG) | RTX SDKs Licence (Mar 2024) | Yes | notify NVIDIA before release; marks on splash, about, credits |
| Reflex | RTX SDKs Licence / Reflex SDK licence | Yes | same notify + marks |
| NVAPI | own licence (RTXPT README says so) | UNCONFIRMED terms | read the licence in https://github.com/NVIDIA/nvapi before use |
| RTXDI | RTX SDKs Licence (Jan 2025) | Yes | marks on credit screen |
| RTXGI v2 (SHaRC, NRC) | "Other" (text not read) | probably yes (same family) | check |
| NRD | RTX SDKs Licence (Apr 2021) | Yes | marks on credit screen |
| RTXPT (code) | RTX SDKs Licence (Jan 2023) | Yes, may modify sample source | source-notice line if we ship source; marks |
| RTX Mega Geometry (RTXMG) | RTX SDKs Licence (Jan 2025) | Yes | marks |
| RTXNTC | RTX SDKs Licence (Feb 2024) | Yes | marks |
| RTXNS | RTX SDKs Licence (Feb 2024) | Yes | marks |
| RTXCR | RTX SDKs Licence (Jan 2025) | Yes | marks |

---

## Q3. Best starting sample, and is a dark neon city realistic on a 4090?

Candidates read: RTXPT (v1.9.0), RTXDI SDK samples (v3.2.0), Streamline_Sample, Donut itself.

**Pick: RTXPT.** Reasons (all CONFIRMED from https://raw.githubusercontent.com/NVIDIA-RTX/RTXPT/main/README.md and .../Docs/Design.md unless marked):
- It is the only sample that already joins every piece we need in one renderer: Donut + NVRHI, D3D12 and Vulkan back-ends, skinned characters posed on the GPU with BLAS refit, emissive-triangle lights taken from the live (skinned) geometry, many-light sampling (NEE-AT, "up to 2 million lights" in 1.9.0), RTXDI 3.0 (ReSTIR DI/GI) as the fallback path, SHaRC radiance cache, NRD fallback, DLSS-RR as the default denoiser+upscaler, Streamline for DLSS SR, RR, DLAA, FG and MFG, and Reflex. Opacity micromaps, SER, TAA, bloom, auto-exposure tone mapping included.
- It is actively maintained: v1.9.0 on 2026-10-23, 1.8.1 on 2026-03-05, 1.7.0 on 2025-10-22 (commit log, https://api.github.com/repos/NVIDIA-RTX/RTXPT/commits). Updated to Streamline 2.14.16, NRD 4.17.3, RTXDI 3.0, Agility SDK 1.619.6. 1.1k stars.
- It has a `SampleGame` folder (GameScene, GameModel, GameProps, GamePropComponent) and `SampleCommon` (BlasPool, BlasCompactor, PTPipelineBaker, GpuProfiler, CaptureScriptManager, SplashScreen). So the "sample" is already structured a little like a small game. https://github.com/NVIDIA-RTX/RTXPT/tree/main/Rtxpt
- It also ships an "Intro Sample" that turns a raster deferred renderer into a ray-traced one in 8 steps (RT AO, RT GI, RT reflections, stochastic direct lighting with shadows for local lights, SHaRC, unified indirect, streaming RIS, ReSTIR DI), with DLSS-RR as the denoiser from step 2. This is a lighter, cheaper route than the full path tracer, and is the likelier fit for a stylised neon town. https://raw.githubusercontent.com/NVIDIA-RTX/RTXPT/main/Docs/intro-sample.md

Why not the others:
- RTXDI repo samples (MinimalSample, FullSample): good to learn ReSTIR DI/GI/PT, but README lists no Streamline, no RR, no HDR; DLSS only as an optional SDK Donut can fetch. https://raw.githubusercontent.com/NVIDIA-RTX/RTXDI/main/README.md . RTXPT already contains RTXDI.
- Streamline_Sample: tiny Donut app (22 commits) for SR/DLAA, FG, Reflex on D3D11/D3D12/Vulkan. No RR or MFG mentioned, no ray tracing. Good as a wiring reference only. https://github.com/NVIDIA-RTX/Streamline_Sample
- Donut feature demo (raster forward/deferred): no ray tracing, but is the cleanest base if we choose a raster-first renderer and add RT effects ourselves.

Is path tracing with ReSTIR + RR realistic at 1440p/4K on a 4090 with hundreds of neon lights?
- **NVIDIA publishes no frame rates** for RTXPT, RTXDI or Streamline samples. CONFIRMED: README, Design.md, RTXDI README, RTXPT developer page (https://developer.nvidia.com/rtx/path-tracing) give none; I searched for third-party RTXPT benchmarks and found none. The only relative figure: 1.9.0 is "roughly 20% faster than 1.8.1" (README).
- The nearest proxy is a shipped path-traced game with the same stack (RTXDI + RR) in a dark neon city: Cyberpunk 2077 "Overdrive" on an RTX 4090 at 4K: 23.9 fps with DLSS off; DLSS SR Auto (Performance at 4K) gives +215% (about 75 fps by my arithmetic); adding Frame Generation +52% more (about 115 fps by my arithmetic). Source CONFIRMED but secondary: https://www.thefpsreview.com/2023/09/21/cyberpunk-2077-2-0-dlss-3-5-performance-tested-across-geforce-rtx-40-series/4 (the 75 and 115 figures are my calculation; the article gives percentages). Cyberpunk is open-world, much bigger than one town block at night, with a much heavier content load. Our scene (one town, two figures, mostly dark, many small emissive lights) is smaller in geometry, so I would expect equal or better, but this is a judgment, not a measurement.
- Honest read: **realistic at 1440p with DLSS Quality/Balanced and RR on a 4090, for one town.** At native 4K it is not (nothing is, even Cyberpunk). At 4K you need DLSS Performance. RR with ReSTIR handles "hundreds of small emissive lights" well by design (NEE-AT and ReSTIR were built for that) but I have no number for our scene. UNCONFIRMED: only a prototype on the 4090 will tell. Also plan for a lower-cost mode (Intro-Sample style: RT shadows/AO/GI from a few lights, cheap denoising) so it also runs on weaker cards.
- A proxy for a 4K figure from NVIDIA marketing: Alan Wake 2 4K full RT on a 4090: 32.8 fps DLSS off, 134.4 fps with DLSS 3.5 (SR+RR+FG), NVIDIA's own figures reported by https://www.tomshardware.com/news/alan-wake-2-4090-130-fps-4k-maxed-out-ray-tracing (secondary source).

Cautions on RTXPT as a base (CONFIRMED unless noted):
- It is "a code sample" and "a pure path tracer that doesn't rely on rasterization" (README), under the RTX SDKs licence (we may modify the sample source). Not an engine: no editor, no gameplay layer to speak of. UNCONFIRMED how heavy it is to strip the research features (reference mode, OptiX denoiser, capture scripts) out of it.
- Needs Agility SDK 1.619.6 (DXR 1.2, SM 6.9) by default; if the GPU lacks it you can disable it with a CMake switch. Driver 595.71+. CMake 4.1+ and VS 2022. First configure needs internet (fetches dependencies). (README)
- RTXPT's final output is **LDR** (see Q5): HDR output is not built in.

---

## Q4. Streamline integration facts (frame generation etc.)

All CONFIRMED from the Streamline docs unless marked. https://github.com/NVIDIA-RTX/Streamline/tree/main/docs

Version: Streamline 2.14.16 (2026-10-16). Windows 10 20H1 (build 19041) or later; NVIDIA driver 512.15+ (README minimum); **Hardware-accelerated GPU Scheduling must be enabled for DLSS-G** (DLSS_G guide).

How it attaches
- Two ways: (1) **automatic interposer**: link `sl.interposer.lib` / load `sl.interposer.dll`, create factory and device through SL's exports (`slD3D12CreateDevice`), then call `slSetD3DDevice`; SL then manages any new swap chain or command list. (2) **manual hooking** (recommended by NVIDIA as "the optimal way"): call SL entry points at the right places yourself. https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuide.md
- Donut's DeviceManager has `#if DONUT_WITH_STREAMLINE` blocks for `InitializePreDevice`, `FindBestAdapterDX`, `SetD3DDevice`, `InitializeDeviceDX`. Streamline_Sample uses native + proxy device/swapchain pairs on D3D11/D3D12, statically links `sl.interposer.lib`, and recreates the swap chain when DLSS-G is toggled. (Donut DeviceManager_DX12.cpp; Streamline_Sample README.)
- Donut exposes a `StreamlineInterface` (include/donut/app/StreamlineInterface.h): DLSS SR modes including DLAA (`eDLAA`), presets up to K, RR (`SetDLSSRROptions`, `TagResourcesDLSSRR` taking inputColor, diffuseAlbedo, specAlbedo, normalsAndOptionalRoughness, roughness, specHitDist or specMotionVectors, outputColor), Frame Generation (`numFramesToGenerate`, `GetDLSSGState`, `TagResourcesDLSSFG`), Reflex (modes, frame limit, PC-latency flash/ping), NIS, DeepDVC, and `SimStart/SimEnd/RenderStart/RenderEnd/PresentStart/PresentEnd` frame hooks. So **all of SR, DLAA, RR, FG/MFG and Reflex are already wrapped in Donut.** https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/include/donut/app/StreamlineInterface.h

**Frame Generation requirements** (https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuideDLSS_G.md)
- **Reflex is mandatory**: "It is required for sl.reflex to be integrated in the host application." The present markers (`eReflexMarkerPresentStart/End`) must carry the same frame index as the common constants. The Reflex guide adds that the Reflex test report must pass with FG on and off, and `slReflexSleep` plus the PCL markers must run each frame even with Reflex off. (https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuideReflex.md)
- **Swapchain ownership**: DLSS-G attaches to the main swap chain only; one swap chain only (no multi-viewport swap chains; all viewports write to one back buffer). If the app does not ask for the frame-latency waitable flag, SL owns that object and the app must not call `GetFrameLatencyWaitableObject` or `SetMaximumFrameLatency`. Turn DLSS-G off before resize / maximise / fullscreen switch; **recreate the swap chain when DLSS-G is turned on or off.**
- **Required tagged resources**: depth and motion vectors (valid at present time, not reused); **HUD-less colour** (scene before UI, same extent as back buffer) "critical for quality"; **UI**: tag UI alpha (preferred) or UI colour+alpha. If you give both HUD-less and UI buffers you can enable UI recomposition (`enableUserInterfaceRecomposition`). Null every tag when inputs are invalid (loading, pause, menus, cutscenes). Camera matrices etc. ("common constants") once per frame.
- How RTXPT does it: after tone mapping it copies the scene to `PreUIColor` when FG is on, then draws debug overlay and UI on top of the swap chain; it tags motion vectors, depth and PreUIColor via `TagResourcesGeneral`. https://raw.githubusercontent.com/NVIDIA-RTX/RTXPT/main/Rtxpt/Sample.cpp (read through a summariser; the `TagResourcesDLSSFG` call itself was not visible in the part read).
- **Hardware**: MFG beyond 2x is **RTX 50 only**. CONFIRMED (NVIDIA): NVIDIA's DLSS page says Multi Frame Generation is "powered by NVIDIA GeForce RTX 50 Series and RTX PRO Blackwell Generation GPUs" (https://developer.nvidia.com/rtx/dlss/get-started). The Streamline guide's cost table lists only 2x for a 4090 and 2x and 4x for 5080/5090; the stated maximum is 6x (5 generated + 1 real); ask the driver with `slDLSSGGetState` -> `numFramesToGenerateMax`. UNCONFIRMED at source but consistent across press search results (not opened): RTX 40 cards are capped at 2x; 6x and Dynamic MFG are RTX 50 only (e.g. https://www.club386.com/nvidia-dlss-4-5-frame-generation-dynamic-6x/). **So our RTX 4090 dev machine can run 2x FG but cannot run or test 3x to 6x; we need an RTX 50 card (or a tester) to verify MFG.**
- **Modes**: `eOff`, `eOn` (fixed `numFramesToGenerate`, 3 = 4x), `eDynamic` (driver picks multiplier to match monitor refresh; needs driver 595.41+; D3D12 only). V-Sync with FG is D3D12 only (`bIsVsyncSupportAvailable`).
- **Vulkan**: supported, but optical flow runs in interop mode by default; binary semaphore handling needed around `vkQueuePresentKHR`/`vkAcquireNextImageKHR`; no VSync-with-FG; no Dynamic MFG. Reflex via `VK_NV_low_latency2` (SL 2.14.1 notes).
- **Motion blur**: halve distance/magnitude when FG is on. Pink overlay when FG is on in an invalid state.
- **HDR with FG**: "DLSS-G currently does NOT support FP16 pixel format and scRGB color space" - use RGB10 + HDR10/BT.2100. See Q5.
- **Ray Reconstruction** (https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuideDLSS_RR.md): needs noisy RT colour, **diffuse albedo, specular albedo, normals (+roughness), depth, motion vectors, specular hit distance or specular motion vectors**; HDR inputs only; **no dynamic resolution scaling**; completely overrides DLSS SR when on (same quality modes incl. DLAA); presets A to C retired. So the renderer must emit those guide buffers: this is a design constraint on any custom renderer, and RTXPT already produces them.
- **DLSS SR/DLAA**: modes Off/MaxPerf/Balanced/MaxQual/UltraPerf/DLAA; presets K/L/M in the examples; supply an exposure texture if available; `colorBuffersHDR` flag. (ProgrammingGuideDLSS.md)
- **App ID**: see Q2. `applicationId` required for NGX-based DLSS features per the Reflex and DLSS guides; no process described.
- UNCONFIRMED: whether RTXPT's `Sample.cpp` places `SimStart/RenderStart/PresentStart` markers where NVIDIA's Reflex test report passes; read only part of the file.

---

## Q5. HDR10 / scRGB output and VRR

What a D3D12 swap chain needs (CONFIRMED, Microsoft Learn: https://learn.microsoft.com/en-us/windows/win32/direct3darticles/high-dynamic-range):
- Flip model (`DXGI_SWAP_EFFECT_FLIP_DISCARD` or FLIP_SEQUENTIAL).
- **Option 1: scRGB**: `DXGI_FORMAT_R16G16B16A16_FLOAT`, colour space `RGB_FULL_G10_NONE_P709` (the default for float formats); 64 bits per pixel; 1.0 = 80 nits; works on all advanced-colour displays.
- **Option 2: HDR10**: `DXGI_FORMAT_R10G10B10A2_UNORM` + `IDXGISwapChain3::SetColorSpace1(DXGI_COLOR_SPACE_RGB_FULL_G2084_NONE_P2020)`; 32 bits per pixel; D3D12/D3D11 only; recommended for fullscreen games.
- Detect the HDR display with `IDXGIOutput6::GetDesc1()` (ColorSpace == G2084_P2020 means HDR on; also gives min/max/full-frame luminance for tone mapping). Re-check with `IDXGIFactory1::IsCurrent()` each frame, and on WM_SIZE / display change.
- Read the user's SDR white level (`DISPLAYCONFIG_SDR_WHITE_LEVEL` via `QueryDisplayConfig`) and scale any SDR UI to it (typically about 200 nits), or UI looks dim.
- Tone mapping to the display's max luminance is the app's job. (Cinema-grade neon: PQ peak is where bloom and lights will show.)

**Constraint that matters: Frame Generation is HDR10-only.** CONFIRMED (ProgrammingGuideDLSS_G.md): "DLSS-G currently does NOT support FP16 pixel format and scRGB color space"; use UINT10/RGB10 with HDR10/BT.2100. So pick HDR10 (R10G10B10A2 + PQ), not scRGB, for the final swap chain. DLSS SR/RR take HDR (linear) scene-referred input before tone mapping; that part is separate.

Does Donut/NVRHI/RTXPT support HDR output already? **No.**
- CONFIRMED: Donut's `DeviceManager_DX12.cpp` has no `SetColorSpace1`, no `DXGI_COLOR_SPACE`, no `IDXGISwapChain3`; format comes from `m_DeviceParams.swapChainFormat` (SRGBA8 mapped to plain RGBA8). https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/src/app/dx12/DeviceManager_DX12.cpp
- CONFIRMED: RTXPT's final path is LDR: "LdrColor is blitted to the framebuffer via BlitTexture"; no HDR10/scRGB/ST2084 code in Sample.cpp (partial read). Design.md: tone mapping produces "the final LDR image".
- Work we must add (UNCONFIRMED estimate, small): swap chain format R10G10B10A2 + `SetColorSpace1`, display-capability query, an HDR tone-map/PQ-encode pass with a peak-nits setting and UI at SDR-white, `SetHDRMetaData`, and a fallback to the existing SDR path.

**VRR / G-Sync**
- CONFIRMED: Donut's D3D12 manager already does it the standard way: checks `DXGI_FEATURE_PRESENT_ALLOW_TEARING`, sets `DXGI_SWAP_CHAIN_FLAG_ALLOW_TEARING`, and presents with `DXGI_PRESENT_ALLOW_TEARING` when vsync is off. It does **not** use a frame-latency waitable object (per-buffer fence events instead). Windows is always "windowed" in DXGI terms (borderless/flip model; Donut says fullscreen is handled by GLFW). No explicit VRR logic beyond that. https://raw.githubusercontent.com/NVIDIA-RTX/Donut/main/src/app/dx12/DeviceManager_DX12.cpp
- G-Sync/VRR in practice = flip-model swap chain + tearing flag + a frame cap just under the refresh rate (Reflex's `frameLimitUs` does that cap). With FG on, the frame-latency waitable object belongs to Streamline unless we ask for it (see Q4). The DLSS-G guide "does not address VRR" explicitly. UNCONFIRMED: VRR plus FG interaction details; NVIDIA's own note is only that driver "Force ON/OFF" can override and that with VSync + FG there are limits (4x safe at 60 Hz).

**RTX HDR (driver feature)**
- CONFIRMED (NVIDIA App FAQ, https://nvidia.custhelp.com/app/answers/detail/a_id/5521/related/1): an AI game filter in the NVIDIA app (Alt+Z), "accelerated by Tensor Cores", for SDR games on DX9-12 and Vulkan; needs RTX 20+, Windows 11 22H2+, HDR on, driver 565.90+; and the page says "In-Game HDR should be disabled" and Windows AutoHDR should be disabled when it is used; game should be fullscreen/IFLIP.
- So: **it is a fallback for games with no HDR; it is redundant (and the FAQ tells users to turn native HDR off for it) when the game has native HDR.** It guesses highlights from an SDR image; native HDR knows true light values from neon sources, so native wins. Cost of skipping native HDR: our neon would depend on a user-enabled driver filter that can mis-handle UI and bloom. UNCONFIRMED: whether RTX HDR works with Streamline FG; the FAQ does not mention frame generation.

---

## Q6. D3D12 vs Vulkan

Both backends exist in NVRHI, Donut, RTXPT, RTXDI, RTXMG and Streamline. NVIDIA treats **D3D12 as the default/first-class path** (RTXDI: "Samples run on D3D12 by default on Windows, or Vulkan with --device.vk"; RTXMG: "D3D12 by default, with Vulkan selected via -vk"). RTXPT lists "DirectX 12 and Vulkan back-ends". Vulkan is kept in step, not an afterthought (RTXPT README requires `VK_EXT_mutable_descriptor_type`; Streamline 2.14.1 added `VK_NV_low_latency2`).

D3D12-only or D3D12-better (CONFIRMED unless noted):
- Streamline: **Dynamic MFG and V-Sync with FG are D3D12 only**; Vulkan optical flow in interop mode by default. (DLSS_G guide.)
- RTXPT: async-compute overlap of the pre-DLSS-RR work uses D3D12 enhanced barriers; "on D3D12 with enhanced barriers, the pre-DLSS-RR work runs by default on the async compute queue". (Design.md.)
- HDR10 swap chain with RGB10: Microsoft says D3D12/D3D11 only for that option. (Microsoft doc.) Vulkan HDR exists via swapchain colour-space extensions, but I did not research the driver and FG interplay; UNCONFIRMED.
- NVRHI offers D3D11 as well (not relevant to us).

Vulkan-only or Vulkan-first (CONFIRMED from READMEs read):
- **RTXNTC**: Vulkan path and the non-cooperative-vector D3D12 path are "OK to use for shipping"; the DX12 cooperative-vector (LinAlg, SM 6.10) path needs a *preview* Agility SDK + Windows Developer Mode and the README says it is "for testing purposes only" (do not ship). https://raw.githubusercontent.com/NVIDIA-RTX/RTXNTC/main/README.md . NTC is v0.10.1 BETA.
- **RTXNS** (neural shaders): D3D12 needs the **preview** Agility SDK 1.721.3-preview and driver R615+; Vulkan uses `VK_NV_cooperative_vector` (RTX 20+, R570+). So today cooperative-vector neural shading is shippable through Vulkan; the D3D12 route is preview. https://raw.githubusercontent.com/NVIDIA-RTX/RTXNS/main/README.md
- **RTXMG** (Mega Geometry): D3D12 uses DXR clusters (preview Agility SDK 1.722, Developer Mode) or **NVAPI** (works with retail Agility SDK); Vulkan uses `VK_NV_cluster_acceleration_structure`. Driver 621.01+. Benchmarks given only for an RTX 5090; doc does not mention skinned meshes. https://raw.githubusercontent.com/NVIDIA-RTX/RTXMG/main/README.md . Donut/NVRHI commits in Oct 2026 added "DXR cluster operations" support, preview-gated.
- **RTXCR**: README lists Vulkan SDK 1.4.313.2 and driver 580.88+, does not name D3D12; hair uses Linear Swept Spheres; hardware LSS needs **Blackwell**, other RTX cards use a DOTS fallback (so a 4090 works, slower). Hair + skin only: our "black figures" likely do not use it. https://raw.githubusercontent.com/NVIDIA-RTX/RTXCR/main/README.md
- Reflex on Vulkan: `VK_NV_low_latency2` (Streamline 2.14.1).

So: **the neural/RTX-Kit extras that need cooperative vectors (RTXNS, NTC inference-on-sample) are shippable on Vulkan now, and preview-gated on D3D12.** Everything else we need for the core (DLSS SR/RR/DLAA, FG at 2x, Reflex, hardware RT, HDR10, VRR) is first-class on D3D12.
Recommendation: D3D12 as the main backend (default of all NVIDIA samples, full Streamline feature set, HDR10 documented). Keep the NVRHI abstraction so Vulkan stays buildable, because that is where several neural features can ship first. This is a judgment from the docs read, not a tested claim.

---

## Q3-ADDENDUM. Target changed: stylised "Sifu-level" look, with ray tracing WANTED (hybrid renderer)

New facts from the user (via coordinator): visual bar is Sifu (stylised, painterly), not photoreal. Ray-traced reflections ("absurdly good") and ray-traced lighting for many neon lights are wanted; baked lighting is the floor, not the target; full path tracing is a possible later mode. DLSS SR/DLAA, FG + Reflex, HDR10 and VRR remain must-haves.
Context: Sifu is an Unreal Engine 4 game (search-result snippets, page not opened: https://wikipedia.com/wiki/Sifu_(video_game)); I found no Sloclap technical write-up of its lighting, so how Sifu is lit is UNCONFIRMED.

### (1) Which NVIDIA sample is closest to "raster G-buffer + RT reflections + RT lighting for many lights + denoiser"?

Ranked, all CONFIRMED by reading the repo docs:
1. **RTXPT "Intro Sample"** (inside the RTXPT repo, `Rtxpt/IntroSample/`, `Docs/intro-sample.md` and `Docs/intro/step-0..8.md`). This is the hybrid. A conventional deferred baseline (step 0: image-based lighting, GTAO, Hi-Z screen-space reflections, ray-traced directional-light shadows) is turned into a ray-traced renderer one term at a time: RT ambient occlusion (step 1), RT diffuse GI (2), RT reflections with GGX visible-normal sampling (3), stochastic direct lighting with shadow rays for local lights (4), SHaRC radiance cache for multi-bounce (5), a unified indirect path tracer (6), streaming RIS (7), and **ReSTIR DI via the RTXDI SDK, with explicit emissive-triangle sampling (8)**. Denoising is DLSS Ray Reconstruction from step 2; without RR it falls back to DLSS or TAA and is "correspondingly noisier". Source files: AORenderer, RTGIRenderer, ReflectionRenderer, SHaRCRenderer, IndirectPathTracer, DepthHierarchyRenderer (the Hi-Z SSR). Built on Donut + NVRHI + Streamline, D3D12 and Vulkan. https://raw.githubusercontent.com/NVIDIA-RTX/RTXPT/main/Docs/intro-sample.md
   - Caveat, in its own words: "Performance is not the objective" - passes are kept separate for teaching, not fused for speed. We would be the ones optimising.
   - Light types: directional, local analytic lights, emissive triangles. The doc gives no light counts.
2. **RTXDI FullSample** (RTXDI repo v3.2.0, Donut-based): raster/G-buffer front end + ReSTIR DI, GI and PT, denoised by NRD, with **DLSS-RR added to the Full Sample in 3.1.0** (ChangeLog). It uses Donut's own DLSS wrapper, **not Streamline** (README and ChangeLog mention none), so no FG/Reflex wiring there. RTXDI's mesh-light preparation "assumes static (non-deformable) meshes and static materials" (Doc/Integration.md) - fine for neon signs, which are static; RTXPT extracts emissive triangles from skinned meshes as well. https://raw.githubusercontent.com/NVIDIA-RTX/RTXDI/main/README.md , .../Doc/Integration.md , .../ChangeLog.md
3. **Donut-Samples, "Ray Traced Reflections"** ("Rasterizes the G-buffer and adds basic ray-traced reflections ... Supports DX12 only") and **"Ray Traced Shadows"** (G-buffer + RT directional shadows, DX12 + Vulkan), plus "Bindless Ray Tracing ... with skeletal animation", and a "Work Graphs" tiled-deferred sample. Tiny teaching samples; good as a reading list, not a base. https://raw.githubusercontent.com/NVIDIA-RTX/Donut-Samples/main/README.md (last commit 2026-06-11)
4. NRD-Sample (path tracer on NRI, not NVRHI): not hybrid, not Donut; useful only for its denoising practice and its fps figure below.

**Answer: RTXPT's Intro Sample is the closest sample to the hybrid target; RTXDI FullSample is the second.** Both already use the exact libraries we want (RTXDI, NRD, SHaRC, DLSS-RR).

### (2) What frame rate does NVIDIA report on high-end cards?
- **For the hybrid samples: none.** CONFIRMED absent in: RTXPT README, Design.md, intro-sample.md ("Performance is not the objective"), RTXDI README / Integration.md / ChangeLog.md, Donut-Samples README. I also searched the web for RTXPT / Intro Sample benchmarks on a 4090 and found none.
- **The only NVIDIA sample README with a frame rate**: NRD-Sample: "RTX 4080 @ 1440p (native) shows ~150 FPS at day time and ~110 FPS at night time in Bistro scene" ("night time" is when importance sampling for emissive pixels comes into play). It is a path-traced sample (trace-ray-inline) built on NRI, no DLSS in that number, no analytic lights, "not ReSTIR". It is the nearest published number to "dark scene, many emissive sources, denoised, 1440p, high-end card". CONFIRMED: https://raw.githubusercontent.com/NVIDIA-RTX/NRD-Sample/main/README.md . A 4090 is faster than a 4080, so this is a floor for similar work; it is not our renderer.
- Third-party proxy (from Q3): Cyberpunk 2077 Overdrive (RTXDI + RR), RTX 4090, 4K: 23.9 fps no DLSS; about 75 fps with DLSS Performance; about 115 with FG on top (percentages from the article; my arithmetic). https://www.thefpsreview.com/2023/09/21/cyberpunk-2077-2-0-dlss-3-5-performance-tested-across-geforce-rtx-40-series/4
- Judgment (UNCONFIRMED until prototyped): a hybrid with RT reflections + ReSTIR DI for a few hundred small lights in one town is a lighter workload than full path tracing, and should be comfortable at 1440p with DLSS Quality/DLAA on a 4090, and workable at 4K with DLSS Performance. We have no NVIDIA number to point to; measure early.

### (3) Does a baked-lighting fallback fit beside the RT path?
- Structurally yes, and RTXPT shows how: its Intro Sample step 0 is a raster deferred baseline (IBL + GTAO + Hi-Z SSR) and each RT step *replaces* one term of it. Same G-buffer, toggled lighting terms. So "baked + SSR + probes" as the floor and "RT reflections + RT/ReSTIR lighting" as the target can share one front end. (CONFIRMED: step list above.)
- But **Donut gives us none of the baked part.** CONFIRMED from `include/donut/shaders/material_cb.h`: no lightmap slot, no second UV-set selector, no toon/stylised parameter; material slots are base/metal-rough/emissive/normal/occlusion/transmission/opacity, plus SSS and hair fields. `LightProbeProcessingPass` only renders cubemaps at runtime (diffuse map, prefiltered specular, BRDF LUT); it has no baked-probe file load/save. So a Blender-baked lightmap or probe workflow needs: an export format, a UV1 channel through the glTF importer and vertex layout (UNCONFIRMED whether Donut's vertex format already carries a second UV), a shader term, and our own material for stylised shading.
- Step 0 of the Intro Sample still traces directional shadows with RayQuery, and RTXPT requires a DXR-capable GPU (DXR 1.1, SM 6.6, Resource Binding Tier 3). So the sample's "no-RT" step is not a non-DXR fallback as it stands. For a non-RTX card we would have to cut the RT shadow too. This matters little if the product is NVIDIA-RTX-only (DLSS, FG, Reflex are RTX-only anyway).

### (a) Simplest renderer for a Sifu-level neon night town; does Donut's raster path cover it?
Simplest honest answer: **a deferred (or forward+) raster renderer with Blender-baked static lighting, emissive neon materials + bloom, and a few dozen dynamic lights near the fight, then optional RT reflections/shadows.** Donut's raster path covers about half of it.

Covered by Donut (CONFIRMED, README and include/donut/render listing): G-buffer fill, forward shading, deferred shading, cascaded shadow maps, planar shadow maps, depth pass, SSAO, bloom, TAA (needs jitter and motion vectors, which DLSS also needs), adaptive tone mapping, procedural sky, environment map pass, light probes, mip generation, GPU skinning for glTF characters. https://github.com/NVIDIA-RTX/Donut/tree/main/include/donut/render

Not covered:
- **Many lights.** CONFIRMED: `FORWARD_MAX_LIGHTS` = 16 and `DEFERRED_MAX_LIGHTS` = 16 (also 16 shadows and 16 light probes per pass), a plain loop over the light array, no tiled or clustered culling (include/donut/shaders/forward_cb.h, deferred_lighting_cb.h). A neon town with hundreds of lights needs a new tiled/clustered light pass (raster route) or RTXDI (RT route). Shadow maps for hundreds of small lights are not practical; shadow rays through RTXDI are the clean answer, which is a good reason for the hybrid.
- **Baked lighting and stylised shading**: see (3).
- **Screen-space reflections**: no SSR pass in the Donut render-folder listing I read (the listing was partial, "View all files" cut it off, so UNCONFIRMED); RTXPT's Intro Sample has its own Hi-Z SSR (DepthHierarchyRenderer).
- **HDR10 output** (Q5) and **animation blending** (Q1).
- The Donut "Feature Demo" (in Donut-Samples) shows "most of the raster-based features"; its README does not mention DLSS or Streamline. https://raw.githubusercontent.com/NVIDIA-RTX/Donut-Samples/main/README.md

### (b) Do DLSS SR, DLAA, Frame Generation and Reflex work through Streamline on a pure rasteriser?
**Yes. CONFIRMED by absence of any RT dependency in the guides, and by Streamline_Sample.** The Streamline guides for SR, DLSS-G and Reflex never mention ray tracing. Inputs:
- **DLSS SR / DLAA**: depth, motion vectors, input colour at render resolution, output colour at display resolution; exposure texture optional (auto-exposure otherwise, but NVIDIA "strongly advises" providing one); per-frame camera constants; jitter offsets in pixel space; matrices without jitter; `mvecScale` set to match the motion-vector units. DLAA is a quality mode (`eDLAA`) of the same feature. https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuideDLSS.md
- **Frame Generation**: required buffers are backbuffer, depth, motion vectors; HUD-less colour and UI colour/alpha are "critical" for quality; per-frame common constants once per frame; Reflex integrated; tags valid until present. https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuideDLSS_G.md
- **Reflex**: `slReflexSleep` and PC-latency markers each frame; works on any renderer. https://raw.githubusercontent.com/NVIDIA-RTX/Streamline/main/docs/ProgrammingGuideReflex.md
- Streamline_Sample is a plain Donut raster app with DLSS SR modes incl. DLAA, FG and Reflex on D3D11/D3D12/Vulkan, no ray tracing. https://github.com/NVIDIA-RTX/Streamline_Sample
- **Ray Reconstruction is different**: it needs RT-style guides (diffuse albedo, specular albedo, normals + roughness, specular hit distance or specular motion vectors) and HDR noisy colour; the guide "does not explicitly address raster-only use" and is built around ray-traced signals. UNCONFIRMED whether RR gives a gain on a raster-only image. If we go hybrid, RR is in play; if raster-only, use SR/DLAA.
- **Stylisation vs RR (my reasoning, UNCONFIRMED, test early):** RR replaces the denoiser and expects physically lit noisy colour plus PBR guide buffers. If the painterly/toon look is applied inside the lighting (quantised ramps etc.), RR may fight it; if the stylisation is done after the denoise/upscale (grade, outlines, paint filter), it should be fine. NRD (denoise diffuse and specular signals separately, then stylise, then DLSS SR/DLAA) keeps that control. RTXPT supports both RR and NRD (README, Design.md).

### (c) Does this change the pick?
**It sharpens it; it does not change the base.** Base = Donut + NVRHI + Streamline (all MIT, all NVIDIA-maintained), D3D12 first. Starting point = **the RTXPT repository, using the Intro Sample as the renderer skeleton** (instead of the full RTXPT path tracer, which becomes the later "full path-tracing mode"). Reasons: it is the only sample that is both hybrid and already wired to RTXDI, NRD, SHaRC, DLSS-RR and Streamline. What the stylised target adds to the to-do list: a baked-lighting path (new), a many-light raster fallback (new), stylised materials (new), HDR10 (new), and the animation layer (new). All five are our code in either case.

---

## Q7. Honest comparison, and the pick

Versions and dates (CONFIRMED): Bevy 0.20.0 released 2026-10-08, 0.20.1 on 2026-10-28; 0.19.0 on 2026-06-19 (https://bevy.org/news/bevy-0-20/ , https://bevy.org/news/bevy-0-19/ , https://api.github.com/repos/bevyengine/bevy/releases). That is a breaking release about every 3 to 4 months.

### Bevy (fallback candidate)
- Licence: MIT/Apache-2.0 (crate badge, https://raw.githubusercontent.com/bevyengine/bevy/main/crates/bevy_solari/README.md ); `dlss_wgpu` crate Apache-2.0 + MIT with the DLSS SDK under NVIDIA's licence.
- **Solari** (0.20): CONFIRMED "faster, more accurate", runs on macOS via Metal, retained scene (big CPU saving), **ReSTIR is now optional and off by default** ("with ReSTIR off, expect reduced shadow quality and missing shadows in motion in scenes with many lights"). **Supported lights: `DirectionalLight`, emissive meshes, atmosphere and environment-map lighting. Point, spot and rect lights are not yet supported.** Denoising improves with DLSS-RR 4.5 via `dlss_wgpu`. https://bevy.org/news/bevy-0-20/ . Skinned/animated mesh support in Solari: UNCONFIRMED; an early Solari PR (#19058) listed skinned and deformed meshes as unsupported; the 0.20 notes do not say. Our whole game is two animated characters, so this must be tested before any commitment.
- **DLSS**: CONFIRMED `dlss_wgpu` v6.0.1 (DLSS SDK v310.9.1, wgpu v30): **Vulkan only**, calls the DLSS SDK directly, **no Streamline, no Reflex, no Frame Generation**; RR supported; DLAA not mentioned. https://github.com/bevyengine/dlss_wgpu
- **Frame Generation / Reflex**: absent. And **structurally hard to add**: Streamline's DLSS-G wants to own/hook the swap chain and requires Reflex markers and tagged buffers; wgpu owns Bevy's swap chain. Adding it likely means forking wgpu's surface code. (My reasoning from the DLSS-G guide; UNCONFIRMED that nobody has done it.)
- **HDR output**: wgpu exposes a surface colour space (`Bt2100Pq` for HDR10, linear extended-range scRGB, native only; default `Auto` never picks HDR) and passes the shader output through untouched (search-result snippets of https://wgpu.rs/doc/wgpu/documentation/color/hdr_surfaces/index.html , page not opened). Whether Bevy 0.20 wires this into its cameras/tone-mapping: UNCONFIRMED (no release note found). Bevy's own FG+HDR10 combination would also need the DLSS-G constraint (RGB10 only, no scRGB).
- Verdict: fails the hard requirement as it stands (no FG/Reflex, DLSS on Vulkan only, no point/spot lights in Solari), costs us a rewrite of our Rust game code in a pre-1.0 engine every 3 to 4 months, and gains only an ECS/scene layer we may not need. It remains the better fallback only if "NVIDIA native features" is relaxed.

### Other serious bases (all read via GitHub pages; features not listed on a page are UNCONFIRMED, not absent)
- **Falcor** (NVIDIA research framework; D3D12 + Vulkan; DXR; path tracer, ReSTIR PT; DLSS, RTXDI, NRD integration listed; no releases, 1,257 commits; "aims to improve productivity of research and prototype projects"; licence file not named on the page, RTX SDKs under separate terms; Streamline and skinned animation not mentioned). Research-grade; Donut/RTXPT are the newer NVIDIA path. https://github.com/NVIDIAGameWorks/Falcor
- **The Forge** (Apache-2.0 on PC; D3D12/DXR, Vulkan, console licence; visibility buffer; Ozz-based skinned animation; ray queries; active in 2025 with release 1.63 on 2025-03-20, development continued on Codeberg). No DLSS, Reflex, Streamline or HDR in the text I read. Strong engine layer, weak NVIDIA-feature story. https://github.com/ConfettiFX/The-Forge
- **Wicked Engine** (MIT; DX12 default, Vulkan; has an editor; 7.4k stars). Ray tracing only by repo topic; no DLSS, Reflex, FG or HDR10 seen on the page (a `features.txt` I did not open might list them). UNCONFIRMED. https://github.com/turanszkij/WickedEngine
- **O3DE / Atom** (search-result snippets only, pages not opened): 16-bit HDR framebuffer and a display mapper for HDR screens up to about 1000 nits; ray-traced light-probe volumes; latest release found 25.10 (Oct 2025); **no DLSS found**; heavyweight engine. https://docs.o3de.org/docs/atom-guide/features/
- **NVIDIA's Godot fork** (`NVIDIA-RTX/godot`, MIT, branch `nvidia-pt-dlss`, 673 stars): shows NVIDIA itself experimenting with path tracing + DLSS in a Godot fork; README is upstream's, nothing documented. UNCONFIRMED, not a base. https://github.com/NVIDIA-RTX/godot
- **NRI** (NVIDIA Rendering Interface; MIT; D3D12/Vulkan; NRD-Sample's RHI; its upscaler wrappers are "not StreamLine"): a possible alternative to NVRHI, but the Streamline + RTXPT + RTXMG code is all on NVRHI/Donut. https://github.com/NVIDIA-RTX/NRI
- **Unreal Engine 5** (outside the "small custom engine" premise): NVIDIA ships the official DLSS plugin for UE 5.5 to 5.8 (https://developer.nvidia.com/rtx/dlss/get-started); royalty terms not read (licence page returned 403). Mentioned only so the trade-off is on record.
- **Thin layer straight on NVRHI** (without Donut): possible and clean, since Donut's value is the glTF scene graph, GPU skinning, Streamline wrapper and render passes - exactly what we would be rewriting. UNCONFIRMED effort, but my estimate is that it is more work than forking Donut.

### New items that could change the NVIDIA-feature picture (UNCONFIRMED, community sources only)
- **DLSS 5 "Neural Rendering"** exists as an NGX feature (community projects say RTX 50 only, shipped via driver and NGX, "beta NGX SDK" per an NVIDIA sample's comment; not in the public Streamline 2.14.x). Official docs not found, so I cannot say if/when it reaches Streamline or whether its photoreal bias fits a stylised look. Re-check before the engine plan is final. Search: https://forums.developer.nvidia.com/t/authorized-dlss-5-neural-rendering-sdk-for-a-personal-blender-iray-windows-integration/385118

### THE PICK
**Donut + NVRHI + Streamline (+ RTXDI, NRD, SHaRC), D3D12 first, starting from the RTXPT repository with its Intro Sample as the renderer skeleton and the Streamline wiring copied from Donut's StreamlineInterface / RTXPT.** Build the game layer (input, animation blending, camera, audio use, UI) ourselves on top; use Blender as the scene tool via glTF.

Why (each CONFIRMED above): it is the only base where SR, DLAA, RR, FG/MFG and Reflex are already wrapped (Donut StreamlineInterface), where hybrid RT lighting for many lights is already shown (Intro Sample step 8 = ReSTIR DI with emissive triangles), where skinned characters are handled in a ray-traced scene (RTXPT Design.md: GPU skinning + BLAS refit + emissive triangles from skinned meshes), and all of it is MIT or the RTX SDKs licence that allows Steam shipping with a notify-and-credit rule. RTXMG vendors Donut (its README lists donut under /extern); whether NTC and NS use Donut/NVRHI I could not confirm (their READMEs, as read, do not say).

Biggest risk in the pick: **it is sample-grade code, not an engine.** Donut says "not a game engine"; neither Donut nor NVRHI nor RTXPT has a release or API stability promise (commits land weekly, dependencies are pinned by submodule); the Intro Sample says performance is not its goal; and on top of that we must write five things ourselves (HDR10, baked/many-light raster fallback, stylised materials, animation blending, game layer). AI agents will be maintaining a large unfamiliar C++/HLSL/CMake base we did not design. Mitigation: pin one commit, vendor it, and update only on purpose.

Other risks and unknowns:
1. Stylised look vs DLSS Ray Reconstruction (PBR guide buffers); untested.
2. MFG 3x to 6x cannot be tested on the 4090 (RTX 50 only); preview-gated D3D12 features (cooperative vectors, DXR clusters) are not shippable today, so RTX Kit neural features ship first via Vulkan.
3. No NVIDIA frame-rate data for the hybrid samples; first prototype must measure a night scene with several hundred emissive sources before we commit.
