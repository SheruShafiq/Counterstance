---
name: grep-wraps-before-guarding
description: Counterstance scenes wrap core methods from their own files (const s0 = Campaign.start; Campaign.start = function ...); grep every wrap before adding a guard or behaviour to one
metadata:
  node_type: memory
  type: feedback
  originSessionId: 85328b90-4d46-47ae-8715-6b86dcc0112e
  modified: 2026-10-29T18:02:45.884Z
---

Counterstance's scene files (day2.js, roof.js, story.js...) extend core objects by wrapping their methods at load time:
`{ const s0 = Campaign.start; Campaign.start = function (...) { ...; return s0.apply(this, arguments); }; }`. The core file shows
none of it.

**Why:** 2026-10-29 HQ wrote and queued (with --first) a guard in campaign.js's Campaign.start against a story move to a place the
build lacks, then found day2.js:966 already wrapped Campaign.start with that exact guard (since the playthrough's seam #1). The
landing was withdrawn mid-check; the analysis had grepped only for 'roof', never for the function's wraps (FB-1150).

**How to apply:** before changing or guarding a shared method, run `git grep -n "= <Obj>.<method>;" -- js/` (and
`node dev/tools/systems.mjs <Obj>`) to see every wrap and its load order; the last-loaded wrap runs first. Related:
[[commit-through-private-index]], [[hq-reviews-every-view]].
