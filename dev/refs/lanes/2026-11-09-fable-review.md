# A fresh review: sound, poses, animation and the way we work (Fable 5.2, 2026-11-09)

The user, 2026-11-09: "I have been struggling to get good sfx, pose and animation work done ... properly analyse and highlight every
single thing that we could improve to create the best possible game given the setup." Read-only: nothing in `js/` changed. No model
here hears, this one included: every sound finding is from the code and from measurement.

## The three findings that matter most

1. **The master bus undoes the mix** (measured, `dev/refs/sound/2026-11-09-master-bus/dyn.js`). Everything, music included
   (`js/audio.js:3432`, `:187`), goes through two stacked WebAudio compressors (`js/audio.js:159-164`: 4:1 with a 2 ms attack, then
   20:1 with 1 ms). A WebAudio compressor adds make-up gain by itself; the pair lifts every quiet sound about 7 dB and clamps every
   loud one inside 2 ms.

   | sound | peak before the master | peak as played | first 5 ms (RMS) before → played |
   |---|---|---|---|
   | swing | -11.9 dBFS | -5.3 | -27.3 → -20.8 |
   | hit | -0.5 | -2.7 | -9.0 → -11.8 |
   | hit, power 2 | +2.4 | -2.3 | -5.9 → -13.3 |
   | parry | +2.6 | -2.1 | -9.2 → -13.6 |
   | heavy parry | +8.4 | -1.8 | +0.4 → -10.7 |

   The swing sits 11.4 dB under the hit as written and 2.6 dB under it as played: the user's "swinging around is louder than getting
   a hit in" (FB-615). A light and a heavy parry leave at the same peak, 3 dB apart at the attack, and the heavy one's attack costs
   everything in the mix about 11 dB for that moment. The films' measure is "weight is the snap's height" (RESEARCH, Combat Gods
   part 8): ours cannot differ. Likely part of FB-519's cut-outs too (not verified).
