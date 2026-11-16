# Proof A4: a physical body under the animation (layer 3 of the correction system)

Claude, 2026-11-16, at the user's "Yes, physics next" and "Yes, go ahead" (download and compile). Nothing committed.

**The question.** The user: "we need some kind of correction system or an extremely intelligent ragdoll system ... so that despite
the tracking or translation flaws, the body simply naturally can't ever break beyond what's possible." Layers 1 and 2 (a joint meter
and a joint clamp, `a3-animate/tools/limits.py`) fixed joint ranges but barely changed the picture: what looked wrong was bodies
passing through each other and themselves. This proof puts a physical body under the clip.

## How it works

- **Jolt Physics v5.7.0** (commit cf16769b, MIT), the engine's chosen physics library, in `third_party/JoltPhysics`; built by
  `build.bat` (MSVC from Visual Studio 18, CMake, Ninja), single-threaded and cross-platform deterministic. The program is
  `sim/main.cpp`; one run of the whole 151-frame clip takes about 0.2 s.
- `tools/export_bodies.py` (Blender): each fighter becomes 18 solid parts fitted to Vee's mesh (capsules for limbs and neck, boxes
  for hips, spine, hands, feet, a ball for the skull), joined by the joint ranges of `limits.py`: hinges at elbows and knees, Jolt
  six-axis joints elsewhere, measured from the rest pose like the meter (boxes of ranges; round cones at wrists and ankles). It also
  writes every part's pose on every frame of the clip, read after constraints.
- On every physics step (240 a second) each part is given the speed that carries it toward the clip's pose, with a ceiling on how
  fast that speed may change (the muscles' strength: 150 m/s^2, 1500 rad/s^2). Then Jolt solves the joints, the floor and the
  contacts between the two bodies, so where the clip asks for something a body cannot do, the body does not do it.
- Reaching by the hand (`data/effectors.txt`): through the cut her arms are not driven; only her sword hand's place and the blade's
  direction (not its roll) are, and only her left hand's place. The joints find the arms that deliver that, inside their ranges.
  The sword hand is exempt from the ceiling.
- At the cut frame (102) his head is freed with a push along the blade's travel, and his drive fades out over three frames: he
  becomes a ragdoll with a little joint friction.
- `tools/import_sim.py` keys the result back onto the rigs and renders; `tools/meter_sim.py` meters Jolt's raw output;
  `tools/stray.py` and `tools/blade.py` measure how far it strays from the clip.

## What the physics found in the clip (fixed in the clip, `tools/prep_clip.py` -> `data/clip_d4.blend`)

1. **They walked through each other.** In the video she dives past him on the camera's side; the solver recovers no depth, so in
   3D she went straight through him (frames 35 to 53). Physics jammed them. Fix: she is eased 35 cm toward the camera for the pass.
2. **An arm through her own chest.** After the cut my edit let go of the handle and the clip swung her left arm back through her
   chest in six frames. Physics trapped the arm. Fix: the left hand stays on the handle.
3. **A wrist the edit bent 69 degrees past human.** The follow-through was a wrist turn only, with an arbitrary blade roll. Physics
   dropped the blade toward his hips. Fix: the reaching above (blade direction only, arms free).

## Result (`out/physics_compare.mp4`: top the clip with fixes 1 and 2, bottom physics; `out/physics_pass_sheet.jpg`,
`out/physics_cut_sheet.jpg`)

| Measure | Clip | Physics |
|---|---|---|
| Joint-frames out of range, her (`limits.py meter`) | 6.59% (left shoulder 75 deg over, sword wrist 69) | 1.01% (neck 15 deg in the tackle, right hip 13) |
| Same, him, not counting the severed head | 0.0% | 0.47% (worst 7 deg) |
| Parts of one fighter inside the other, frames over 1 cm | 34, worst 16.5 cm | 8, worst 2.2 cm |
| Parts inside the same body, frames over 1 cm | 95, worst 11.6 cm | 4, worst 1.7 cm |
| Parts below the floor, frames over 1 cm | 140, worst 20.3 cm | 59, worst 1.9 cm |
| Blade direction at frames 102 / 104 / 108, against the clip | | 5 / 17 / 4 deg |

His body now falls when the head comes off (the clip left him kneeling upright).

## Still wrong, or not known

