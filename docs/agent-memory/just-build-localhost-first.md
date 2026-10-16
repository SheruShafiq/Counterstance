---
name: just-build-localhost-first
description: Counterstance - no previs videos or Try-options rows by default; build it in the game, gated to localhost (DEV_HOST) until the user approves; production shows only approved work
metadata:
  type: feedback
---

The user, 2026-10-13: "stop making videos, Iam not a fan of this trend in general of everything being a test like a video or try option. Just do it, I'll test it in localhost and we'll see how far we get. Only approved issues are visible to production to begin with."

**Why:** the previs videos and A/B rows were slowing the loop; the user judges by playing on localhost.

**How to apply:** build straight into the game behind `DEV_HOST` (js/util.js: true on localhost, false on counterstance.vercel.app) so production keeps the approved version; when they approve, drop the gate. Don't render videos or add Try options rows unless asked. Also on cinematic shots: cheat the scale with film tricks (plates, parallax cards, zoom, flashes, a small real set at the end) rather than literally simulating distance ("it's too honest", 2026-10-13). When they do ask for options: the current best is the default, rows in words grouped by hero, never one option needed to see another (2026-10-06: "try options are confusing as hell"). Related: [[challenge-the-user]].
