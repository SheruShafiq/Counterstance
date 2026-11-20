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

## The movement's answer (2026-11-17, at the user's word: "Yes, build it")

The run got what the cuts got: things that answer it. The run clip itself is unchanged (the captured jog). All of it is in
`play/main.js` except one new pose.

- **Start.** She drives off a foot that has just come down, and for a third of a second is quicker than her run (peak about
  5.0 m/s, settling to 4.4), leaning forward into it (about 10 degrees at most). Dust behind her, a push-off sound. The same after
  a cut, a backstep or the kill when a direction is held.
- **Stop.** From speed (over 2.6 m/s) she plants and slides about 0.3 m in a braking pose (`brake` in poses.json: front leg out,
  sat back against the slide, blade trailing; `moves/stop.json`, 28 frames), with dust at the front foot and a skid. A direction, a
  cut or a backstep takes her out of it at once. Letting go of the keys for under 0.05 s does nothing, so changing keys does not
  trigger it. From less than that speed she only stands, as before.
- **Hard turn back** (more than about 115 degrees at speed): she drops to a quarter speed, comes round on the spot in about a tenth
  of a second and drives off again with the start's burst. Dust and a skid. No pose of its own: the run keeps playing.
- **Lean.** Forward with speed, more when she drives off; into a turn (up to 17 degrees on a sharp one). Part on the whole body
  and the rest in the spine, so the feet stay within about a centimetre of where the clip put them.
- **Footfalls.** The page reads from the run clip where each foot comes down (two in the loop) and gives each a sound in three
  layers and a small puff of dust at that foot. A faint bed of air under them while she moves.
- **Camera.** It trails her by up to half a metre: she pulls ahead off a start and it settles on a stop. Four degrees wider at a run.

Also fixed, both mine from the exchange: running into him pulled her 0.3 m into him each frame instead of keeping her off him
(she jittered through him); the lean, as first written, could build up in the spine while a pose was held.

`tools/serve.py` now serves the page (`python tools/serve.py`): it tells the browser to keep no copy, because the plain server
let the browser play an old `main.js` after a change. It also takes pictures the page hands it (`POST /shot/<name>` to `out/shots`).

Checked by stepping the page by hand: the numbers above, a start, run, turns, a hard turn back, a stop, a stop cancelled by a
direction, and the whole exchange again (cut, cut, kill, the next man). Seven stills: `out/movement_sheet.jpg`.
**Not seen in motion and not heard.** The stop, the hard turn and every sound are judged from stills and numbers only.

Known: the run is still the captured jog, played a third faster than it was captured; if it still looks wrong with all this
around it, the loop itself needs another source. The hard turn has no pose of its own. Her hands are still open.

## The user's verdict on the movement's answer (2026-11-17, after playing)

"It's quite a bit of an upgrade again yeah, but still a little stiff, also her hand poses are abysmal"

- The movement: better again, not there. "A little stiff" is not yet pinned to a cause.
- Her hands: rejected outright. They were flat and open in every move (no clip poses a finger), the sword stuck to an open palm.

## Her hands (2026-11-17, after that verdict)

`play/hands.js`, used by `play/main.js`. No clip was changed or baked again: the clips leave the fingers at rest, the page strips
those tracks and shapes all thirty finger bones itself, every frame.

- **The sword hand closes round the handle.** Worked out once at load, from the rig: each finger turns joint by joint from the
  knuckle until some part of it meets the handle, so the grip fits where the sword really sits. The thumb is found by trial: laid
  over the first finger, clear of the handle and of the fingers.
- **The model had the sword seated badly, and that is put right in the page.** The handle ran 46 degrees off the fingers, so
  only the first finger crossed it, and the guard sat inside the fingers. Now the wrist turns 24 degrees toward the little
  finger and the sword keeps its line (the handle lies across the palm, all four fingers wrap it), and the sword sits 3.5 cm
  further out of the hand (the guard clears the fingers). The blade's line in the world is the same; it moves about 3 cm.
- **The free hand has shapes**: relaxed (standing, the kill), loosely cupped (the run, the cuts when it is off the handle),
  spread (the stop, the backstep). It eases between them.
- **Both hands hold the handle in the cuts.** The clips bring the left hand near (4 to 20 cm short: the solver's hand shapes
  collide). As its palm comes within 36 cm of its place on the handle the page finishes the reach: the hand is set on the handle
  on the side its wrist is already on, the arm's two bones carry it there, and the shoulder comes forward when the arm alone is
  short. Quick to take hold, slower to let go. In cut one it is on the handle from frame 5 to 36, at most 5 cm short for three
  frames after the snap; in cut two from the start to frame 28, never short.
- **His hands too** (he is the same model): his sword hand grips, and opens when the sword is beaten out of it.
- For checking: `play/dev_shots.js` (the game never loads it) takes lit close pictures of a hand in any frame of any clip.

Checked: close pictures of both hands in every move (`out/hands_sheet.jpg`: before, the grip, both hands in cut one, the free
hand); the whole exchange stepped by hand again (cut, cut, kill, his sword out of his hand). **Not seen in motion.** The hands are
judged from stills only, so the easing between shapes and the left hand taking and leaving the handle are unseen.

Known: the glove is black and unlit in play, so at the game's camera the hands read mostly as outline. The wrist turn is fixed,
not per move. The sword is still the stand-in slab. The thumb is one found shape, the same in every move.

What I measured about "stiff" (my reading, not the user's words): standing, nothing on her moves at all (the idle is one frozen
pose: no breath, no shift of weight); in the run her sword arm swings 21 degrees where the free arm swings 36 and the legs 50,
and her head turns 7; nothing on her trails or settles (no hair or cloth bones in this model, and the sword never lags).

## The user's verdict on the hands, and on what is missing (2026-11-17, after playing)

"Hands do look much better but they still don't look great, there's no style. They look good though for sure, her movement is
also very robotic. See games hide that kinda 'same animation looking stiff' with other things like Genshin hides it with Clothes
swivling about, other games hide with extensive hair physics, some games just have variable animation, making each step look
more dynamic than the last, that's the 'life' we are missing in our animation I feel. but those are just ideas maybe there's
more to it, I trust your intelligence and thought process."

- Hands: passed as correct, not as good. No style yet: they grip, they do not perform.
- Movement: "very robotic". Their name for what is missing: **life**. Their examples: cloth that moves, hair that moves, steps that differ.
- Claude's reading (not the user's words): nothing on her had weight of its own. Every part was locked to the clip, so a loop
  looked the same every time, and standing she was one frozen pose.

## Life (2026-11-17, after that verdict; the user left the call to Claude)

Three things, all in the page, no clip changed. Everything here rides on top of whatever clip is playing.

- **Her hair and trouser legs move** (`play/soft.js`). The model is one skin with no hair or cloth bones: 24,000 hair vertices
  turned with the head as one solid piece. Now each loose part has a point that rides on a bone (the middle of the hair, each
  hem) and two weights on springs that chase it, one quick, one slow. Every vertex of the part moves by how far the weights are
  from the point, times how loose that vertex is: nothing at the scalp or the knee, everything at the tips and hems (worked
  out from the mesh at load: distance from the skull; distance out from the shin and down the leg). So hair and hems trail
  her, swing past when she stops, and settle. They also stream back with her speed (about 5 cm at a run) and flutter while she
  moves. Hair cannot swing forward through her back or stretch downward. Done in the material's vertex step.
