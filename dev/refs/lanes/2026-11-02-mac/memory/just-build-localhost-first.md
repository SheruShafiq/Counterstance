---
name: just-build-localhost-first
description: "Counterstance - no previs videos or Try-options rows by default; build it in the game. Since 2026-11-02 (FB-1197) the live site is the user's localhost: no flags, only finished checked passes land, push often"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-11-02T00:12:58.806Z
---

The user, 2026-10-13: "stop making videos, Iam not a fan of this trend in general of everything being a test like a video or try option. Just do it, I'll test it in localhost and we'll see how far we get."

**Superseded on gating, 2026-10-29 (FB-1159):** "Put all changes in production from now on, no more flagging between dev and production." HQ's landing makes DEV_HOST true on every host. No new DEV_HOST gates; when you touch a file with a DEV_HOST branch, keep the live side and delete the branch. (The site still doesn't serve music/, the user's rule of 2026-10-01, being asked about.)

**Since 2026-11-02 (FB-1197) the live site is their localhost:** "Counterstance.vercel.app is to be treated more or less as localhost. I'll be conducting all my reviews and testing there and all feedback from me will most if not at all times stem from there. Commit and push any and all changes regularly from the PC and keep production up to date and stable. No more feature flagging. Between production and dev." So no flag of any kind hides work from the live site; land only finished, checked passes and push often; half-done work is never live (finish it, keep it as a patch in git, or drop it and say so); a deploy that breaks the game is reverted at once, then fixed. Their feedback describes what's live: match it to the deployed commit. AGENTS rule 15 and §2.

**Why:** the previs videos and A/B rows were slowing the loop; the user judges by playing, and since 2026-11-02 plays only the live site.

**How to apply:** build straight into the game. Don't render videos or add Try options rows unless asked. On cinematic shots: cheat the scale with film tricks (plates, parallax cards, zoom, flashes, a small real set at the end) rather than literally simulating distance ("it's too honest", 2026-10-13). When they do ask for options: settings, the current best as the default, rows in words grouped by hero, never one option needed to see another (2026-10-06: "try options are confusing as hell"). Related: [[challenge-the-user]], [[no-branching]], [[deploy-needs-git-identity]].
