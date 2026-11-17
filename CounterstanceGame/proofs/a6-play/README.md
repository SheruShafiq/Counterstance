# Proof A6: Vee's moves made the new way, in the hand

Asked (the user, 2026-11-16): "let's build a full animation set ... get it working and let me play it. That'll be the real proof."
The plan and the old build's full move list: `PLAN.md`. This file is what exists. Nothing is committed; no git here.

## Stage 0 and 1, made 2026-11-16 (not yet played by the user)

**The tool: a move is a small data file.** `python tools/move.py moves/<name>.json`
- `poses.json`: poses as limb directions. `tools/add_poses.py` writes the generated ones (cut two, the backstep, the run's eight keys).
- `moves/*.json`: beats (hold, snap, arrive short and settle, turn over n frames), whether the feet are pinned, whether the physics
  runs over the timeline, marks for the game (hit, arrive, recover), the white stroke's path.
- Each pose is solved once onto the physical body (a5's `pose3d_solve.py`, a4's Jolt program) and cached in `build/poses`.
- `tools/bake_clip.py` (Blender, headless): the parts onto Vee's rig, out as `play/clips/<name>.glb`, with `<name>.json` (frames,
  marks, the stroke) beside it and `build/moves/<name>/sheet.jpg` for checking. `-- model <out.glb>` writes her model.

**The moves.**
| Move | Frames at 24 | How | Note |
|---|---|---|---|
| idle | 2, looped | the ready stance (the flick the user liked) | sword drawn: there is no scabbard on this model yet |
| run | 17, looped | eight solved keys, turned between; feet free; no physics over the timeline | first move with travelling feet; 4.6 m/s |
| slash1 | 19 | the slash the user judged "pretty darn good", raise cut from five frames to three; hit on frame 6 | physics: 0 overlap |
| slash2 | 16 | a rising backhand from where cut one ends; hit on frame 2 | chains from cut one's hold |
| backstep | 16 | hop back and land low; two solved poses; the page moves her 14 m/s for four frames | a small hop, not a dash |

