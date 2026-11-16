# Proof A3: can Claude direct an animation it cannot key? (the head finisher)

Claude (Fable 5.2), 2026-11-16, with the user directing each step. Nothing committed. Spent: about $4.31 of fal, cap $5
(`devlog/fal-generations.jsonl` has every job).

**The question.** The user: "animation is our biggest flaw, bar none ... how can we create a workflow that lets Claude animate". The
move: a two-body finisher, the kind that never worked ("our finishers never look great").

## What was tried, in order

| Step | Result | Files |
|---|---|---|
| Five key poses as stills, then pushed | Consistent performers; pushing the wording made the poses far stronger | `keys_sheet_v1.jpg`, `keys_sheet_v2.jpg`, `keys_sheet_v3.jpg` |
| One video through all five poses (Kling v4, first, last and middle frames) | Hits every pose but holds each like a statue and snaps between them | `video/v1`, `video_v1_sheet.jpg` |
| Two clips, fewer forced poses | Entry better; the cut still wrong | `video/v2a`, `video/v2b`, `video_v2_sheet.jpg` |
| The cut from one start pose, free (Kling flash) | One coherent swing. A forced end pose (v3b) broke it | `video/v3c`, `video_v3c_sheet.jpg` |
| **The user's idea: no key poses, one neutral first frame and a description** | Best flow: one continuous take, a physically sensible entry. Tamer poses; an overhead chop instead of a level cut | `video/v4`, `video_v4_sheet.jpg` |
| Solo performer, shot for the solver: a hooded black figure with white outlines on white (the user's idea), and a tight grey suit | The solver follows both about equally (by eye). But alone she cannot mime the throw: she rolls on the floor herself | `solo/`, `motion/solo_*_check.jpg` |
| Two people from one video: paint out the other's suit by colour, solve each (`tools/split_people.py`, GEM-X `motion-video`) | Works; roughest where the bodies tangle. Skin reads as red by hue: a first version erased her face | `solve/`, `motion/pair_*_check.jpg` |
| Onto two copies of Vee's body in Blender (`tools/retarget_pair.py`) | The move reads beat for beat. See the faults below | `onbody/onbody_v3_compare.mp4`, `onbody/onbody_v3_sheet.jpg` |

## What was learned

- Key poses forced into the middle of a fast move make it worse. A strong first frame helps; free prompting gives the flow.
- A grab or a throw needs both bodies in the shot. Strikes can be shot solo.
- The solver's world travel is far too small (her hips moved 0.5 m solved, about 2 m in the video). Sideways travel is taken from the
  video instead: the suit's centre along x, at 263 px per metre (`motion/pair_track_x.json`). Depth is not recovered.
- The converter (`gem_to_bvh.py`) still lives in the jam repo and needs its `kimodo_gen.py`; it was run from there, writing only here.

## Faults in the on-body result (not fixed)

- Arms are the weakest part: her two-handed sword arms end near her chest, not extended; his raised sword arm hangs down at the start.
- Feet do not plant: her back leg hangs in the air in the final lunge.
- Poses are tamer than the video's, which were already tamer than the key stills.
- No sword, no fingers (the solver's hand mode is untried), no contact between the bodies, both bodies are Vee's.
- Nothing is measured; every judgement is by eye on tiled frames.

## The edit pass (same day, after the user's "Yes, fix them")

The user asked for the Unreal project's Vee in place of the MakeHuman body (`tools/retarget_pair_glb.py`, read from the jam folder,
test only; same bone names, so no new mapping). Then edits were applied as a list over the solved motion, not by keying
(`tools/edit_pair.py`, `onbody/edits_v2.json`): a sword in her right hand, her left hand to the handle from the wind-up, both feet
pinned in the opening stance and the final lunge, her hips lowered 24 cm into the lunge, her grip placed ahead of her with the blade
level. Result: `onbody/onbody_v6_compare.mp4`, `onbody/onbody_v6_sheet.jpg`. Seven lines of edits turned the finish from arms tucked
and a foot in the air into the video's deep lunge with the blade over him.

Still wrong: the sword's angle in her hand before the finish (it points down her back in the wind-up and across her thighs in the
opening stance); her front knee is straighter than the video's; fingers do not close on the handle; the bodies pass through each
other in the tangle; his side has no edits; the swing between wind-up and finish is the solve's, unimproved.

## The restaged kill (same day, after "she doesnt actually cut the head off because the video stops right thre")

The first staging could not cut: she finished at his hips with the blade along his back. Restaged with the user's mocap-first idea:
two hooded figures, black and red with white piping, on white (`duo/`; fal spend now about $4.81 of $5). He ends kneeling upright; she
swings level at his neck.

- The colour-coded hooded suits split exactly on the first try (`tools/split_duo.py`) and the solve is visibly closer to the video than
  the white and red clothes gave (`onbody/onbody_d1_sheet.jpg`).
- **The video model stops the blade at the body every time**, even when told the sword passes behind the neck. So the follow-through
  is an edit (`tools/edit_duo.py`): at the land frame the blade is aimed from her grip at his neck (0.79 m apart, blade 0.80 m), then
  turned 60 degrees on in the swing's own direction; at that frame his head parts from the body (a mask on the head's weights) and
  falls under gravity. Result: `onbody/onbody_d2_compare.mp4`, `onbody/onbody_d2_cut_sheet.jpg`.
- My mistake: I padded the first frame to give the figures room, and the video kept the padding as an inset with the figures at 62%
  size. Cropped and scaled back up before solving. Next time, ask the image model for the wider frame.

Still wrong: the follow-through is the wrist only (her arm and body stop where the video stopped); his body does not react or fall;
the head drops beside him with no force from the blade; no fingers; nothing measured.

## Joint limits: a meter and a corrector (same day, after "arms and torsos bending in directions that they really shouldn't")

`tools/limits.py`, two modes with the same rules. `meter` counts where each joint leaves a human range, reading the pose after
constraints (what is rendered). `clamp` forces every joint into range and rewrites the keys; elbows and knees become pure hinges,
their twist moves to the wrist and ankle, and the mesh's twist bones spread it along the limb. Ranges are first guesses, loose.

| Clip | Her | Him |
|---|---|---|
| Raw retarget (`onbody/d1`) | 6.24% of joint-frames out of range; elbows 35% of frames, worst 26 deg | 8.64%; elbows 69% and 90% of frames, worst 28 deg |
| After `clamp` (`limits/pair_limited.blend`) | 0.00% | 0.00% |
| After the kill edits on top (`onbody/d3`) | 3.45%: right wrist worst 69 deg, knees 16 deg, left elbow 23 deg | 0.91%: only the severed head |

- I told the user my retarget's twist handling was part of the cause. The meter says no: the two rest poses differ by 12 degrees at
  most. The out-of-range joints come from the solve.
- **My own edits break the limits.** Every violation left in the final clip comes from an edit (the wrist aim for the follow-through,
  the foot pins, the left hand to the handle). Edits must be solved inside the limits, not laid over them.
- **The picture barely changes** (`onbody/limits_before_after.mp4`, before on top). The measured violations were under 30 degrees.
  What looks broken is mostly not joint range: bodies passing through each other and through themselves, a body leaning where it
  could not balance, and poses that are legal but extreme. The meter cannot see any of those yet. They need collision and balance:
  a physical body.
