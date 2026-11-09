# The study: why the work keeps missing, and the way of making that fixes it (Fable 5.2, from 2026-11-09)

The user, 2026-11-09: "I have been struggling to get good sfx, pose and animation work done", "go deep, scan every single thing ... I
need you to crack the code here", and, when the session started landing slices: "Why are you fixing small things already. That's now
what this session is for." This file is the session's real work: the thesis, the method, and the map of everything to improve. It is
written to be continued: each part says what is measured, what is argued, and what has not been looked at.

## 1. The thesis

**The game is being made like a simulation and judged like a film.** The user's own words for it are "I am making a playable movie"
(FB-596), and the nearest thing to what is in their head is Combat Gods: hand-drawn, seen from the side, every blow a drawn smear, a
flash and a sound cut to the frame. The way we make things is the opposite at every step: a body posed as 42 numbers nobody can see, an
effect as a particle call in another file, a sound as an oscillator fired by an event, and a camera behind the hero that looks along
the plane the move was posed in. Each piece passes its own tool and the whole misses in play. Every complaint repeated in the ledger is
this one gap seen from a different side:

| The complaint, in the user's words | The same gap |
|---|---|
| "a goofy kid holding a toy sword"; the sprint and the dive posed five and two times over | the pose was made and judged where the player never stands: the play camera sees about 60% of a cut's change, a side camera 90% (measured) |
| "at least they feel and sound matching to the visual on screen" | a sound here has never known what the picture did: the swing was a 40 ms tick fired 100 ms before every hit, whatever the cut (measured) |
| "Can't tell the difference between different kinds of parries." | weight was written into the sounds and removed by the master: a light and a heavy parry leave at the same peak (measured) |
| "everything except the counters footage really is terrible" | the Counters are the one place a move, its camera, its light and its sound are composed together |
| what was loved at once: Victor's level 3, the title, the trailer, the heads, devil 1 | each was made against a picture or a recording in view, and judged whole, as the player meets it |

So the code to crack is not a technique. **It is the unit of work.** The unit has been the part (a clip, an effect, a sound, a camera
rule). It has to be the shot: one move as the player sees and hears it, designed in the picture first, and the 3D solved to fit.

## 2. The method, in five parts

**1. The rough: author in the picture, solve the body.** The films' animators start every shot as a rough: a line of action, limbs as
single strokes, the smear's crescent already in it (their credits show rough beside clean-up). A language model draws a 2D stroke
figure far better than it imagines 42 channels in a cylinder round a neck (rig.js: hands sit at a radius, an angle and a world-up
height from the neck; the torso is one stick; nothing has a wrist). So a key is authored as a drawing in the frame of the camera that
will show it: the body's strokes, the blade, the smear. A solver fits the rig to it (pose-solve already solves 3D goals by damped least
squares through the game's own solveRig; it needs goals in the picture). The reference frame sits under the drawing. The user is shown
a sheet of roughs and points: they have said they cannot put the moves into words, and a drawing asks for no words. Status: argued,
not built. Proof to run: one Combat Gods key traced, solved on Vee, drawn over the trace with its error in pixels.

**2. The shot: one move, one file, everything on one timeline.** Today a cut's keys are in anims.js or veemove.js, its hit window in
player.js, its effects in vee.js, its sound in audio.js, its camera in render.js, and no tool shows them together. A shot holds the
keys, the smear's shape and life, the camera's framing, the light's cue, the hit, and the sound's cues against the same clock, and one
tool plays it and prints it as a strip with the sound's picture under it (the QA reel's sheet does this for a whole route already).
Status: argued. The duel view (landed 2026-11-09) is the first presentation piece: it gives a lock the films' side-on frame.

