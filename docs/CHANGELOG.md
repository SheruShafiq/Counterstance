# Changelog

Newest first. Each pass lists what changed, why, and how it was checked. "Checked" means scripted runs and captured frames unless it says played. Audio is measured, never heard.

## 2026-09-25 · The Flame Dance, played: you make every cut

- **Asked:** "The flame dance or dragon dance, whatever it's called, also needs a lot of work, it's not nearly as satisfying as one would want." Offered three drivers, the user chose "you make every cut". On returned shots: "bullets do damage, blades don't" (which is how it already worked).
- **Why it fell flat:**
  - The hero teleported between enemies every 0.12 s (no travel to follow).
  - The cuts didn't touch anyone (all damage waited for the end).
  - The dragon was a still drawing of fire lines.
  - Automatic camera orbits and two dark silences took about a second.
- **Change** (`js/counters.js`, GDD 6.2): `kaguraDance`, `kaguraCut`, `kaguraHit`, `kaguraKindle` and `kaguraDragon` replace the old sequence.
  - A cut per attack press: a visible dash through the target, afterimages, a hanging ribbon of fire, and a real hit.
  - A kindle beat (the ribbon igniting tail to head).
  - A dragon that flies the danced path (`spineAt` walks it) and burns what it touches.
  - A side glide for the dragon shot, and the camera's blend home. `Cam.fovX` now also serves the Flame Dance.
- **Checked:**
  - 15 Weight, 5 dojo enemies, a press every 0.3 s. At 45% per cut every cut killed (even the brute), leaving the dragon nothing, so cuts went to 30%.
  - Frames of the cuts (colour frames on kills), the dragon at 14%, 45% and 80% of its flight (seen side-on, snaking across the arena), and the camera home.
  - With no presses at all, it gives up after 2.5 s and still sends the dragon (3.9 s total).
  - No errors. Sound unheard.

## 2026-09-25 · Original ending music, no damage from parries, a new bullet parry

- **Asked:**
  - The user has no rights to the two ending songs: "remake something similar". Suits run on fusion micro-reactors (a correction). Letting go of the finale hold overloads the reactor and kills the survivor. Timings come later.
  - "Why are enemies taking damage while I'm auto parrying them?"
  - They don't like the bullet-parry sound.
  - They loved the varied parry animations and the ground cracks under a charged jump.