**The page.** `play/` (three.js 0.170.0 and its loader copied from the old tree's `node_modules`; no download).
- Serve the folder and open it: `python -m http.server 8791 --bind 127.0.0.1` in `play/`, then http://localhost:8791/
- WASD or left stick to move, mouse (click to grab) or right stick to look, left mouse / J / X to cut (press again in the hold to
  chain), Shift / RT to backstep, T to switch held frames on and off, R to reset.
- The old play camera's numbers: 4.2 m behind, 0.55 m over the right shoulder, aimed at 1.35 m, 58 degree view.
- Cuts and the backstep play on held frames (a pose stays until the next, as drawn); the run and the blends are smooth.
- A red post to hit: it flashes and rocks, the world holds for 0.07 s.
- For checking: `?sheet=<clip>&cols=8&view=side|front|back` puts a clip's frames in one picture; `?play=<clip>&view=side` loops one.

**Checked by me:** every clip's frames on a sheet; in the page by stepping the game by hand: run reaches 4.5 m/s, a cut lands on
the post, a second press chains cut two, the backstep travels 2.3 m, no console errors.
**Not checked:** how any of it feels at speed (the browser pane was hidden, so I never saw it move), the gamepad, the mouse.

## What I think is weak (before the user's word)

- The run is the unknown. From the side its keys read as a run; in motion it may read as a march. The upper body is deliberately quiet.
- Cut two ends with the arm held out to her right for six frames; it may look like pointing.
- The backstep is a small hop.
- Her hands are open (no finger poses), so the sword is not truly gripped.
- Blends between clips are plain cross-fades.

## The user's verdict on stage 1 (2026-11-16, after playing)

"Her locomotion doesn't feel or look goo[d] at all, and her 'good looking' slash is weirdly low framerate compared to the rest of the
game, backstep is abysmal. oh wait that was framesheld, yeah framesheld is cool, but doesn't feel great no."

- Run: rejected, look and feel. Written poses turned between do not make a run.
- Backstep: rejected, the worst of it.
- Cuts: the held frames read as a low frame rate in play. Cool as a look, not good in the hand.

## Second pass, same day (after the verdict, at the user's word: "Sure yeah go for it, whatever gets the best result")

- **Run: from motion capture, not written poses.** `tools/mocap_clip.py` reads a take from Carnegie Mellon's motion capture
  database (`mocap/cmu09/09.asf` 7,260 bytes and `09_01.amc` 118,653 bytes, from mocap.cs.cmu.edu; free to use, also in sold
  products, not to be resold as data). Only directions are taken (limbs, hips, chest, the rise and sway of the hips), written as
  the same kind of pose the other moves use (`tools/posekit.py`) and driven through Vee's physical body at 60 a second. One
  stride is found where the legs best repeat (0.75 s) and closed into a loop. The sword arm is ours (low, blade trailing).
  The take is a jog: 3.32 m/s at her leg length. The page runs her at 4.4 m/s and the legs keep pace with the ground.
- **Cuts: baked at 60 a second, smooth, with one snap.** Move files take `"fps": 60`. Only the cut itself jumps (two frames of
  the mid pose). The page plays smooth by default; T switches the 24-frame look back on for comparison.
- **Cuts: both hands.** The user asked ("Vee's supposed to be two handed no??"); their recorded words say yes in a fight
  (FEEDBACK.md FB-515, FB-890: one hand in reverse grip when moving, two hands for combat until 5 to 10 quiet seconds pass).
  A pose with `"grip": "two"` is solved twice: the second time the left hand is pulled to its place on the handle
  (`rig.json`, measured by `tools/rig_points.py`) and its arm follows. The left hand ends 4 to 14 cm from the exact spot
  (the two hand shapes collide, and the raised pose is at the edge of her reach). Cut two now ends in the raised pose.
- **Backstep: one committed low pose, held while she slides.** The page gives a burst then a glide that dies away, and dust.
- **Looking around:** the app's browser pane refuses to grab the mouse, so: hold the right button and drag, or the arrow keys.
- The white stroke on the blade's path is kept on every cut. The user, same day: "I absolutely adore that animated little sword
  following effect u got, its so cool".

Checked by me: frame sheets of every clip in the page (the run from the side shows flight, knee drive and a natural left arm);
by stepping the game by hand: run 4.4 m/s, cut one lands, cut two chains, backstep travels 2.35 m. Not seen moving by me.
Known: her hands are open; the run has no start or stop of its own (a plain blend); the jog is played about a third faster
than it was captured; there is no faster take for a sprint yet.

## The user's verdict on the second pass (2026-11-17, after playing)

"It is quite a bit better yeah, but not big enough of a leap from our current Counterstance benchmark."

- Better than stage 1, and better than the old build, but not by enough. The old build is the bar to clear by a wide margin, not to edge past.
- Claude's reading (not the user's words): the body moves better, but the test has the old build's shape (one clip per state, blended),
  the run is a realistic jog (their recorded words say realism missed before: "slick, clean, always effortlessly cool" is the wish),
  she runs at 4.4 m/s where the old build runs at 7.2, and nothing answers her (no enemy, no sound, no camera work).
- The capture files (`mocap/cmu09/`) are kept out of git; they download again from mocap.cs.cmu.edu/subjects/09/.

## The exchange: cut, cut, kill, on a man who reacts (2026-11-17, at the user's word: "Yes, build it")

After the second pass's verdict I proposed stopping the widening and pushing one exchange as far as it goes. This is it.
Three presses of the cut on him: he staggers, he is disarmed and drops to his knees, and the third is the hidden strike
with its impact frames, live in the page. Frames from it: `out/exchange_sheet.jpg` (stepped by hand, not a recording).

- **Him.** The same body and model as Vee (there is no other rigged model), tinted red: a stand-in, not a design. His poses are
  written the way hers are (`him_guard`, `him_recoil1`, `him_recoil2` in `tools/add_poses.py`); the kneel is taken whole from the
  physical clip the loved strike was made on (a pose may now be `"raw"`: a frame of a simulation, turned and set down).
  Clips: `him_idle`, `him_recoil1`, `him_recoil2`, `him_fall`, `him_kneel`, `him_death`.
