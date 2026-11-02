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

# Day 3 in co-op, the 21:45 save to 08:00 (2026-11-02)

`node dev/tools/slot.mjs -- node dev/playthrough-coop.mjs --from day3` at 61d40e43 (the wave's co-op fix), host Vee and guest Clyde over
a real local link; the story lane's uncommitted js/chapter4.js (08:00) was on disk. The whole result is `day3coop_to0800.log`.

- **The route:** the barricade, 00:17 the roof, the 00:52 flight, the works at 01:40, its far exit, the strip at 03:00 (the glance, down
  the strip, the far exit), 05:30 (the north stair, the double jump over its gap onto the bridge, the mesh, the clock, saved at 05:34), both
  into the tunnel's mouth, 06:17 (the wave waited out inside), and the 08:00 card on both machines. 359 game seconds; no errors on either
  machine and no stuck walks; restores 10 of 10, each into play.
- **The wave:** each machine played 11 rings by the 08:00 card (before 61d40e43: 22).
- **The works' talks:** every earlier co-op run from a save stalled at the scorch and the seam. Two causes, both in the harness: from a save
  there are no windows to pick from, so both machines were Vee and the scorch, Clyde's, was no one's (the guest is now given the other
  hero); and the host walked to the scorch itself (it now sends the guest, `PT.guestAt`, and stands by). Both talks now play.
- **Still a wall:** the roof at 00:17 (three deaths; Noor forced to 44% after 64 s, as on the Mac). The fight to the far end of the strip
  woke one group, cleared in 18.8 s.

# The roof at 00:17, and Day 3 in co-op to the port (2026-11-02, later)

- **The roof's three deaths in co-op were the bot's** (HQ asked: the bot or the fight?). `roof_coop_deaths.log`, from `probe-roof-coop.mjs`
  (every blow and death on both machines, the playthrough's own route): all three were `Rooftop.clip` → `Player.die()`, the story's clip
  (Vee out cold for Clyde's oath), at 24, 56 and 43 HP. In co-op that is down, not out (the game stays in play), but the bot pressed Retry,
  so the roof replayed from its checkpoint three times. Only 14 blows reached the host's Vee (2 landed, 7 each). Solo (`probe-roof-deaths.js`):
  0 deaths, 42 blows, 2 landed. Fixed: in co-op the bot lies still while down. The roof in co-op: 59 s, no retries (was 131 s).
- **Noor after the oath is reachable, by a hair.** She waits on the depot (z -21.7..-4.8, y 9.5), 3.1 m over the gap and 1.5 m up from
  the home roof, behind a parapet topped at 11.75 m. By keys (`probe-depot.js`): Vee only with a running double jump from the lip (peak
  11.8 m, 5 cm over); a single jump, a dash and double jump, or a charged jump hit the parapet and drop 8 m into the alley. Clyde three ways
  (double jump 12.7 m, dash and double jump, charged jump 13.2 m), but his meathook and his gun can't reach her from the home roof: the
  parapet blocks every line from his eye to her (`probe-depot-los.js`; `roof_depot_clyde_lip.png`, her head just over it). The bot jumped
  once, anywhere she was higher, and stood 150 s under her until the scene's call; now it jumps at the lip (or within 4 m of a step up)
  and double-jumps at the top: solo the roof takes 90 s, not 230, and Noor is beaten by play.
- **Day 3 co-op to the port** (`day3coop_to_port.log`, with 86df3712's 08:00 and b27d8932's port on disk): the guest's Clyde asks THE LOG
  on his own machine, the lens, saved at 08:04, the far exit walked onto together, the port at 10:30 on both. Every wait ok, restores 12 of
  12 into play, 11 rings each by 08:00, no errors.

# The first hour in co-op, New Game to the port (2026-11-02, evening)

`node dev/tools/slot.mjs -- node dev/playthrough-coop.mjs --shots 0` (host Vee, guest Clyde from the windows), the whole result in
`firsthour_coop_to_port.log`: New Game to the port at 10:30 on both machines in 1336 game seconds, no errors on either, 0 deaths, restores 31
of 34 into play (3 home saves restore into their cutscene), 11 rings each by 08:00.

- **The first try** stopped mounting after the roof: the room under it wants both of you, and the guest's keep-up followed only past 6 m
  across, never a floor apart (the host down in the room, the guest on the roof over it). It follows a 2.5 m height difference too now.
- **The club's arm in co-op** (a question for the story lane, through HQ): it is offered only within 4 m and tears by itself 7 s in, and the
  dark leaves the two wherever they were (in the run 30 m apart, Vee on a balcony, hurt). The bot runs to the partner now.
- **The module at 18:18** is Clyde's to take (HOLD F within 2.2 m of Hal): the guest is sent there.
- **Still a stall: the 18:00 bridge's hook in co-op.** Held, the aim bites the bridge (pitch -0.60), on the ground, no line out, two
  charges; let go, no line fires, twice. `probe-bridge-coop.mjs` (the same steps, the same spot, the runner's own stepping, during the
  IMPLANT line too, solo and co-op) fires every time and lands her on the bridge in about 1 s, so it's something an hour of play leaves
  behind, not the press. The route teleports across, as it did.
- Every stall now keeps where both of you stood and what was offered (`stalls` in the log).

# The 18:00 bridge's hook in co-op: a body behind her took it (2026-11-02, night)

Not something an hour of play left behind: the bot's call log (`hookcalls` in the run) showed both presses fired, aimed at (1.58, 1.1,
53.27), which is Clyde, 1.97 m behind her. The grapple's aim line starts at the camera, behind Vee, and `updateAim` (js/movement.js) let an
actor near that line take the hook if it came before the wall the line hits: the partner between the camera and her did, so the hook bit
him and she never left the street. Fixed: an actor counts only past her along the line. `probe-aim-behind.js` repeats it with an enemy where
Clyde stood (before: aim on the ronin, she stays at y 0; after: on the bridge at y 8.5); the check 'the hook past a body behind her (CS-030)'
fails on HEAD and passes with the fix. The co-op run to the street with the fix (`firsthour_coop_to_street_hookfix.log`): one press, the
bridge 12 m off, on it, no stalls.
