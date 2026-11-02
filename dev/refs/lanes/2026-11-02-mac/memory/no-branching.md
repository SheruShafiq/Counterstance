---
name: no-branching
description: "Counterstance - never branch, and since 2026-11-02 never flag; everything to main, live; unfinished work stays off main (a patch in git) until it's finished"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 85328b90-4d46-47ae-8715-6b86dcc0112e
  modified: 2026-11-02T00:13:03.006Z
---

No git branches for Counterstance. All work is committed to `main`. Until 2026-11-02 anything experimental or unfinished sat behind a feature flag (a Settings toggle or a `js/variant.js` option, off by default); since then there are no flags (FB-1197: "No more feature flagging. Between production and dev."): the live site is the user's localhost, so only finished, checked work lands, and unfinished work is kept as a patch in git (`handoff/`, or a lane's folder under `dev/refs/lanes/`) or dropped and said so. Before touching a system, `git fetch` + `git branch -r --sort=-committerdate` and merge anything `main` lacks.

**Why:** 2026-10-05, the user: "this is the exact reason I hate branching, document it somewhere, NO BRANCHING! If something is experiemntal, feature flag it." Two branches saved before a machine reset (heroes-models-pass with Clyde's new hair, codex/pose-polish) sat unmerged; I built Clyde's bodies on the old hair. 2026-11-02: the user reviews and tests only on counterstance.vercel.app, so a flag would hide work from the one place they look.

**How to apply:** AGENTS.md rule 15. Cloud sessions forced onto a branch: merge into main the same day and delete it. See [[catch-stale-state]], [[just-build-localhost-first]].