2. **The moves are posed for a side camera and played from behind** (measured, `dev/refs/animation/2026-11-09-play-camera/`).
   Vee's live ground string, from the side, has real samurai silhouettes (the sheet's right tiles). From the play camera (15.7° down,
   5.6 m back, the hero 16-27% of the screen's height) the same frames are a small dark figure over a dark enemy. Of the body's
   change between keys, the share that lies in the picture:

   | stretch | play camera | side |
   |---|---|---|
   | slash1: wind-up, cut, follow | 0.58, 0.56, 0.55 | 0.94, 0.88, 0.96 |
   | slash2: cut, follow | 0.87, 0.20 | 0.90, 0.99 |
   | vKnife's first cut | 0.77 | 0.95 |
   | the long thrust (the body alone) | 0.40, 0.42 | 0.95, 0.96 |

   A camera at random would see 0.82. The hips travel 59 to 103 cm a stretch, all of it into the screen. Combat Gods is read side-on
   ("exchanges play in a locked wide side shot"); we took its sagittal poses and kept our camera. The trailer found the same thing
   from the other end: "everything except the counters footage really is terrible" (FB-1233), and only the composed shots held up.
3. **Rule 9 is stricter than what the user said.** FB-032, 2026-10-02: "We can't involve third party sfx, **unless u can avail them
   yourself somehow**. I rely on you for all content generation." It became "no third-party or recorded effects"; BOARD §6 lists
   "Recorded samples" as rejected with no quote (source: a memory); HQ ruled Stable Audio Open out on it (RESEARCH, "Tooling for the
   PC": "generated audio breaks rule 9"). Music hit the same wall until 2026-10-14 ("Why didn't you come up with this idea
   yourself"). Today there are three ways to "avail them": a text-to-sound-effect model reachable from a Claude session on this
   account (checked 2026-11-09: ElevenLabs "Sound Effects v2", 0.5 to 30 s, loops), local models on the PC's RTX 4090 (torch with
   CUDA is already installed for CLAP), and CC0 libraries. The rule is the user's to change.

## Sound, the rest

- **The whoosh is backwards.** `swing` (`js/audio.js:1518`) is a 40 ms noise tick falling 2800 → 500 Hz, fired 100 ms before the
  hit (frame 30 for a contact at 36). A blade's air is loudest where the blade is fastest, which is the contact (153 m/s there).
  The films: a tone rising into every sword hit, cut at the contact (standard 19).
- **Sound could come from the motion.** The clip already holds the blade's speed every frame, the contact time and the hit's
  weight (`js/hits.js`). One system: the whoosh's level and pitch follow the blade's speed, the contact is scheduled on the audio
  clock at the clip's contact time (so it leads the frame as the films do, 12 to 68 ms, instead of trailing it by the output's
  latency), the size from the hit table. Every attack then has its own sound by construction (rule 9's "unique"), and it matches the
  picture because the picture made it: the user's verdict on the deep kit was "soo faar off of the actual visuals" (FB-619).
- **The deep kit's rejection was confounded.** 67 sounds changed at once, many 11 to 23 dB off in level
  (`dev/refs/tooling/2026-11-03-sound/README.md`), through the master above, judged alone in a booth first. What was rejected was
  fit, hierarchy and lost cues ("missing the very obvious audio cues of being blocked"), not depth: the user had just approved the
  depth ("THIS is the depth I was looking for").
- **Sound design has been stopped since 2026-10-13.** A deaf author, an HQ that "does not promote sound unheard", a user who asked
  not to be handed test options. The loop needs a listener: an audio-understanding model that describes a render in words, and CLAP
  against the reference crops (`dev/refs/combat-gods/sound/hits/`, 53 hits, already cut). `sound-rate.mjs` scores likeness to our
  own approved family, so it can only reward staying the same (its README says so).
- **Missing layers nobody has asked about:** breath and effort (the Demon Slayer study's "breath as rhythm"); cloth.

## Poses and animation, the rest

- **No tool measures what the player's camera sees.** pose-read and the eye check the body (folds, reach, balance, the blade's
  speed). `visibility.js` here is 40 lines. Wanted in pose-read and the eye's keys: the visible share per stretch, the blade's
  length on screen (a blade toward the camera is a dot), the overlap with the target.
- **pose-solve takes goals in metres round the body, never in the picture.** A goal type "this joint at this point of the play
  camera's frame" would let a key be drawn where it is seen, and a reference frame be copied from marked joints.
- **"Measured, not targets" was the wrong lesson** (`docs/guide/animation.md` §5, 2026-10-14). The four measures did not separate
  approved from rejected inside our own narrow range (a pose's size ranging 0.07 in a move), but they separate our whole set from
  every reference (0.26 to 0.39), and the one move called "goddamn perfection", Victor's level 3, measures with the references
  (0.39; hips 0.66 against our 0.87). They are targets for range, at the play camera.
- **Effort against pixels.** Vee's sprint failed five rounds as a pose; at the charged sprint she is 57 px of 1000 inside her own
  glow. Speed is the camera, the lines, the world and the sound; pose work pays where the body is large and still: the idle, the
  parry, the after-pose of a finishing cut, the Counters' composed shots, the story's close scenes.
- **The white smear from the play camera** is often a filled quad as large as the hero, alive 100 ms and more (the sheet, f56 and
  f62), where the films' is an edge that lives 40 to 125 ms. The trail is approved (FB-975): an edge-lit, tapered version is an
  option beside it, never in its place.
- **One candidate per key.** A key is written once, then patched. The solver is fast enough for six candidates a key, shown as
  silhouettes at the play camera beside the reference, the best kept; then the user picks from a sheet of poses in one look before
  any motion is built (the approved brief of 2026-10-17: "poses before motion").
- **The rig's step 4 was never built** (RESEARCH, "The animation breakthrough", §3): no curved spine, head roll, shoulder reach,
  wrist or hand shapes (`js/rig.js:13`). The story's acting is where it bites: 2026-11-09's birth pass could not put a hand to a
  mouth ("a hand shape the cast doesn't have").
- **Not studied:** whether the trousers' hems lag and flare. They hide the legs, so the cloth is most of what a stance shows.

## The way we work

- **Evidence that was wrong, and gated work anyway.** The weekly reel's stack is squeezed 2:1
  (`dev/refs/qa-reel/2026-11-08/tools/reelcut2.sh:20`: each 1920x1080 take scaled to 1920x540), so every figure in `stack.mp4` is
  twice as wide; the reel before it recorded the canvas without the pencil or the music; the "grey picture" was the death screen; a
  title "drift" was a misread JPEG; the eye's play tile is an upscaled crop. One rule would cover them: evidence is the player's
  frame at its own aspect and pixels, asserted by the tool.
- **The user's first priorities get the smallest share.** Animation is "the single most important thing to me" (2026-10-14); in the
  month since, 53 of 1,123 commits touched the pose and move files (4%; 91, 8%, counting the rig and both heroes' kits). They are
  the work a lane cannot gate alone, so lanes drift to what lands. Building the judges (the camera measure, the listener) is what
  lets lanes work here.
- **The user's play is the scarcest thing: 21 batches wait in TO TEST.** Each week: one route, and the three things most worth
  their eye or ear. HQ decides the rest, as FB-1249 allows.
- **Where the strongest model pays:** the gates and the design calls (the calls overturned in Reviews 6 and 7 were judgement, not
  code), key poses and sound decisions. The lanes' build-out is well served as it is. Untested: worth one trial gate.
- **Rules that drifted from the words** (rule 9 above). Each row of AGENTS §3 and BOARD §6 should carry its quote; one has none.
- **Stale notes.** The memory index still carries the Mac (zsh, the iOS simulator, "music on the Mac only", "measure perf on a
  quiet Mac"); "Browser pane: local only" sits against rule 15; FINISH says the Combat Gods hits row is gone while the digest lists
  it as unpicked.

## What came of it, the same day

- **Finding 1 stands, its fix does not** (`dev/refs/sound/2026-11-09-master-bus/README.md`, "The punch stage"): the compressors' make-up
  gain holds the approved sounds' tails up, so they cannot simply go, and at the ceiling only 1 to 3 dB of onset can be given back.
  Item 1 below becomes a pass on the sounds' own levels, class by class.
- **The blade's air is built** (item 3; `dev/refs/sound/2026-11-09-blade-air/`): Vee's cuts sound from their own blade's speed.
- **The user, the same evening** (FB-1252, FB-1254): "none of my rules matter, if you can pull off a much better game", then "Pursue
  everything ... ignore all existing notions". Finding 2 then has a second answer besides re-posing: a duel view, the camera side-on
  when the player locks on, as the films are seen, so the poses that already read from the side are the ones on screen.

## What I would do, in order

1. The master bus (finding 1): music on its own path to the true-peak limiter; the two compressors replaced by set levels per
   class and the limiter already written (`cs-tp`); every approved sound re-levelled to the loudness it has today, so nothing
   approved is dulled, then the order restored (tells and parries, hits, swings, foley, beds). A switch in Settings → Sound.
2. The camera measure in pose-read and the eye; then Vee's ground string re-posed for the picture (lateral, vertical and rolling
   change; the thrust given a line on screen), six candidates a key, beside today's.
3. The whoosh from the blade's speed, and the contact on the audio clock, for Vee's four basic cuts.
4. With the user's yes on rule 9: one family from generated layers under our own envelopes (my pick: Clyde's shotgun), live, one
   switch back.

**Checked:** the numbers above, each from one run on the PC, 2026-11-09 (the live eye on the GPU; `Sound._render` raw against the
chain); the play camera's pitch and distance read from the page; the reel's ffmpeg line and its 2880x810 sheet; the quotes against
`docs/FEEDBACK.md`.
**Not checked:** anything by ear; Clyde's moves; the cast's acting beyond the commit notes; co-op; the visible shares with the real
camera's 11° offset (computed for straight behind, 22° down); how the master treats the baked takes; whether the proposed mix
changes a sound the user approved (it must be measured per sound before it lands).
