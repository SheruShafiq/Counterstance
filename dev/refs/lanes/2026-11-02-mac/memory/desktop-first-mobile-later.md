---
name: desktop-first-mobile-later
description: Since 2026-10-30 (FB-1167) ignore iPhone and all mobile concerns; maximise desktop; a proper mobile pass comes later (CS-119 waits)
metadata:
  node_type: memory
  type: project
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-30T13:43:29.248Z
---

The user, 2026-10-30 (FB-1167, relayed by HQ): "Fully ignore iPhone and all mobile relevant concerns for now, maximise the best possible
desktop experience. We'll do a proper mobile pass later."

**Why:** the desktop experience is the priority; phone work (simulator memory A/Bs, touch passes) was eating the check slot and time.

**How to apply:** no simulator runs, no touch or phone fixes, no phone budgets as a reason to hold back a desktop change; CS-119 waits
for the mobile pass. A fix found through the phone that is also a desktop bug (the solo plug-in, 2026-10-29) still lands. Supersedes the
120 fps phone target as a working constraint for now (AGENTS rule 10 still lists it). See [[measure-perf-on-a-quiet-mac]].
