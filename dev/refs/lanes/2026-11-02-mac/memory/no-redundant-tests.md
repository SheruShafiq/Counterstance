---
name: no-redundant-tests
description: "Never run dev/check.mjs whole by hand (the landing's --check does it once); --only what you touched; no repeat runs without a hypothesis; measurements only when HQ asks"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-30T15:03:03.952Z
---

The user, 2026-10-30 via HQ: "Far too many redundant tests being performed".

**Why:** the check slot is shared by every lane; repeated full checks, A/B reruns and unasked measurements queued landings for hours.

**How to apply:** never run `node dev/check.mjs` whole yourself; by hand only `--only <what I touched>`. A rerun needs a stated
hypothesis. Measurements (perf, memory, simulator) only when HQ asks. One landing per meaningful unit. Message HQ only with a result, a
sheet or a question, never to acknowledge. See [[slot-batches]], [[measure-perf-on-a-quiet-mac]].
