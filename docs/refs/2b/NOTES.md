# 2B's motion, frame by frame: what makes it elegant, and what Vee takes

**Source:** "2B Moveset Showcase | All Weapons, Pod Abilities, Finishers and Idle Animations" (Sykioh, YouTube `5wnEV02So34`,
26:02, 60 fps). Studied 2026-10-09 for Vee's motion pass (`docs/VEE_MOTION.md`). Every timestamp below is the video's own clock
(m:ss.ss). Durations are in 60 fps frames ("f"). "H" is 2B's on-screen height (head top to heel) in that shot, so distances read as
a share of her height.

**Chapters downloaded** (720p60, video only, in `dev/refs/clips/2b/` since 2026-10-15, with their MediaPipe tracks): General Moves 21:27-23:08, Weapon
Resting 23:08-23:52, Idles & Others 23:52-26:02, Small Sword 0:00-1:45, Large Sword 1:45-4:04, Finishers 12:42-13:12 (not studied).
MediaPipe CSVs (33 landmarks per frame, pixel coordinates, absolute seconds) sit next to them: `pose_<chapter>.csv`.

**How it was measured:** ffmpeg frames at 60 fps; contact sheets and onion skins with ImageMagick; MediaPipe PoseLandmarker (heavy,
VIDEO mode) for the idles and stances; a silhouette tracker of my own for the walk and run (the white hair's top and centre, the
dark legs' spread), because MediaPipe failed on her from behind (see the end). The scripts are in the session scratchpad
(`strip.py`, `overlay.py`, `idle_stats.py`, `silh.py`, `motion.py`).

**Caveat that matters:** this is a showcase, not a frame-data dump. The player often holds a pose to show it, and the editor cuts
between takes, so "how long a pose lasts" is often the player's choice. Where a number is the game's, I say so; where it may be the
player's, I say that too. Nothing here can tell us the game's cancel windows exactly (that needs inputs on screen).

---

## Top 10 things to steal

1. **Tiny anticipation, long follow-through.** A small-sword hit: about **3 f** of wind-up, **6-7 f** of swing, **8-14 f** of
   follow-through, and the next hit's wind-up grows out of the last one's end pose; hits land every **~20 f** (0:04.03 to 0:04.37).
   Responsiveness lives in the front of the move, elegance in the back.
2. **The body leads, the blade follows.** With the large sword the hips and a raised leg turn first and the blade trails flat behind
   for **10-15 f** before it comes over (1:48.55-1:49.02). Weight comes from the delay, not from slowness of the whole body.
3. **Heavy is a held top, not a slow swing.** Large-sword hit 1: input to impact **34 f**, of which **14 f** is the blade held
   vertical overhead and only **8 f** is the fall (1:47.67-1:48.23). The swing itself is as fast as a light one.
4. **The weapon-rest ritual has three beats:** a flourish (twirl or big arc, ~1.5-2 s), **one held beat** (a knee lift at 23:12.1;
   the blade planted upright for ~1.1 s at 23:18.8-23:19.9), then the weapon leaves with a burst of light (~0.5 s). About **2.4 s**
   of motion, both weapons. This is Vee's auto-sheathe, almost exactly.
5. **The base idle is nearly motionless.** Over 16 s of standing (25:46-26:02) the head, shoulders and hips stay within about
   **±1% H**; breathing is too small to measure at 720p. Variety comes from rare, long, distinct idle performances (8-26 s each),
   not from fidgeting.
6. **Feet on one line, from behind.** The walk and the run both place each foot under her centre: over a full stride the lower legs
   sweep a single narrow column, roughly half the dress hem's width (`walk-back-onion.jpg`). From the play camera this is the single
   most readable "elegant" cue.
7. **A slow, measured walk.** **35 f per step** (~103 steps a minute), head bob **~2% H**, head sway **~2% H** side to side at the
   stride rate (21:29-21:33.5). The run is **~15 f per step** with **~4.5% H** bob (21:34.6-21:36.9).
8. **Overlap that flares then settles:** arms fly out wide on a skid turn (21:41.63-21:41.73) and on the evade's recovery
   (21:54.83-21:54.93); the dress swings and settles over **~10-15 f** after the body stops. The settle is a slow ease-out, never
   a stop (motion energy after the light combo decays over ~1.7 s, 0:07.6-0:09.3).
9. **Long lines in the air:** the double jump rises with legs together and toes pointed, flips tight, then opens into a full
   spread (arms out, body long) before landing (21:45.5-21:46.8). Tight then open, every time.
10. **Moves chain without a recovery pose:** the dodge flows straight into the attack (the dodge's recovery simply never plays,
    1:20.95-1:21.25); the sprint's 180 turn is one continuous skid-spin-rise (42 f from plant to settled, 21:41.60-21:42.30).

---

## 1. Locomotion

### Walk (21:28-21:33.7; camera behind her, like ours)
- **Cadence:** 35 f per step, 70 f per stride (~103 steps a minute), from the hair's vertical bob (peaks every ~0.58 s) and its
  side-to-side sway (period 1.17 s). Measured over 4.5 s, four strides. A normal human walk is ~110-120: hers is unhurried.
- **Head bob:** ~5 px p5-p95 on a ~220 px figure, **~2% H**, two bobs per stride. **Head sway:** ~2% H, one cycle per stride.
  Both gentle, both present: she is not a gliding statue.
- **One line underfoot:** confirmed by eye frame by frame (`walk-back-sheet.jpg`) and by the onion (`walk-back-onion.jpg`): the
  legs below the hem sweep one column; at passing the legs overlap completely from behind.
- **Arms:** hands near the hips, small swing, fingers relaxed; the swords are not visible on her back in this walk (the camera is
  close behind and low; if they float, they are hidden by her body).
- **Hips:** the dress hem swings with the stride; the hip sway itself is hidden by the dress and could not be measured.

### Run (21:33.8-21:37.0)
- **Cadence:** ~15 f per step (~30 f per stride), from the hair's bob (peaks every ~0.245 s over 2.3 s, nine steps). That is fast
  (about 4 steps a second): a light, quick, low-impact run rather than long bounding strides.
- **Bob:** ~8.7 px p5-p95 on a ~186 px figure, **~4.5% H**. Lateral head sway stays small (detrended std ~1.4 px, under 1% H).
- **Feet:** still on one line (`walk-to-run-head-leads-sheet.jpg`, end frames; the run strips at 21:35.0-21:35.7).
- **Arms:** low, elbows bent, hands near the hips and slightly out; no big pumping. Torso upright from behind.
- **Torso lean vs speed: not determined.** There is no side view of the walk, run or sprint in this video.

### Walk to run (21:33.50-21:34.00, `walk-to-run-head-leads-sheet.jpg`)
- The **head turns first** (21:33.53-21:33.57, ~6 f before the shoulders), then the shoulders and arms (21:33.60-21:33.73), then
  the legs pick up the run. Walk to full run in **~24-30 f**, through one transitional stride where the arms rise. No pop.

### Sprint (21:37.4-21:41.6) and its start
- The sprint here starts out of a reversal: a wide, low sliding plant (21:36.85), a crouched turn (~12 f), a motion-blurred low
  dash (21:37.05-21:37.40, ~20 f), then upright sprinting toward the camera (21:37.45 on). The blur and dust sell the burst more
  than the pose does.

### The 180 skid stop (21:41.60-21:42.37, `sprint-skid-180-stop-sheet.jpg`)
Sprinting toward the camera, the stick reverses:
- **Plant and spin:** 21:41.60-21:41.77, the body turns 180° in **~10 f**, dropping low; **both arms fling out wide** for balance
  (21:41.63-21:41.73).
- **Slide:** 21:41.77-21:41.97, ~12 f crouched, back now to the camera, the dress fanned out.
- **Rise:** 21:42.00-21:42.17, ~10 f, knees straightening, arms coming in.
- **Settle:** 21:42.20-21:42.30, ~6-8 f; standing still by 21:42.30. **Plant to settled: ~42 f (0.7 s).**

### Turns
- On-the-spot turns and run turns other than the two 180s above are not shown in isolation. The two that are (21:36.85 and
  21:41.60) are both low, planted skid-spins with arms out; neither is a pivot in place.

## 2. Evade, jumps, landings

### Evade (21:54.33-21:55.00, `evade-sheet.jpg`)
- **Commit:** 2-4 f from standing to low and moving (21:54.33-21:54.37). Effectively instant.
- **The move:** ~16 f low and rolling back (21:54.37-21:54.63).
- **Rise:** ~12 f (21:54.63-21:54.83).
- **Settle:** ~10 f with the **arms flared out to the sides** and drawing back in (21:54.83-21:55.00). ~40 f to fully settled.
- **The dodge that becomes an attack** (1:20.95-1:21.40, `dodge-into-attack-sheet.jpg`): a blurred dash with a blue afterimage
  trail for ~10 f (the body almost vanishes), then a rising spin slash begins ~15 f after the dodge started. No recovery pose at all.
- **Perfect dodge** (22:01.6-22:02.1): the same dash leaves 3-4 ghost copies of her; the counter is a dash-slash out of it. I could
  not tell from the video whether it slows time (and rule 2 / rule 4 would forbid copying that anyway).

### Double jump (21:45.30-21:47.75, `double-jump-flip-sheet.jpg`)
- **Crouch:** ~9 f (21:45.30-21:45.45); takeoff ~21:45.50.
- **Rise:** ~15 f, legs together, toes pointed, arms in: one long vertical line.
- **Apex:** one knee comes up, arms open wide (21:45.95-21:46.05), then **arms overhead** as the second jump kicks off at
  ~21:46.10 (~36 f after the first takeoff).
- **Flip:** a tight forward somersault, ~15 f (21:46.15-21:46.40).
- **Open:** arms and legs spread wide, body long and near horizontal, ~15 f of the fall (21:46.45-21:46.70).
- **Landing:** ~21:46.83 into a deep crouch on one knee, held to ~21:47.75 and up by ~21:48.0. The ~55 f hold is probably the player
  not moving (it can't be the game's forced recovery, given everything else cancels); treat the landing's own impact-to-crouch as
  ~6 f.
- **Light vs heavy landings: not distinguishable** in this video (only one landing type shown from height).

## 3. Weapon resting: the auto-sheathe (23:08-23:22)

Both clips start with her already in the combat stance, held ~1 s (small sword, 23:09.3-23:10.3) or ~2.4 s (large sword,
23:15.2-23:17.6). **How long after the last action the rest begins can't be read:** the clip starts mid-stance and the editor cuts
(a dissolve at 23:15.1). What can be read is the rest itself.

### Small sword (23:10.30-23:13.83, `rest-small-sword-sheet.jpg`)
1. **Lift:** the blade swings up from low behind her to vertical, 16 f (23:10.30-23:10.57).
2. **Twirl:** a wrist twirl, horizontal across the chest, then drawn in to the shoulder, ~28 f (23:10.63-23:11.10).
3. **Raise:** arm extended high, point up, ~12 f (23:11.10-23:11.30).
4. **Big spin:** the blade swept down across the body and twirled again, ending point-down, ~30 f (23:11.37-23:11.83).
5. **The held beat:** the right knee rises (a retiré, toe pointed) with the blade raised overhead behind her, ~28 f, peak at
   23:12.30.
6. **Away:** knee down, blade placed behind her back (23:12.43-23:12.63), then a burst of blue light as it dematerialises while
   her body settles to a relaxed stand (23:12.70-23:13.30, ~36 f).
- **Total:** ~140 f (2.3 s) of flourish plus ~36 f of settle. **Her stance narrows** from combat to rest: ankle gap **~38% H** in
  the stance (23:09.3-23:10.3) to **~19% H** after (23:13.9-23:14.7) (MediaPipe, verified by eye).

### Large sword (23:17.60-23:20.80, `rest-large-sword-sheet.jpg`)
1. **Rise:** from the wide, low stance (ankle gap ~45-48% H) she straightens, ~18 f (23:17.60-23:17.90).
2. **The arc:** the long blade swung up overhead in one big arc, arm fully extended, blade near horizontal high over her head at
   23:18.20-23:18.40 (~36 f).
3. **Plant:** brought down and planted point-first, upright at her side (23:18.80).
4. **The held beat:** standing beside the planted blade, nearly still, **~66 f (1.1 s)** (23:18.80-23:19.90).
5. **Away:** golden sparks run along the blade and it vanishes to her back (23:20.00-23:20.50, ~30 f); relaxed stand, ankle gap
   ~15% H.
- **Total:** ~144 f (2.4 s) plus ~30 f of light.

**What the two share:** the same three beats (flourish, held beat, the weapon leaves in light), about the same length, and the stance
closing from wide to narrow as the last thing. The held beat is the elegant part: a pause that says "done".

## 4. Idles (23:52-26:02, `idle-variants-sheet.jpg`)

The video shows five numbered idles plus two pod interactions. Each is a **long, single performance** that starts from and returns
to the same base stand. How the game triggers them (timers, randomness) can't be read from the video.

| Idle | Time | Length | What she does |
|---|---|---|---|
| Base | e.g. 24:20.3-24:23.7, 25:46-26:02 | held | Square, front-on stand, feet about shoulder width (ankle gap 15-17% H), arms by the sides |
| 1 | 23:54-24:19 | ~26 s | Looks round to her right and back (23:56.3-23:58.7), up and left (24:01.3-24:03.7), turns away, cocks one knee (24:08.3), a full **stretch, arms wide and chest up** (24:10-24:15), back to base |
| 2 | 24:20-24:35 | ~16 s | 3.4 s of base, then arms out wide, hands up behind her head, a **side stretch** with one arm over (24:24.0-24:31.7, ~7.7 s), back to base |
| 3 | 24:36-24:58 | ~22 s | **Folds her arms** (24:38.7-24:39.7) and waits, arms crossed, ~18 s, one weight shift and head turn (~24:46.3-24:47.7) |
| 4 | 24:59-25:10 | ~12 s | **Kicks at the dirt:** small scuffs (25:00-25:01.75, a dust puff at 25:02.5), one big swinging kick (25:03-25:04.5), looks round, back to base. The closest thing to goofy |
| 5 | 25:11-25:24 | ~14 s | **Shades her eyes** with her left hand and scans the distance (25:14.7-25:19.3) |
| Pod pat | 25:25-25:33 | ~8 s | The pod floats down, she reaches out and pats it (25:28-25:30), it rises |
| Pod pat, max affinity | 25:34-26:01 | ~27 s | Pat (25:38-25:39.5), then ~20 s of base stand under dialogue (the stillness sample) |

**How still the base is** (MediaPipe, torso only; `idle-stillness-plot.jpg`):
- 25:46-26:02 (16 s): nose, shoulder-centre and hip-centre stay within about **±1% H** (std 0.9-1.1% H, and part of that is
  tracking noise). The ankles' apparent ±5% jitter is MediaPipe noise on black legs over dark ground, not motion.
- Arms crossed, 24:40-24:58 (18 s): within ±2-3% H, with **one** visible weight shift in 18 s (~2% H, ~24:46).
- **Breathing:** the shoulder-height oscillation is under 0.3% H (under 1 px): not measurable at 720p. If it's there, it's tiny.

**Contrapposto** (shoulder line tilt vs hip line tilt, in the image plane, front-on shots):
- Base stand: **1-2°** apart. Barely any; the base is square and symmetric.
- Arms crossed: **~5°** (shoulders -2.6°, hips +2.6°): the clearest S-curve of the idles.
- Combat stances (resting chapter): hip tilt **~6-7°**, the weight clearly on one leg (23:09.5, 23:16-23:17).
- So 2B's elegance at rest is not a strong S-curve; it's stillness, a narrow-to-moderate stance and long legs. The S-curve appears
  in the waiting pose (arms crossed) and the combat stance.

## 5. Small sword: the light combo (0:03.9-0:09.3)

Camera behind her (her back cutout is visible at 0:04.35), shadow-boxing in the city.
- **Hit 1** (0:04.02-0:04.32, `small-light-hits-1-2-frames.jpg`): input ~0:04.02; **anticipation 3 f** (shoulders turn, blade
  drawn back, 0:04.03-0:04.07); **swing 6 f**, a flat arc from right to left over her head (0:04.08-0:04.17); **follow-through
  ~8-10 f**, low and crouched with the blade behind (0:04.18-0:04.32).
- **Hit 2** (0:04.35-0:04.73): anticipation ~3 f (the blade rises behind, 0:04.35-0:04.38), **swing ~7 f** from low right, over
  the top, to the left (0:04.40-0:04.50), then a **spin with both arms extended** that is already the next hit's wind-up
  (0:04.60-0:04.73).
- **Spacing:** hit to hit ~20 f early in the string; the motion-energy peaks run 8-22 f apart through 0:04.1-0:05.6.
- **The flow:** the motion energy never drops near zero between hits until the finisher (minima ~1.5-3% of the box moving vs peaks
  5-6%): no dead holds inside the string.
- **Arcs** (`small-light-arcs-onion.jpg`): each swing is a wide fan centred on the shoulder; consecutive fans change plane
  (flat, then rising diagonal, then falling), so the string draws a sphere around her rather than repeating one line.
- **Finisher:** a leaping flip (takeoff 0:06.85) into a ground slam (impact 0:07.45), landing ~0:07.7; the energy then decays over
  ~1.7 s (to ~0:09.3) as she rises and settles.

## 6. Large sword: weight without losing elegance (1:46.8-1:51.6)

- **The carry:** in the stance the long blade rests diagonally against her shoulder, point up behind her (1:46.85-1:47.65). The
  long blade is "parked" on the body between swings.
- **Hit 1** (`large-hit1-lead-in-sheet.jpg`): input ~1:47.67; **the body turns first** (~12 f, 1:47.67-1:47.87) while the blade
  lags; the blade comes up vertical and is **held at the top ~14 f** (1:47.87-1:48.10); the **fall is ~8 f** (1:48.10-1:48.23);
  impact 1:48.23; the blade stays in the ground ~12 f after. Input to impact 34 f, vs ~5 f for the small sword.
- **Hit 2** (`large-hit2-body-leads-sheet.jpg`, `large-hit2-spin-onion.jpg`): rises from the crouch (~6 f), then a **spinning leap
  with one leg raised high** (an attitude, 1:48.62-1:48.82) while the blade trails **flat behind her at hip height for ~12 f**; it
  comes over the top (1:48.88-1:48.95) and down to impact at 1:49.02. Impact to impact: 45 f.
- **Later impacts:** 1:50.20, 1:50.75, 1:51.15 (gaps 72, 33, 24 f): the string speeds up as it goes.
- **What makes it elegant and not lumbering:** the swing itself is fast; the weight is in the held top and the body's lead, and the
  free leg and arm extend fully (dance shapes: the attitude leg, the arm stretched up). The blade never drags the body; the body
  throws the blade.

---

## 7. Our hypotheses (VEE_MOTION §0), tested

| # | Hypothesis | Verdict | Evidence |
|---|---|---|---|
| 1 | Stillness | **Confirmed, stronger than we wrote** | Base idle within ±1% H for 16 s; one weight shift in 18 s; breathing below 1 px. Idle variety comes as rare long performances (8-26 s), not fidgets |
| 2 | Contrapposto | **Refined** | Only 1-2° in the base stand; ~5° in the arms-crossed wait; 6-7° in combat stances. The S-curve belongs to the waiting and combat poses, not the neutral stand |
| 3 | Long lines | **Confirmed** | Pointed toes and legs together on the rise; full spread in the fall (21:46.45-21:46.70); arm fully extended up in both rests (23:11.10, 23:18.20); the attitude leg (1:48.62) |
| 4 | One line underfoot | **Confirmed** | Walk and run onion and frames; legs overlap at passing from behind |
| 5 | Head leads, stays level | **Partly confirmed** | Head turns ~6 f before the shoulders (21:33.53). "Level" is not quite: ~2% H bob walking, ~4.5% H running, gentle but present |
| 6 | Overlap that settles | **Confirmed** | Arms fling out and draw in over ~10 f on skids and evades; the dress settles over ~10-15 f; long ease-out after combos |
| 7 | Transitions never pop | **Confirmed** | Walk to run in 24-30 f through a transitional stride; the 180 stop is one continuous motion; hit N's end pose is hit N+1's wind-up |
| 8 | Cancel everywhere, looks chosen | **Confirmed where visible** | Dodge into attack with no recovery (1:20.95-1:21.25). Exact windows not readable |

**What we missed** (add to §0):
9. **Front-light, back-heavy timing:** anticipation 3 f, follow-through 8-14 f. Elegance is in the follow-through.
10. **The held beat:** every "finishing" action ends in a short, still, deliberate pose (the rest's knee lift and planted blade;
    the light combo's settle) before going neutral.
11. **The body throws the blade:** for long or heavy weapons, the hips and free limbs lead by 10-15 f; heaviness is a held top,
    not a slow swing.
12. **Tight then open:** in the air and on recoveries, she contracts (tuck, crouch) then opens wide (spread, arms out) before
    settling.
13. **Stance width tells state:** combat stance ankle gap ~38-48% H; relaxed ~15-19% H. The narrowing is part of the rest.

---

## 8. What it means for Vee

**What transfers directly**
- **The auto-sheathe = 2B's rest ritual.** Three beats: a flourish (a chiburi flick or a short twirl, not 2.3 s of it every time),
  one held beat, then the blade going home with the `noto` and the click instead of 2B's light. Her blade shrinks back to katana
  length (§1, B2) during the flourish so it fits the scabbard. Suggested lengths: ~60-90 f total for the everyday version (2B's
  2.4 s is a showpiece, and any input must cancel it at once), with the full 2B-length version as the rarer "after a big fight" idle
  (VEE_MOTION §3, the idle that follows her state). Her stance closes from wide to narrow as the last beat.
- **The draw-parry** inherits "tiny anticipation": the draw is the parry's first frames (rule 1), so it can only afford ~3 f of
  visible wind-up, exactly 2B's light-attack budget. The elegance goes in the parry's follow-through and settle (rule 2's 55 ms
  freeze is not touched).
- **Idle ladder:** the base must be near-still (±1% H, no visible breath beyond a hint, one weight shift every ~15 s). Variants are
  long, distinct performances judged **from behind**: the stretch arms-wide (24:10) and the hands-behind-the-head side stretch
  (24:24, which is also her "fixing her hair") both read in silhouette from the back; arms crossed (24:38) reads from behind by the
  elbows; shading the eyes (25:14) reads by the raised arm. **Idle 4's dirt kick (25:00) is the template for her goofy idles**:
  bored, small, then one too-big kick. The pod pat (25:28) is the model for the co-op "she notices Clyde" idle.
- **Walk, sheathed:** 35 f per step, feet on one line, ~2% H bob and sway, her hand on the scabbard instead of 2B's loose hands.
  Drawn: the same legs (one body, two arm layers, as VEE_MOTION §2 proposes).
- **Run:** quick (~15 f per step), feet on one line, low arms. For the "procedurally extreme" run, 2B gives no data on lean (no side
  view); but her sprint is sold by blur, dust and a low burst, which is a hint that the extreme should come from the effects and the
  blade's trail (B3), not only the pose.
- **The 180 skid stop and the evade recovery:** copy the arms flung out wide and drawn back in; the plant-spin in ~10 f; ~40 f to
  settled; any input cancels into the next move.
- **Long blade moves:** 2B's large sword is the direct template for Vee's long-length moves (B2): park the blade on the shoulder
  between swings, let the hips and a free leg lead by 10-15 f, hold the top, then a fast fall. The short-length light string uses
  the small sword's 3/6-7/8-14 f rhythm.
- **Air:** tight then open: rise long and pointed, tuck for the flip, open into a spread before the land. The approved landings stay
  (rule 12); this is about the air.

**What does not transfer**
- **Floating swords and the light that summons them:** Vee's blade lives in a scabbard at her waist; her "away" beat is the
  `noto`, not a teleport. The light burst could become the blade's shrink (its amber running down the edge), which VEE_MOTION §1
  already proposes for the growth.
- **The perfect dodge's ghosts and any time effect:** rule 2 and rule 4. The afterimage trail itself is a good silhouette read for a
  dodge (it's an effect, needs a setting, rule 10), with no slow-down.
- **Front-facing idles:** many of 2B's idles are posed for a camera in front (the face, the look round). Vee is seen from behind with
  no face; prefer variants whose shape is in the arms and the elbows above shoulder height.
- **Cadence and pose numbers as specs:** 2B's proportions and heels differ from Vee's build; take the ratios (anticipation vs
  follow-through, bob as % of height, stance width as % of height), not the frame counts blindly. The user judges by feel.

---

## 9. Where MediaPipe failed (`mediapipe-tracking-failures.jpg`)

- **From behind (walk, run):** unusable. The skeleton often collapses into one line (21:29.05, 21:29.50-21:29.55, 21:29.95) and the
  left and right sides swap from frame to frame; the dress hides the hips. Replaced by the silhouette tracker (hair and legs).
- **Combat:** it locks onto the enemy (0:13.0 merges her with the robot; 0:15.0 tracks only the robot), loses her during flips and
  blur (0:05.3, 0:06.9, 0:07.4 untracked), and garbles limbs in motion blur (0:08.5). Tracked frames: small sword 84%, large sword
  88%, general moves 80%, but many "tracked" combat frames are wrong. **No combat number in this report comes from MediaPipe**; they
  come from frames read by eye and from motion energy.
- **Where it worked:** idles and the resting chapter (front-on, slow, good light): 7797 of 7800 idle frames tracked and verified
  on overlays, except 23:56 (mid-turn, sides merged). Even there the ankles jitter ±5% H on dark ground, so stillness is reported from
  the torso only.
- **The large-sword stance** (1:47.0-1:47.4) failed (the blade across her body); its stance width comes from the resting chapter
  (23:16-23:17) instead.

## 10. Couldn't determine

- The torso lean of the run and sprint against speed (no side view).
- The game's cancel windows and how long after the last action the weapon rest starts.
- Whether the swords show on her back while walking (not visible from this camera).
- Breathing amplitude and period (below 1 px).
- Light vs heavy landings (only one kind shown).
- Hip sway in the walk (hidden by the dress); only the head's sway was measured.
