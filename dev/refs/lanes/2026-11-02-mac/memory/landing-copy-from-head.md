---
name: landing-copy-from-head
description: "A safe-commit path=copy is built as git show HEAD:<file> plus my edit script, never cp from disk: disk holds other lanes' uncommitted lines"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-29T23:47:18.537Z
---

A landing copy for safe-commit (`path=<copy>`) is `git show HEAD:<file> > copy`, then my own edit script applied to it. Never `cp <file>`
from the shared checkout, even for a file I think only I touch.

**Why:** 2026-10-30, my bot.js landing failed the check twice: the disk copy carried the cycle lane's uncommitted `Cycle.botDrive` line,
HEAD had no js/cycle.js, so in the check's snapshot the stand-in threw every frame (partner-solo, synergy-solo failed). On the shared
tree it passed, which hid it; I blamed load first.

**How to apply:** keep each change as a small assert-one-match python edit script in the scratchpad, apply it to the HEAD copy and to
disk; before landing, `diff <(git show HEAD:<file>) copy` and read every added line. When a check fails only in the snapshot, suspect
the copy before load. See [[commit-through-private-index]], [[safe-commit-never-head]].

**Also by bare path:** naming a file with no `=copy` lands whatever is on disk when its turn comes, not when I checked. 2026-10-30,
311fa010: render.js and club.js held only my lines at queue time; 20 minutes in the queue later they carried HQ's Cut-in shader and the
club's exit cue, which went live with my fix. Every js/ or shared path gets a HEAD copy, always.