- **Her body is never still or the same twice** (`play/life.js`):
  - breath: chest and shoulders, quicker and a little deeper after she has run or fought, easing back over some seconds;
  - standing: a slow wander of the chest, head and sword that does not repeat (the blade's tip drifts about 6 cm in ten seconds);
  - her head turns to the man she is fighting (up to about 50 degrees, shared down the neck and chest), or into her turn
    when no one is there, and stays more level than her leaning body;
  - the run: the sword arm swings with her stride (the clip held it at 21 degrees against the free arm's 36), and each
    footfall draws a small difference in how far the chest turns, the shoulders dip, the free arm swings and the head nods;
  - the sword has weight: outside the cuts and the kill the blade trails the hand by up to 12 degrees and swings past when
    the hand stops, turning about the palm so the grip stays shut.
- **The lean is on springs** (`leanStep` in `play/main.js`): she swings a little past and settles instead of easing to a halt.

The cuts and the kill are left as they were made: the breath runs under them at a third, the head and sword layers are off.
The graphic frames of the kill hold everything, hair included.

Checked by stepping the page by hand: every bone's largest change in one frame (no jumps: head 1.3 degrees at most in the
run), the hair's and hems' offsets through a start, a run and a stop, her look reaching him, the whole exchange again (cut,
cut, kill). Pictures: `out/life_sheet.jpg`. **Not seen in motion.** This is the hardest thing yet to judge from stills: life is
motion. The amounts are first guesses.

Known: the swing is one push per part, not real cloth: hair moves as a mass with a bend along its length, it has no strands,
and nothing collides except the hair's stop at her back. The trouser leg of a lifted leg still folds as a flat slab at the
knee (the model's skin, untouched). His hair and clothes do not move. The run loop is still the captured jog. Her hands still
have no style.

## The user's verdict on life (2026-11-17, after playing)

"Pants look great, but her hair's going through her body, which is not great"

- The trouser legs: passed.
- The hair: failed, it cut through her body.

## Her hair kept out of her body (2026-11-17, after that verdict), in `play/soft.js`

The cause was not the swing. The model hangs every hair vertex on the head bone, so the whole mass, down to the middle of her
back, turned with her head as one solid piece. That had always been so; the head now turning up to 50 degrees to watch him
(`life.js`) swept it through her shoulder.

- **Hair below the nape now hangs on her chest**, not her head: at load the page re-weights the hair's vertices between the
  head and the chest bone by how far down they are. So it lies on her back and shoulders whatever her head does, and only the
  hair on her head turns with it.
- **Her body stops it.** Twelve balls ride on her bones (skull, neck, chest and shoulder blades, waist, hips, shoulders, upper
  arms). Each is made as big as it can be without touching any hair as the model was built, so hair at rest is never pushed;
  any hair vertex that would end up inside one is put back on its surface. Done in the vertex step, hair only.
- The hair's swing is now measured from the chest, and "cannot swing forward through her back" follows the way the chest
  faces, not the way she is running.

Checked from behind and both sides with her head turned (the case that failed), in the run, a stop, a hard turn back, both cuts
and the kill: the shoulder no longer comes through, the hair stays behind and over her. `out/hair_sheet.jpg`. Not seen in motion.

Known: the balls are a rough body, a centimetre or two inside the real one in places, so a little hair can still sink into her.
Hair does not collide with her forearms, hands or the sword. Strands the model lays in front of her shoulders stay there.

## The user's verdict on the hair, and two new things (2026-11-17, after playing)

"Might be a model flaw she still looks a bit stiff, also I noticed her arms go through her own boobs during basic attacks.
Could you also try doing the sfx via FAL? Not a fan of the sfx u make unfortunately, I have wasted countless tokens tryna get
you to create decent sfx"

- The hair: no complaint this time.
- Still a bit stiff (their guess: the model). Open.
- Her arms go through her chest in the two cuts. Fixed below.
- The sounds made in the browser: not liked, and not for the first time. Sounds from a sound model through fal: below.

## Her arms kept out of her chest (2026-11-17), in `play/hands.js`

The cause was the page's own two-handed hold (the left hand's reach, added with the hands). The clips stop the left hand 15 to
20 cm short of the handle with her chest square to the front; the reach closed that gap by swinging a nearly straight arm
across her, and the upper arm went up to 13 cm into her left breast, for most of both cuts. Measured against four balls that
ride on her spine (`CHEST`: the front of her chest is 19 to 20 cm in front of her spine at its fullest, measured off the model).

- **Her shoulders turn into the hold** (`fit`, `square`): her chest turns toward the handle, up to 32 degrees and only as far
  as lets the left arm come round the front of her. Her sword arm is set again so the sword stays exactly where the clip put
  it (it moved 0 mm in the check), and her neck turns back so her head stays where it was looking.
- **Where even that is not enough, the left hand lets go** and the cut is finished with one hand, as the clip has it: the end
  of the first cut and the last frames of the second. The hold is on through the wind-up of the first cut and nearly all of the
  second.
- **Elbows swing clear** (`clear`, both arms, every move): the wrist stays where it is and the hand keeps facing the way it
  faces; the elbow swings round the line from shoulder to wrist, the least it needs to. Nothing moves at a stand.
- The shoulder no longer comes forward to "help" a hand that is already where it should be: that had been making a small jump of
  the elbow some seconds after a cut. Gone.

Checked by stepping a real cut, cut at 60 pictures a second: deepest the arm goes into the balls 6.5 cm in the first cut and
5.4 in the second (it was 12.4 and 13.5), and what is left is the clip's own arm lying along the side of her chest, where the
balls are fatter than she is; in the pictures it is clear of her. The whole fight still runs. `out/arms_sheet.jpg` (before above,
now below). **Not seen in motion.**

Known: the balls are a rough chest. The left hand now lets go part-way through the first cut, which is a change to a cut that
passed in play; if it reads worse, the hold can be dropped from that cut altogether. The chest's turn is new movement in both
cuts.

## Sounds from a sound model, through fal (2026-11-17)

`tools/sfx_fal.py` asks ElevenLabs' sound-effects model (fal endpoint `elevenlabs/sound-effects/v3`, $0.002 a second) for each
of the page's thirteen sounds, two to four takes of each (33 takes), and cuts them (start on the first loud moment, no silent
tail, every take to the same peak) into `play/sfx/*.wav` with `play/sfx/sfx.json`. The takes as they came are in
`build/sfx_raw/` with a log of every request. Cost: about 8 cents.

- `play/sound.js` now has two sets. **N** switches between them; the line at the bottom of the page says which is playing.
  New (fal) is the default. A different take is picked at each play and its pitch nudged, so no two footfalls or cuts are
  alike. The old set (made in the browser from noise and tones) is still there to hear beside it.
- The model's checker refuses words of violence ("a blade slicing through cloth and flesh" came back as a content violation),
  so the cut and the blood were asked for the way a foley artist makes them: a blade through a melon in cloth, a water balloon
  bursting.
- `out/sfx_audition.mp3`: every take, one after another (the order is in `out/sfx_audition.txt`).

Checked: all 33 takes load, and all thirteen sounds play from the new set through a run, a stop and the whole fight. **Not
heard**: Claude cannot hear them. What was measured is only length, loudness and where the weight of each sound lies. The
levels between sounds are first guesses.

Known from the numbers: two of the three "body falls" have a second thump 0.17 s in; the falls and the cut's landing are not
very low (their weight sits at 1.5 to 5 kHz), so they may want a low layer under them; the gather before the kill came back
shorter than asked (0.4 and 0.6 s) and is stretched to fit.

## The user's verdict on the fal sounds and the movement (2026-11-18, after playing)

"The sound effects make quite a bit of difference, damn, not the best but a huge upgrade comapred to what we had. Her movement
is still okay, better than everything we have made so far in some aspects, but still subpar."

- The fal sounds: a huge upgrade, not the best. They stay the default.
- The movement: still subpar. Nothing said about the arms.
- On where this goes: "What we have right now looks and feels incredible but I just know it's not fully scalable to our whole
  game later." Their three worries: not enough varied, reactive animation (they had just watched a review of a game praised
  for it); the model, AI-generated, may not be good to animate; Claude cannot review its own animation and relies on them.
- Cascadeur's MCP: "We'll test cascadeur later".

## Claude's eyes on motion (2026-11-18): `play/review.js`, `tools/review.py`

The user: "I want you to be able to work autonomously, I want you to be able to review your own work, I feel like you don't know
what you are animating and hoping each attempt is better than the last one." And to the plan below: "Let's do that, I think
that'll helps us so much! If you can reliably see what you are doing instead of hoping and praying".

Claude can read a still and a table, not a moving picture. So far movement was judged from a few single frames; what a still
can judge passed (the cuts, the finisher) and what only motion can judge failed. This turns motion into stills:

