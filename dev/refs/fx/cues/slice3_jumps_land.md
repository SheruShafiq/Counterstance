<!-- the cue sheet, as written (scratch/vee_moves/fx/f1/cues.txt) -->

```text
VEE MOVEMENT FX: CUE SHEETS, SLICE 3 (plain jump, double jump, landings). Hub, 2026-12-08.
Built on d0/timelines.txt (lines 621-703, 837-915) and the approved language of d1/cues.txt as shipped in 9d6879f6 / 9366449d / 98234e0e.

WHERE WE ARE (the director, verbatim)
On the charged jump: "jump charge FX and SFX work is incredible". On the rebuilt ultra sprint: "ultra sprint particle work and everything together
with the animation and what not looks ABSOLUTELY fantastic". The standard: "good FX isn't a million particles, but it's a well choreographed
well timed movements and flow of many moving parts that all need to compliment the animation and the sound."
So the language and the structure are confirmed. This slice carries them to the moves that still fire everything on one frame.

LOCKED, DO NOT TOUCH
The charged jump's hold and release (SHEETS for the charged jump, its sound, its cracks). Every camera event. Every Sound.* call (the call logs
must come out identical). All animation and poses. The restored SpeedFX layers and dash afterimages. The sprint charge and ultra launch sheets.

THE RULE ON EXISTING EFFECTS (learned the hard way on bd9e6982)
Nothing that draws today is deleted in this slice. Each existing element is either kept as is, RESTYLED into the language (cool white / cool
grey, hard edge, eased), or RE-TIMED onto a beat. One exception, already agreed with the director: no soft brown puff on Vee (movement.js
471/481/496/510 FX.dust on her landings) - its place is taken by hard grey toon dust on the same beat. List every element you restyle or
re-time in the report, with its line, so the director can ask for any of them back.

SCALE BY CONTEXT (the director: intensity is "context/speed and ground dependent")
A tap jump is frequent and small: it gets little, but what it gets is on the beat. Landings scale with the impact speed the game already
measures (land(_, v): 9.4 light drop, 11.4 a plain jump, 14.1 a double jump, 26.3 the 9 m fall). Use k = clamp((v - 8) / 18, 0, 1).
No darkening, no ink frame and no hitstop anywhere in this slice; those stay reserved for the charged moves.

Frames are game frames at 60 fps, offsets from the named anchor. Strengths are starting points; keep the ORDER and the frame relationships.

=====================================================================
1. JUMP (tap; standing and from a run or sprint)      importance: low, very frequent
=====================================================================
Measured: press +0; launch +3 with jumpPush(0.3 standing, 0.65 sprint) and the existing take-off set (2 discharges, toon dust, chips, 5 sparks
#cfe0ff, punchZoom); apex +23; lands +43.
 press   +0..+2    WIND-UP: boot and calf seams only climb 0 -> 0.6 over the 3 frames she loads (now nothing happens until +3)
 launch  +0        PRIMARY: the two floor cracks at the push foot, drawn whole on this frame, size with jumpPush (as now). Leg seams drain
                   DOWN into the floor in 4 f from here (the light leaves her through her boots as she pushes).
 launch  +1        SECONDARY, one frame behind: the toon kick and chips, thrown opposite the take-off (straight down-and-out standing;
                   back along the run from a sprint), 3-4 hard shapes, biggest first, gone by +14. The 5 sparks: restyle cold white,
                   3 of them, same frame as the kick.
 launch  +1..+8    TRAIL: for ~6 f two or three thin grey flecks are drawn up after her heels (10-25 cm) and fall back; hair and hems
                   are pulled down by the rise and overshoot at the apex (cloth impulse only, no hold).
 apex              nothing fires. Seams are dark by here.
 From a sprint: the restored SpeedFX keeps running through the jump as it does now; do not add to it.

=====================================================================
2. DOUBLE JUMP                                        importance: medium. In the air, so no dust and no floor light.
=====================================================================
Measured: press +0; +1 seam flash, airSnap, zoomBlur, punchZoom, kickDir (all kept); apex +15; lands +38.
Same family as the air dash (pressure disc, rim flash, afterimages), turned to point down.
 press   +0        leg seams 0 -> 1 in one frame
 contact +0 (=+1)  PRIMARY: one pressure disc under her soles, flat to the ground, ~0.9 m, the air dash's disc turned 90 degrees
                   (refractive on WebGPU, its thin white rim on ?gl=1). 2-frame body rim flash lit from below (the air dash's vRimFlash,
                   key light under her feet).
 contact +0        one short hard needle straight down from her soles, 0.4-0.5 m, full length in 1-2 f, dissolving from her end by +8.
                   If it reads as a puff at the play camera, cut it and keep the disc.
 contact +0..+5    three afterimages left at the kick-off point, the dash's 'afterimages' cue at a wider spacing (0.03 s), same colour
                   rule as the dash. They mark where she kicked from.
 contact +1..+10   TRAIL: leg seam streak tapering; hair and hems snapped down, then streaming.
 contact +3..+18   RESIDUE: the disc breaks into 4-5 small hard flecks that hang at the kick-off height and fade by +18. Seams drain
                   upward-out over 8 f, dark by the apex.

=====================================================================
3. LANDINGS (every landing: drop, jump, double jump, air dash, after a charged jump, the 9 m fall), scaled by k
=====================================================================
Measured: contact +0 with land(_, v) + pivotPlant and today's whole set on that one frame; hip lowest +3 (light and plain jumps),
+17 (heavy, state 'stumble' until +37). Today nothing fires through the absorb.
 contact -5..-1    WIND-UP (only if a cheap time-to-floor estimate exists from her height and fall speed; if not, skip this line and say
                   so): boot and calf seams rise 0 -> 0.4 + 0.6k as she braces.
 contact +0        PRIMARY, with the land sound: the floor answers under both feet, drawn whole on this frame.
                     k < 0.15  (small drop)   two short ticks of light at the soles, no web
                     0.15-0.5  (jumps)        a small star, as the existing landing discharge
                     > 0.5     (big falls)    the full web, a dent (Impact disc) and, from k > 0.8, the pale pock mark (ttl 3.5 s)
                   FX.keyLight at her feet for 2 f when k > 0.3. Seam light jumps to the boots on this frame.
 contact +1        k > 0.6 only: one pressure ripple runs out along the floor, 2 m + 3k m in ~10 f (the charged release's ripple, smaller).
 contact +2        SECONDARY, two frames behind the light: hard grey toon dust thrown low and outward (3 shapes at k=0 up to 12 at k=1,
                   biggest first), chips up. Landing with ground speed: biased forward along her velocity, not a ring.
                   The existing shards and the streaks at movement.js:206 (#d8ccbc beige, #e8f2ff): keep them, restyle to cool grey /
                   cool white, start them on this beat, ease them out (no linear fade).
 contact +0..deep  THROUGH THE ABSORB: the seam light climbs from her boots to her hips as her knees bend, arriving at 'deep' (the
                   landing going into her: the mirror of the jump, where it drains out through her boots). Hair and hems slam down and
                   overshoot.
 deep    +0        k > 0.6 only, the second beat the heavy landing has never had: 2-3 crack tips grow one more step, a small low
                   dust curl leaves her knee or hand side, and the web starts cooling white -> cool grey from this frame (not before).
 deep    +0..+10   seams fade from the hips over 10 f (never snap off).
 RESIDUE           cracks cool and stay dark as now; dust settled by contact +40; the dent and pock stay where k says so.
 The landing after a charged jump uses this sheet. The charged jump's own hold and release stay exactly as they are.

EVIDENCE (small), in scratch/vee_moves/fx/f1/ev/
- Per move one strip at the play camera, two rows: HEAD before / after, the frames where cues fire labelled with the cue names.
  Moves: jump_stand, jump_sprint, double_jump, land_light, land_heavy, and one landing after a charged jump.
- Clips at 1x and 0.25x, chase and side, for double_jump and land_heavy.
- The cue log per move beside the sound and camera lines (one text timeline each).
- Numbers: frame time before/after at a plain jump and at the heavy landing; root/yaw 0.00 mm; Sound.* logs identical; camera calls
  identical; WebGPU and ?gl=1.
- The list of every existing element restyled or re-timed, with its line.

```
