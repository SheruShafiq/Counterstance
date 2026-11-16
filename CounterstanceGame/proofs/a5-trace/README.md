# Proof A5: poses traced from the films as 2D stick figures, solved onto Vee's body

Claude (Fable 5.2), 2026-11-16, after the user's "Posing is still not great ... Should I just accept that LLMs aren't smart enough
yet ... and switch to something more LLM friendly? Like a stickman" and "Yes, try it". Nothing committed. No money spent.

**The question.** Every route to a pose so far came back tame (keyed numbers, text-to-motion, video-to-motion). Untried: author the
pose as a 2D stick figure, where I can see and correct it, and let the physical body (Proof A4) find the 3D pose.

## How

1. `tools/grid.py`: a film frame enlarged with a labelled pixel grid. I read the joints off it by eye (`poses.json`: hip, neck, head,
   elbows, hands, blade tip, knees, feet, in frame pixels). Two poses, from Combat Gods Remake (private reference, read only):
   3:59+14, the Slaughter Pass's held after-pose; 4:06+10, running with the sword.
2. `tools/overlay.py`: the trace drawn back over the frame (`frames/overlay_*.jpg`). Both sat on the figure first time.
3. `tools/pose_solve.py setup`: only the traced **directions** are used, never lengths (a stick figure's proportions are not a
   human's). Each direction is laid in the vertical plane she faces along and becomes the goal for that part of Vee's physical body;
   the Jolt program (`a4-physics`) drives each part's direction but not its roll, and the joints find the rest inside human ranges.
   `check`: the body ended 4.6 degrees (after-pose) and 4.0 degrees (run) off the trace on average, settled, nothing inside itself.
4. `tools/pose_render.py`: Vee in each pose, side-on. `out/poses_vs_film.jpg`: film, flat, lit.
5. In the execution: `data/her_src.txt` (the video's coil, then the traced run pose for the streak frame, then the traced after-pose
   held) and `data/retime.json`, through a4's `retime.py`, the physics, `exec_scene.py` and `compose.py`.
   `out/exec/execution_traced.mp4`; beside the film: `out/exec/execution_traced_vs_film.mp4` and `_sheet.jpg`.

## Result

The poses land. Vee reads as the film's figure in both: the low forward body, the back leg in one line, the blade level behind her.
In the execution the hero's pose, the blade pointing back at the victim she has passed and the crescent as a streak along her path
now match the film's frame. This is the first route that did not come back tame.

## Limits, and not known

- Side-on only: every direction is laid in one plane. Fine for a staged shot; it will not read from behind, as play is seen.
- These are two held poses, not motion. The move between them is still a jump cut (which this beat hides). In-betweens are untested.
- Traced, not invented: I copied an animator's poses. Whether I can draw a strong original pose in 2D is the next question.
- Differences left: her blade droops about 10 degrees against the film's level blade; her front knee is less bent; the run's
  trailing shin is straighter. Feet were not traced (flat by default). Her hair and flared trousers blur the silhouette.
- Judged by me on stills and one sheet; the user has not judged the motion yet.

## Original poses, in 3D, for the camera behind her (same day, after "do original and not side poses ... it matters the most
## when ... the camera is behind in third person perspective")

- The rule the camera sets: from behind, anything along the line to the opponent flattens to nothing, so a pose is spread across
  the screen (left-right and up-down). A sideways cut reads; a forward lunge does not.
- `poses3d.json`: three poses for a Vee finisher, written by me as limb directions in full 3D with no reference: the coil (low and
  wide, chest wound left, blade at the left hip out to screen-left), the cut held (a deep side-lunge right, one diagonal from her
  left foot to the blade tip), the flick (tall and still, blade flicked down to her right).
- `tools/pose3d_solve.py`: hips, chest and feet get a whole orientation (which way they face matters), every other part only its
  direction; Jolt finds the pose. 3 to 7 degrees off the written directions on average; `limits.py meter`: 0.00% of joints out of
  range in all three. `tools/pose3d_render.py`: the play camera (behind her right shoulder, 35 mm), plus side and front for checking.
- One revision after looking at my own first try (`out/original_v1.jpg`): the coil was at standing height, the flick stiff with the
  blade against her leg, the opponent hidden behind her. `out/original_v2.jpg` is the revised set.

My own read: the cut is the strongest of the three; the coil is decent; the flick is plain. Not yet judged by the user.
Held poses only: nothing moves between them yet.

**The user's verdict on `original_v2.jpg`: "Top 2 no, the bottom one yeah."** The reverse of my read: the coil and the cut I pushed
hardest were rejected, the flick I called plain was liked. What I take from it, with their earlier words ("slick, clean, always
effortlessly cool"; "arms are all over the place, legs look ridiculous"): spreading the limbs to fill the screen reads as effort.
The two rejected poses are kept in `poses3d.json` as `coil_v2_rejected` and `cut_v2_rejected`.

`out/original_v3.jpg`: the coil and the cut rewritten with a calm body (upright, natural stance, elbows in) and only the blade
reaching; the flick unchanged. 1.5 degrees off the written directions, 0.00% of joints out of range. Not yet judged. Risk: all
three bodies now stand alike, so the difference between beats is carried by the blade alone.

## Coil to flick, the strike hidden (2026-11-16, at the user's word: "animate coil to flick")

The cut pose is dropped as a held picture. She holds the coil, the timeline jumps, she is in the flick; the strike between is
never drawn as a body, only as a white crescent and the impact frames. Seen from the play camera behind her right shoulder.

- `tools/timeline.py`: 92 frames at 24 a second from the three solved poses (the beats of the Slaughter Pass with a longer coil:
  coil 18, streak 1, invert 1, hold 11, dark 1, strobe 7, red 22, cut line 1, release 30). Two small moves only: the chest winds
  six degrees and the head bows over the last eight coil frames; she arrives with the sword arm a little short of the flick and
  the blade finishes coming down over six frames. Writes `data/strike/`.
- The physics: `a4sim data/strike/bodies.txt data/strike/targets.txt out/strike 0.6 10 1.0 1 150 1500`. New in the sim: a
  `push x y z` line in the bodies file says which way the freed head is sent (here to her right, the way the cut ran).
  No overlap between the fighters; her worst self-overlap 1.6 cm; she is placed across the jump (0.65 m), not dragged.
- `tools/strike_scene.py`: the figures on a clear film from the play camera, and the crescent as a real shape in the scene
  (green, keyed to white later) so her body hides the part of it behind her. Its path is designed, not simulated: out of the
  scabbard at her left hip, level through his neck, round her right and down into the blade.
- `tools/compose_play.py`: a4 compose.py made for this camera (ground fills the frame, the cut line at the measured angle).
- Out: `out/strike/coil_to_flick.mp4`, `out/strike/coil_to_flick_sheet.jpg`.

Known: the wind in the coil is barely visible; nothing shows the draw itself (by design); his head and body after the release
are the ragdoll as it falls, undirected; no sound. A first render wrote its frames to `C:\out` (a relative path): the script
now makes the path absolute, and that stray folder is left for the user to delete. Not yet judged by the user.

**The user, 2026-11-16, on coil_to_flick.mp4: "That looks AWESOME, holy crap".**

## A basic slash shown in full (2026-11-16, at the user's word: "Yes, basic slash")

The test the hidden strike dodges: a move the camera watches all the way through. Her alone, from the play camera.

- Poses (`tools/add_slash_poses.py` writes them into `poses3d.json`): the ready stance is the flick as judged; `slash_wind`
  (sword cocked over her right shoulder), `slash_mid` (one frame, arm out toward him), `slash_through` (arm across her front,
  blade out to her left and low). The hips, legs and feet are the flick's in all of them. `pose3d_solve.py` gained an optional
  `look` (which way the face points, apart from the chest). Solved 2.5 to 3.9 degrees off on average.
- `tools/slash_timeline.py`: 42 frames at 24 a second: ready 8, raise 5, wind 2, mid 1, through 8, recover 9, ready 9. Between
  poses each part turns the short way and is hung from the hips again each frame; the feet are pinned to the ready stance.
- The physics: the raise and the recovery are driven (the body follows with its muscle limit); the two cut frames are placed
  (0.78 m and 0.36 m jumps). No self-overlap over 1 cm, feet do not slide.
- `tools/slash_scene.py`: her alone; the crescent follows the blade's own path through the cut (the sword hand turned through
  the solved poses), drawn on the mid frame and the arrival, gone in three more.
- Out: `out/slash/basic_slash.mp4` (three loops), `out/slash/basic_slash_sheet.jpg` (frames 8 to 35), `out/slash_poses_v1.jpg`.

My own read before the user's: the raise reads clearly from behind (the blade sweeps out and up on her right). The cut reads as
a white stroke down her right side, then the blade showing on her left. Weak: in the recovery the sword passes in front of her
and is hidden for four frames; and below the chest she does not move at all, which may look stiff. Not yet judged by the user.

**The user, 2026-11-16, on basic_slash.mp4: "Yeah it looks pretty darn good".**
