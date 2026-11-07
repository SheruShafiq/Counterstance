# Trailer v5: the frame-by-frame review after the user's verdict (2026-11-06)

The user, on the 4K cut (8157cc0b): "The direction is great, but the music cut, the gameplay footage itself, everything except the
counters footage really is terrible, awkwardly cut, not sped forward in places nearly as much as you thought it did. You need to review
the base footage and gameplay much more critically, frame by frame." (FB-1233)

**Agreed, on every count.** The pass checked that each shot's *event* landed on its bar (a parry's white, an ink frame) and never asked
whether the frames *around* the event were worth showing. Measured on the share render (frame difference per half second, 160x90 luma)
and looked at as sheets at 5 frames a second (every shot), about 30 of the 97 seconds are near-static or unreadable.

## What is wrong, shot by shot (times in the cut)

| Cut | Shot | What the frames show |
|---|---|---|
| 0.0-3.9 | the hook | 1.4 s of Vee standing still, a small black figure among many black figures, wide; the parry (good); 1 s standing again; the second parry. Stand, parry, stand, parry |
| 3.9-7.7 | the title | 3.9 s of a near-black frame (mean luma 5 of 255): a small Earth, the beam, `> counterstance` already typed. Motion 0.1: a still |
| 7.7-11.6 | "five times over" | the pull back ends by 8.9 s; the last 2.7 s is a static orbit diagram. Speed 5 over a part that has stopped moving is a still |
| 11.6-19.4 | the descent | 2.4 s of haze, then 2.6 s hanging over the domes (motion 0.4); only the last 2.8 s (the dive into the street) moves |
| 19.4-27.1 | the chapel | 7.7 s of two black silhouettes walking at the camera in one framing. The worst shot in the cut; first fight at 27 s |
| 27.1-31.0 | the big jump | ink, launch, dive, the landing wave: good; then 1.5 s of Vee standing in the crater |
| 31.0-34.8 | Vee's run | 1 s standing in the coil's ring; then a tiny white figure running away down an empty street |
| 34.8-42.6 | Clyde's run | 6 s of a small figure far ahead of a high camera among dark blocks; the meteor's ink and impact (41-42.6): good |
| 42.6-50.3 | Vee's fight | the draw and the launcher read (43-45); then wide swipes at enemies who barely react; the hero is one black figure among black figures |
| 50.3-54.2 | the tells | the three parries' blackouts read; between them she stands still in a white hall; ends on 1 s of standing |
| 54.2-58.1 | Clyde's parry | 2.7 s of Clyde and enemies standing; his lit arm never reads |
| 58.1-65.8 | the Wall | 2.2 s of one overexposed spark blob (the hero invisible), floating OPEN tags, a crowd kneeling in hitstun: unreadable |
| 65.8-72.6 | the club | wide, small swipes among dancers: nothing happens that reads |
| 72.6-77.4 | Clyde's kit | the slug's ink frame (good), then 2 s of Clyde standing among standing enemies, then the cannon |
| 77.4-81.3 | co-op | 1 s standing; the double parry; RELEASE framed behind a counter block (both heroes hidden) |
| 81.3-83.2 | Flame Dance | good (a Counter's own composed camera) |
| 83.2-85.2 | Thunderclap | good |
| 85.2-89.0 | the Star | 3.3 s of Vee standing in the charge's pillar, then 0.4 s of black: **the Star's Counter itself is cut off** (its title appears on the last frame before the end card) |
| 89.0-97.2 | the end card | 8 s, static for its last 7 |

## Why (the method, not the shots)

1. **The gameplay camera is not a trailer camera.** Every good moment is a Counter: those have their own composed cameras. Every bad
   moment is the default third-person camera, wide and high, where the hero is a black figure among black enemies of the same size.
2. **Takes were scripted to make events happen, then shown whole.** A scripted blow has a wind-up, a scripted charge a hold, a forced
   attacker stands until his cue: all of that is in the cut, at real speed.
3. **Shots were held for two to four bars** (3.9 to 7.7 s). A hype edit cuts on every action peak, a shot every 0.5 to 2 s, and drops
   everything between the peaks.
4. **Speed was applied to the wrong parts** (a still title diagram), and never to the runs, the walk or the charge.
5. **The music is not devil 1.** The user picked "Devil 1, the game's own"; the cut ran on a tiling of the fight score's 8-bar loops
   (combat-score, devil 1's DNA), switched on and off at bar lines, with silences cut in and the club's song swapped in for four bars. Devil 1
   itself (`dev/refs/music/takes/devil-1.mp3`, 122.6 s, 63 bars at 124) is a composed arc: an intro (bars 0-3), the groove (4-23), a
   breakdown that builds (24-31), the drop (32-55), a four-bar hold (56-59), the last hits (60-61). A trailer edits that song at its
   phrases; it does not rebuild it from loops.

## The rule for the next pass

- A frame earns its place only if something on it is moving, reading and new. Measured first (frame difference: nothing under ~3 for
  more than 0.3 s outside a deliberate hold), then looked at at 10 frames a second, every shot, before the cut is rendered.
- Gameplay takes recorded with a trailer camera: close, low, on the hero (the Counters' composed shots are the standard), the hero lit
  so she separates from the enemies.
- Shots cut to the action: in on the wind-up's last frames, out the frame after the payoff reads.
- Devil 1 as written, edited at its phrase lines, the picture cut to it.

## The rebuild (2026-11-06, the user: "Go, rebuild")

- **The music is devil 1 as written** (`v5/song.py`: the approved take, `dev/refs/music/takes/devil-1.mp3`), cut only at its phrase
  lines: bars 1-3 (the drums alone: the cold open), 8-15 (the hook, its booms and choir), 26-35 (the breakdown, the riser, the drop), 54-55
  (the hook at its loudest), 59-62 (one held bar, the last two hits, the ring out). No loops, no inserted silences, no song swapped in.
- **The cut is windows, not bars** (`v5/plan.json` → `v5/plan.py` → `cut.json`): 43 shots of 0.3 to 2.9 s, each a window chosen from its
  take's sheet at 10 frames a second (`v5/sheet.py`, the motion under every frame), laid end to end; the hits land by choosing windows:
  the dive's ink on the first choir, the parry in the dark on the second, the cannon's ink on the drop, the meteor's ink, the Flame Dance's
  white and the Thunderclap's flash each on a beat, the Star's white on devil 1's last hit, the end card on the one after (all within 10 ms).
- **New takes on the game's own camera at its tightest real settings** (Camera distance 0.7, Field of view 45 instead of 64: the hero
  about 1.5 times the size, still "the actual gameplay camera" the user asked for in v4): `shots/v5b_hook` (four parries a beat apart),
  `v5b_tells`, `v5b_clyde_parry`, `v5b_vee_fight`, `v5b_club`, `v5b_coop`, and two dense brawls (`v5b_vee_brawl`, `v5b_clyde_brawl`: six
  attackers on every side who attack, so every window has something happening). All recorded at 4K from main (ba604c16).
- **Cut:** the space title (a still: the word was already typed on its first frame) for a one-bar title card typed on black; the chapel
  walk; the standing between scripted blows; the Wall's spark ball (its climb now at twice the speed); the Star's charge (one bar at twice the
  speed); the end card's blank white (1.6 s → 0.6 s).
- **Kept from the first cut:** the descent's dive through the dome (its last 2.9 s only), the big jump, Vee's coil and burst, Clyde's
  blasts and meteor, Clyde's kit (the meathook, the slug, the cannon), the Wall's start, the Flame Dance and the Thunderclap windows as they
  were (the user: "everything except the counters footage"), the Star's Counter (now shown: its white, its ink, the cut down the street).
- **About 55 s** (the first cut 97 s): what the takes hold that moves and reads, on devil 1's own arc; a feed plays a minute.


## The kit pass (2026-11-06, the user on the rebuild: "100000 times better ... Small caveats")

- **"Why do we repeatedly see Vee swinging her sword by herself in the club":** the club take was the club's dance (CS-035: the combat
  keys are her moves there), and four windows of it out of context read as a blade swung at nothing. All four cut; no club in the trailer.
- **"Audio cuts out during mass parry":** measured. The Wall's climb ran at twice the speed and `edit.py` drops a sped take's game sound,
  so its rings vanished exactly over devil 1's breakdown (bars 24-31, -25 to -35 dB against the hook's -15). The Wall is now five
  windows at its own speed, its rings under the riser. Rule kept: **no speed on a shot whose sound carries it.**
