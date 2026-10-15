---
name: no-branching
description: Counterstance - never branch; everything to main, experimental work behind a flag (setting or Variant option, off by default)
metadata:
  type: feedback
---

No git branches for Counterstance. All work is committed to `main`; anything experimental or unfinished sits behind a feature flag (a Settings toggle or a `js/variant.js` option, off by default). Before touching a system, `git fetch` + `git branch -r --sort=-committerdate` and merge anything `main` lacks.

**Why:** 2026-10-05, the user: "this is the exact reason I hate branching, document it somewhere, NO BRANCHING! If something is experiemntal, feature flag it." Two branches saved before a machine reset (heroes-models-pass with Clyde's new hair, codex/pose-polish) sat unmerged; I built Clyde's bodies on the old hair.

**How to apply:** AGENTS.md rule 15. Cloud sessions forced onto a branch: merge into main the same day and delete it. See [[catch-stale-state]].
