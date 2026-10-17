# Paired parry evidence — 2026-10-17

Reproduce: `node dev/tools/motion-capture.mjs dev/scenarios/embodied-targets.js --out dev/shots/paired_contacts --max-frames 3600`. Motion review: the same wrapper with `dev/scenarios/motion-review.js --arg mode=A` (then B).

Both-body x-rays: grey is raw, amber is Vee's visual rig, blue is the opponent's visual rig. The normal sheets show the same exchanges. Paired frames retain full-precision poses and source clips; the report includes contact gaps for fallback binds too. 26 paired observations across two ordinary parries. A held gap falls from 42.19 cm to 5.55 cm; other gaps are outside the pilot. No pose-quality or feel verdict is implied. Protocol 18 is needed on both co-op clients. Full limits and check results: docs/EMBODIED_COMBAT.md.
