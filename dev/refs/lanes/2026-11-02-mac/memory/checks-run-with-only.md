---
name: checks-run-with-only
description: "Test a new check with `node dev/check.mjs --only <name>` before queueing; a scenario wrapper runs non-strict and hides undeclared names"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 53dc5b89-455c-48cc-81b0-8390867e3ed7
  modified: 2026-10-30T22:15:23.540Z
---

Run a new check in `dev/checks.js` with `node dev/check.mjs --only <name>` (on a copy built from HEAD) before queueing its landing. Never prove it only by pasting its body into a `dev/tools/run.mjs` scenario.

**Why:** 2026-10-30, the 'flight' check had `let works = 0; tip = ...`, an undeclared `tip`. It passed in my scenario wrapper, which runs non-strict, and threw a ReferenceError under checks.js's 'use strict'. It failed every landing train it rode for about an hour, until HQ patched the copy by hand.

**How to apply:** after writing a check, run it with `--only`. If the shared disk checks.js has other lanes' edits, run `--only` against the landing copy. Related: [[landing-copy-from-head]], [[commit-through-private-index]].