- **Change:**
  - **`js/music.js`** (new): a synthesised orchestra, a sequencer and an offline renderer. The instruments are piano, strings, a staccato ostinato, choir, brass, a distorted power-chord chug, bass, bell, kick, snare, hat, taiko, timpani, crash, a braam, a riser, a heartbeat and a drone. Two original songs are written to the references' shape (RESEARCH): **Vow** (4:47) and **The End** (2:55).
    - In the playground, J cycles off, Vow, The End.
    - `Sound.ctx` and `Sound.musicIn()` are exposed for it.
  - **Parries do no damage** (GDD 6.1b). The attacker's recoil chip, the beam owner's chip and the tier-3+ damaging burst and tier-5 crescent are gone (the burst's ring stays as a flourish). Parries still stagger and break posture.
  - **The bullet parry, rebuilt:** a short, bright steel ring, a hard crack, sparks, a small punch, and the round tearing away as a falling noise whizz. The two thin sine whistles are gone. The "returned" sound (`reflect`) is now a torn-air fwip, not a sine "pew".
  - LORE 22 and 24 corrected; QUESTIONS 27, 32 and 33 answered.
- **Checked:**
  - **Music:** rendered offline in 20 s chunks, then checked.
    - The first render had no dynamics (−9 dB throughout), a "silence" that wasn't (held notes and reverb rang through it), clipping, and half its energy below 120 Hz. That's why the songs gained a volume shape, hard cuts on the bus, a lighter low end and headroom.
    - Now: Vow runs −25 → −18 → −10 → −25 (the breath) → −10 → −9 dB RMS. The End runs −11 → −16 (the thinning) → −9, with true silence (−120 dB) from 1:59.1 to 2:00.0.
    - The MP3s sent to the user peak at −4.4 dB.
  - **Parries:** 14 s of auto-parried barrages from a dancer, a ronin and a brute (43 parries, up to tier 4) left all three at full health. A gunner still died of its own knocked-back rounds (open question above).
  - `ricochet` peaks at −13 dB, next to the light parry's −6 dB. No errors. The music is unheard by me.

## 2026-09-25 · The Star: a bigger end and steering

- **Asked:** the user loves the Star ("absolutely in love"). Two wishes:
  - At max charge the tip's impact is so far away they can barely tell what happened.
  - They want to change direction while charging, or they could miss.
- **Change:**
  - **The far end** (`starBlast`) is now a nuke. It's sized by its distance from the camera (radius at least 20% of that distance), and it sits high enough to clear the walls and roofs in between:
    - over-bright colours that burn through the fog;
    - a climbing fireball, a four-pointed star, three sky rings and two ground rings;
    - a column of light, debris, and smoke.
  - A new `starBlast` sound: a boom delayed by distance (up to 0.35 s), with a low roll and a tail.
  - After the strike, the side shot drifts its aim down the line so the far end is in frame.
  - **Steering:** during the Star's charge the mouse turns the aim, and the side shot orbits with it. A/D are faster (1.8 rad/s). The camera's yaw follows the aim, so it glides home behind wherever you aimed.
- **Checked:**
  - A 4.8 s charge (213 m). The tip was on screen at x 0.41. Blast frames at 0.05, 0.25, 0.45 and 0.8 s: the first version was hidden behind the dojo's outer wall, which is why it was raised.
  - Steering: 0.5 s of mouse gave 34°, 0.5 s of A gave 52°, and the camera came home aligned with the aim.
  - `starBlast` at full volume peaks at −0.3 dB, RMS −9.7 dB. No errors. Sound unheard.

## 2026-09-25 · The finale, settled (docs only)

- **From the user:**
  - Every suit is permanently powered by a mini black hole.
  - The wife survives canonically, though either is fine.
  - The finale is semi-scripted: the alien's barrage is auto-parried while "I'll never stop loving you" plays to its end, then a hard prompt to Counter. The player holds it for the length of "Absolute Rage" through the cutscene, then the grand Counter. The survivor walks into nothingness, and the credits roll over snap cuts of the ship, the flight to Earth, the arrival and the warning.
- **Logged:** LORE 22–24, RESEARCH (the songs as used), QUESTIONS (28 answered; 32–33 new; 27, the songs' rights, still open). Nothing built.

## 2026-09-25 · The Star, played, not watched

- **Asked:** the user tested the Star and it didn't work. It was jumpy (camera cuts), the pose didn't match the charge, and the attack ran out of their control. "The whole game's philosophy is that all actions are player driven." They wanted the blade to lengthen and grow like Saber's while charging, and to fire in front the moment the charge is let go. They wanted the arms and blade raised like Saber, and a ginormous blade of light striking down the whole field in front. No long, pointless silences: silence only works paired with visuals that sell the anticipation.
- **Change** (`js/counters.js`, `js/player.js`, `js/anims.js`, `js/render.js`, `js/audio.js`; GDD 6.2):
  - **The old sequence is gone:** command, kindling, pillar, gathering, name, beam, star shot, quiet (about 9 s of cuts).
  - **The hold is the Counter:**
    - A new raised pose, `STAR_RAISE` (via `procGatherStar`). It leans back and sinks as the blade grows.
    - A blade of light (`starBlade`: halo, tapering body, core, energy racing up) grows continuously with the hold (`starShape(t)`).
    - The reach is shown on the ground, and A/D steer the aim.
  - **The camera:** a side composition (`starCine`) that glides in and pulls back as the blade grows. A new blend-out means leaving any composed shot now glides back to the player camera instead of snapping (this helps the other Counters too). Also new: `Cam.fovX` and `Cam.lift`.
  - **The release** (`starSwing` clip, about 1 s): a 0.14 s breath at the top (silence with the blade blazing), the swing with a hanging arc, then the strike. The strike brings a colour frame, a travelling eruption down the line, hits as the front passes, a strobe, the star glint at the tip, and a burning scar.
  - **The sound:** `starHum` is now three layers: the chord (climbing), light rushing in (pink noise through a band that rises from 300 Hz to 2.9 kHz), and a heartbeat throb that quickens from 1.1 to 3.7 Hz. There's a new `starSwing`.
- **Checked:**
  - Frames of the hold (0.1–4.5 s) and the release (0.05–0.7 s), cropped on the pose.
  - The first build blew the frame out with glow and read as one vertical column from behind the shoulder. That's why the halo was cut and the camera moved to the side.
  - Runs: a tap is 11 m, 2.5 s is 75 m, 5 s is 213 m. Each release takes about 1.05 s. 4 of 5 dojo enemies were hit on a 2.5 s hold (the fifth stood 11 m off the line).
  - Abandoning a gather returns the camera. No errors.
  - Levels: `starSwing` peaks at −3 dB, `starBeam(1.8)` at −0.2 dB. The full `starHum` was −9.5 dB RMS and was cut by about 3 dB. Sound unheard.
- **Also logged:** the user's final Counter and its two songs (LORE.md, RESEARCH.md, QUESTIONS.md).

## 2026-09-25 · The Counter ladder, the user's way

- **Asked:** it was confusing which Counter happens. The user's design: the Weight picks it (6 Release, 12 Flame Dance, 22 the Star), and charging makes it bigger. For the Release, damage and range with a growing dome and a brightening blade. For the Flame Dance, more cuts and targets at any distance. For the Star, a front-facing nuke whose length, size and loudness grow with the charge.
- **Change:**
  - `counterForm` depends on Weight only, and `RELEASE_MIN_DEBT` goes from 3 to 6.
  - The name shows at gather start.
  - The Release gets a dome indicator at its exact reach.
  - The Flame Dance targets the nearest `2 + level` enemies at any distance, does `4 + 2×level` cuts, and marks its targets during the gather.
  - The Star fires straight ahead (it no longer aims at the enemies' centroid), is `50 + 25×level` m long and `2 + 0.6×level` m wide, and `starBeam(vol)` scales its length and loudness. Its footprint is drawn during the gather.
- **Noted:** the user loved the charged sprint's rain turning horizontal and glistening around the hero. It's an accident of the world-space wind streaks; keep it.
- **Checked** (5 enemies in the dojo):
  - 8 Weight: Release at levels 1 and 4, reach 13.8 m and 20 m.
  - 15 Weight: Flame Dance, 6 cuts on 3 targets at level 1 and 12 cuts on 5 targets at level 4.
  - 25 Weight: the Star, 75 m by 2.6 m at level 1 (volume 0.58) and 175 m by 5 m at level 5 (volume 1.10).
  - Gather frames for all three. No errors.

## 2026-09-25 · The dive's wave, made to read

- **Asked:** the user loves the dive, but wanted the camera to pull back for the energy wave and the wave to be more prominent: "I can't tell what I just did after max charging."
- **Change:**
  - **At release:** a hitch that scales with the charge, a flash, a column of light off the blade, and a "WAVE · LEVEL n" readout in the playground.
  - **The wave:** now a travelling wall of light (five stacked glowing rings) that sweeps outward steadily over 1–2 s, with the ground bursting up in shards, dust and sparks along its front. It hits enemies when it reaches them, not all at once.
  - **Camera:** it pulls back (at least 7.5 m + 1.3 m per level) and widens (+8° + 2° per level) for about 2 s.
- **Checked:** at level 6, the camera went from 9.1 to 12.4 m and the FOV from 70° to 82°. Frames at 0.12, 0.35, 0.6 and 0.9 s (ink, then the column, the wall and the cracks). After the first frames the expansion was slowed so the wall stays readable near the hero.

## 2026-09-25 · Combat pass 1: the deflect by class, the dojo, three Counters, the dive's aftermath

- **Asked:**
  - Start combat with the parry.
  - Vary the parry animations, with alternatives for big attacks and for gunshots and beams, each with its own sound and effects, built on everything studied. Style over realism, but weight, momentum and force.
  - Build all three Counters: the existing Release, Hinokami and Excalibur.
  - Mid-pass, the user asked for the dive's second wave to be sold properly: a slow, stylish exit, and a second charge on C.
  - The user loves the sound of falling from a huge height (a 2 km jump).
- **The deflect** (`js/deflect.js`, GDD 6.1b):
  - `Combat.answer` classifies each blow (light, medium, heavy, bullet, shell, beam, bolt, wave) and routes the look and sound through `Deflect.fx`. Pressed and carried are still identical.
  - 15 new poses: rise, cross, hang, bind, cut, roof, ground, flick, cleave, bolt, wave, and the beam hold.
  - New sounds: `parryMedium`, `parryHeavy` (a silence cut, then the clang, a low bell, a slam), `ricochet`, `cleave`, `beamGrind` (a flanged loop), `beamTick`, `zap`, `cleaveGround`.
  - A new **colour impact frame** mode: the world one flat colour, figures in ink, white lines.
  - Held beams split around the blade, push you back, and stay dark. Caught lightning leaves veins crawling over the body.
- **The dojo** (playground station 0):
  - Call sparring partners with T, Y, U, I, O, P; clear with H.
  - A readout above the hero shows each parry's class and timing ("+42 ms" after the press, a negative value if the press came late in the grace window, or CARRIED).
  - Arena tutorial prompts are kept out of the playground.
- **The Counters** (`js/counters.js`, GDD 6.2): the ladder, as above.
  - Release is unchanged.
  - Flame Dance: breath, sun, dance, silence, dragon.
  - The Star: command, kindling, pillar, gathering, name, beam and strobe, star on the horizon, quiet.
  - New sounds for both: `starChord`, `starHum`, `kaguraSun`, `kaguraSlash`, `kaguraBed`, `dragon`, `starCommand`, `starIgnite`, `starPillar`, `starWhistle`, `starBeam` (two flanges crossing, like the clip's lattice), `starShimmer`.
  - Counter sequences run their particles at full speed (`fxRate`); the Release keeps its quarter speed.
- **The dive's aftermath** (GDD 1.6):
  - A buried-blade pose (`HERO_BURIED`).
  - Hold C to charge the wave through 6 levels, with the growl, streaming energy, glow and cracks; release to dig deeper and erupt.
  - Otherwise, a slow pull-out (`swordPull`, 1 s). It's cancellable after a beat.
- **Checked:**
  - All eight deflect classes fire without errors, with frames of each.
  - Dive runs: charged to level 4 (buried → charge 2.6 s → dig with ink → pull 1 s → free), and plain (buried 0.7 s → pull 1 s → free), with frame sheets.
  - The three Counters in the dojo against a swordsman, brute, gunner and sometimes a second swordsman:
    - Release at level 2 took three of four down and left the brute at 4 HP.
    - Flame Dance at level 3 (2.3 s total) killed all.
    - The Star at level 6 (8.9 s total) killed all.
    - Frames of every phase.
  - Fixes after review: the star cross made bigger and brighter (three layers plus a halo), the name shot lit from the blade, the breath camera moved clear of a lantern.
  - No errors. Sound unheard.

## 2026-09-25 · No ink on wall kicks

- **Asked:** why is there an impact frame when you jump off a wall mid-run? Nothing weighty happens there.
- **Change:** chained wall kicks lose the ink frame, but keep their wall cracks, impact lines and camera kick.
- **The rule, now in GDD 1.0:** ink frames are reserved for weight (dives, hard landings, fall damage, tier jumps, the rush break).

## 2026-09-25 · The rush's feet: double cadence, smear arcs

- **Asked:** the charged sprint no longer sold its speed, because the feet moved at a human pace. The user pointed back to how fast Iansan's feet were compared with her normal run. (They also loved the slight camera wobble on footsteps, which comes from the camera following the hips' bob, and the new sounds on the charged run and the superhero landing.)
- **Measured:** her charged run in the user's clip at 20 fps completes a stride every 4–5 frames, about 9–10 steps/s, roughly double a sprint. Her feet leave swirling smear arcs.
- **Change:**
  - The rush row of `GAITS` now has short, snappy contacts (`A` 0.30, `duty` 0.17). The cadence is capped at 14.6 steps/s.
  - Each foot draws a 0.07 s smear arc as it whips round (`rushTrail`).
  - The footfall ring and footprint land on every other step, so the doubled cadence doesn't bury the screen.
  - This goes against the movement bible's "don't raise the cadence" rule. The user's reference wins.
- **Checked:** run 4.2 steps/s at 7.2 m/s; sprint 4.7 at 10.5; rush 9.3 at 15.9; burst 12.2 at 21.9. The feet stay locked, and a 60 fps side-on sheet shows the legs moving visibly each frame, with the arcs.

## 2026-09-25 · Sound profile round 2, more ink, more cracks, a fun camera

**Asked:**
- The dash sound was ill-timed or ill-sounding.
- The jump and dive sounds were too alike.
- The "jet" was disliked.
- Where are the loud deathly sound, the explosions and the speed sounds from the compilation?
- More ink impact frames, lasting longer.
- More particles, and more effects like the ground cracks.
- The camera fun everywhere.

The user loved the footsteps, the squash and stretch, the camera, the ink frames and the cracks.

**Studied:** the compilation's opening (a deathly 60 Hz harmonic drone), an explosion (a held, fluttering sub) and a speed pass (comb-filtered noise). See RESEARCH.md, round 2.

**Sound:**
- **New tools:** `flange` (comb-filter speed), `explode` (a held, fluttering sub under closing highs) and `diveDrone` (the deathly growl, a loop that follows fall speed).
- **The jet** is rebuilt on `flange`; there are no more saws.
- **The dash:** a snap on the frame of the press, a flanged tear falling from 1.4 kHz to 380 Hz, and a thump (−17 dB).
- **The jump:** it lost its whoosh (it was too close to the dive's): a thud, grit and a thump.
- **The dive:**
  - the start is a crack diving into the growl;
  - the growl runs the whole fall;
  - the swell is now followed by a silence cut scheduled *before* the predicted impact;
  - the impact adds an explosion.
- **Explosions** under the rush break, tier-3+ jumps, landings over 28 m/s and the dive's second wave.

**Visual:**
- **Ink frames** are longer (0.08–0.24 s) and on many more moments (GDD 1.0).
- **Ground cracks** from 16 m/s landings and from fall damage, plus dust and shockwaves.
- **Wall cracks** on wall kicks, hotter with the chain.
- **Glowing footprints** in the rush.
- **Gold cracks and lifting grit** while a charged jump winds.
- **Scorch lines** under dashes and wall-runs.
- **Embers** on tier-3+ jumps and dives.

**Camera:**
- a held roll (away from the wall on wall-runs, into a slide's steer, into a grapple swing);
- a slide drop and FOV;
- a wall-run FOV;
- a double-jump twist;
- a grapple kick toward the anchor;
- a mantle dip.

**Checked:**
- Frames of the wall-run roll (about 0.12 rad), a wall kick, a winding tier-2 jump, its ink frame, a landing, and a 30 m dive. No errors.
- Levels (peak dB): dash −17, dive start −20, a hard landing at 35 m/s −0.7 (RMS −16), explosion −0.8 (RMS −14), rush break −0.4 (RMS −12).
- Unheard by me: the ear test is the user's.

## 2026-09-25 · Juice pass: squash, blur, impact lines, and Fire Force sound

- **Asked:** more particles, more and heavier sound (the user sent a Fire Force effects compilation as audio), and the anime and game tricks: squash and stretch, camera tricks, post-processing.
- **Studied:** the compilation, as spectrograms (RESEARCH.md). Its signatures:
  - a constant sub bed;
  - drop-booms (a tone falling from 3 kHz to 40 Hz);
  - near-silence cuts before slams;
  - a rising harmonic jet roar;
  - crackle;
  - multi-second rumble tails.
- **Built:**
  - **The sound toolkit** (`chirp`, `tail`, `crackle`, `jet`, `swell`, `slam`), and every movement action rebuilt on it:
    - footsteps: a thump that grows with pace, plus a splash;
    - the jump: a push-off thud and the air rushing up;
    - the double jump: a fwump of air kicked down;
    - the dash: `dashTear`, the air torn open with a burst of jet;
    - the slide: `slideStart`, then `slideScrape`, a loop that follows speed with sparks crackling;
    - the wall kick: a crack and a drop;
    - hard landings: a slam sized by speed;
    - the rush break and tier jumps: a silence cut, a slam, a rising jet;
    - the dive: a swell timed to end exactly on impact (predicted from height and speed), then the drop-boom, the crackle and a long tail.
  - **Squash and stretch:** a spring on the rig scale (`Player.squash`, `sqFx`).
  - **Zoom blur:** a post pass (`FX.zoomBlur`).
  - **Impact lines:** `FX.impactLines`.
  - **Glowing ground cracks:** `Player.groundCracks`, refactored out of the dive.
  - **Rain crowns:** a splash on every footfall and landing.
  - **A hot scrape line** under the slide.
  - **Per move:**
    - camera lean into sideways dashes;
    - torn-air streaks on dashes;
    - a ghost and downward lines on the double jump;
    - impact lines on wall kicks;
    - wall-run footfall grit and sparks;
    - an ink impact frame on tier-5 jumps and dives over 45 m/s.
- **Checked:**
  - Frames were captured of the double jump, dash, tier-5 launch, hard landing, dive and slide. No errors with audio forced on.
  - Levels were measured offline (peak dB):
    - dive at 100 m/s −0.4, rush break −0.8, tier-5 jump −0.4;
    - hard landing −6;
    - dash −14, slide start −15;
    - double jump −18, wall kick −19;
    - jump about −22 after a boost (it measured −28 before the boost);
    - steps −34.
  - Sound is still unheard: balance by ear is the user's call.

## 2026-09-25 · The charged jump moves to Space

- **Asked:** "make the input charged space bar, not charged C".
- **Change:** on the ground, the jump leaves on the *release* of Space.
  - A tap is a full-height jump.
  - Held, it charges (free to full, then 3 Weight a tier).
  - A sprint or rush keeps running while it charges; only a slow charge crouches.
  - Coyote, air, wall, slide and dash jumps still leave on the press, and a jump at a ledge still vaults at once.
  - C is back to slide and dive only.
- **Trade-off:** ground jumps now wait for the release, so a tap's length of delay.

## 2026-09-25 · Feedback pass: charge cap, the rush holds, charged jump, gaits, walls

**Asked** (the user, after playing):
- cap the sprint charge at 5;
- the screen speed lines are distracting and move with the camera;
- the walk and sprint animations are awkward;
- a chargeable jump at 3 Weight a tier;
- the charged sprint's feel fades after a couple of seconds;
- no wall-running on the slide ramps;
- the double jump needs more height.

Also: animation should be stylised samurai work, with Demon Slayer as the reference. The user loved the effects, the sounds (a unique one per action), the wall-run and its carried speed, and the double jump.

**Changes:**
- **Charge cap:** five Weight at most (+6 m/s). A gold ring and a tick mark it full.
- **Speed lines:**
  - The screen-space lines no longer run during the rush or the dive, only as a 0.2 s blink at the break.
  - Instead, wind streaks are held in the world ahead of and around you, and you run past them. The dive already had its own.
- **The rush holds:** once broken through, `broke` keeps the rush on until the momentum breaks.
  - The burst bleeds at 1.5 m/s² instead of 6.
  - The camera holds at 8.4 m or more, and the FOV keeps its wide floor instead of following the speed back down.
- **Charged jump:** hold C on the ground (standing or mid-slide), then Space. It's free up to full, then 3 Weight a tier, up to 5 tiers. It has a crouch pose, a closing ring, and a sound and effects for each tier (GDD 1.4).
- **Double jump:** `DJUMP` 9.6 → 12.
- **Walls:** the sides of slopes now count as walls, so you can wall-run and climb on them (`World.moveBody` returns a pseudo-box with the slope's height at the contact point).
- **Gaits** (anims.js):
  - A new locomotion model from walk to rush. The cadence comes from the stance, so planted feet don't skate.
  - Runs have flight phases, knee drive and heel kick.
  - A stylised carry at each speed. The walk is slowed to 1.8 m/s.

**Checked:**
- Burned 5, bonus +6, burst 25 m/s.
- Rush timeline: over 7 s the speed bled 25 → 16.5 while the camera held at about 9 m and the FOV at about 77°.
- Double jump: peak 3.95 m, up from 3.1.
- Charged jump: 1.63 / 2.98 / 4.25 / 7.47 / 11.59 m (plain, free full, tiers 1 / 3 / 5), costing 0 / 0 / 3 / 9 / 15.
- A wall-run triggered on the side of the steep slope.
- Side-on frame sheets of the walk, run, sprint and rush.
- No errors.

**Open:** sheathing and back-carry are in QUESTIONS.md. Demon Slayer reference clips are awaited.

## 2026-09-25 · The charged sprint breaks the barrier (from the user's Iansan clips)

The user sent three clips of Iansan's charged sprint. I pulled them into frame sheets with ffmpeg and studied the breakthrough frame by frame (RESEARCH.md). Built to match (GDD 1.3, "How the charged sprint feels"):

- **Charge** (`RUSH_CHARGE` 0.45 → 0.9 s, "a second long charge"):
  - crackle and small bolts across the body, and the rim light building;
  - a rising hum (`Sound.rushHum`);
  - a lower, leaning run;
  - the camera drawing in by up to 0.7 m, with 5° less FOV.
- **Break** (`Player.breakBarrier`):
  - a hitch of 0.03–0.07 s;
  - a flash that leaves the hero visible, a barrier ring around the body, a ground ring;
  - shards thrown up and back, and lightning;
  - chroma, full speed lines, a refraction shockwave;
  - a sonic crack with a tearing whoosh and a low drop (`Sound.rushBreak`);
  - the camera thrown back by up to 1.5 m, with an FOV punch.
- **Rush:**
  - the camera holds 1.6 m further back and 0.75 m lower;
  - FOV +6°, plus up to +10° more with invested Weight;
  - bounding strides (`procRush`: longer steps, knees high, both feet leave the ground);
  - heel lightning, a puff and ring on every push-off, speed lines toward the vanishing point;
  - a gold rim light once Weight is invested.
- **Fixed:** once Weight was burning, the rush flag pulled the camera back during the charge. The pull-back now waits for the release.
- **Checked:**
  - Camera distance: 4.9 m sprinting, 4.4 m at full charge, 7.3 m at the break, 8.4 m while rushing.
  - FOV: 60°, 56°, 65° and 73°.
  - Frames were captured of the charge, the break and a side-on stride sheet. The first version's break flash whited out the screen, so it was toned down until the hero reads through it.
  - No errors with audio forced on.
  - Sound is untested by ear.

## 2026-09-25 · Movement pass: the playground, then the sprint and slide the user asked for

**The playground** (`js/playground.js`; title menu, then Playground). Nine stations, one per part of GDD chapter 1: the Square, the Runway (100 m with posts every 10 m), Slide Hill (11° and 22° slopes off a 12 m platform, and a bar to slide under), the Alley (two 9 m walls 5.5 m apart, then panels to chain), the Climb (walls 2-9 m), the Hurdles (0.6-2.4 m), the Garden (pillars and a 28 m gantry to swing from), the Drops (pads that throw you 10-250 m up) and the Gaps (platforms 4 m up, gaps 4-14 m). Keys 1-9 jump between stations, G gives +10 Weight, and F3 shows a movement readout. No enemies; death puts you back at the station.

**Movement** is now its own file (`js/movement.js`, constants in `MV`): walk, run, the latched sprint and the charged sprint, jump and double jump, dash and backstep, the Apex slide, the Titanfall wall-run and kicks, the Apex climb, the vault and mantle, Pathfinder's grapple, the dive and the scaling superhero landing, and fall damage. Slopes (`World.ramp`), rays (`World.raycast`, for the grapple) and launch pads were added to the world. The camera sits closer (4.2 m) and pulls back with speed, falls and the grapple, and zooms in (3.1 m) to aim.

**The sprint, as the user described it:**
- A tap of Shift while moving latches the sprint; nothing needs holding.
- Holding Shift while sprinting charges; letting go bursts. A tap while sprinting is still the dash.
- Held past full, the charge burns Weight and raises the sprint itself.
- The raise is lost when the momentum is: a stop, a wall, slowing below 80%, a climb, an attack, a parry, a hit. The standing charge is gone.

**The slide, as Apex's** (researched: see RESEARCH.md):
- No timer: it lasts as long as its speed.
- Tap C to slide and tap again to stand; nothing is held.
- Entering adds +5.25 m/s, capped at 14, once every 2 s.
- Friction is proportional to speed. Steering is slight and costs speed.
- A tap in the air stays armed until landing, and sliding off an edge lands sliding.
- The fall is no longer converted into slide speed (Apex doesn't); the dive's landing is where a fall pays out.

**Fixed along the way:**
- The grapple didn't lift you off the ground: ground snapping pinned you. The grapple is now excluded from snapping, and the hook gives a small lift when it bites.
- The playground HUD showed arena leftovers (WAVE 1, "hold E to collect", arena hints). The station prompt now waits for the banner to clear, and the hints are stacked clear of the Weight tally.

**Checked** (scripted runs with the fake clock, and captured frames):
- **Ground:** run 7.2 m/s; jump apex 1.6 m; double jump 3.1 m.
- **Jump distances** (running / sprinting):
  - jump: 4.7 / 9.4 m
  - jump + air dash: 9.1 / 13.7 m
  - double jump: 7.9 / 15.8 m
  - all three: 12.5 / 20.2 m

  The 4-14 m gaps grade from a running jump up to the full kit.
- **Sprint:** a tap latches it at 10.5 m/s with Shift released. A full charge bursts to 19 and settles back to 10.5. Five Weight gives +6.0: a 25 m/s burst that holds at 16.5 through jumps, dashes and slide-hops. A diagonal scrape into a wall at 21 m/s spends the bonus. Stopping ends the sprint.
- **Slide:**
  - From a sprint: enters at 13.8 m/s and lasts 1.6 s (11.6 m) with nothing held, with or without the stick.
  - A second slide within 2 s gets no boost, and a tap mid-slide stands you up.
  - A tap 1.15 s before landing lands sliding at 14 m/s; two taps disarm it.
  - The steep hill peaks at 22.9 m/s.
- **Walls and the climb:**
  - Three chained wall-runs built speed (kicks at 14.4, 16.1 and 17.6 m/s) and mantled onto the 9 m wall.
  - The climb clears walls up to 7 m; 9 m fails.
- **Hurdles:** a sprint auto-vaults 0.6-1.2 m and mantles the taller ones.
- **Falls:**
  - A 10 m fall is free, 30 m hurts, and 60 m or more kills.
  - Dives never kill; the biggest leaves 1 HP.
- **Grapple:** it lifts off, swings to 30-38 m under the gantry, and flings you past the anchor at 20-29 m/s.
- No console errors.

**Not built yet:**
- the hard lock and the interact key;
- the flying-leap animation for jumps out of the charged sprint (it uses a placeholder leap pose);
- sprint animations that differ with the raised speed.

## 2026-09-25 · Catch-up: another model's pass (commit bf22746)

Recorded after the fact, from the diff. Not re-verified in play.

- **Story mode, "Night One: The Burning Ward"** (`js/level.js`): a linear line of rooftops. Six rooms whose gates (wards) stay shut until the room is clear: The First Question, Lead, Weight, A Hundred Cuts, Fire and Light, and a boss duel with **Kagerō, the sword that waits** (a new `duelist` enemy). Hazard zones between rooms, checkpoints per room, and a fall off the roof costs 15 HP and returns you to the last safe footing.
- **Menus** (`js/menu.js`): title, pause, death, victory and options screens, fully navigable by mouse, keyboard or pad, with key rebinding. The title offers Continue, Night One, Arcade, Controls and Settings.
- **Movement:** sprint (hold dash), a backstep, a slide that keeps and builds momentum (with slide-jump and a rising slide-cut), vault and mantle, wall-run (it triggers on touching a tall wall at speed), a superhero landing from high falls, and a slide on landing that turns the fall into speed.
- **Perfect dodge:** every dash opens a 0.16 s dodge window. A blow read inside it slows and greys the world, and an attack inside that beat is a riposte. This brings back Ashina's dodge reward, which VISION.md had proposed dropping. It's now an open design question.

## 2026-09-25 · Feedback waiting for implementation

Held until the design baseline in `docs/GDD.md` is agreed:
- **Camera:** closer by default; pull back for fast or cinematic moments (sprint, slide, dashes, the Release).
- **Title screen:** far too much text. Make it minimal, like Sifu's main menu.
- **Deflects:** the animations need more variety, and a heavier parry must *look* heavier.
- **Wall-run:** make it player-driven like Titanfall; right now it feels automated.
- **Slide:** has little purpose yet; levels need slopes.

## 2026-09-24 · The chain

- **Asked:** can two independent attacks at very short intervals be covered by one read?
- **Change:** after any parry, a blow that arrives within 0.3 s of game time (`CHAIN_GRACE` in `js/combat.js`) is answered too, as the same parry, and extends the chain. The exception is the middle of a barrage that wasn't read from the front, so fluking cut five of twelve still buys nothing.
- **Checked:** a second attacker at 0.1, 0.2 and 0.28 s after a parry is answered; at 0.35 and 0.5 s it needs its own press. The guard is back immediately after a success, so that press is always possible. In 25 s on wave 2: idle took 9 hits and died, mashing took 4–5 hits, reading took 0. Mashing now takes fewer hits than the 7–8 it took before the chain, but it still loses clearly. Waves 1–8 cleared by the scripted player with no errors.

## 2026-09-24 · One parry, lights out

- **Asked:** carried parries still looked and sounded different from pressed ones ("it should just be another parry, right after the other", Rengoku vs Akaza). Also: all light goes away on a parry except a glint at the contact, with welding sparks falling to the ground.
- **Changes:**
  - One code path (`Combat.answer`) for every parry: the same sound, effects, 45 ms freeze (100 ms heavy) and deflect animation. The body snaps to each blow; forehand and backhand alternate when blows come quickly.
  - The Wall stays up while any answered blow keeps coming.
  - Removed the Wall's separate look and feel: cyan tint, half-speed music, the "time-stop" swell, ghosts, the post-process grade.
  - Lights out (`FX.blackout`, `Lit` in `js/render.js`): every world light and glow scales to about 3.5%. A parry while it's already dark keeps it dark.
  - The glint (`FX.clash`) and welding sparks (`FX.weld`): the sparks bounce, split and cool, and their heat moves the contact light down with them.
  - The parry sound is rebuilt on Ashina's eight-partial steel ring, level-matched to the old parry. The world ducks, each new clang cuts off the previous ring, and the sparks tick as they land.
- **Fixed:**
  - Screen flash, chromatic shift, the key light and the shockwave only faded during hit-stops (`FX.realTick` now runs every frame).
  - Enemies walking straight into a building never hopped it (the check now uses steering intent, not velocity).
  - A crash when parrying the dancer's blink strike, which has no hit list.
- **Checked:**
  - Frame sequences of a single parry, a heavy parry and the dancer's 12-cut barrage (1 read, 11 carried, dark throughout).
  - Waves 1–8 cleared twice with no errors, under 1 ms of CPU per frame.
  - The Release still plays through a blackout.
  - The bundle boots and plays.

## 2026-09-23 · 3D remake

The first 3D build: a remake of the 2D game on Three.js. See README.md.
