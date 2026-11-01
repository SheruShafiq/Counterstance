---
name: landing-scripts-persistent
description: "Landing edit scripts and messages go in a persistent folder (~/.cs-<lane>), never the scratchpad: a Mac restart wipes /private/tmp"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 33fe27cc-10f3-41b3-8a52-122aa46c90d0
  modified: 2026-10-30T13:27:21.385Z
---

Keep queued landings' edit scripts (`<path>=<copy>` generators) and commit messages in a persistent folder without spaces, e.g. `/Users/sheru/.cs-c4/`, not the session scratchpad.

**Why:** the Mac restarted at 14:18 on 2026-10-30. That emptied `/private/tmp`, the scratchpad with it, while three landings sat queued. Every edit script and message had to be rebuilt from the transcript. The shared notes folder works but has spaces in its path, which broke the replayed shell commands.

**How to apply:** write edits.py, msg.txt and the chain script to `~/.cs-<lane>/` from the start. Generate copies from `git show HEAD:<path>` at landing time ([[landing-copy-from-head]]). Delete the folder once everything has landed.
