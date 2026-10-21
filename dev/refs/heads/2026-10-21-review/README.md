# Heads review corrections — 2026-10-21

Asked: "Alright continue on!" after the ordered heads, hands, hair, shading and bodies queue. Implements HQ_HANDOFF_2026-10-19.md's eye and scarf review corrections (CS-190 / CS-208).

A Counter always restarts its short eye accent, including the 0.72–0.95 s gap after a white beat. Story glints are white. Kill ownership comes directly from Beat, following 7b501f4. The new Counter/glint check failed on both heroes before the fix and passes afterwards; existing eye and co-op attribution checks also pass.

The Rosé wrap is narrower and follows the neck above the shoulder flare; smaller knot, original single 0.68 m tail. The neck section is sampled against triangle edges at the cloth's exact height. The former vertex slab missed a complete row, returning -1 radii; an explicit regression now bounds the wrap and checks every row. Production's existing ribbon uses its previous sampling.

Viewed: both HQ close-ups at 0.7 m, the expressions sheet, and real idle/run/sprint/charged sprint/jump/AI-hit views from front, side and rear. The wrap stays close, with no skin showing through. Movement report: zero non-finite vertices, one tail at 0.68 m maximum, a real 14-damage hit, rush 18.8 m/s. Geometry stays 536 triangles.

Not checked: physical iPhone performance or the user's art verdict. New visuals remain localhost-only. Full exact-tree checks run through safe-commit before push.
