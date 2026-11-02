---
name: board-freeze
description: Counterstance board frozen 2026-10-16 — no new CS cards past CS-239, even if the user asks, until every open card is addressed
metadata:
  type: feedback
---
No new tickets on BOARD.md (AGENTS rule 16, check `board freeze` fails on any CS id past CS-239). The user, 2026-10-16: "Far too many things on the board seem open, no new tickets, even if I say so".

**Why:** cards open faster than they close; many are catch-all cards with no done condition that absorb every new batch.
**How to apply:** new feedback still gets its FEEDBACK.md row and lands on an existing open card, or waits in that row. Work goes to closing open cards. Only the user lifts the freeze (raise FREEZE in dev/check.mjs). Related: [[catch-stale-state]].
