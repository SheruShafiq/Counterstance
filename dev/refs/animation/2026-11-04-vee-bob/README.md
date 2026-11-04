# Vee's bob back, and the charged sprint's burst harder (2026-11-04, FB-1218, FB-1220, FB-1221)

The user, in play: "Vee at base walk/jog speed is a bit too stable, feels weird, the little bit of bobbing around she used to do looked
nice"; "Her full speed run is also looking a bit too stable"; "her impact on charged sprint ... feels a bit weaker".

**What changed, measured** (`node dev/tools/run.mjs dev/scenarios/vee-bob.js`, the same scenario on 312c4505's exported tree and today's):
the hips' rise and fall per stride, peak to peak.

| gait | 312c4505 (before the redesign) | HEAD before this pass | now |
|---|---|---|---|
| walk, sheathed / drawn | 5.0 / 5.0 cm | 1.6 / 1.6 cm | 5.8 / 5.5 cm |
| run, sheathed / drawn | 6.2 / 6.2 cm | 1.6 / 1.6 cm | 6.4 / 6.3 cm |
| sprint | 8.2 cm | 8.2 cm | 8.2 cm (the first pass's skim, restored in 3e92e612, untouched) |

The redesign (26d91fcb) set her hips' height flat with a 1.6 cm sine; the gait's own rise and fall now rides on the redesigned line
(veemove.js locoRun), everything else of the redesign kept. The sides' sway, the roll and the turn measured the same throughout.

**The burst** measured the same on both trees (19 m/s on release, the camera 7.1 to 9.2 m back over half a second): its code was unchanged
since 2026-10-10. Made harder on purpose: the punch in and the camera's kick up by half, Cam's heavy-hit jolt, speed lines out of where she's
headed, a wider ring and crack (all under Motion effects). Not sheeted: feel it in play.

Strobes, one body each 1/15 s over a stride from the side; each sheet's rows are 312c4505, HEAD before, now: `cmp_<grip>_<gait>.png`.