- **His death is the physics.** `him_death` kneels, then at frame 4 his head is freed and sent to her right and his body is let
  go (a move file may carry `"ragdoll": {"cut": n, "push": [x, y, z]}`; a4sim gained a `victim` line so the body that dies can be
  the one the move tool writes). 170 frames, baked. The page splits his mesh in two by what the head carries, so the head leaves.
- **Her kill** (`moves/kill.json`): ready to the coil in 10 frames, held 10, wound 8, then she is in the flick, arriving short
  and settling. The strike is at frame 30, about half a second after the press. The coil and the pose she arrives from are the
  judged ones (a5-trace `coil`, `cut`); the flick is `ready`.
- **The impact frames run live** (`play/fx.js`, and `look()` in `main.js`): the judged video's beats, shorter (streak 1, negative
  1, crescent and ring 5, dark 1, strobe 4, red 8, cut line 1 film frames, 0.88 s; the video ran 44). The figures become flat
  shapes by swapping materials; lines, rays, stars and the white splash are drawn on two flat layers, one under and one over the
  figures, placed from where his neck is on the screen. The crescent is the designed one, rebuilt as shapes in her space.
  The camera goes to where the video's camera stood (behind her right shoulder, higher, a 36-degree view) and comes back after.
- **F turns the flashes off**: the negative frame is skipped and the strobe is one steady dark frame.
- **Cuts one and two land**: the world holds for 0.09 s (0.13 on the second), he shudders, a white glint where the blade bit,
  blood from the cut, he is driven back on his feet with dust, the camera kicks. The second cut sends his sword spinning away.
- **Blood** flies, falls and stays where it lands. **Sound** (`play/sound.js`) is made in the browser, layered, a first draft:
  the blade through air, the hit, his skid, his sword on the floor, her gathering, the strike's high note, clicks on the graphic
  frames, the wet burst, the body and the head landing. M mutes.
- After he dies another man appears four metres ahead of her. Left alone on his knees for six seconds, he gets up.

Checked by me: every beat stepped by hand and looked at (the sheet); the whole exchange run through twice without errors, with
flashes on and off; the next man appears with his sword back. **Not seen in motion and not heard: the app's pane runs the page
too slowly to judge, and I cannot hear.** The timing and the sound are the two things most likely to be wrong.

Known:
- He is Vee's twin in red. His first recoil is mild seen from behind her.
- A figure's real shadow is not drawn when it stands a couple of metres to one side of where the sun is aimed (found on both
  figures; the cause in the 3D library was not found). A soft patch under each figure stands in.
- The neck is an open hole (skin colour inside, hidden mostly by the blood); some long hair stays on the body.
- He does not attack, block or turn fast. The kill works from any side but is made for the front.
- Her feet shuffle as she goes into the coil (two different stances), hidden by the dust of her step in.
- Found and fixed while testing: blends between clips had stopped advancing (she stayed in the last clip's pose), and the
  picture was drawn at double size on sharp screens.

## The user's verdict on the exchange (2026-11-17, after playing)

Their words: "Still don't like the movement but my god the basic slashes with the finisher felt INCREDIBLE, holy shit."

- **The exchange passed, in play.** This is the first thing in this proof they have called a leap by feel, and the first judged with
  an enemy, a camera, hits that stop the world, blood and sound around the cuts. The cuts themselves are the second pass's cuts, which
  alone were "not big enough of a leap": what changed is everything that answers them.
- **The movement still fails.** Third verdict against it (written poses, then the captured jog, now this). Nothing was changed in
  the movement for this pass, so this is the same run as the second pass, judged again beside something that works.
- What the movement lacks that the cuts now have (Claude's reading, not theirs): it is one captured jog loop blended with a stand.
  No start, no stop, no turn, no lean into a change of direction, no footfall sound, no camera answer, and the loop is played about a
  third faster than it was captured. The cuts had all of that kind of answer built for them; the run had none.
