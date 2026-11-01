---
name: user-sweeps-when-queue-stalls
description: "Counterstance - when landings back up, the user commits everything on disk themselves (\"q commit\", 2026-10-30); keep the queue short and land ready work in one batch (\"flush\")"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 85328b90-4d46-47ae-8715-6b86dcc0112e
  modified: 2026-10-30T18:02:04.499Z
---

2026-10-30, 18:50: with about ten landings waiting one to two hours in the single check slot, the user ran "q commit" (84967716) from their
own git: 199 files, every lane's uncommitted work, pushed live with no check and no records. Asked, they said "It was me". Nothing in play
broke (each lane confirmed its files were as meant); three docs-level checks failed (half-landed CS-055 files) and blocked every landing
until the lore lane's combined landing fixed them.

**Why:** they want to see the work live quickly; a long queue reads to them as nothing happening ("What's with this que... and why don't i
see a single thread actively working", 18:20). Their sweep proved one landing for all ready work beats ten in a row.

**How to apply:** treat a queue past three or four landings as HQ's problem to drain: batch the ready work under one full check (the
"flush" route; the user can just say "flush"), keep lanes working while they wait, and never scold a sweep: fix forward, renumber clashes,
have each lane verify its swept files and land the missing records. Related: [[commit-through-private-index]], [[no-redundant-tests]].
