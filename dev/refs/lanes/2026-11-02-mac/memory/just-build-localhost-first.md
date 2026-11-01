---
name: just-build-localhost-first
description: "Counterstance - no previs videos or Try-options rows by default; build it in the game. Since 2026-10-29 (FB-1159) everything lands in production: no DEV_HOST gates"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-29T20:12:44.435Z
---

The user, 2026-10-13: "stop making videos, Iam not a fan of this trend in general of everything being a test like a video or try option. Just do it, I'll test it in localhost and we'll see how far we get."

**Superseded on gating, 2026-10-29 (FB-1159):** "Put all changes in production from now on, no more flagging between dev and production." HQ's landing makes DEV_HOST true on every host. No new DEV_HOST gates; a pick still waiting on the user is a setting or a js/variant.js option; when you touch a file with a DEV_HOST branch, keep the live side and delete the branch. Whatever lands is what the user sees the same day. (The site still doesn't serve music/, the user's rule of 2026-10-01, being asked about.)

**Why:** the previs videos and A/B rows were slowing the loop; the user judges by playing.

**How to apply:** build straight into the game. Don't render videos or add Try options rows unless asked. On cinematic shots: cheat the scale with film tricks (plates, parallax cards, zoom, flashes, a small real set at the end) rather than literally simulating distance ("it's too honest", 2026-10-13). When they do ask for options: the current best is the default, rows in words grouped by hero, never one option needed to see another (2026-10-06: "try options are confusing as hell"). Related: [[challenge-the-user]].
