---
name: music-sketch-before-placement
description: "A music reference means a rough standalone take first, many rounds of it; never jump to where it plays in the game (2026-10-19)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 90faf47e-8635-4345-b246-9dd5f8d2eeb2
  modified: 2026-10-19T20:21:35.276Z
---

The user, 2026-10-19, after sending Dragon Ball Super's "The Power To Resist" (0:00-0:22) and HQ proposing it as a boss/duel cue in the
adaptive score: "None of the fights for now, we are just testing what you would compose roughly based off of the inspiration. Why we
already jumping to using it ingame... Do you have any idea how many itterations it took before devil-1 was finalised??"

**Why:** a piece of music takes many takes before the user settles it (devil 1, the title theme, took many rounds); placement in the game
is a later decision that comes only after a take is liked. Asking "which fights should it score?" skipped the whole iteration.

**How to apply:** for a music reference: study it (transcribe first, [[transcribe-references-first]]), then one rough standalone take
rendered through dev/music (a file in dev/refs/music/takes/), then rounds on the user's ear. No cue placement, no fightmusic.js or music.js,
no questions about where it plays, until the user says the take is right. This overrides [[just-build-localhost-first]] for music.
