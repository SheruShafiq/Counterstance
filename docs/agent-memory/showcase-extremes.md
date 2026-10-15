---
name: showcase-extremes
description: "For gameplay videos the user wants a raw showcase of extreme play (huge jumps, max-charged sprints, 100-parry walls, long combos into Counters), not a polished beta-release trailer"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 13c6aa07-fb74-4981-b237-179e9cde6d8f
  modified: 2026-10-01T11:58:17.476Z
---

On trailer v2 (2026-10-01) the user said: "this looks alot more like a fully fleshed out beta release trailer, whereas all I wanted was a cool looking gameplay showcase ... I do wish u showcased more extreme scenarios too, like a really high jump or a super charged sprint, or 100 parries or a an extended combo chain that then transitions into a counter".

**Why:** they want to show off how far the mechanics go. Polished title cards and lore framing matter less to them than the limits of play.

**How to apply:** when making gameplay videos, lead with long, uninterrupted extreme moments: max-tier charged jumps or 250 m pads, a fully burned rush, a Wall of about 100 parries, a long string → launcher → air → wheel chain that flows straight into a Counter. Keep the cards and text minimal. Tooling lives in dev/trailer (README). Related: [[catch-stale-state]]

**Trailer v3 (2026-10-12) failed on exactly this:** "For all the resources and tokens you used this is abysmal." The user's brief asked for the story too, and I let that take over about 40% of the runtime with weak story footage: prologue memories, a made-up clock device, a staged blue-eye close-up of models too crude for close-ups. I also fought in a destruction set whose floor crumbles. Neither hero's movement or mechanics were covered properly. The end card fell off the music's timing and said "builds" where the truth was "commits". I never pitched a shot list before recording, and I shipped the words before showing them. **How to apply:** the gameplay carries the trailer and the story is a light touch. Before recording, agree a shot list with the user and map it to the song. Use stable floors. Never invent devices or close-ups the game doesn't sell in play.

**What a trailer is for (the user, 2026-10-12):** it shows everything built since the last trailer: the finished character models, their gameplay systems, and how fun they are. Only complete work goes in, never work in progress. The only story it can show is the title screen, the planets, and the characters' look; the plot is unfinished.

**v4 (2026-10-13), the user's added rules:** shots on the actual gameplay camera, not composed trailer cameras ("to showcase the actual gameplay itself"); the HUD on; no Try-options features ("none of them are showcase ready"); slow motion is welcome in a trailer (keep it off parries and the Wall: rule 2); co-op shown; as much of the title's planets flight as fits; the words honest and casual, "channel your inner deadpool", never big-shot. Of Clyde's Counters only the Sun Gun goes in. **Commit the trailer tooling every time** (the user: "we make alot of them!"): reuse dev/trailer (README lists v4's and the evolution session's tools) instead of rebuilding.

