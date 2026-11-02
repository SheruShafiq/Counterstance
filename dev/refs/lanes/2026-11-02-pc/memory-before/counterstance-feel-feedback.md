---
name: counterstance-feel-feedback
description: "User's feel feedback on Counterstance (parry/Wall/counter): one identical parry for pressed and carried answers, lights-out + welding sparks, Ashina's parry sound"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a68508dd-034b-486b-b340-e254bc86682a
  modified: 2026-09-24T17:50:50.450Z
---

The user loved the 2D build and then the 3D remake: art direction, the chargeable counter (Release/debt), chargeable basic attacks. They said the counter "translated sooo well into 3D". They've given the brief to many LLMs; this is the best result they've seen.

Feedback, in order received:
- 2026-09-23: auto-parry (the Wall) must NOT slow time: no ambient slow-mo, no slow-mo on entry. Auto-parries must sound and feel as good as manual ones. The parry should be as satisfying as the counter.
- 2026-09-24: the 3D build still treated auto-parries differently from a manual parry, and they don't want that. A carried answer "should just be another parry except happening right after the other", like Rengoku deflecting every one of Akaza's blows in Demon Slayer. They asked for a parry effect where all light goes away except a bright glint at the contact, with little flames and sparkles falling to the ground like welding spatter.
- They prefer Ashina's parry feel (D:\code\ashina): a synthesized bright struck-steel ring, plus a world-light blackout on deflect. Ashina's history shows they repeatedly praised that synthesized parry and rejected recorded samples and retro/8-bit synth. Their sound references are Demon Slayer for swords and Fire Force for speed/impact.

**Why:** the parry is the core verb. Any visible difference between pressed and carried answers reads as a lesser parry.
**How to apply:** one code path for every parry: same sound, visuals, freeze and animation family. Texture comes from the attack's weight (heavy), never from pressed-vs-carried. No slow motion anywhere in parrying; keep a short uniform hit-stop (~45 ms). Every parry cuts the world's light; a chain keeps it dark. The sound is built on Ashina's 8-partial ring (~2 kHz). Related: [[counterstance-project-vision]], [[testing-canvas-games-in-preview-pane]]
Nuance (2026-09-25): "no slow-mo" is about the parry and the Wall, which must never feel slowed. Elsewhere (the perfect dodge, getting hit, Counter cinematics) the user WANTS time effects in solo, disabled in co-op with alternatives.

A parry never costs the attacker health (2026-09-25: "why are enemies taking damage while I'm auto parrying them?"). Parries give Weight and break posture; damage comes from attacks and Counters. Prototype leftovers (recoil chip, the tier burst and crescent) were removed. Knocked-back projectiles still hit whoever they reach, which is an open question.
The user loved the varied parry animations and the ground cracks under a charged jump.
