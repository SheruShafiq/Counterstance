# Chapter 6's end, "her lowering him": built, held (2026-11-04, the animation lane)

HQ, 2026-11-04: "hold 'her lowering him' ... keep anything built as a patch": HQ's additions (her hand over his eyes, control while she
kneels, face up) are going through the research review first. Nothing of this is on main.

- `lower.patch`: against the working tree of 2026-11-04 ~16:50 (with the rise, card A and FB-1222's B on disk): js/chapter6.js (the cut keeps the
  hug's two bodies; lowerBegin/lowerTick/stood; the held shot lets go only when her player leaves him, or after 40 s), js/storypose.js
  (LOW, H1-H3 his keys, W1-W5 hers solved with pose-solve, lowerC/lowerW/lowerRoots, asleep face up, the trailing walk after she stands),
  js/deep-vee.js and js/audio.js (vKneel), dev/checks.js ('the last dance at 00:17' waits for the lowering and her push).
- `ch6-lower.js`: the sheet scenario (copy to dev/scenarios/): clay and look at each beat, `--arg strobe=1` the whole beat every 0.25 s.
- Sheets: dev/refs/animation/2026-11-04-ch6-lower/. The pose solve: ~/.cs-anim/lower.mjs (her keys against his joints).
- Measured: her hand 11 cm from his neck as she lays him, 4 cm from his head over his eyes; his head 20 cm up at rest; the blade's tip 6 cm
  off the ground; folds all above the floors. Not checked: the partner's view in co-op.
- To bring it on once the rise (chapter6.js, storypose.js) is on main: apply the patch to the working files (the git door's way, not git
  apply in the shared checkout), then land through safe-commit.
