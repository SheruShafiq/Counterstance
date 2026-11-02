# The first hour on the PC, solo (2026-11-02)

The first whole playthrough on Windows (the RTX 4090, ANGLE on D3D11), run for HQ by the playthrough lane:
`node dev/tools/slot.mjs -- node dev/tools/run.mjs dev/scenarios/playthrough.js --size 1280x720 --arg to=day2` at f2535f7e.

- **The stop:** New Game to Day 2 21:45 in 1345.6 game seconds (the Mac, 2026-11-01: 1286), 15 minutes of wall time; no errors and no
  console errors. `vee_37_last.png` is the 21:45 card.
- **Saves:** 23 of 23 restored without errors (the Mac had 22).
- **Fights:** all five cleared, no deaths; Hal's street 72 s, two left, 62 HP lost.
- **Seams:** the 06:12 "morning: free" wait stalls (`vee_26_free.png`); "the priest to the walk" stalls 20 s at 11:10, and the 11:10 save
  restores to play with no objective (`vee_31_priest.png`, `vee_restore_14_home.png`). The story lane read day2.js: both stalls were the
  harness waiting on the wrong flag (the morning's end restarts the place, so the old scene's `placed` never reads on the new one; the
  priest's leave sets `f.out`, not `ph 'out'`), fixed in dev/playthrough.js. The 11:10 empty objective is the story lane's to judge.
- **The Long Streets' exit walk:** the bot "stuck" at (15.6, -95.2) on the way to (0, -250.8) and was teleported. Played by keys from
  there, a player walks it freely (about 7 m/s, brief catches at z -105, -134 and -139). The harness was at fault, not the world: the
  street is 500 m and the bot's exit walk was capped at 60 s. The cap now grows with the distance (dev/playthrough.js's toExit); the
  bot walks start to exit in 91.7 s and goes through to the club. `vee_03_approach.png` is the street.
- **Better than the Mac:** of the Mac's four stuck walks, only the street's remained (home's back way, 2c44d263, cleared the others).

`firsthour_vee_to-day2.log` is the run's whole result (summarise it with the lane's `sum.js`).