- `play/review.js` (checking only) plays a written stretch of the game by hand, 60 steps a second, exactly as the game runs it,
  and writes down every joint at every step (`out/review/<name>.json`, through the server's new `/data/` route), with a picture
  of her from the side and the front every few steps if asked. Stretches: `loco`, `run`, `cuts`, `back`.
- `tools/review.py` reads that and a real person's capture (Carnegie Mellon's library, scaled to her legs) and draws both the
  same way: `run` (one stride in 16 moments, ours above the real one; the paths of hands, elbows, knees, feet and head about the
  hips, a dot a frame; every curve over a stride; a table), `time` (a whole stretch on one timeline: speed, feet sliding while
  planted, lean, arm in chest, pops), `stop` (ours beside a real sudden stop), `mesh` (the page's pictures as one sheet).
- Real takes used, kept out of git like `cmu09` (they download again from mocap.cs.cmu.edu/subjects/16/): `16.asf` 7,257 bytes,
  `16_55.amc` 144,219 (run), `16_57.amc` 214,195 (run, sudden stop), `16_51.amc` 141,743 (run, 90-degree turn), `16_35.amc` 128,829.

**The test of it:** Claude's own list of what is wrong with the movement, written before being told: `out/review/FINDINGS-run.md`.
Eight faults, each with a number beside a real body's. Whether they are the faults the user sees is theirs to say.

Known: the real take holds one clean stride, of one man, jogging without a sword. Foot contact is read from height alone. The
"falls like a real body" measure is too blunt to trust yet (it gives the real one -0.4 g, not -1). It says nothing about feel.

## The movement from real strides (2026-11-18, at the user's "Yes, fix them")

The user had agreed the review's eight faults were the ones they saw. Fixed by replacing what the movement is made of, then
checked with the review until its own numbers sat beside a real runner's (`out/review/FINDINGS-run.md`, second half).

- **The cause of the bounce:** the first run was a jog capture (its own speed 3.3 m/s) pushed through a physical body and
  played a third too fast, with the sword arm held still by choice. A jog's bounce at a run's speed.
- **`tools/real_clip.py`** cuts stretches of real takes on a foot coming down and writes every joint's place, scaled to her
  leg length, about a point travelling evenly with her: `play/clips/real_run.json` (two different strides of a steady run,
  `16_45` and `16_46`, 3.9 and 4.0 m/s, joined into one loop), `real_start.json` (`16_55`: his own first steps from nearly a stand
  up to a run) and `real_stop.json` (`16_57`: the end of a run to a stand). More takes fetched for it (kept out of git):
  `16_45.amc` 107,464 bytes, `16_46.amc` 108,057, `16_56.amc` 134,838, `16_36.amc` 150,705.
- **`play/realclip.js`** fits her skeleton to those places when the page loads and hands back an ordinary clip: hips and chest
  turned the way his face and lean, each limb bone pointed the way his points, feet level on the floor. Her sword arm is a
  carry (low at her side, blade trailing) with 45% of his arm's swing laid over it; in the stop, 20%.
- **In `play/main.js`:** the legs keep pace with the ground by each frame's own speed (so a start's slow first steps and the
  run's fast ones both hold the floor); a start plays his first steps and hands over to the run on the foot they end on; a stop
  plays his last steps from whichever foot of hers is about to come down (the capture, or its mirror) and she is moved at the
  speed those steps were taken at; a hard turn back is his braking step, then a turn eased over 0.16 s while she drops into the
  start, then the start. The lean the page used to add in a run is off (the capture has its own); the two-handed hold no longer
  switches on in a run (a real run brings her hands near each other).
- `?oldrun=1` on the address plays the first run, stop and turn, to see one beside the other.

Checked: the review beside a real steady run (table, strip, arcs, graphs), the start, stop and turn on a timeline and in
pictures (`out/movement2_sheet.jpg`), the whole fight (run, cut, cut, kill), and 40 seconds of random keys with nothing broken.
**Not seen in motion, and nothing here says how it feels.** Three things changed that the user will feel: full speed comes in
0.13 s instead of 0.07, a stop takes 0.48 s and 0.9 m instead of 0.23 s and 0.6 m (any key cuts it short), and a hard turn back
takes 0.4 s to full speed the other way instead of 0.22.

## The user's verdict on the movement from real strides (2026-11-18, after playing)

"much much better, but I am worried how this is gonna work with our extensive movement, the charged sprint, jump, slide, dash and
everything. Let's give those a shot"

- The run, start, stop and turn from real strides: passed ("much much better").
- Next, at their word: the sprint, jump, slide and dash, made the same way.

## Sprint, rush, jump, double jump, dash and knee slide: a first shot (2026-11-18, at the user's "Let's give those a shot")

Their worry: "how this is gonna work with our extensive movement, the charged sprint, jump, slide, dash and everything".

**The rules and numbers are the old build's** (`js/movement.js`, read by a search of the old tree; nothing there was changed),
with speeds brought down to this page's run (4.4 m/s where the old run was 7.2): sprint 6.4 m/s; a rush up to 11.6, bleeding away
at 1.5 m/s2; jump 10 m/s up under 30 m/s2 (1.6 m), heavier coming down, a short hang at the top; charged up to +35% over 0.6 s
after 0.2 s held; second jump 12 m/s; dash 20 m/s for 0.15 s (3 m), 0.28 s between; slide: a push of 3.2 m/s in, drag by speed, over
below 2 m/s. Keys as the old build: **Space** jump (hold to charge; again in the air), **Shift** with a direction dash, which ends in
the sprint (while sprinting, hold Shift and let go to rush; a tap dashes), Shift with no direction is still the backstep, **C** slide
(C again stands; Space jumps out of it). Pad: A, RT, B.

**What moves her body.** The answer to the worry is a split:
- **Where a person can do the thing, a real take.** The library has a performer who does action-game moves (subjects 127 and 128:
  runs, quick stops, side steps, running jumps, ducks, rolls). Sprint: his fastest stride (`127_08`, 4.5 m/s), paced by the ground.
  Jump: a real sink and drive from a stand (`16_03`, a high jump), a real last step and drive off one foot at a run (`127_25`), and
  a real landing. In the air she is in the running jump's flight (one knee driven up, knees drawn up at the top, legs let down):
  which moment of it goes by how fast she is rising or falling, so it fits any height, and the game lifts her (his own rise is
  taken out of those frames).
- **Where nobody can, one held pose and the game's own speed.** The dash is one moment of that fastest stride, held (back leg
  long, front thigh up), 4 cm off the floor: the user's own words for it, "a none leg work pose ... a couple centimeters above
  ground". The knee slide is a pose written as joint places in `tools/real_clip.py` after the old build's design (right leg out
  ahead, left folded under, leaning back, free arm out, the blade's tip dragging): nobody in the library slides on a knee.
  A held pose is a still, which is the thing Claude can judge.
- New in the tools: `review.py take` draws any real take frame by frame, to study it before using it; `real_clip.py` cuts jumps
  (with the leaving and landing marked) and held poses; `realclip.js` can mirror a clip and carry the sword a clip's own way.
- Takes fetched (kept out of git; mocap.cs.cmu.edu): 23 of subject 127 with its skeleton (4.9 MB), 2 of subject 128 (0.25 MB),
  and `16_01` to `16_07` (1.4 MB).

Checked: pictures of every move (`out/moves_sheet.jpg`), heights and speeds from recordings (1.61, 2.70 and 3.93 m; dash 20 m/s;
rush 10.9 m/s), the fight, and 90 seconds of every key at random with nothing broken. **Not seen in motion, not felt.**

Known, by Claude's own review:
- **The sprint is a run played 1.4 times too fast**, the fault the old run had: the library holds no sprint. In a rush the legs
  cannot keep up at all and skim.
- **The rush has no look of its own**: more speed and a little more lean.
- In a fall she tips forward as a man landing a running jump does, even when she went straight up.
- The slide is one frozen pose; getting into it is a quarter-second blend through a crouch, not a drop onto the knee.
- Not made: the charged sprint from a stand, the dive, the slide armed in the air, the slide cut, anything that needs a wall.
- The quick stop of subject 127 (`127_05`: a deep two-footed brace, hips down to 63 cm) is a harder stop than the one in the page,
  ready to be tried.

## The user's verdict on the new moves, and five fixes (2026-11-18, after playing)

"Double jumps do not look great
She really has butt out during any kind of run, I do love how she starts very fast with a sprint and then continues to run it's great
The sfx are falling apart, makes sense of course
The turns during movement are a bit "slidy" when I take hard turns during movement"

And while the fixes were being made: "Also when pressing jump there's a bit of delay before the jump actually happens"

- Passed: the fast start into the run.
- Faults: the look of the double jump; her seat out in any run; the sounds; hard turns slide; a delay before a jump.

**1. Her seat out (`play/realclip.js`).** The fit read how far her hips tip forward from the line of his lower back, so all
of a runner's lean went into her hips and her back was left hollow. Now it is read from his hips themselves (the root of the
hips above the hip joints, less the 22.5 degrees the capture's skeleton has there standing straight; `rest_tilt` in
`tools/review.py`, written into each clip by `real_clip.py`), and she keeps a fifth of it (`HIPS`); the rest of his lean is in
her back. A new line in the review, "hips tipped forward": **20.7 degrees before, 2.1 now; a real runner's 6.4.** Her back was
hollowed by 5.5 degrees where his rounds forward by 5.3; hers now rounds forward by 1.2. Her whole lean is now 5.6 degrees to
his 8.4, a little upright.
**The review had not caught this.** Claude had looked at the side pictures of the run and not flagged it, and the review had no
measure for it. It has one now, and the old run fails it plainly (checked by putting the old fit back for one recording).

**2. Hard turns (`play/main.js`).** Two causes: the way she travelled trailed the way she faced (by up to 48 degrees), and she
was turned about her own middle while a foot was on the ground. Now she always travels the way she faces, and a turn swings her
about the foot that is down. `tools/turn_check.py` on a new stretch of right-angle turns (`turns` in `play/review.js`): **a
planted foot slid 13.4 cm on average in a turn (31.9 at worst); now 4.3 (8.5).**

**3. The double jump (`play/main.js`).** Before, the second jump played the running take-off again in mid air, snapped her
round to the stick, and any long fall was spent held in the last reach for the floor, bent over. Now: out of the fold she snaps
long and straight (the rise of the real standing jump, `16_03`) and folds again at the top; falling, she opens first and only
reaches for the floor in the last sixth of a second, however far she falls; she is tipped back while she falls; and she comes
round to the stick in the air instead of being snapped round.

**4. The sounds.** Seven more made through fal for the moves (`tools/sfx_fal.py`): jump, landing, dash, the jump in the air,
the rush, a sprint's footfall, and the slide as a bed that lasts while she slides. 14 takes kept; two were lost to a dropped
connection and not asked for again. Footfalls that come closer together than 85 ms are let go (a sprint's were one blur). By
the log every sound request so far comes to $0.15.

**5. The delay before a jump.** She left the ground four pictures after the press. Now two, at a run or with a direction held.
From a true stand she still sinks while Space is down and leaves when it is let go, one picture later: that is the old build's
rule, and it is what lets a jump be charged. If a jump from a stand still feels late, it can leave on the press and the charge
can move to another input: the user's call.

Checked: the numbers above, pictures (`out/fixes_sheet.jpg`), the fight, a minute of every key at random with nothing broken.
**Not seen in motion; the sounds not heard.**

Known: the second jump's rise is a straight body with the arms down, which may still read as stiff; in the fall she sits in the
air with her knees forward until the reach; her run now leans a little less than a real one.

## The user's verdict on the five fixes, and movement joined to the cuts (2026-11-18, after playing)

"Looks great, feels great, the double jump's second should be a flip Id say not just a secondary vertical elevation. Lets get
more in depth into combat, I wanna see how well does the movement integrate with the combat. Slide also looks kinda good? I am
starting to feel that the rest will be improved with fx and camera work etc, I can't tell."

- Passed: her run with her hips under her, the hard turns, the sounds for the moves, the jump's delay ("Looks great, feels
  great"); the slide, with a question mark.
- Asked for: the second jump as a flip; movement and combat together.

**The flip (`play/main.js`).** The second jump now turns her once round, forward, in half a second, knees drawn up (the top
of the real running jump, held), and then she opens and comes down as from any jump. She turns about her middle, not her feet
(`leanPose` moves the model as it turns it): in a recording her hips stay within 4 cm of where the game has her while her head
goes from 43 cm above them to 43 cm below and back.

**Movement into cuts, cuts into movement.** The rules are the old build's own (`js/player.js`, its table of attacks: the dash
cut is the first cut with `carry`, the slide cut is the second cut with `carry`, a cut that lands in the air holds her up):
- **A cut out of a run, a sprint or a dash keeps her speed** (up to 7 m/s) instead of stopping her dead. With him ahead she
  keeps it right up to the cut and a tenth of a second past it, so she arrives on him; with nobody ahead it dies away at once.
  A cut asked for 3.3 m from him at a run used to fall short; it lands now.
