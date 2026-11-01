# The MotionBricks spike (2026-11-01, FB-1180, FB-1183, FB-1188)

NVIDIA MotionBricks (SOMA model, ONNX, run on the Mac's CPU) generated the townsfolk's and the solo stand-in's motion offline; retargeted
onto the game's rig and set beside the hand-made motion (kidPose) at the same frames. Verdict, licences and the recipe: docs/RESEARCH.md,
"The MotionBricks spike". The code: dev/motion/motionbricks/.

- `mb_<case>.png`: the sheet (play distance strobe, then eight frames side and back, MotionBricks left, hand-made right, the numbers on top)
- `mb_<case>.json`: the numbers (hip bob, arm swing, spine sway, planted-foot slide, IK-short frames) and the scale factors
- `clips/<case>.json`: the generated motion (18 SOMA joints, head forward, contacts, 30 Hz), enough to rerun the retarget without the model:
  `node dev/motion/motionbricks/sheet.mjs dev/refs/motion/2026-11-01_motionbricks_spike/clips town_walk`

Cases: town_walk (start, walk, stop), town_turn (the end of a line), town_idle (shopfront idle shifts), town_hurt (an injured walk),
town_vault (over a waist-high crate), standin_catchup (jog, ease into the walk, stop). Their context and target poses came from NVIDIA's
evaluation-only sample clips: evaluation data, not for the game as is.
