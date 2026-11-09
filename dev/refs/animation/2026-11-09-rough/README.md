# The rough: a key drawn in the picture, the body solved to fit (a first proof, 2026-11-09)

The study's method part 1 (`dev/refs/lanes/2026-11-09-fable-study.md`). One films' key (the side-on run with the blade straight back,
Combat Gods Remake 4:06+10) was traced as eleven joints on the 960x540 frame (`dev/cards/films-run-rough.mjs`), turned into strokes
(a direction from joint to joint, in the picture), and solved on Vee's rig by `pose-solve.mjs`, which now takes goals in the picture
(`pic`, `picDir`, a `view`). `node dev/refs/animation/2026-11-09-rough/solve.mjs` prints the result and draws `overlay.png`: the trace
in cyan, the solved rig in magenta, over the frame.

**What it shows.**
- The solver follows a drawing: ten strokes within 1.3° on average (worst 5.3°, the rear leg), the hips, head, front arm and planted
  foot within 0 to 7 pixels of the trace, the legs within 13 to 19.
- **It is not a usable pose yet, for two reasons the run made plain:**
  1. A picture says nothing about depth, and the solve used that freedom: the hips 48 cm to one side, a hand at a negative radius, a
     foot 6 cm under the ground. The first run was worse (both shoulders dropped 20 cm, the pelvis tilted 70°, a knee turned 140°) until
     the channels that bend anatomy were held to the prior. A picture solve needs bounds on every channel and a prior for depth (the
     hips over the feet, the feet on the ground), or a second view.
  2. The sword arm ends 63 pixels (about 40 cm) from the film's hand: the film's arm is longer than hers, and the rig places a hand
     by radius, angle and height round the neck, which a stroke cannot reach cleanly.

**So:** the route works and is cheap (a trace and a solve take seconds), and its next two pieces are known: bounds and a depth prior
in the solver, and stretch or a longer reach for drawn poses. Not built: tracing by the model from any reference frame as a tool, the
smear in the rough, a sheet of roughs for the user to pick from.

**Not checked:** the solved pose on her real body in the eye; any second key; the play camera's view (this was the side).