- **A cut asked for during a dash** comes out of the end of it, carried by it.
- **A cut out of a slide** is the rising second cut: she comes up into it over a tenth of a second and the slide's speed goes
  with her.
- **Cuts in the air** (two): each ground cut as it is from the hips up, so its white stroke still lies on the blade, with her
  legs as they are in a jump. A cut that lands holds her where she is for 0.45 s (the old build's rule); a miss falls. If she
  comes down in the middle of one it is finished on the ground. One reaches a standing man while her feet are below his head.
- **Out of a cut:** a dash at any moment with a direction held (it breaks the cut off); a jump once the cut has landed; the next
  cut, as before. When a cut has driven him out of the next one's reach, she darts in after him first (up to 0.8 m); a string
  that already reached is left exactly as it was.
- After a kill the next man stands 8 to 11 m off and to one side, so she has ground to cross to him.

Checked by stepping each one: run cut, dash cut, slide cut, two cuts in the air with the hold and then the finisher on landing,
a dash out of a cut, a jump out of a cut, and the fight from a stand, which runs on the same frames as before (cut, cut, kill).
90 seconds of every key at random broke nothing. Pictures: `out/combat_sheet.jpg`. **Not seen in motion, not felt.**

Known:
- He still only stands there. Nothing can be parried, dodged or answered, so half of what movement is for in a fight is untested.
- The old build's slide cut launches him and its sprint cut is a thrust. He has no way of being in the air yet and there is no
  thrust, so the slide cut only drives him back and a sprint cut is the first cut.
- Two cuts in the air where the old build has four, and no plunge.
- A carried cut slides in on planted feet: there are no steps in it.
- In the flip her legs are drawn up but not hugged in.

## He fights back, and she can parry (2026-11-18, at the user's "Yeah sure, and get parrying working too")

**The parry's rules are the old build's** (`js/combat.js`, read from the old tree; nothing there was changed): a press opens a
window of 0.15 s, and a blow that arrives in it is parried; a press up to 0.07 s after a blow has landed still reads it; a press
that catches nothing, or a second press inside an open window, locks the parry for 0.38 s, and a catch gives it straight back;
his blade glints 0.42 s before it lands; a parry costs him his footing, never his health (he reels for 0.55 s), and what she does
with that is the reward. It is read every frame, even while the world holds. Keys: **K**, the right mouse button where the page
holds the mouse (in the app's own pane the right button looks, so K there), RB on a pad.

**What he does (`foeThink`, `foeCut` in `play/main.js`).** He turns to her, walks her down, and when she is in reach lifts his
blade for 0.75 s (a slow lift that can be read, a glint, then it comes down fast), stepping into it; then he stands 0.9 to 1.8 s
before the next. He can be cut while he walks or lifts his blade (that breaks his cut off). **H** makes him only stand there
again, to try cuts on a still man; **G** makes him guard his front as the old build's men do (her cut from in front is thrown
off and his answer comes at once; from behind it lands). Both are off or on from the keys, he fights by default, he does not
guard by default.

**What can happen when his blade arrives:**
- parried: the blades meet (a spark, a clash, the world holds 0.09 s), she is driven back a little and he reels, open: **one cut
  on him then does what two do**, and the finisher follows (parry, cut, kill);
- dodged: the first 0.22 s of a backstep, or simply not being there (out of his reach, behind him, or over it in a jump);
- struck: she reels and is driven back 5 m/s; the page counts it ("struck" on the bottom line, with "parried"). She cannot die.

**Made from what there was, plus two written poses:**
- his walk: two strides of a real walk (`16_21`, 1.6 m/s; `real_walk.json`). Takes fetched: `16_15.amc` 375,603 bytes, `16_21.amc`
  249,295 bytes (kept out of git);
- his cut: her own first cut, on him (the same skeleton wears every clip), its lift slowed;
- his reel when parried, and her reel when struck: his reaction to her first cut;
- her parry and the moment after it lands: two stances written as joint places (`guard` in `tools/real_clip.py`): left foot
  forward, both hands on the handle before her chest, the blade stood up; then the blade turned aside over her left shoulder.
  Her arms are 46 cm from shoulder to wrist, so the hands are 30 cm out and no further: at 46 cm the two-handed hold could not
  be had at all, and at belly height the forearms lay in her body;
- two sounds through fal: blade on blade (3 takes) and the glint (2).

Checked by stepping each outcome with the press placed to the frame: nothing pressed (struck), pressed 3 frames before his
blade arrives (parried), 4 frames after (parried: the late grace), 8 frames after (struck), 16 frames before (the window shuts,
the lock holds, struck), a backstep 6 frames before (dodged), a cut during his lift (his cut broken off), his guard from in
front (thrown off, and he answers) and from behind (it lands), and 90 s of every key at random with him fighting: nothing
broke. Pictures: `out/parry_sheet.jpg` (the last picture is the page itself at the glint). **Not seen in motion, not heard,
not felt: whether 0.75 s of lift and 0.42 s of glint can be read and answered by a hand is the user's to say.**

Known:
- He has one cut and one way of coming on (a walk). There is one of him.
- His cut has no white stroke of its own, and no sound of its own beyond a whoosh.
- The parry is on her feet only, and it is one pose that she snaps into: her arms are nearly straight in it.
- Not made from the old build: her guard (holding the button), his posture and its breaking, counters, the chain, Weight.
- The old build's slide cut still does not launch him.

## The user's verdict on the fight and the parry (2026-11-18, after playing)

Their words: "Parry timing was is fine, but I still can only do two basic slashes which lead into a punisher, speaking of, I LOVE
LOVE the little detail that the sword flies away from the enemie's hands before the finisher, so cool. In the past though, whenever
I said that I loved something the docs and claude model treated as if it cant be changed and iits approved. thats not what I mean
at alll, all am trying to convey is thats the kind of things I like and what impresses me, so that u build more things like that
and have a better understanding of what we are tryna achieve."

- **The parry's timing passed** (0.75 s of lift, a glint 0.42 s before it lands, a 0.15 s window).
- **Two cuts and the finisher is still all she has.** That is what the next section builds.
- **His sword flying from his hands before the finisher: loved, as a detail.** And what a "love" means, in their words above: the
  kind of thing to build more of, never an approval that freezes the thing. It is now rule 8 in `RULES.md`. (Line 72 of this file
  says the white stroke "is kept on every cut" after an "I absolutely adore": that was Claude's reading, not their words. Read it
  as taste: a drawn mark that follows the blade is the kind of thing they like.)
- Claude's reading of the sword (not their words): a small physical consequence that tells what has just happened, without a word
  or a meter. So each new cut below was given one of its own.

## The rest of her ground string: the flurry, the thrust, the wheel, the fall (2026-11-19)

**Their recorded words first.** The string is the old build's (`js/veemove.js`, `js/player.js`, read from the old tree; nothing
there was changed), settled by the user on 2026-10-09: "Yeah 6 cut string is perfectly fine by me, I hated how basic and one way
our basic string was to begin with, very unfun and painfully static." Six cuts: the draw, the return, a flurry of five, the
thrust, the wheel, the fall. Also theirs: the old flurry "looks a bit silly" ("her little left to right swings that she does
really fast with a short blade"), the old ending on a small blast was "nice, but not great" (it became the cut left hanging in
the air), and of the thrust: "I like it more than anything else we made". Not brought across: the blade changing length from cut
to cut, the branches (the pause cut, the launcher, the impale), the wheel's let-go-and-catch.

**Keep pressing the cut: one, two, and now on through four more.** Each is made the way cuts one and two were (a calm body,
poses written as limb directions and solved onto the physical body, the cut itself never drawn as a body: a white stroke in its
place), and each has something that answers it.

| Cut | It lands | Her | The stroke | What answers it |
|---|---|---|---|---|
| 3 the flurry | five times in 0.4 s, quickening | her feet never move; the blade goes corner to corner: low left, level right, up, low right, up | a crescent for each cut, four film frames each, so they cross | he is thrown the other way by each; the world holds 0.03 s on each; she closes to 1.3 m and stays on him as he gives ground |
| 4 the thrust | 0.18 s after the press | the hilt drawn in before her stomach, both hands; then she is at the end of a lunge, right foot ahead, 1.1 m from him | a white lance along the blade's line, through him and 2 m on; and a ring opening where it goes in, so it reads from behind her too | he folds over the point and is driven back 1.2 m; blood out of his back in a line on the floor behind him |
| 5 the wheel | 0.1 s after | wound to her left; then the whole of her turns once to her right about her left foot (0.2 s) while her arm opens, and she ends upright with the sword arm level to her right, the blade continuing it | a ring at the blade's height, right round her | he is thrown open and carried a little round with it; dust thrown out from her feet as she turns |
| 6 the fall | 0.25 s after | a hop (0.42 m), both hands over her head; she is down as it lands, low over her front knee, the blade ahead and down | a sickle from behind her head, over, and down through him to the floor; then a thin bright line left hanging in the air for a third of a second | dust thrown up along its line and the floor scored where it ended (the mark stays 14 s); **it is the cut that beats his sword out of his hands and puts him on his knees** |

**Him.** He has health now: 90, against the old attack table's numbers (cuts one and two 12 each, the flurry 5 a cut, the thrust
15, the wheel 14, the fall 30: 108 for the whole string). When it is gone, whatever cut took the last of it sends his sword
spinning away and he goes down for the kill: so the whole string ends with the sword leaving his hands, on its last and heaviest
cut. **Reeling from a parry he is still open at once** (one cut, then the kill), as before. **B** switches him between taking
the whole string and going down to two cuts as he did. The bottom line shows what he has left. Left on his knees six seconds
he gets up with 36. A new pose and clip for him: run through, folded over the point (`him_pierced`).

