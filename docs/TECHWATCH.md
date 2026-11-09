# Tech watch

HQ's daily look at what shipped that could make Counterstance better, or its making faster. The user, 2026-10-31: "preferably we
should put all bleeding edge tech coming out on an hourly basis around the globe to create the best possible AI accelerated game dev
system and hence the best possible game we can create" (FB-1186). Each find gets a call: **adopt now**, **spike**, **watch** or
**ignore**, with one line on why for this game (everything is code, synthesized sounds, the dark look, co-op first, desktop first).
An adopt or a spike goes to the lane that owns the area, as a card it can do. Newest first; keep each entry short.

## 2026-11-09

Lean (the week at 68% against a pace of 64%; every lane on this account rests). Nothing new that changes the plan.

| Find | Call | Why, for this game |
|---|---|---|
| three.js: still r187, no r188 found | watch | Unchanged: the upgrade pass from r170 comes before the mobile pass |
| WebGPU: Chrome's "What's New in WebGPU" runs to 155-156; no item found that a WebGL 2 desktop game needs | watch | WebGPURenderer waits for the same upgrade pass |
| Motion models: no new open release past MotionBricks and HY-Motion 1.0 | watch | Nothing to add to the motion spike's recipe |

Sources: [three.js releases](https://www.github.com/mrdoob/three.js/releases) · [three.js r186](https://radiancefields.com/three.js-ships-its-native-gaussian-splat-renderer-and-splat-raycasting-in-r186) · [What's New in WebGPU](https://developer.chrome.com/docs/web-platform/webgpu/news) · [MotionBricks](https://www.i-scoop.eu/nvidia-motionbricks/)

## 2026-11-08

Lean (the week at 61% against a pace of 51%; every lane rests).

| Find | Call | Why, for this game |
|---|---|---|
| Web Audio's `AudioContext.playbackStats` (Chromium Intent to Ship, 2026-01): average/min/max output latency, underrun count and duration | spike, the music lane's next route measurement | "Sound by measurement" today is LUFS and peaks; underruns are the clicks a freeze makes in the audio. Logged beside QA's over-100 ms frame log, it would say whether the freezes we fixed also dropped sound. Feature-detect it; nothing changes if it's absent |
| Web Audio's configurable render quantum (Chromium experiment, extended 2026-04) | watch | Lower latency for the parry's ring, but still an experiment with a fingerprinting debate |
| three.js: still r187; WebGPU/TSL: no new release found | watch | Unchanged: the r170 upgrade pass comes before the mobile pass |

Sources: [playbackStats, Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/p-IHBp8Nw2Q) · [render quantum, Intent to Extend](https://groups.google.com/a/chromium.org/g/blink-dev/c/MlLqosTB0cQ) · [three.js releases](https://www.github.com/mrdoob/three.js/releases)

## 2026-11-07

Lean (the week at 54% against a pace of 37%: no spikes routed). The user brought one find ("see if it's intresting for us").

| Find | Call | Why, for this game |
|---|---|---|
| Vork (Voyager, research preview, 2026-11-06): a headless 3D/VFX renderer built for agents; scenes as JSON from a Python/TS SDK, Slang shader hooks, a CLI that renders PNG/MP4 on Vulkan/Metal; claims 2x fewer tokens and up to 24x faster than Blender EEVEE (its README: "timings, not equal-quality speedups") | ignore for the game; watch the idea | Offline and native only (no WebGL/WebGPU, no three.js path), while the game is realtime three.js in the browser and the trailer is raw gameplay. Our loop already is "write the scene as code, render, look, revise" (headless three.js: fx-booth, pose-sheet). The idea worth keeping: a whole engine's core API in about 2,500 tokens, the same aim as the reset's short docs |
| three.js: still r187; no r188 found | watch | Unchanged: the r170 upgrade pass comes before the mobile pass |
| WebGPU and motion models: nothing new found (the latest Chrome notes seen are 146's; HY-Motion 1.0 is still the newest open text-to-motion) | ignore | No new release to weigh. Today's first-hour finding is WebGL's own: New Game compiles 78 programs in one draw (2 s); the fix is a burn during the title's hold (seamless), not new tech |

Sources: [the post](https://x.com/ravisparikh/status/2118744950825275680) · [Vork](https://voyager.so/vork) · [GitHub](https://github.com/voyager-so/vork) · [three.js releases](https://www.github.com/mrdoob/three.js/releases) · [What's new in WebGPU](https://developer.chrome.com/blog/new-in-webgpu-113)

## 2026-11-06

Lean (the week at 39% against a pace of 24%: no spikes routed). Nothing that changes the plan.

| Find | Call | Why, for this game |
|---|---|---|
| three.js still r187 (2026-10-30); no r188 | watch | Unchanged: the r170 upgrade pass comes before the mobile pass |
| Claude Code 2.1.316-318 (2026-10-31 to 11-04): `CLAUDE_CODE_SUBAGENT_EFFORT`; an `effort` option for a mod's fork; a check before a tool call sends the account email | ignore | Rule 13 already sets the subagent effort in `.claude/settings.json` (xhigh); the email check matches the standing rule |
| WebGPU, Web Audio, open motion models: nothing new since HY-Motion 1 and Kimodo 1.1 | ignore | No new release to weigh |

Sources: [three.js releases](https://www.github.com/mrdoob/three.js/releases) · [Claude Code releases](https://github.com/anthropics/claude-code/releases) · [WebGPU in major browsers](https://web.dev/blog/webgpu-supported-major-browsers) · [Kimodo](https://rits.shanghai.nyu.edu/ai/nvidia-releases-kimodo-controllable-text-to-motion-for-characters-and-humanoid-robots/)

## 2026-11-03

Lean (this account at 83% of its week). Nothing new: three.js's latest is still r187 (GitHub, 2026-10-30); the search index has no
November Claude Code changelog yet (the latest it shows is early October). Yesterday's tooling research covers the rest
(docs/RESEARCH.md, "Tooling for the PC and the way we work"); both of its spikes landed on Claude Work's budget: the vision
pre-screen (b44af0a8) and the sound rating (d706664a).

Sources: [three.js releases](https://www.github.com/mrdoob/three.js/releases)

## 2026-11-02

First watch from the PC: GitHub's release API answers from here (the Mac's timed out). Nothing that changes the plan.

| Find | Call | Why, for this game |
|---|---|---|
| three.js r187 (GitHub, 2026-10-30); no r188 | watch | Unchanged: the upgrade pass from r170 comes before the mobile pass |
| NVIDIA Kimodo (2026-03, v1.1 2026-04): text-to-motion with sparse constraints, SMPL-X skeletons, Apache code, NVIDIA-licensed weights | watch | MotionBricks already gave the townsfolk their clips (closed); Kimodo's keyframe constraints could matter only for the cast's set pieces, after the reset |
| WebGPU: no news this month that the game needs | ignore | The game is WebGL 2 on r170; WebGPURenderer waits for the same upgrade pass |

Sources: [three.js releases](https://www.github.com/mrdoob/three.js/releases) · [Kimodo](https://rits.shanghai.nyu.edu/ai/nvidia-releases-kimodo-controllable-text-to-motion-for-characters-and-humanoid-robots/) · [HY-Motion 1.0](https://rits.shanghai.nyu.edu/ai/tencent-open-sources-hy-motion-1-0-a-billion-parameter-text-to-motion-ai-model/)

## 2026-11-01

Nothing new that changes the plan. The release pages (GitHub's API for three.js and Claude Code) timed out from this Mac this morning; searches found no three.js r188 and no new open motion model past HY-Motion 1.0.

| Find | Call | Why, for this game |
|---|---|---|
| MotionBricks spike running (FB-1188, the motionbricks lane: the townsfolk's walk, turn and vault exported) | spike, running | Verdict and recipe to HQ; HY-Motion stays the fallback inside the same spike |
| three.js r186/r187; no r188 found | watch | Unchanged: the upgrade pass from r170 comes before the mobile pass |

Sources: [HY-Motion 1.0](https://arxiv.org/html/2512.23464) · [three.js r186](https://cgworld.jp/flashnews/01-202610-Threejs-r186.html) · [three.js releases](https://www.github.com/mrdoob/three.js/releases)

## 2026-10-31

Nothing shipped in the last two days that changes the plan. The search index lags by days, so the next watch reads the release pages
directly: three.js's releases on GitHub and the Claude Code changelog.

| Find | Call | Why, for this game |
|---|---|---|
| three.js r187 (FB-1179); no r188 notes found | watch | The upgrade from r170 has its own pass before the mobile pass, as decided. r185's WebGPU work (WebXR, faster uniform updates) isn't needed by a WebGL desktop game yet |
| NVIDIA MotionBricks: real-time generated motion, code in preview | spike, queued | Offline motion data for the townsfolk and the stand-ins (FB-1180). Runs after the weekly reset (2026-11-04), with the user's yes to the 4.5 GB download (FB-1188) |
| Tencent HY-Motion 1.0: open text-to-motion, 1.0B and 0.46B models, code and weights | watch | A second offline source beside MotionBricks, prompted in words, for one-off actions (a vault, a stumble). Try it inside the same spike only if MotionBricks' skills miss a move |
| ARDY: interactive human motion generation (SIGGRAPH 2026) | watch | No code yet |
| HeartMuLa: open music models, a 7B still "upcoming" | ignore | The score is written in code and rendered from instruments (rule 9, `docs/guide/music.md`); a generated track would bypass that |
| Claude Code 2.1.30x (October: fixes, plugin installs from marketplaces) | watch | Nothing changes how the lanes land or test |
| WebGPU in every major browser since Safari 26 | watch | The big move for later (compute particles, the bloom of the dark look); after the r187 pass, not before |

Sources: [MotionBricks](https://nvlabs.github.io/motionbricks/) ·
[HY-Motion 1.0](https://www.pulse.bot/ai/news/tencent-released-tencent-hy-motion-10-a-billion-parameter-text-to-motion-model-built-on-the-diffusio-57ef69bc-0463-453b-9856-9270e4488b36/) ·
[three.js r185 notes](https://buttondown.com/wawasensei/archive/sensei-notes-11-threejs-r185-game-ready-ai-models/) ·
[HeartMuLa](https://github.com/HeartMuLa/HeartLib) ·
[Claude Code, October 2026](https://www.havoptic.com/releases/claude-code/2026/10) ·
[WebGPU in major browsers](https://web.dev/blog/webgpu-supported-major-browsers)
