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