**How it is made.**
- Poses: `tools/add_string_poses.py` (12 new, in `poses.json`). Moves: `moves/flurry.json`, `thrust.json`, `wheel.json`,
  `fall.json`, `him_pierced.json`. One command each, about 7 s: `python tools/move.py moves/<name>.json --no-sheet`.
- `tools/move.py`: a beat may carry several marks; and after a two-handed pose is solved it now says how far taking the hold
  turned the blade, and flags it past 15 degrees (the pose is then not what was written).
- `tools/pose_peek.py <pose> ...`: where a written pose puts her hands, blade and feet, and how far the left hand has to reach
  for the handle, before any time is spent solving it.
- The page (`play/main.js`): `CUTS` (the string's table), `buildString` (the four new strokes, designed from where the clip's
  own blade is before and after each cut), `hit` (which cut, his health, how he takes it), `slam` (the fall's dust and the
  floor's scar). `?sheet=<clip>` takes `&from=&to=` (a stretch of a clip) and `&view=play`.
- Three sounds through fal, two takes each: the thrust going in, the wheel's sweep, the fall meeting the floor (`stab`, `spin`,
  `slam` in `tools/sfx_fal.py`; 6 s, $0.012; by the log all sounds so far come to $0.173).

**Checked by me.**
- Every outcome stepped by hand at 60 a second: the whole string on a standing man from 2 m (all ten blows land; he is down
  on the fall, 2.57 s after the first press with a press every sixth of a second; the kill follows); B (cut, cut, down, kill, as
  it was); parry, one cut, down, kill; a blow taken in the middle of the hop (she drops from where she was); a dash and a parry
  out of the wheel while she is turning (the turn is let go); and two runs of 90 s of keys at random with him fighting, one of
  them nearly all cuts (4 kills in the one, 7 in the other): no error, nothing left turned or off the floor.
- Pictures: her poses for each cut from the front, the side and the play camera; the whole string from the side, every third
  step (`out/review/mesh_string_side_*.jpg`); and from the play camera, `out/string_sheet.jpg`.
- **Not seen in motion, not heard, not felt.** The app's pane cannot show me motion and I cannot hear. How the flurry reads at
  speed, whether the wheel looks like a turn or like a figure on a turntable, and all three new sounds are the user's to say.

**What my own review caught, and what was done.**
- The flurry lost him after two cuts (each drives him 14 cm back): she now closes on him and stays on him through all five.
- The landing's blade pointed straight down, like a stick stood on the floor: driving the physics over the timeline let the
  sword sag. The flurry, the thrust and the fall are now the written poses exactly (`"driven": false`); only the wheel is driven.
- In the thrust and in the landing her left hand was not holding the handle (19 cm and 9 cm from it): the page refuses a hold
  when the arm would have to go through her chest, or when the sword arm is at full stretch. Both were rewritten with the hilt on
  her middle line and the elbows a little bent. Left hand on the handle now: the thrust 100% of its steps, the fall from the top
  of the hop on; the flurry from its second cut.
- Her left arm passed through her chest for two or three steps where a pose jumps (the flurry's first cut, the rise into the
  hop). An arm found deep in her chest is now swung clear at once instead of eased out (`clear` in `play/hands.js`).
  What is left, by the stand-in for her chest (cuts one and two measure 6.5 and 5.7 cm, which is clear to the eye): the flurry
  10.2 cm for two steps on its first cut and under 7 after; the thrust's wind 7.6 for five steps; the wheel's wind 7.8 for two;
  the hop's rise 7.0 for two. In the stills her arms lie against the sides of her chest, not through it.

Known:
- Her feet do not step: in the flurry she glides 0.7 m on planted feet as she follows him; into the thrust, the wheel and the
  fall she is moved (up to 26 m/s for a few steps) and only dust covers it.
- The wheel turns the whole figure as one piece; her feet turn on the spot.
- The flurry's five corners are held poses; at speed it may read as a flicker of stances. From the side its strokes look like
  chevrons, from behind like crossing lines.
- From behind her, the thrust's lance is a point; the ring is what shows.
- At the flurry's first corner (low left) the left hand cannot keep the handle, as in cut one's end.
- He takes the flurry as his two old recoils, one way and the other; the wheel as his second recoil; only the thrust has a
  reaction of its own.
- Against one man who does not guard, pressing the cut and nothing else wins every time: the string holds him from first cut
  to last. It did with two cuts as well. What makes the parry needed in the old build (his guard, more than one of him) is here
  only as G.
- Not made: the string's branches, the launcher and what follows it in the air, the blade's changing length, her guard on a
  held button, his posture, counters, the chain, Weight.

## The user's verdict on the rest of the string (2026-11-19, after playing)

Their answer to "How do the four new cuts feel when you play them?", given on a button of Claude's wording: "They feel good".

