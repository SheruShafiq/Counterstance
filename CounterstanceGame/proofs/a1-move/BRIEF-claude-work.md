# Brief for a Claude Work session: the groundwork for proof A1 (and A2's research)

You are helping one other session ("Fable 5.2 game codebase analysis") and the user. That session decides and judges; you do the
groundwork below and report. Suggested model: Sonnet 5.5 or Opus 5.5 at medium effort.

## Rules (the user's; they are not optional)

- Work only inside `D:\code\MeProjects\CounterstanceGame\proofs\a1-move\`. Read the old build at `D:\code\MeProjects\Counterstance`
  as much as you need; **change nothing in it**, and run none of its checks, landings or hooks' tools.
- **Commit nothing, push nothing, start no other sessions.** No git here at all.
- The user plays games on this PC. Nothing heavy while they play: if they say they are playing, stop renders and browsers at once.
- A download needs the user's yes first (say what, from where, how big). Python packages from PyPI into a venv you create under this
  folder are fine; models, datasets and installers are not, without a yes.
- If you are unsure of anything, stop and say so in your report. A wrong guess costs more than a question.
- Report plainly: what was asked, what you made, what you did not check.

## What this is for

The user's benchmark for how a fight should look is Jhanzou's "Combat Gods" films (on disk:
`D:\code\MeProjects\Counterstance\dev\refs\combat-gods\`, three mp4s, frame sheets under `frames\`, named beats in
`D:\code\MeProjects\Counterstance\docs\COMBAT_GODS_VOCABULARY.md`). Proof A1: the heroine, Vee, performs one cut and one parry in
Blender 5.1 that read like the films' sword fight between the yellow and the red stick figure, judged at the game's camera. The old
build posed its bodies blind, as numbers, and missed for a month; this time the move is taken from the film's own frames.

## Task 1: read the film's poses off its frames

The fighters are flat-coloured stick figures (one yellow, one dark red) on a dull background.

1. Method test on one second first: the Remake at 4:12 (`combat-gods-remake-2026.mp4`; its 24 frames are already on the sheet
   `frames\remake-2026\04-12.jpg`). Pull the frames at full resolution with ffmpeg.
2. For each frame and each fighter: separate the figure by colour, thin it to a skeleton, and find the head (the disc), the neck, the
   two hands, the two feet, the elbows, knees and hips where they can be told, and the two ends of the blade (the blade is light grey
   or white with a gold guard). Frames that are a white flash, a smear or a close-up where a figure leaves the frame are not traced:
   mark them as "flash", "smear" or "close-up" with the frame number. Those are part of the timing, not errors.
3. Write `trace\<film>_<mm-ss>.json`: per frame, per fighter, the points in pixels and a confidence; plus the frame rate and size.
4. Draw the trace over the frames and save a landscape contact sheet at the frames' true aspect (never squeezed), so a person can
   check it by eye: `trace\<film>_<mm-ss>_overlay.jpg`.
5. Say honestly how well it worked: which joints are reliable, which are guesses, how many frames of 24 traced.

The user wants both yellow-against-red sword fights studied (2026-11-10: "Both, both are awesome studies both can be learned plenty
from"): the Remake's, from about 4:08 to 4:45, and Combat Gods II's, around 9:22 (the one with the blood). Find each sequence's real
first and last frame yourself from the frame sheets and write the two ranges in the README. Do not go past the one-second test until
the judging session has looked at its overlay; then trace both sequences the same way. For the blood in the second film, also note per
frame where blood appears, its shape (spray, drops, pool) and how many frames each lasts.

## Task 2: Vee out of the old build and into Blender, intact

Her body and head are approved by the user and must not change. In the old build they are made in code, not modelled:
`js\dress.js` builds the heroes' bodies as surfaces redrawn through the solved joints each frame (no skinned mesh), and `js\cast.js`
builds the townsfolk as GPU-skinned meshes on the heroes' approved bodies (it has the only skeleton and skin weights:
`THREE.SkinnedMesh`, about line 783). `node_modules\three\examples\jsm\exporters\GLTFExporter.js` is available. The approved looks to
compare against: `dev\refs\bodies\2026-10-30-polish\`, `dev\refs\heads\`, and the game itself.

1. Read those two files and `js\rig.js` and work out the most faithful way to get Vee (body, head, hair, clothes) out as one rigged
   model with a skeleton that can be posed: say which route you chose and why, before doing it, in the README.
2. Produce `vee\vee.glb`, with a script that makes it again from the old build's code (so it is repeatable).
3. Import it into Blender 5.1 from the command line (`"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe" --background
   --python <script>`), render eight clay views (front, back, both sides, the four three-quarters) and put them on one landscape sheet
   beside the approved sheet: `vee\vee_blender_vs_approved.jpg`.
4. List every difference you can see between the Blender model and the approved one. If the head or the proportions differ at all,
   say so; do not adjust her to hide it.

## Task 3 (research only, no downloads): raw material for a hit that is not a beep

Proof A2 needs real material for two sounds: a blade into a body, and steel on steel. Find and report, with links and the licence
text's own words on commercial use and redistribution:
- two or three sound-generating models that run locally on an RTX 4090 (24 GB), with their size on disk and whether the weights are
  gated behind an account;
- two or three free libraries of recordings (CC0 or similar) that hold those sounds.
Write it as `..\a2-hit\SOURCES.md`. Recommend one route and say what the user would have to click or accept.

## Report

Write `README.md` in this folder (asked, made, not checked, open questions), then tell the session "Fable 5.2 game codebase analysis"
it is ready (or tell the user, who will pass it on).
