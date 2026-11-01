---
name: resume-check-git-log
description: "After a suspension or a cut-off turn, run git log on your own files before editing; another session may have committed your draft"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 1d034ac8-cb67-4749-a69b-623761cf70bf
  modified: 2026-10-25T00:42:17.806Z
---

On resuming a session that was cut off (the usage limit, 2026-10-25), run `git log -3 -- <your files>` and `git status` before touching the
files again. The bowstring session came back to find its half-written js/fightmusic.js committed by another session (70258fa, "finishing the
2026-10-24 session's unfinished write") and edited on for an hour thinking the disk was its own draft.

**Why:** the session-start digest's `git:` line and the file you read hours ago are stale; sessions share one checkout, and HQ hands unfinished
work to another session when one goes quiet.

**How to apply:** `git log -3 -- <paths>` first; if your work landed, build on HEAD (the commit's message says what it changed) and say so in the
report. Related: [[commit-through-private-index]], [[catch-stale-state]].
