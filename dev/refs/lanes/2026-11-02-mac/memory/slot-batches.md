---
name: slot-batches
description: "A heavy loop through dev/tools/slot.mjs goes in batches of about 15 minutes or less, each its own ticket, so landings run between them"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-29T20:07:29.033Z
---

The check slot is the one door for every session's landing checks. One slot.mjs ticket holding it for a long loop stalls the whole board:
2026-10-29 my drones-check A/B (sixteen full checks in one ticket) held it 55 minutes with 13 landings queued behind it.

**Why:** HQ, 2026-10-29: "split a loop like that into batches of about 15 minutes or less, each its own slot.mjs ticket ... the slot is the
one door for everyone's checks".

**How to apply:** a loop of runs becomes a driver script that calls `node dev/tools/slot.mjs -- <one batch>` once per batch, sequentially
(each batch takes a fresh ticket at the back of the queue). Size a batch to about 15 minutes: e.g. three seeds of a full check, one
interleaved triple of simulator runs. See [[commit-through-private-index]].
