---
name: music-mac-only
description: "Counterstance music work happens only on the MacBook; don't port or set up the music pipeline on the Windows PC"
metadata:
  node_type: memory
  type: user
  originSessionId: 12a66e61-e811-4cfc-9009-fdb26f46aef5
  modified: 2026-10-16T12:23:20.096Z
---

The user does all Counterstance music work (dev/music/, CS-020) exclusively on the MacBook (2026-10-16: "I'll be doing music exclusively on the macbook").

**Why:** they declined porting dev/music/setup.sh to the Windows PC; the Windows PC is for the rest of the dev work (setup.sh, check, safe-commit all work there since 2026-10-15).

**How to apply:** on the Windows PC, don't offer to install FluidSynth/sfizz/banks or fix Mac-isms in the music tools; music tasks there are for the Mac.