- **The flurry, the thrust, the wheel and the fall passed in play**, taken together.
- It came with no detail. Nothing is known yet about any one of the four, the three new sounds, his health, or the weak points
  listed above (her feet gliding into the new cuts, the wheel turning her as one piece, the flurry's held corners). They were
  not complained of; that is all.
- By rule 8 in `RULES.md` this is a pass, not a lock: any of the four can still be changed or bettered.

## The user on the six-cut string, and what comes before any more of it (2026-11-19, later)

Their words: "the attack string u brought is 1:1 from the previous itteration, I think we can do better, our basic attack string,
actually while we are at it, I wanna rethink our battle system from ground up, how does combat work in this game, let's figure
that out first. I never felt like our combat was that thought out in the previous attempt." And of this page: "I am also enjoying
perfecting our animations first in this sandbox little envoirnment, seems like a good aproach to get our work done".

- **The six-cut string is not the plan.** It stays in the page as it is, for comparison; its four new cuts are parts on the shelf.
  Carrying the old string across as it was answered "what did she have", not "what is a cut for".
- **His guard as the default** (Claude's proposal of the same morning) is withdrawn: it was the old build's answer too.
- **Nothing more is built here until the combat is worked out with them.** The research and the one proposal on the table:
  `CounterstanceGame/research/combat/2026-11-19-combat-rethink.md`. Not agreed.
- **Working here first is confirmed as the approach:** moves are made right in this page before they go anywhere else.
- **Asked the same day: would these clips work on the live site's Vee?** No. She is drawn by code and posed through her own dials
  (`js/rig.js` in the old tree: a hand's place round the body, the blade's direction, the feet), with no spine, wrists or fingers,
  so a clip made for a skeleton cannot be played on her. The clips here are ordinary glTF animation on the jam model's 68-bone
  game skeleton. The moves themselves are files of limb directions, so for another body the tool is run again against that body's
  measurements. That has not been tried.

## The pair, a first test: "alone, neither of them can end anything" (2026-11-19)

Asked: the user, 2026-11-19, after a day of working the combat out on paper (`CounterstanceGame/COMBAT.md`): "I'd say yeah lets
begin trying things out a little". What is tried first is the riskiest line on that page (§7.2). It is on by default;
`?pair=0` is the page as it was.

**What is in the page.**
- **A stand-in for Clyde.** Vee's own model made a little larger with a cold cast, wearing her clips, a black slab where the
  sword was. Nothing about him is Clyde yet: no model of his own, no moves of his own.
- **V (pad: Y) is the crossing.** They trade places in 0.24 s. You stay where you are, the body in your hands changes, and the
  camera does not move.
- **Whoever put a man down cannot end him; the other can.**
  - Vee cuts a man down (36 health): he kneels, and her cut does nothing more to him. Clyde ends him, by arriving within 3.4 m
    or with a blast.
  - Clyde's blast (the cut button, reach 7.5 m) throws a man down and pins him for 4.5 s. Clyde cannot end him. Vee ends him,
    by arriving within 3.6 m or along her line, or by hand (the old kill, with its film frames).
- **Men mend.** Two pale spares hang at his hips. Cut down and left for 5 s, he puts one on and gets up whole. With none left he
  is worn out: he is gone from the fight, and nothing is gained.
- **Her cuts stay on him** as thin white lines until he mends.
- **Life** is one count for both: 10. A blow through Vee costs 3 and takes her out for 4 s (he crosses in for her, and there is
  no crossing until she is up). A blow through Clyde costs 1. A finish gives back 1, and 1 more for each spare the man still
  carried. At nothing, the room again.
- **An arrival** ends what the other put down there. A standing man is shoved off by his landing, or cut once by her line. An
  arrival that does neither leaves you open for 0.45 s.
- **As Clyde:** he walks (3.3 m/s), blasts (0.9 s apart) and guards while K / RB is held (blows stop on the slab).

**Stand-ins, and what is not in it.** No Weight, so his blasts cost nothing and there is no Counter. The crossing does not yet
answer a blow about to land. The slab is not swung. The one you are not playing only stands on the far side. One man at a time.
Spares cannot be cut off the belt. His blast is her thrust's pose and his landing her falling cut's.

**Checked by me**, stepping the page by hand:
- every rule above once (cut down, cannot end, mends; the crossing with a finish at his end and at hers; an empty crossing; her
  finishing by hand; worn out; struck and the forced crossing; no crossing while she is down; his guard; Life run out);
- two runs of random keys with the man fighting, 90 s and 120 s (107 crossings in the second): no error, nothing left off the
  floor or turned;
- `?pair=0` still plays as before.

**What that review caught.** Two crossings alone killed any man in reach: his landing pinned him and her arrival ended him. His
landing now only shoves a standing man.

**Not checked:** how any of it looks or feels in motion; sound; the gamepad's Y.

**For the user's play:** is it fun that nothing dies until you cross; does the crossing read, and do you know who you are after
it; is one man enough to tell.

Stills: `out/shots/pair_start.jpg`, `pair_clyde.jpg`, `pair_seams.jpg`, `pair_cross.jpg`, `pair_blast.jpg` (the last three were
taken before he was given the cold cast).

## The user's verdict on the pair's first test, and what was changed for it (2026-11-19, after playing)

Their words: "It is really cool, but ever so slightly jarring, that why did I suddenly stop doing damage... Also wow cool big
sword, looks actually pretty cool, I like ridiculous sizes like this."

- **The rule passed its first play** ("really cool"), with one fault: the moment her cuts stopped doing anything.
- **The slab reads as a big sword,** and they like its size. That is taste (rule 8): it decides nothing about what Clyde carries.
  One fact worth keeping from it: at this size and shape the stand-in does not read as a gun.

**Claude's reading of the fault (not their words).** Once he was down, her next press landed on nothing, and a line of text
said why. In the page as it was before the pair, that same press was the kill. A press that reaches a man and gets no answer
feels like the game switching her off.

**What was changed.**
- **Her cuts keep landing on a man she has cut down:** blood, the stop, the sound, another white line on him. The whole string
  now runs through him.
- **On his knees, each cut takes a spare off his belt.** It flies as his sword did. With none left, the next cut wears him out
  at once (he lies there, and another man comes). So she can beat a man alone, the long way, and gain nothing.
- **Crossing early is now worth something you can see:** every spare still on his belt when Clyde ends him is Life.
- **Clyde the same:** his blast on a man he threw down throws him again and blows a spare off; it cannot end him.
- **Any cut of hers that reaches a man Clyde threw down ends him,** from the air too.
- **His body says whose he is.** Her white lines flare on a man she cut down (Clyde's to end); a white ring lies round a man
  Clyde threw down (hers).
- The two lines of text that explained the refusals are gone.

**The measure this gives the review** (a fault the user caught and the review had missed): no press without an answer. The page
counts every strike that reaches a living man and does nothing (`PAIR.unanswered`), and the count has to be zero. First run
after the change: 3 (her cuts in the air over a man Clyde had thrown down); fixed; then 0 in two runs of random keys, 150 s and
120 s, with no error.

**Checked by me:** the string through a downed man step by step (down at the flurry's third cut, the thrust and the wheel land
on him, the fall takes one spare, two more cuts wear him out); Clyde's blasts on a man on his knees (two spares off, then worn
out); stills `out/shots/pair2_down.jpg`, `pair2_spare.jpg`, `pair2_ring.jpg`. **Seen in the stills:** from behind the one in
your hands, the man straight ahead is half hidden by your own body, and the ring with him; it shows from any angle to the side.
**Not checked:** motion, sound, feel.

## The user's second verdict on the pair: the lock goes (2026-11-19, after playing the changed test)

Their words: "Still a little jarring, because no matter what I do I can't finish the guy off, and it's not the smoothest
switching to a different guy just to press one button. That's the whole problem, why can't Vee just slice his head off while
she's at it, what is it that necasssitates Clyde jumping in?"

- **Nothing necessitated it.** "Alone, neither of them can end anything" was a lock with no reason the player could see. It was
  built from a thought of theirs, marked in `COMBAT.md` as the riskiest line with "if it is not fun in play, it goes", and
  played twice. It is out.
- The fix made after the first play (her cuts taking his spares) answered the wrong question: it gave the press an answer and
  left the lock.
- **Claude's reading of the second half (not their words):** switching felt like pressing one button because, with one kind of
  man whom Vee answers completely, there is no reason in the page to be Clyde except the rule.

**The test now.**
- **Either of them can end a man.** Vee takes the head by hand as before (the kill with its film frames). Clyde's blast ends a
  man who is down.
- **Ended by the one who put him down: nothing gained. Ended by the other: Life,** 1 and 1 for each spare still on his belt.
  So after he drops, one more cut ends him alone, and V instead brings Clyde in and pays.
- The signs keep their places with a new meaning: her white lines flare on a man she cut down (Clyde ending him pays); a ring
  lies round a man Clyde threw down (Vee ending him pays).
- Her cuts no longer take spares, and nothing wears a man out but leaving him alone with none.

**Checked by me,** stepping by hand: Vee alone (cut down, the kill, Life unchanged); together both ways (she cuts down and he
crosses in: Life +3; he throws down and she crosses in: Life +3); Clyde alone (two blasts: ended, Life unchanged); a run of
random keys, 150 s, with the man fighting: no error, no press without an answer. **Not checked:** motion, sound, feel.

**Not built, proposed to the user:** the call. A tap brings the other in to end the man you put down and sends them back, and
you never leave your body; a hold trades places as now.

## Any finish heals, and his guard is on (2026-11-19, at the user's word)

Their thought first: "it can just be a cool cosmetic detail that if Vee leaves the field while a man is awaiting finisher, and
you switch to Clyde he just finishes them off, like a cool thought out little detail rather than a enforced mechanic. Just an
idea though. Because we also can't lore wise justify why one is incappable of finishing off any target on their own." Then, to
"Should any finish heal, whoever makes it?": "Yes, I think that might be the idea yeah".

**The test now.**
- **Either of them ends a man, and any finish gives Life:** 1, and 1 for each spare still on his belt. There is no rule about
  who ends whom.
- **Switching while a man is down still ends him as the other arrives.** A detail; nothing hangs on it.
- The flaring lines and the ring are gone: they marked whose he was. Her cuts still stay on him as white lines.
- **He guards his front by default** (G turns it off). It is the guard the page already had: one blocked cut throws her off and
  he answers at once. She opens him by parrying his cut, or from behind. Clyde's blast breaks the guard and throws him down.
- **Known, and not fixed:** his blasts cost nothing, so against a guarding man Clyde is simply the easy answer. Their price is
  Weight, which is not in the test.

**Checked by me,** stepping by hand: her cut on his guard (thrown off, he takes nothing); parry, cut, the kill by her own hand
(Life 4 to 7); Clyde's blast on a guarding man and a second to end him (Life 4 to 7); two runs of random keys with the guard on,
150 s and 120 s: no error, no press without an answer. **Not checked:** motion, sound, feel.

**For the user's play:** is breaking a guard with him a reason to be Clyde?

## Clyde's own body and moves, the jam's cast as three kinds of men, and thrown power (2026-11-19)

Asked: the user, 2026-11-19, after playing the pair with the guard on ("It plays nicely together, it's all pieced nicely"): "why
don't we drag in CLyde's model from the Epic mega jam repo as well, have some fun with him too, get his movement in, give him a
weapon, get some of the other NPC models as well, make some enemies out of them with some basic mechanics. Give our combat more
shape". And how to work: "you are not a guest in this work, you own it ... figure out the how(s) while I cook up the what(s)"
(now rule 9 in `RULES.md`). Splitting the work across helpers was offered and used: two ran beside the main work, one on the
bodies and one on the jam's motions; what each reported was checked in the page before it was used. **The motions were a
misreading of "get his movement in" and are gone again: see "The jam's motions" below.**

**The jam's bodies are here for the test page only**, as Vee's model was. They come from `D:\code\UnrealGameJam` (read, never
changed) and cannot ship in Counterstance. Nothing else of the jam's is in the page.

**The bodies** (`play/models/`, seven: Clyde, the judge, Axon, and four passers-by; made by `tools/body_run.py`).
- The jam's bodies carry the same 68 bone names as Vee's, but their rest poses were not hers (a head up to 146° off), so her
  clips would have mangled them. Each was re-posed into her rest pose, the mesh following by its own weights. Each has a `sword`
  node in the right hand, and its pictures at 1024.
- **Checked:** each file (68 joints in her order, the sword under `hand_r`); all seven loaded in the page; every kind cut down
  and killed; `out/shots/bodies_lineup_front.jpg`; the helper's sheets, `out/models/*_sheet.jpg`.
- **Faults known and left:** the woman in the suit: her skirt tears in long lunges (not in the clips the men use: looked at in
  `out/shots/suitw_check.jpg`); long coats go through the floor when a man kneels or lies; the judge and the man in the suit
  stand with one sole up to 1.9 cm above the other. Axon is made and not used.
- The page loads in about 2 s now: each of these is 2.7 MB, where Vee's 18 MB body stood in for every one of them.

**The page holds several men at once.**
- It was written for one man. Rather than rewrite it, one man at a time is "bound" (`bind` in `play/main.js`): the old code runs
  on him, each in turn. `enemies[]` holds each man's body, state, hands, the cuts on him and his spares.
- **Waves.** When the floor is empty the next come: a guard; two townsfolk; two and a guard; the big one alone; three and the big
  one; two, a guard and the big one; then round again from the second.
- **At most two of them cut at a time** (`TUNE.slots`); the rest wait a step further off. They do not stand inside each other.
- **Her cut meets every man in its way.** One parry answers every blow arriving with it. The glint shows on every blade about
  to land.
- **Bodies of different sizes.** A clip made on Vee's body is fitted to another by the height of its hips (`fitClip`).

**Three kinds of men** (`KINDS`): all get up while they have a spare, all give Life when finished. They are told apart by who
they are, not by a tint (a tint is only put on Vee's body when it has to stand in for a missing file).
| Kind | Body | What he asks |
|---|---|---|
| townsfolk | three of the jam's passers-by | numbers: quick cuts, no guard, 24 health, one spare |
| the guard | the jam's man in a suit; his blade is lit | his guard: her cuts are thrown off unless she parries him, gets behind him, or Clyde breaks it; from 5 m and more he throws power (below); 36 health, two spares |
| the driven | the jam's judge, a sixth larger | weight: her cuts land but do not stop his swing; his blow throws her 8 m/s even when she parries it and costs 5 Life unparried (2 through Clyde); 70 health, two spares |

**Clyde.** His own body from the jam, a tenth larger here: the jam's Clyde is a slim man in a long coat, and the user's Clyde is
"chunky, beefy, meaty", "a tank"; the size is a stand-in for that, not a redesign. The gun is a black slab with three barrels at
its end, in the grip the sword had.
| Input | What it does |
|---|---|
| cut | the blast: every man in its cone is thrown down; a guard is broken; a man already down is ended |
| C | the gun swung all round him: men on their feet are thrown open for over a second (hers to cut down in one); men who are down are ended |
| Space | a blast at the ground: he is thrown 1.6 m up, steers a little, and from that height his landing throws down everyone within 3.4 m |
| Shift | a blast behind him: he is thrown about 3 m the way he is moving |
| K, pressed as a blow lands | the stop: the blow dies on him, the weapon is torn from the man's hand and the man goes down |
| K, held | the guard |
His blast has a sound of its own (two takes through fal: 2.8 s, $0.006; all sounds so far about $0.18 of the $2).

**Thrown power** (the Power row of `COMBAT.md` §5; proposed there, and here only to be played).
- From a distance the guard winds up as for a cut, his blade glints, and a pale bolt leaves it: 14 m/s, straight at where you
  stood. Stepping aside is enough.
- **Vee parries it** (the same press, the same window, a press 0.07 s late still reads): it rides her blade, which is lit. Her
  next cut that lands jumps to every man on his feet within 6 m of the one it met; a guard does not turn it.
- **Clyde stops it** (K on time, or K held): it loads the gun, whose edge is lit. His next blast forks: 1.7 times as far, in a
  cone twice as wide.
- Unanswered: on her, 3 Life and she is down as from any blow; on him, 1.

**The jam's motions: taken out the same night, at the user's word.** I had sixteen of the jam's video-made motions converted
to the page's skeleton and used three on the men (a guard's stance, a parried man, a man the gun's swing threw open). The
user, on reading that: "Yeah no we weren't supposed to use the Jam's motions at all, just the model, animations gonna have to
be redone from scratch. Especially to match his gameplay personality."
- Removed: the three from the page's code, all sixteen clips, the tools that made them, their sheets and the pictures that
  compared them. The page's code is as it was before they went in.
- Every motion in the page is now the page's own. The men wear the clips they had. Clyde wore Vee's clips, fitted to his
  height, as stand-ins until his own were made the same night (the section after this one).
- The guard no longer has a stance of his own; his lit blade still marks him.

**Faults the review found, and their fixes.**
- **A press made while the world holds on a hit was lost** (any press but her parry; a hold is up to 0.2 s). It has been so
  since the page had a hold. Now such a press is read the moment the world moves again.
- **Clyde ignored a press made while he was landing, struck, or ending a blast.** Now his last press is kept half a second.
- **A head cut from one of the jam's bodies drew the neck out between head and body** (their necks are weighted to both). Once
  the head is off, its share of the neck goes with it.
- **A worn-out man's neck stretched two metres.** He goes down by the kill's clip, which throws the head; his head now stays on
  him. This was in the page since the pair's first test and was missed then. The measure added for it: the unattended run reads
  the distance from head to neck on every man whose head is on (0.084 m at most over the run below).

**Checked by me.** Stepping by hand: a bolt turned by her on time and a hair late; the cut after it jumping to two men; a bolt
nothing answers (Life 10 to 7, he crosses in); a bolt on his guard, then the forked blast (two men down at 2.3 m and 7.1 m); a
bolt he takes (10 to 9); every kind cut down and killed by her; a press in a hold kept; a press in his landing kept. An
unattended run of random keys, 5 min 25 s, the men fighting: the 20th wave reached, 49 finishes, no error, no press without an answer, Life
never below 3. After the jam's motions were taken out: the page loaded again in both forms, a parry and the gun's swing
stepped by hand (both back on the clips they had), and a third unattended run of 3 min: no error, no press without an answer.
**Not checked:** motion, sound, feel. Nothing here has been played by a person. In two of the three runs random keys never
lost all their Life; in the third they lost it once. Whether that is too easy is for play to say.

**How it is tested without a screen.** `play/harness.js` is pasted into the page's tab (it waits for the load, gives the window
a size when the Browser pane is hidden, and adds `__step`, `__only`, `__shot`, `__sheet`). Pictures go to `out/shots/` through
the server (`tools/serve.py`). It is not loaded by the page itself.

## Clyde's own animations, from scratch (2026-11-19)

Asked: the user, 2026-11-19, of the jam's motions: "animations gonna have to be redone from scratch. Especially to match his
gameplay personality." Then, to "animate him after you have played his moves, or start now?": "Start now, I won't be able to
seperate the lack of animation to actual gameplay specific problems". Of Clyde himself, earlier that day: "chunky, beefy, meaty,
he's heavy, he's a tank, he's doom guy from doom eternal, he hits hard and blocks hard".

**Nothing he does is Vee's now, and nothing is the jam's.** Every state he can be in has a clip made for him.

**How he is written** (my reading of their words; theirs to correct): the gun is the weight in every pose and his body answers it.
- At rest its far end is on the ground ahead of him and he stands over the near end, both hands on it. He never holds it up for
  nothing.
- Every move is a heave from there. The blast: he sinks, rips the muzzle level, fires; the kick goes back through his arms into
  his hips and skids him; then the muzzle falls and lands.
- The guard: he stands the gun up on its heel like a door and gets behind it. The stop is the same thing done as a shove.
- He does not dance. In everything that is not a jump or a dash his feet are wide and do not move.

**His moves** (the keys are unchanged):
| State | Clip | What it is | Made from |
|---|---|---|---|
| standing | `c_idle` | at rest over the gun, breathing, 3.85 s | two poses |
| moving | `c_walk` | a jog, both hands on the gun, its far end a hand above the ground | real strides: CMU 16_35 and 16_36, 2.6 m/s, two different strides |
| cut | `c_blast` | sink, rip it level, shot at 0.17 s, kick, the muzzle falls; 0.65 s | four poses |
| K held | `c_guard` | behind the gun stood on its heel, breathing | two poses |
| K held, moving | `c_shuffle` | walking behind it, its heel dragged | real strides: CMU 16_15, 1.0 m/s |
| K on time | `c_stop` | the gun shoved into the blow; 0.42 s | two poses |
| C | `c_swing` | wound back to his right, swung through the front at 0.3 s, down on his left; 0.83 s | four poses |
| Space | `c_air`, then `c_land` | bent over the gun pointed at the ground; thrown up with his knees drawn; lands deep over it | three poses |
| Shift, and crossing in | `c_dash` | pitched forward, the gun behind him in one hand pointing back | one pose |
| struck | `c_hurt` | his chest knocked round a little; his feet do not move; 0.4 s | two poses |

**How they are made.** The same way Vee's cuts were: poses written as limb directions and turned into clips by `tools/move.py`.
- `python tools/add_clyde_poses.py --build` writes his 16 poses into `poses.json` (`c_*`) and his 9 moves into `moves/c_*.json`
  and builds them: about 35 s for all of it, so a pose can be changed and seen again in a minute.
- **His feet do not slide between two poses of a move.** Standing poses say where his hips go (down, forward, sideways); the
  script works his legs out to the same two planted feet.
- **His gaits are a real man's strides** (`tools/real_clip.py c_walk c_shuffle`), fitted to his own skeleton by the page
  (`play/realclip.js`). His arms are not the runner's: both are written onto the gun, and the gun keeps to the way he is going
  more than to his chest, as a weight does.
- **The gun plays its own part, and that part is the page's** (`gunStep` in `play/main.js`), because no clip made on one body
  can put a two-metre gun exactly on the ground under another:
  - it has two grips on its near edge, one above the other, and rails down both faces; his right hand has the lower grip, and
    the page carries his left onto the upper (`place` in `play/hands.js`);
  - its body turns about the lower grip as on a swivel: edge up when carried, face to the front in the guard, flat in the swing;
  - at rest its far corner lies on the ground exactly; nowhere does any corner of it go under the ground;
  - in the guard it stands on its heel exactly, let down through his hands until it does.

**Checked by me.**
- Stills of every move on his body (`out/shots/clyde_own_*.jpg`; `clyde_own_moves.jpg` has one of each).
- The stop, stepped by hand against a man who cuts: the gun goes into the blow and the man's blade is torn away.
- Three unattended runs of random keys with the men fighting (4, 5 and 4 minutes; he was in hand about half of each, in every
  state): no error, no press without an answer. Read every frame: the gun's far end was never more than 6 mm under the ground;
  his hips on the ground were between 0.81 and 1.13 m; his left hand was off its grip in about 6 in 100 frames (mostly as he
  lands from a crossing or leaves the ground: it is coming back from where the dash threw it).
- His jog at the page's speed (3.3 m/s) plays 1.12 times as fast as it was run; a foot that is down moves 4 mm a frame.
- Both forms of the page load.
**Not checked: motion, sound, feel. I have only seen stills and numbers. Nobody has played it.**

**What I think is weak, before anyone plays it:**
1. **The swing does not go all round him.** His body sweeps from behind his right, through the front, to his left with his feet
   planted; only the ring of dust says "all round". A full turn needs steps, which this way of making moves does not give yet.
2. **Nothing in his jog says the gun is heavy** except that his arms do not swing. He is upright, as the man who was captured was.
3. **Being struck is small on purpose** and may read as nothing happening.
4. **In the guard the gun slides through his hands** as it stands up, from its near edge to its rails. A still shows it; whether
   motion hides it is for play.
5. **His right hand closes as it would on the sword's handle.** No fingers were posed for the gun.
6. **His coat hangs as it is skinned.** It is not given weight, as Vee's hair and trousers were.
7. He stands the gun up **muzzle to the sky**. That was the way a hand can hold it; it may not be what the user sees.

## Playing it from another machine (2026-11-19)

Asked: the user, 2026-11-19, after a first short play over a stream: "I can't test further overmoonlight, deploy it somewhere
for me to test remotely".

- `bash tools/deploy_remote.sh` puts a copy of only what the page loads (no tools, no test harness) on Vercel, as its own project
  `a6-play` on the account this PC's Vercel tool is signed in to. It is not the live site and shares nothing with it.
- **The link is new every time, and it is private:** it asks for that account's sign-in, nothing is attached to a public
  address, and the pages ask not to be indexed. The jam's bodies are in the page for testing only and must stay behind that
  sign-in: no domain and no change to the protection without the user's word.
- **After any change to the page while the user is away from this PC, run it again and give them the new link.**
- It is made as what Vercel calls a production deployment with `--skip-domain`. A "preview" is just as private, but Vercel
  writes its comment toolbar into a preview's page, and a game that uses the keyboard does not want that.

**Checked:** opened without a sign-in, the page and its files are refused (sent to Vercel's sign-in); fetched with the signed-in
tool, the page and the files asked for come back byte for byte; all 148 files the page asks for are in the copy by exact
spelling (the host tells capitals from small letters, this PC does not). **Not checked:** the page running in a browser from
that address, which needs the user's own sign-in.

Three copies are in that project from the day it was set up: the first, one made as a preview while the recipe was tried, and
the recipe's final form. All three are private.

## The user's first play from the link (2026-11-20)

Their words: "It's stuck on "Loading Vee" for a long ass time but then it started working. Not a fan of Vee dying in one hit,
that's not what I meant with her having less life. But my god it's awesome, Vee's ultra fast sword attacks and Clyde's heavy ass
attacks, its AWESOME."

- **A blow no longer takes Vee out of your hands.** It costs what it did (3 Life, 5 from the big one, against Clyde's 1 and 2)
  and she stays. The four seconds down and the forced crossing are gone. Stepped by hand: three blows, Life 10, 7, 4, 1, still her.
- **The wait before the first picture now counts megabytes.** Nothing is smaller yet: Vee's own body is 18 of the 45.
- Their thoughts on Clyde moving fast (a committed charge like Overwatch's Reinhardt, driven by the gun; the old build's hop
  at speed) are thoughts, not built. COMBAT.md section 6.

## The slabsword, and more of Clyde's combat on it (2026-11-20)

Asked: the user, of the third round of concept art (`research/combat/clyde-weapon-concepts/2026-11-20-r3-slabsword.webp`): "this
is a strong concept", then "Yeah go for it build it, expand Clyde's combat alongside it, implement some of the ideas we
discussed". Decided by them that day: it does not cut ("you can still blunt hit like a sword ... my god it hurts like hell").

**The gun is now that sword** (drawn in code, still a stand-in for a modelled one): a hilt for both hands, a crossguard and
pommel, a blunt slab 1.4 m long and 0.95 m wide with three ports in its far edge, rails down both faces, and a window in each
face that shows what it holds. The concept drew it about 0.8 m wide; it is wider here because they asked twice for wider.
- **Both hands are on the hilt**, as on a sword. (His model's chest was never measured, so his left hand is simply carried
  there: `plain` in `play/hands.js`.)
- **At rest and when fired it lies flat**, its far edge on the ground at rest.
- **The guard is the other way up:** ports on the ground, hilt in the air, him behind it with his hands on the rails. So he
  cannot fire from behind it.
- **He walks with it across his right shoulder**, his left arm the runner's own.

**What he can do that he could not** (the ideas of that day's talk that were built):
| Input | What it does |
|---|---|
| E / LB | he drives it into the ground and it comes up loaded: the window turns brown |
| cut, loaded with ground | one heavy shot: straight, narrow, 1.6 times as far, and it ends a man who is on his feet |
| cut, loaded with power he stopped | as before: forked, wide and far; the window is blue |
| cut, empty | the short wide blast |
| Q / LT | he throws it: flat, spinning, 21 m/s; whoever it meets is put down, a man already down is ended |
| without it | cut is a fist (a man reels, a man who is down is ended); no guard, no stop, no blast, no jump, no dash; any of those keys says so on the screen; walking to where it lies puts it back in his hands |

**Not built from that talk:** the committed charge driven by the gun and the hop at speed (the user: not yet); what he caught
going back out as the thing it was, beyond the bolt and the ground; throwing as something Vee can knock back to him.

**Checked by me:** stills (`out/shots/slab_second.jpg`); an unattended run of random keys, 5 minutes, with E and Q among them:
no error, no press without an answer, the gun never more than 1 cm under the ground, his left hand never off the hilt when it
should be on; he threw it once and dug three times in that run. Both forms of the page load. **Not checked:** motion, sound,
feel; nobody has played it.
**Known:** in the guard his left hand stops about 19 cm short of its rail. His fist uses the stop's clip (arms driven out), and
the throw uses the swing's: neither has a move of its own yet. He walks without the gun with his right arm still held as if it
were on his shoulder.


## The slab has a place of its own (2026-11-20)

The user, after playing the drag: "The drag approach is good, but it still falls apart when he jumps or dashes, it's not
consistent, the switches in poses and body movement and weapon position is so rapid and unnautral. His feet are also weirdly bent
upwards when walking around..."

**What was wrong, measured.** `play/harness.js` has a meter now, `__whip(frames, script)`: frame by frame it measures how fast
the slab turns, how fast its far end moves, how fast his hands, body and legs move seen from his own feet, and how fast he turns,
and names the state and clips of the worst of each. Before this change a pose said where the slab pointed, so every change of pose
threw it across: up to 9,000 degrees a second on a jump, 2,300 on the guard, 1,300 coming out of a dash, and 512 whenever he
turned (it was rigid to his body). His feet: the walker's foot flat on the ground came out on this body with its toes about 34
degrees in the air (the walker's ankle sits lower over his toes than this body's does in its shoes).

**What it is now** (`play/main.js`, from "Where it is"):
- **On the ground it lies where it was put** (states in `LIE`). Its far edge stays where it is and follows only as he pulls it,
  so it trails him as he walks and stays where it is when he turns. His right arm is carried to its hilt wherever that is about
  him (`HOLD`), and both hands have it when it lies in front of him.
- **It cannot lie across his own body.** Between 95 and 125 degrees round on his left it is hauled round with him, and he turns
  more slowly while he does (`YANK`). Walking toward it, he swings it out round his right side and it falls in behind him.
- **In a blow, the guard and the air a clip says where it points** (read once from each clip into `dirTab`, so a pose still
  changing over cannot throw it), but it starts from where it is: what is between the two is kept and let go of over a time that
  fits how far it has to come (`SWING`), and from behind him it comes round his right side.
- **What follows from that.** Turned to face a slab that lay behind him, he fires at once; with it behind him he hauls it round
  first (the blast begun part-way through `c_blast_d` when it lies beside him). A dash throws him and the slab comes after him;
  with the slab ahead of the way he goes, he drives it before him (`c_ram`). A jump leaves the ground with the slab where it lay
  (`c_air` from in front, `c_air_d` from behind), brings it over his head and comes down with it. Coming in through a crossing
  it is over his head and coming down (`c_plunge`). Dig, a blow taken and picking it up leave it where it lies.
- **He turns to what he is doing over a few pictures** (`CL.face`), not in one. His walking turn is 6.5 radians a second (it was 9).
- **A pose never jumps because a third clip came in** while two were still changing over (`Actor.multi`, Clyde only).
- **His feet** (`play/realclip.js`, heavy): the walker's foot flat on the ground is this body's foot flat on the ground, and no
  part of his sole (taken from the mesh) goes under the ground: where it would, his ankle is raised.
- **The swing's sweep takes 18 pictures, not 11**, and the hit comes 2 pictures later: the slab is twice the size it was when
  that move was written.

**After, by the same meter** (9,000 to 12,000 frames of random keys with men fighting back; no error, no press without an
answer): the slab's fastest turning is in the strikes themselves (the swing about 1,500 degrees a second, the blast's haul and the
guard coming up about 1,300, the jump about 1,050) and in a crossing (about 1,700, in a quarter of a second); walking, turning and
dashing are about 250. His legs were at 22 to 27 m/s on a change of move and are at 17 or less. The lowest any part of the slab's
far end went was 2 cm under the ground.

**A mistake of mine, found here.** Making his chest and arms larger (`bulk`) also made everything his hand holds larger, by the
same 1.22. So since the build the user called right ("Sizes are right") the slab on screen has been about 3.9 m from pommel to
ports, its blade 2.9 m by 1.3 m, not the 2.6 m by 0.95 m I reported; and the page's own sums for where its far end is were
22% short. The sums are corrected (`gs` in `gunStep`); what is on screen is unchanged, since that is what was approved.

**Checked by:** the meter, stills (`out/shots/place_*.jpg`), unattended runs, and the Vee-only page (`?pair=0`). **Not checked:**
motion, by eye; sound (the drag has no scrape yet); play.

**What I think is weak:**
- The guard from behind him takes 0.28 s to come up. It is his block and his timed stop, so that changes how they play.
- The blast from the drag is 0.33 s to the shot, and its haul still passes through anyone beside him without touching them.
- Sharp left turns are slower than right turns while he drags it (it has to be hauled round his body).
- The punch and the throw still borrow other moves' animation; without the slab he walks as if he still had it.
- Only the open walk was remade; his walk behind the guard is the old one.
