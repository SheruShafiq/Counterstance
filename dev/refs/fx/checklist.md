# FX review gate

Answer each with YES / NO and the frame number. Every question can be checked on a strip (labelled frames at the play camera), the cue timeline (`timelines.txt`) or the 1x / 0.25x clip. Ordered by how much it matters. Rule references point to [principles.md](principles.md).

**How to run it:** first fill the per-element timeline (L7) from the capture, drawn over the frames: for each element its start, peak, hold, change and gone frames, its size and value over life, its step rate and exit mode. Use Neon's [measured/study_template.md](measured/study_template.md): the full form for hero moves (charged jump, ultra launch, heavy landing, katana finishers, parries, counters), the compact form for light moves (stride, tap jump, light landing). Worked example, approved beside weak: [pair 1](measured/strips/usr_our_pair1_cjump_vs_djump.jpg), [pair 2](measured/strips/usr_our_pair2_usprint_vs_stop.jpg). Then watch the 1x clip with sound (L2), then sound off, then the 0.25x clip, then step the strip; use the greyscale strip for the value questions. A NO in 1-8 blocks the move; 9-20 are notes. Thresholds marked *(measured)* come from Neon's frame counts ([timing_tables.md](timing_tables.md) § 5).

## Must pass

1. **On the beat.** Does the primary appear on the same frame as its sound and its anchor (±1 f), and never after a sound that has already started? The log records the `say()` call, not the audible onset or where a looping sound (`heelScrape`) is in its cycle: check the call frame on the timeline **and** the 1x clip with sound (judged by Neon). (I1, I2)
2. **One primary.** On the burst frame, is there exactly one brightest effect shape, and is it the primary named in the sheet? (E2)
3. **Silhouette.** On every frame, can you trace Vee's outline at a squint and in greyscale; does an effect at her rim's value cover her head or torso for **0 frames** on locomotion and air moves, and **at most 2 frames** on heavy moves and hero flashes? (E1)
4. **Drawn whole.** Does the primary arrive complete on its first frame (no growing-in of the primary)? (B2)
5. **Held peak.** Is the primary held at peak for the frames its weight calls for (light 1-2, medium 2-3, heavy 3-5, ultimate 4-5), and is its peak inside the first quarter of its life? Does any large area stay pure white for more than 5 f (frame 6 must have stepped off white) *(measured: 1-5 f in every reference; C07 held 18 f)*? Only thin lines may stay white longer. (B3, A4, E3)
6. **Exit by shape.** Does every element leave by changing (breaking up, thinning, shrinking, cooling in value), with no element that holds the same size and value and then fades or dithers away? Steps are written in drawn frames at 60 ("step 2-3 f" for fast and medium dust, "4-5 f" for heavy clouds), never a bare "on 2s". (D4, E4, B4)
7. **Cascade in, cascade out.** Do secondaries enter 1-6 frames after the primary *(measured: D12 +1/+2/+4, D14 +5; C01 put all four on +0)*, biggest first, with a late world beat at about +15..+27 on charged and heavy moves, and do the exits stagger too (glow first, small bits last)? (F1, F2)
8. **No gap.** Is something moving on every frame from the burst to the end of the residue (burst → trail → residue hand-off, no empty frames)? (F4)

## Should pass

9. **Curves.** Does every growth, travel and fade visibly ease (no constant step per frame: measure a ring's radius or a fade's value across 4 **consecutive single-frame** tiles; a sparse strip cannot answer this)? Bursts fast-then-slow, falls slow-then-fast? (C1, C2)
10. **Direction in a still.** Pause on the burst frame: can you tell which way the move went from the effect alone? (D3)
11. **Value ladder.** In greyscale: flash > primary > secondaries > dust > residue, with dust's brightest pixel at most ~170 of 255 and ~60 below the primary's peak (greyscale, bloom off), pure white only briefly, and on charged and heavy moves at least one black or charcoal shape against the light *(measured: D03, D06, C04's wake)*? (E3, E5)
12. **Pressure and release** (charged and heavy moves). Does the build step up in beats, and is the release clearly bigger than anything in the build? (A5, A6)
13. **Anchored to the body.** Does each anchor (`deep`, `heel`, `land`) fire on the animation's real frame (needs a side-camera strip and the harness's body numbers, hip and boot height per frame: lowest hip on `deep`, heel down on `heel`)? (I4)
14. **On the path.** Is every element born where the move's force is (boot, heel, blade, port), thrown along or against the motion, with nothing born in empty air? (D1)
15. **Shape language.** Straight and angular for light and cracks; clustered lobes, big-medium-small, for dust; no single round dots, flat blobs or perfect constant-weight circles? (D2, D5)
16. **Varied cluster.** Within one cluster, do births, sizes and lives differ (not all on one frame, not all one size)? (B7)
17. **Scaled to importance.** Is the move's size, value, duration and screen share in the right rank against Vee's other moves (stride < tap jump < dash < double jump < brake < heavy land < charged < ultra)? Light moves stay light? (E7, G5)
18. **Freeze, sound, camera together** (moves with a freeze). Are all three on the contact frame, does the world keep moving through the freeze on the real clock (a 2-4 f freeze is invisible in a 60 fps clip: check the `Time.freeze` call and the real-clock cue times in the timeline), does the freeze length match the weight, and is the camera back at rest within about 15 f below an ultimate *(measured: D13 +15, D14 +14)*? (G1-G4, H1)
19. **Residue reads and leaves.** At the play camera, can you see what the place keeps, and does it leave by fading value then alpha, never popping? Strips end early: look at +2 s and +4 s after contact, or answer only for the clip's length and say so. (J1, J4)
20. **Restraint.** For each layer, can you say what it tells the player that no other layer does? Would cutting it lose anything? Are there at most 3 effect layers on screen at once on locomotion and medium moves (usually 1-2 on instant moves) and at most 4-5 on heavy and ultimate *(measured: D04, D05, D07, D08)*? (E8, F6)

## Record

| # | Move | Q | Y/N | Frame(s) | Note |
|---|---|---|---|---|---|
| | | | | | |
