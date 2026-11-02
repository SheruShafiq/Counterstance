---
name: sounds-match-visuals
description: The user judges a sound by whether it matches what's on screen; they rejected the deep-kit rebuild and want the classic sounds
metadata:
  type: feedback
---

A game sound has to match the visual it plays on; depth or realism alone doesn't win. 2026-10-12, after playing the deep kit (CS-228) at fixed levels: "I want all the old sounds back ... Yes the old sounds sound nintendo and beeps and boops, but at least they feel and sound matching to the visual on screen." Specifics: the sword hitting someone unsatisfying, swinging louder than hitting, no obvious cue when an enemy blocks, jump/double jump/landing/running weak.

**Why:** they'd approved the sword's air in the booth, alone, but in play the sounds felt off the visuals; booth approval didn't survive the game.

**How to apply:** the classic sounds are the only set (the Sounds Try row was removed 2026-10-13; judge a new sound with `dev/lab/report.mjs` and in play). Any new sound gets judged in play against its animation, offered beside the classic one, never swapped in wholesale. Related: [[phone-sound-not-separate]].