- **"The gameplay showcase is very rudamentary ... does best when combining both":** takes that chain traversal into combat, each a
  `shots/v6_*.js` on the game's tight camera (fov 45, distance 0.7), recorded at 4K from main (7a23eebe):
  - Vee: `v6_vee_wall` (a Long Streets wall run, off it, the wheel down into the swordsmen); `v6_vee_draw` (sheathed, the draw-cut
    through a line, the grapple yank, the catch, the air string); `v6_vee_slide` (the slide cut, the wheel); `v6_vee_strings` (the
    dash-slash, the string, the sprint lunge, the held launcher); `v6_vee_sky` (the charged jump, parrying while it charges, the Counter
    charged in the air: "her counters can initialise in air").
  - Clyde: `v6_clyde_flow` (the blast, the slide, the gun kicking it off, the launch, the meathook, POINT BLANK, the meteor);
    `v6_clyde_high` (the loader's high jump out of a crowd, the meteor's crater); `v6_clyde_rungs` (pump, double barrel, howitzer, the
    drum as a hose and a jetpack, a meteor out of it); `v6_clyde_sun` (the Gigaflare on the tight camera); `e_y_parry` (his parries by
    limb, re-recorded on main).
  - Tried and dropped: the night set's wall (it no longer collides on main: the wall run moved to a Long Streets building wall), the
    first trailer's bullet parry, grapple and draw-cut takes (on main their Love Town set is near black and they read tiny).