- The fit is not airtight: up to about 2 cm of overlap remains and a few joints go 7 to 15 degrees past range when the bodies
  collide hard (the tackle). A stronger solver setting or a softer drive near contact may close it.
- She strays from the clip by 24 cm on average (the worst part each frame), much of it where the clip itself was impossible. Not
  yet sorted into "the clip was wrong" and "the physics lost the move".
- Balance is not modelled: the hips are driven like a puppeteer's hand ("hand of god"); a body that could not stand still stands.
- The joint ranges are still `limits.py`'s first guesses; collision shapes are rough (a box for the chest, no breasts or hair).
- The ceiling and the reaching windows were set by hand for this clip, by me, after looking at it.
- Judged on frame sheets and numbers only; nobody has watched it at speed yet.

## The direction pass: our execution re-timed to the Slaughter Pass (same day, after "do both ... the benchmark is if we are able
## to recreate a moment from combat gods 1:1")

The moment: Combat Gods Remake 3:59+06 to 4:01+11 (the Slaughter Pass), measured from the October study's per-second frame sheets
(`Counterstance/dev/refs/combat-gods/frames/remake-2026/`, read only): a 1-frame streak, a 1-frame inverted frame, an 11-frame hold
of the after-pose while the victims stand unaware (the crescent gone in 5), a dark frame, a 7-frame strobe, 22 frames of red world
with white figures and white blood, a dark frame with the cut line, then the world again as they come apart.

- `tools/retime.py`: our physical clip re-timed to those beats at 24 fps (`data/exec/beats.json`); the strike is never shown, the
  timeline jumps from her coil (clip frame 97) to her after-pose (102), and his death is delayed to the release (frame 57).
- `sim/main.cpp` now places a figure across a jump in time instead of dragging it; physics holds him kneeling to the release, then
  frees the head and lets the body drop.
- `tools/exec_scene.py`: the wide flat side shot (lens 35 at 12.5 m, figures about a fifth of the frame's height), flat colours,
  white blade, transparent world, plus `overlay.json` (the hidden swing's blade arc, his neck, the feet, in pixels).
- `tools/compose.py`: the world and every beat's treatment.
- Result: `out/exec/execution.mp4`; beside the film, frame-aligned on the strike: `out/exec/execution_vs_film.mp4` (the film's
  sound under both; ours has none) and `out/exec/execution_vs_film_sheet.jpg`. The film clip is a private reference, never for use.

**Verdict against the 1:1 benchmark: not met.** The timing and the treatments line up frame for frame. What doesn't: the motion and
the staging. The film's figures are larger and lower in frame; its move is a dash straight through the victims ending in a deep
lunge with the body almost level and the blade along the line of travel. Ours is a standing swing into a modest lunge, so the
crescent is a fan over her head, not a streak along the ground. The blood in the film is several times larger and comes from every
victim. Matching it 1:1 needs the move itself: a run-through choreography and a deeper after-pose, i.e. new motion.

## The run-through (same day, after "Yes you may spend the 2$")

New motion for the Slaughter Pass: one hooded black performer alone on white, coiled low, dashes, slashes level and lands in a
deep lunge (`../a3-animate/run/`: two first frames from Seedream at $0.027 each, one 5-second Kling v4 flash clip at about $0.47;
**about $0.52 of the $2 spent**). Solved with GEM-X, sideways travel from the video (`../a3-animate/tools/track_solo.py`, 1.04 m),
put on Vee (`../a3-animate/onbody/r1`), joints clamped, a sword added with the left hand on the handle (`tools/add_sword.py`).
Physics with the arms free and the blade aimed level forward in the lunge (`data/run/effectors.txt`; the program's `aim` now takes
a fixed world direction): every joint within 2 degrees of range, no part inside another. Staged as the film's pass
(`data/run/retime.json`): her coil moved 2.2 m left (the jump cut hides the extra distance), him kneeling between her start and her
end, facing where she came from; the head flies along her travel. Camera at 9.5 m.

Result: `out/run_exec/execution_run.mp4`; beside the film: `out/run_exec/execution_run_vs_film.mp4` and `_sheet.jpg`.

Closer to 1:1: the composition now matches (victim behind, hero lunging past with the blade level, the crescent a streak along the
path). Still not 1:1: her torso stays upright where the film's is nearly level; the figures are smaller; the blood is smaller and
from one victim, not three; no sound.