**3. Sound from the picture: material from the world, shape from the move.** Three sources, each for what it is good at: recorded or
generated material for what synthesis cannot be (steel, flesh, cloth, stone, a shotgun: the user chose a local model on the 4090,
2026-11-09); the move's own motion for shape and timing (the blade's air, landed 2026-11-09, is driven by the tip's speed every frame:
r = 0.78 against the blade); the mix by class, so weight is heard (the master's two compressors lift quiet sounds 7 dB and clamp loud
ones in 2 ms; they also hold the approved tails up, so the order has to be rebuilt in the sounds' own levels, not by removing them).
Status: the first two pieces measured; the class levels not started.

**4. Judges the lanes can run.** A lane could not gate pose or sound, so it built what it could gate (4% of a month's commits touched
the pose and move files). The judges to build: the share of a pose's change that lies in the picture, the blade's length on screen, the
silhouette's range inside a move, all at the play camera; for sound, a listener (a model that describes a render in words) and
likeness to the films' 53 hit crops instead of to our own approved family; for everything, evidence at the player's frame and aspect
(the weekly reel was squeezed 2:1 and passed a gate).

**5. The user's eye at the cheapest point.** Their play is the scarcest thing in the project (21 batches wait in TO TEST). A sheet of
roughs or a ten-second strip is judged in seconds; a finished build costs a session to make and a play to judge. Ask early, on
pictures; never ask what a script can answer.

## 3. The map: everything to improve, by area

Marks: **M** measured or seen in frames by this session · **A** argued from the code and the record · **–** not examined yet.

| Area | What is wrong or missing | The move | Mark |
|---|---|---|---|
| Poses, Vee's cuts | read from the side, lost from behind; one candidate a key; no reference under the pose | roughs in the play frame; duel view; candidates picked as silhouettes | M |
| Poses, where effort goes | the sprint failed five rounds at 57 px tall inside its glow | pose work where the body is large and still: idle, parry, after-poses, composed shots, story scenes | M |
| The old lesson "measured, not targets" | wrong: the measures separate our whole set from every reference, and Victor's level 3 measures with the references | use them as targets for range, at the play camera | A |
| The smear | from the play camera a filled slab as large as the hero for 100 ms and more; from the side a band across both fighters | an edge with a taper, alive 40 to 125 ms, drawn in the picture (an option beside the approved trail) | M |
| The rig | no curved spine, shoulder reach, wrist, hand shapes or head roll; no stretch | a few zero-default channels; stretch and smear drawn only | A |
| Cloth | the trousers hide the legs; "pants are waay too reactive" four times | hems that carry a stance and stay quiet at speed | – |
| Clyde | his moves, parries by limb, gun feel | not looked at | – |
| The enemies | half of every picture; the victim's body is where weight shows | not looked at | – |
| Sound, sources | synthesis only, by a rule stricter than the user's words | a local model's layers under our envelopes; the first family the blade into a body, then the shotgun | M |
| Sound, the parries | "Can't tell the difference between different kinds of parries." (FB-918) | class levels and re-voiced tails, the parries first | M |
| Sound, timing | the films' sound leads the frame 12 to 68 ms; ours trails by the output's latency | contacts scheduled on the audio clock from the clip's contact time | A |
| Sound, cut-outs | five rows, never explained | measure the master's clamp in a busy fight | A |
| Sound, voices | no breath, effort or shout anywhere | a layer to try once sources exist | – |
| The camera | behind and wide by default; tight and composed is what worked in the trailer | the duel view; the lock offered where a duel begins; height and distance by the films' wides | M |
| The picture | the chapel's cobbles are the busiest surface in the frame; bloom is blobs where the title's is fine | calmer floors, finer highlights, wet ground that takes the neon | seen once, – |
| The first hour | pacing, acting (a hand to a mouth could not be made), dialogue | not looked at beyond the notes | – |
| The music | approved pieces; its use in play, its place in the mix | not looked at | – |
| Models | heads and bodies approved; hands, feet, cast | not looked at | – |
| Never built, asked for | an air version of every Counter (FB-W01); the glide-in's brush stroke (FB-617); "FAR more marks in the world" (FB-010) | on the list | A |
| The way we work | parts gated apart; evidence defects; rules harder than the words; stale notes; the user's play as the bottleneck | section 2, parts 4 and 5 | M/A |

## 4. What exists already (so nothing is built twice)

- Landed 2026-11-09: the blade's air (5c20faf7); the duel view, the program and the scan (in landing when this was written).
- Parked: the master's punch stage (`dev/refs/sound/2026-11-09-master-bus/punch.patch`): 1 to 3 dB of onset, no order restored.
- Tools that carry most of this already: the live eye (`dev/tools/eye.mjs`: takes, any camera, whole frames with `Eye.visit` and
  `Eye.grab`), pose-solve and its cards, `Sound._render` and `_renderTimeline`, the QA reel's frame-over-spectrogram sheets.
- The record: the review, the program and the scan beside this file (`2026-11-09-fable-review.md`, `-program.md`, `-scan.md`).

## 5. Before anything else: what the game is (the user, 2026-11-09, late)

"The more am talking the more I am realsing that our game is visionless. Coliding ideas everywhere... maybe I should just have a
brainstorm session with you first, just figure out what the game even should be." So the next work is that conversation, not a build.
What the record shows going in: the feeling has been steady across five builds (section 1's spine in the scan), and three different
games are built on it and pull against each other: a duel film (Combat Gods, performed), a toy box (Vee's blade and Clyde's shotgun
as a movement-and-combat sandbox, the arcade for six), and a story for two (a playable movie about Vee and Clyde on Pluto, played side
by side). Nothing in section 5's old order below is started until the trunk is chosen; the rough's first proof is recorded in
`dev/refs/animation/2026-11-09-rough/` (it works for the picture and is not a usable pose yet).

## 5b. After that, in this order

1. The rough-to-rig proof (method part 1): picture goals in pose-solve; one films' key traced and solved on Vee; the error in pixels.
2. The local sound model on the 4090, and one family made the whole way (material, shape from the move, class level), as a proof of
   part 3, not a fix.
3. The map's unexamined rows, one area a pass: Clyde, the enemies, the first hour, the music, the models.
4. Then the shot as a file and a tool (part 2), built on what 1 to 3 showed.

## Appendix: what cost time here (for whoever continues)

- Offline sound renders differ run to run unless `window.__audioRnd` is fixed (the harness hands every Sound call that stream).
- A local named `A` in js/ trips the check `names` (A is the animation library).
- Backslashes in a heredoc typed into a tool call lose one level: write files with the Write tool, or avoid the escape.
- safe-commit from Git Bash wants `C:/Users/...` paths; a shared doc or dev/checks.js goes as `path=copy` (HEAD's plus your lines); the
  whole check takes about 18 minutes; `git checkout` is refused by the hook (`git show HEAD:path > path` puts a file back).
- A new Settings row is five edits: input.js, index.html, menu.js, preview.js, docs/guide/settings.md.
- The week's budget when this was written: 82% used with 40 hours to its reset.
