---
name: counterstance-sound-profile
description: "The Counterstance SFX profile being built with the user (Fire Force style): what they liked, what they rejected, the recipes, and how references are studied"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a68508dd-034b-486b-b340-e254bc86682a
  modified: 2026-09-25T13:38:36.087Z
---

The user is building a sound profile with me, sending reference SFX (audio or video) so that "all future sfx won't need correction". I study each one with ffmpeg spectrograms and waveforms (I can't listen). Findings go in docs/RESEARCH.md, and the tools live in js/audio.js.

- **Liked:**
  - the new footsteps (thump with pace, plus a splash);
  - every other sound in the first pass, except those below;
  - loud, heavy, many unique sounds, one per action.
- **LOVED (don't change):** the fall from a huge height (a 2 km jump): the diveDrone growl rising with speed, the swell, the pre-impact silence cut, the explosion and the long tail. The user: "the build was CRAZY". Also the charged-run and superhero-landing sounds.
- **Rejected:**
  - the first "jet" (distorted saw harmonics at about 150 Hz pitched up): harsh;
  - the first dash sound (ill-timed, mushy attack);
  - the jump and dive sounding alike;
  - the first bullet parry (thin sine whistles at 4–6 kHz and a sine "pew" on the return): reads as a toy. Rebuilt from the steel ring, a crack, sparks and a noise whizz. Avoid sine "pews" and whistles for physical actions.
- **Profile (Fire Force):**
  - a constant sub bed;
  - drop-booms (a tone from 3 kHz down to 40 Hz);
  - a silence cut BEFORE the slam;
  - comb-filtered noise for speed (not saws);
  - explosions whose sub HOLDS 1–2 s and flutters;
  - a deathly ~60 Hz harmonic drone, steady or sinking;
  - crackle;
  - multi-second rumble tails, highs dying first.
- **Profile additions from Fate HF II** (the user's favourite fight):
  - a storm bed;
  - a "vacuum" (lows and highs drop out, a thin mid band hangs for 0.5–1 s before the slam), a second kind of cut next to Fire Force's full silence;
  - a ringing metallic shimmer and a heartbeat throb (about 3 Hz) under builds;
  - rising power-up whistles;
  - dense clashes and chain rattles.
- **Levels:** small moves about −17 to −34 dB peak; the biggest moments at the limiter with a held RMS of about −12 to −16 dB. Always measure with Sound._measure.

**Why:** they judge by ear and want the profile settled once, so future sounds need no correction.
**How to apply:** build new sounds from these recipes, keep attacks instant on player actions, and give every action its own layer. When the user sends a new reference, study it the same way and extend this list. Related: [[counterstance-animation-direction]], [[counterstance-feel-feedback]]