- **The cut:** devil 1 longer, still only at its phrase lines (bars 1-3, 8-23, 26-39, 54-55, 59-62: about 78 s with the end card): the
  groove holds the two kits, the breakdown the parries and the Wall, the drop the big moves (the cannon on the drop, the jetpack's
  meteor, the air charge, the Gigaflare), the hook at its loudest the Counters, the held drums the Star. Every marked hit snapped to a
  beat by its own in-point (`plan.json`).

## The slow pass (2026-11-07, the user on the kit pass: "good enough to be posted but ...")

- **"I still don't see any showcase of Vee's charge levels properly":** `shots/v7_vee_charge.js` holds attack three times on the
  square: level 2's spray marks the six (1.4 s), level 1 with marks out runs the chain through them and they drop together (3.2-3.8 s),
  level 3's chase on a brute (6.4-7.8 s). The spray and the chain in the groove (the spray's fan on a boom), the chase on the drop.
- **"Clyde dives like 6 times":** four meteors and the high jump; two left (the flow's after the meathook, the drum's jetpack).
  `v6_clyde_high` and `v5_clyde_run`'s street meteor are out of the cut.
- **"a slow moment ... the grapple, the meat hook, the wall hop, glide and run, charged sprints":** two stretches of long takes on the
  Playground (`sets.js` `playset`: its signs read PLUTO / NIGHT, the stations unnamed), at their own speed so their sound plays:
  - over devil 1's drums-only bars (song 5.5-9.5): `v7_vee_alley` (the wall hops, wall to wall down the alley, 10 to 19 m/s, 3.3 s)
    and `v7_vee_runway` (the coil, Weight burning into it, the break's ink on the boom at bar 8, the rush at 22 m/s, the lunge into a
    line, her string; 4.4 s);
  - over the breakdown's quiet (song 24-28), where the game's sound carries: `v7_clyde_garden` (two meathook bites across the garden,
    POINT BLANK at each; a third is recorded) and `v7_vee_garden` (the grapple over three pillars, 27 m up at 50 m/s, the dive, the
    landing's ink and crater; 5.3 s).
  - No glide exists in the game; the grapple's swings stand for it. The old custom sets (sets.js NIGHT, LOVETOWN) can't be used: the
    loader now builds only the arena, the town and the Playground, so their boxes don't collide.
- **The cut:** devil 1 bars 1-39 unbroken, then 54-55 and 59-62 (about 90 s with the end card). The groove's marks keep their bars
  (the slow stretch and the descent fill exactly bars 4-9.5); the parries and the Wall tightened into the riser (28-31: the vee_sky
  charge, a third tell, two Wall windows and two vee_brawl parries cut). The end card's line says "free, in your desktop browser" (no
  mobile pass yet). Every mark snapped to a beat by moving the out-point of the shot before it.
- **Checked:** check5.py: flashes at most 3 in a second (the limit), -14.0 LUFS, true peak -1.2 dB. Stills (160x90 luma under 3 for
  0.3 s or more): none over 0.65 s outside the cards; the longest in the new stretches 0.45 s (the alley's dark walls under a following
  camera, Clyde between bites). Both slow stretches looked at frame by frame in the cut. **Not checked:** the sound by ear; the garden
  swing's Vee is small against the skyline (kept for the scale: judge it).

## The ending and level 3 (2026-11-07, the user on the slow pass: "the only thing am still missing is the ending")

- **"the star doesn't transition as well to the ending as I'd like":** the frames had three faults: after the Star's white, a flat
  grey hold on a wall (`v5_star` 4.37-4.78); Vee standing still with her back to us (5.6 on, motion under 3); then a white card from
  nowhere, fading through grey. Now: the white and the ink (3.95-4.36), the wide reveal of the cut down the street with the debris in
  the air (4.86-5.64), and the lights go out over its last 0.3 s (edit.py `lights_out`: the frame crushed to video black, its brightest
  light last, the parry's signature); 0.75 s of black with the cursor alone, and on devil 1's last hit "> counterstance" lands whole
  (cards.mjs `from: 'black'`), then the terminal. `v5_star` re-recorded at 7 s from main (the same frames as the old take, by its sheet).
- **"I still dont see Vee's level 3 charged attack":** level 3 is four timed presses (vee.js `elimChase`); `v7_vee_charge` pressed
  none after the release, so it ran the wide cut and MISSED. `v8_vee_chase` presses every beat on the game's own cue: the wide cut
  sends six flying (2.2 s), the rising cut and its pillar (2.7), the hang above them charged (3.1-3.7), the slam's ink (3.87), the shaft
  of light, all down. 2.8 s on the drop, the slam on a beat. Room from the Gigaflare's last repeating second and her strings' half.
- **HQ's release pass (FB-1230 to FB-1239):** Clyde's high jump back as its launch only (`v6_clyde_high` 1.36-2.0, every shell at
  once; no dive, FB-1238), in place of the double barrel's repeat and Clyde's rings; the sped takes keep their sound, stretched by
  atempo with the pitch kept (FB-1235: the bigair, the run, the Star's charge); the limiter's ceiling -1.5 dBFS so the true peak stays
  under -1 dBTP; no shot records the title or the prologue (both cards are drawn by cards.mjs; QA's capture hole doesn't reach this cut).
