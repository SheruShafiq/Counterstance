---
name: measure-perf-on-quiet-mac
description: "Counterstance frame-time numbers on the user's fanless M4 Air are only valid at low load; check uptime first, time options interleaved"
metadata:
  node_type: memory
  type: project
  originSessionId: e5a4c2a7-19f7-4de3-93ee-ce6ce31faf4f
  modified: 2026-10-13T09:49:31.144Z
---

On 2026-10-12/13 the same frames measured 3-6x slower while other sessions' headless browsers, Parsec, the Claude app's GPU process and a stuck MenuBarAgent loaded the Mac (load 100-400): a fight read 28 ms of CPU (really ~4.6 median) and a 4K frame 27-30 ms of GPU (really ~4-6). The fanless Air also drifts with heat.

**Why:** a whole plan (workers, WebGPU) was argued from the inflated numbers before the correction; the user's "30 something FPS" was mostly the machine.

**How to apply:** run `uptime` before any perf measurement and say the load next to the numbers; above ~10, treat them as noise. Compare options in turns (A, B, A, B, median: `Gfx.timeIn` in js/gfx.js), never one batch each. Tools: `node dev/tools/profile.mjs`, `dev/scenarios/shaders.js`, `uploads.js`. Related: [[reusable-recipes]], [[dev-workflow-tools]].
