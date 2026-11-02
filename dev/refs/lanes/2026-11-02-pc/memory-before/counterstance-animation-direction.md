---
name: counterstance-animation-direction
description: "Counterstance animation/posing style: extremely stylised samurai katana work, cool over realistic, Demon Slayer as the primary reference"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a68508dd-034b-486b-b340-e254bc86682a
  modified: 2026-09-25T14:12:10.454Z
---

The user, 2026-09-25: "When posing or animating anything, keep the approach extremely stylistic samurai, Japanese katana work. But extremely stylistic and cool instead of realistic." Demon Slayer is the primary visual reference. They offered to supply clips and images, and also raised sheathing, unsheathing and carrying the sword on the back as ideas to explore (logged in docs/QUESTIONS.md).

They also said: "A lot of our feel is sold by perceived speed, impact, weight than the actual implementation." They love a unique sound for every action.

References the user has shared, studied with frame sheets and spectrograms (see docs/RESEARCH.md):
- Iansan's charged sprint (breaking a speed barrier).
- A Fire Force effects compilation: drop-booms, a silence before each slam, a rising jet roar, a sub bed, long tails.
- Hinokami Kagura (Demon Slayer S3). This was shared as a study of their *approach*, NOT a request to build it. The approach: darkness and silence before the payoff, the world replaced by the effect, motion leaving persistent ribbons, a sound layer per beat, and the biggest moment framed as a still image.
- Fate HF II, Saber Alter vs Rider (ufotable): "ideally this is what the game looks and feels like". It's the north star. Its signatures:
  - a dark teal murk where energy is the only light;
  - colour-flash impact frames (solid red, white with ink);
  - crimson veins over ground and body;
  - hair and chains as motion ribbons;
  - extreme camera angles (up to about 90° on wall-runs), whip pans, eye close-ups;
  - cuts every 0.4 s.

  Its sound: a storm bed; a "vacuum" before hits (lows and highs drop out, mids hang); a ringing shimmer and a heartbeat throb under builds; rising power-up whistles; dense clashes and chain rattles.
- Excalibur (Fate UBW, a sound-redesign clip) is the reference for the TOP Counter tier. The user calls it the "god counter"; the "God Slayer" name was retired in LORE.md, so it's unnamed. Its shape:
  - a command, ignition, then a pillar of light;
  - a slow gathering: motes rising to the blade, a singing chord, a vacuum first;
  - the name, then a whiteout and inverted beam with a flanged roar and a strobe;
  - an extreme wide shot of a 4-point star cross with rings;
  - silence.

  Power through duration and scale. A concept only; not built.
- For a future Counter in that style: Demon Slayer's palette, and the ribbon becoming a dragon.

Small details the user loves and that should be kept: the camera wobbling slightly with footsteps (it follows the hip bob), and the rain turning horizontal and glistening around the hero in the charged sprint (the world-space wind streaks). "Details like that are what make the game for me."

Counter design, the user's: Weight picks the form (6 Release, 12 Flame Dance, 16 Thunderclap and Flash (+1 strike per spare Weight, a god variant at charge level 10), 22 the Star). Every Counter gathers in its OWN stance (the Release is Zenitsu's pre-Thunderclap crouch). Zenitsu's Thunderclap and Flash is now a reference (RESEARCH). Earlier wording: Weight picks the form (6 Release, 12 Flame Dance, 22 the Star), and charging only makes it bigger (dome/reach; more cuts and targets at any distance; the beam's length, width and volume). Never tie the form to charge time.

Counters must be PLAYED, not watched (2026-09-25, after the first Star). "The whole game's philosophy is that all actions are player driven." A multi-second cinematic with camera cuts was "jumpy" and "out of control". The hold itself should be the spectacle: the pose matches the charge (Saber raising the blade), and the thing grows visibly while you hold (the blade of light lengthening). It fires the instant you let go. The camera may compose a shot, but only with smooth glides, never cuts, and it glides back home. Silence is only good paired with visuals that sell the anticipation ("long pointless silences don't feel great"). The Star rebuilt this way was loved ("PERFECT"). For the Flame Dance the user chose "you make every cut": each attack press is one visible dash and a real hit, and then the dragon flies the path. Returned bullets do damage; parried blades never do.

Ink impact frames: the user loves them and wants them long (0.08–0.24 s), but ONLY on weighty moments (dives, hard landings, fall damage, tier jumps, the rush break). Not on flow moves like wall kicks: "nothing weighty or impactful is happening".

**Why:** the earlier walk and sprint poses read as awkward, generic and realistic. The user judges by silhouette and attitude.
**How to apply:** author every pose for the silhouette of a stylised swordsman (a lowered-blade walk, a waki-gamae charge, dramatic leans). Ask for or use the user's reference clips; frame sheets via ffmpeg work well (see [[counterstance-movement-feedback]]). Prioritise perceived speed and impact (camera, FX, SFX) over simulation accuracy. Related: [[counterstance-feel-feedback]]

References are references, not scripts (2026-09-25, on Thunderclap copying Zenitsu down to the moon shot): take the approach, then make it our own. Speed must stay READABLE: "even if it isn't literally fast we need to give the player incredible speed perception". The tools: instant travel, afterimages, the world catching up a beat later, and then a HOLD on the result so the player sees what happened. Every Counter needs a satisfying conclusion (a crash, a click); a flourish that just fades is not enough. Every top-level variant must be player-driven too.


Status 2026-09-25: the user parked the Counters as "good enough" (stop tweaking unless asked). Work moved to basic-attack combos: pass 1 (the five-cut string, the air string, dash-slash, sprint lunge), then pass 2 (launchers, follow, juggle, drag-slam, beam, blink). The user wants to be able to "play around" with the whole loop.

2026-09-27: the user named **Arifumi Imai's action cuts in Attack on Titan** as THE standard for visual and audio feel: "the sounds, the timing, the way the whole scene and background flows". Imai draws characters against 3D backgrounds that move with the camera, so space flows; bursts of speed, a hang, then the fall; gas hiss, wire zip, blade shing. Hold new work to it (docs/RESEARCH.md "Arifumi Imai's action in Attack on Titan"). They also want the HUD animated and spectacular, not static.
