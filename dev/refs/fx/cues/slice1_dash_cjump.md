<!-- the cue sheet, as written (scratch/vee_moves/fx/d1/cues.txt) -->

```text
VEE MOVEMENT FX: CUE SHEETS, SLICE 1 (dash, air dash, charged jump). Hub, 2026-12-07. Built on d0/research.txt.

THE DIRECTOR'S STANDARD (verbatim)
"good FX isn't a million particles, but it's a well choreographed well timed movements and flow of many moving parts that all need to
compliment the animation and the sound."
Earlier: "weird incoherent golden lines spawning out of nowhere ... no style or intent ... simple spawn or despawn"; then, on the last build:
"our FX and particle work around movement remains very minimal"; "The air dash dust fart looks even funnier now that it's smaller and browner."

WHAT d0 FOUND, AND WHAT THIS SLICE FIXES
Every move fires all its effects on ONE frame and then nothing through the compression, the peak or the recovery. That is "spawn or
despawn". The fix is not more particles: it is the same few elements placed on the move's own beats, in four phases:
  WIND-UP (the body loads) -> BURST (one dominant shape, on the contact frame, with the sound) -> TRAIL (follows the body) -> RESIDUE
  (what the place keeps, and the body settling).
Rules taken from the craft research: one primary shape per move with the highest value and a clear silhouette; secondary layers quieter
and 2-4 frames behind it; the peak inside the first quarter of the effect's life; never a linear fade (ease out, the fall-off keeps
moving); highest white reserved for the 1-2 frame flash; size matched to the move's importance; settle timing before polish.

THE LANGUAGE (from Storyboard.md and the GDD, all canon)
Weight is "the force you convert". "She takes her stance and begins to charge, and the lights sag toward her" (scene 40). "Her first
scorch mark" (scene 28). Weight is "sold by the dark, the key light, the sound". So:
  LOADING  = the world leans toward her: the scene darkens, bright pixels pull toward her, her hair and trousers are drawn down and in,
             loose matter creeps inward along the floor, her seams fill from the boots, the floor dents under her.
  RELEASE  = it all reverses in a few frames: light back with an overshoot, a key light from the floor on her, a pressure front that
             bends the picture as it crosses the floor, the held matter thrown outward, white light through the cracks.
  TRAIL    = her own lights drawn out by speed: eyes, seams.
  RESIDUE  = a dent and a scorch that stay for seconds, cracks cooling to cool grey, dust settling, her seams draining, hair and cloth
             overshooting and coming to rest.
  IN THE AIR there is no floor: the suit vents. Thin hard jets from ports on her calves and back, opposite the move.
Nothing gold or warm. No soft brown dust anywhere on Vee. Nothing born in empty air except vapour leaving a port on her suit.

PLUMBING FIRST
1. VeeMove.cue as proposed in d0 section D: a sheet per move, anchors press / contact / deep / peak / full / tier / release / land / end,
   frame offsets, clock 'real' or 'game', and a log [frame, move, cue]. 'real' cues play through hitstop so the picture stays with the sound.
2. Small tools the sheets need (all rated SMALL in d0): FX.darkHold (0..1, respects the flashes/softDark settings); the bright-pixel
   streak aimed AT her with an inward sign (the "sag"), plus an inward pinch term; a point force (attract/repel, pos, strength, radius)
   on her hair strands, her trouser cloth and FX particles; Vee's eye trail (unskip dress.js:4708, restyle white, short); calf and back
   vent ports on the suit (a point + direction per frame, a faint dark detail at rest, a white core for the frames a jet fires); a thin
   hard-edged vapour jet (toonDust/cloud tuned: a needle, not a puff).
3. Gate the shared layers off for Vee on the moves in this slice as each is re-authored: movement.js:744 (the brown puff: on Vee it
   must never fire, ground or air), and the shared take-off/landing dust and sparks on the charged jump (movement.js:234, 384's FX only,
   1480-1482). Other heroes unchanged.

Frames are game frames at 60 fps unless marked (real). Offsets are from the named anchor. Strengths are starting points: tune by eye at
the play camera, keep the ORDER and the frame relationships.

=====================================================================
1. DASH on the ground (standing, moving, side)        importance: medium, frequent. No dark, no impact frame. Lean and exact.
=====================================================================
Measured: press +0; state/contact +1 with say('dash'); hip lowest +4 (moving) or +10 (standing); ends +10. The dash camera is loved:
do not add, remove or change any camera event.
 press   +0        seams: 0 -> 1 in ONE frame (the only anticipation an instant move gets)
 contact +0        PRIMARY: the floor discharge star at the push foot, opposite the dash, drawn whole on this frame, peak now, cooling
                   white -> cool grey over ~25 f with an ease-out (keep 26ef3636's look). FX.keyLight at the push foot for 2 f so the
                   floor light really lights her legs and the slab.
 contact +0        calf vents fire: two needle jets opposite the dash, 0.4-0.6 m, full length in 1-2 f, dissolving from the port end
                   outward by +9. Quiet beside the star.
 contact +1..+8    TRAIL: seam streak (as now) and the eye trail, both tapering; the eye trail closes by +12.
 contact +2        SECONDARY: the toon dust kick and chips leave the push foot 2 f AFTER the star, thrown along the push, 4-5 hard
                   shapes, biggest first, gone by +16. (Now they share the star's frame.)
 contact +2..deep  her hair and trouser hems are thrown back along the dash by the point force (a short impulse, not a hold)
 deep    +0        one small floor ripple (a refractive band, not a drawn ring) leaves the push point: the pressure of the push,
                   arriving as her body is lowest. Small: it should be felt more than seen.
 end     +0        RESIDUE: the plant foot's short scuff (toon, 2-3 shapes, 8 f) and a pale scuff mark (ttl 0.5 s) where she stops;
 end     +0..+8    seams drain from the hips DOWN to the boots over 8 f (never snap off); hair and hems overshoot forward and settle.
 A dash that becomes a sprint start keeps its driveKick set at 'end' as it is; just make sure it lands on 'end +0', not before.

=====================================================================
2. AIR DASH                                           importance: medium. No floor, so no dust of any kind.
=====================================================================
Measured: press +0; dash +1 with say('airDash') + say('dash'); ends +10; lands ~+28.
 press   +0        seams 0 -> 1 in one frame; back and calf ports show their white core
 contact +0        PRIMARY: the vent jets, opposite the dash direction (in 3D: a downward dash vents up): two calf needles and one
                   from between the shoulder blades, 0.8-1.2 m, full length in 1-2 f, hard-edged, white, thin. They stretch for 3 f,
                   then dissolve from the PORT end outward by +12, so the tails are left hanging where she kicked off.
                   FX.keyLight on her for 2 f (her rim pops).
 contact +1        a pressure ring: one refractive ripple/shockwave band centred on her, small, expanding across the dash axis,
                   gone by +10. A bend in the picture, not a drawn line.
 contact +1..+8    TRAIL: eye trail; the seam flash DECAYS over 8 f (now it dies in 2); hair and trousers thrown back by the impulse
 contact +3..+20   RESIDUE: the jets' tails break into 4-6 small hard flecks of vapour that stay at the kick-off point in the air
                   and fade by +20. They mark where she left from.
 end     +0        hair and hems overshoot and settle; seams drain down over 8 f
 CHECK at the play camera: the jets must read as needles from her suit, never as a puff. If a still at play distance shows a cloud,
 thin and shorten them; if they still read as a cloud, cut the jets and keep the ring, the light, the trail and the cloth.

=====================================================================
3. CHARGED JUMP                                       importance: high. The full ladder. The staged cracks are liked: keep their shape
                                                       and timing ("simple and cool").
=====================================================================
Measured: hold +0; crouch +13; coilStrain loop from +14 (to 1.0 at +70); stages at +20 +27 +35 +42 +47 (cracks + a camera kick each);
seam flash +47 but SOUND coilFull at +49; tiers +73 and +97 (jumpTier, trauma, shards); release +101 with a 0.044 s hitstop (+101..+103)
and jumpLaunch + coilRelease; apex +141. Short hold (22 f): one stage, release +23, no hitstop.

 WIND-UP, continuous from 'crouch' to 'release', all driven by the charge level c (0..1 at full, then a step per tier):
   the dark      FX.darkHold: 0 -> 0.30 at full, 0.45 at tier 1, 0.60 at tier 2. It does not glide: it STEPS down a notch on each stage
                 frame, with that stage's cracks, kick and strain, and eases between. She and the floor light stay readable.
   the sag       bright pixels pull toward her boots (the inward streak + pinch), strength with c. This is "the lights sag toward her".
   the pull      her hair and trouser hems are drawn down and in toward the floor point (the point force, with c); the hanging pebbles
                 (as now) lean inward; from stage 2, low toon dust motes are born at the crack tips and creep INWARD along the floor to
                 her boots, 6-10 alive at a time, each dying at the boot. Inward flow is the whole read: nothing drifts outward
                 during the charge.
   her lights    seams climb with c (as now) and breathe; the eye glow rises with c
   the floor     a shallow dent under her (Impact disc, small E) that deepens a step on each stage
 stage   +0      (each of the five) the existing cracks and kick; on the same frame the dark steps, the pebbles jerk 5-10 cm inward,
                 one short inward pulse of the pinch. One beat, many parts moving together.
 full    +0      = the frame of SOUND coilFull (+49, not +47): the lock. Seams flare for 2 f, pebbles snap to the floor (as now),
                 the eye glow flares, one stronger inward pinch, the creeping dust stops dead for 4 f, then resumes. Everything holds.
 tier    +0      (+73, +97, with jumpTier): the dark steps, the dent deepens, seams one step brighter, an inward pulse; the existing
                 shards. Each tier is the 'stage' beat again, bigger.
 RELEASE, on the REAL clock so it plays through the hitstop in step with the sound:
 release +0 (real)  only if c reached full: one impact frame (1 f, the black/negative style; inside the 3-a-second budget and the
                    flashes/inkFrames settings). Seams drain down her legs in ~5 f (real).
 release +1 (real)  PRIMARY: white light through the WHOLE crack web, drawn whole at once (as now), FX.keyLight at the floor point
                    lighting her from below for 3 f. The dark releases to 0 on this frame and the bloom overshoots for 3 f: the
                    lights that sagged spring back.
 release +2 (real)  the pressure front: a refractive floor ripple running out to 4-6 m in ~10 f, plus FX.shockwave; the sag reverses
                    (bright pixels pushed outward for 4 f)
 release +3..+8     SECONDARY: everything that was held is thrown: the pebbles and the creeping dust go OUT radially (the pull's
                    mirror image), slab chips up, the toon ring. 2-3 f behind the light, biggest shapes first.
 release +2..+12    her hair and hems blown down and out by a repel impulse, then streaming as she rises
 TRAIL, rising      eye trails; her leg seams hold an afterglow that fades over 10 f (not dark at once); for ~8 f a thin column of
                    toon dust is drawn up after her from the dent (0.5-0.8 m tall, narrow), then falls back.
 RESIDUE            the dent stays with a cool-grey scorch on it (ttl 3-4 s, "her first scorch mark"); cracks cool white -> grey in
                    ~0.5 s and stay dark as now; a thin dust ring drifts out and settles by release +40; pebbles bounce to rest.
 SHORT HOLD (released before full): the same sheet scaled by c: dark at most 0.12, no impact frame, no pinch pulse, a small front.
 A tap jump is NOT in this slice.

EVIDENCE (kept small), in scratch/vee_moves/fx/d1/
- The cue log per move (frame, cue) from the runner, beside the sound and camera lines from d0, as one text timeline per move.
- Per move: one strip at the play camera of the frames where cues fire (labelled with the cue names), and clips at 1x and 0.25x.
  For the charged jump also an effects-off clip of the same take.
- The numbers: frame time before/after at the charged release and at a dash; root/yaw 0.00 mm; Sound.* call logs identical; WebGPU and ?gl=1.
- Rest pose unchanged apart from the ports (show a close still of the ports at rest: they must not read as new decoration).

```
