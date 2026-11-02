# Vee's motion: the user's vision, researched and critiqued

**Vee's current pose direction (2026-11-01, FB-1189; CS-207/238):** the user asked to "redo all her poses make her movement look cool and fun" after approving the refined models. Her live movement now shares a relaxed asymmetric stance, a low forward line as speed rises, staggered jump legs with an open balancing hand, diagonal slide/dive shapes and a supported landing. A stop plants the arriving feet, then takes a small settling step; movement, jump, attack or parry interrupts it immediately. The 13 core combat clips use distinct loads, strikes and follow-throughs. Speed, cadence, damage, hit windows and cancel timings are unchanged. This request supersedes the older first-sprint restoration; the older dated descriptions below remain the history. Evidence: `dev/refs/animation/2026-10-31-vee-settle/README.md`.

**What this is:** the user's animation and posing direction for Vee, from their own stick-figure sheets, references and words
(the info-dump rounds that started 2026-10-09), with the research and the critique done on each. **It is a vision, not a build
order:** nothing here is built until the user says GO or "trial" for a specific piece (2026-10-09: "No implementation this round
unless I explicitly say so for trial purposes"). The sketches are an approach, never a script. Each move gets a section when its
round comes; a section ends with **Settled** (the user's decisions), **Open** (questions), and **For the builder** (the spec a
later session builds from, and the tool that checks it).

**The sketches** (`docs/refs/vee/`): `sheet1-idle-walk.jpg` (idle, walk), `sheet2-jog-run-sprint.jpg` (jog, run, charged sprint),
`sheet3-dash-slide-jumps.jpg` (dash, back dash, slide, charge jump, high jump, air time), `sheet4-dive.jpg` (dive, dive land, dive
recovery), `sprint-sword-back.jpg` (the sprint, the blade trailing back over her), `dive-land-closeup.jpg` (the dive's landing on
one knee, the blade planted upright beside her).

**Built (2026-10-09, evening; the user: "Alright let's start building what we can in whatever order you think is best"):** all of it,
in `js/veemove.js`, behind pause → Try options → Vee → the animation pass (the motion pass rides inside it; off by default, rule 15): the sword at her hip and the three grips (§2,
§9), the idle ladder and the dance (§3, §10), walking and running per grip (§4, §11), the air and the fall that warns (§11), the slide (§6),
the dash and the standing charge with the pressure in her legs (§5), the charged jump's coil and Superman's rise (§5, §7), the dive and the
wife's landing (§7), the six-cut string with the blade's length per cut and the three throws (§1, §8), the parry where the blade meets the blow
and the split (§9), the orbiting air string and the plunge's pin (§11). How each was checked: the commits 0027eb5, 125a658, 57798e6 and the
next; the review scenarios `dev/scenarios/vee-motion.js`, `vee-parry.js`, `vee-string.js`, `vee-throws.js`, `vee-air.js`, `vee-charge.js`.
Not built: the cloth's ripple under the pressure (§5); the flying blade sent to a co-op partner. To play: docs/TO_TEST.md.

**Before that (end of the info dump's first day):** every move on the user's sheets had been through its round and settled (§0-§11), each
with **Settled** lines. Still to come from the user: a video of the wife's dance (§10) and,
maybe, recordings of the user with a katana and a broadsword (see the end). The builder's starting points the user was offered: the
slide (§6) and the reverse-grip stance with the blade meeting the blow (§9).

**The sketches are being redrawn** (2026-10-09): the user's wife is redrawing every pose ("apparently my wife's WAY better than me at
drawing"); `dive-land-closeup.jpg` is hers already. Her pages replace the user's as they arrive; both are kept.

## 0. The direction: 2B's elegance, and her goofiness

**The user, 2026-10-09:** "I want her to be as elegant as 2B, if possible I'd like to recreate someone as elegant and sexy as 2B.
How they recreate it through subtle animations and beautiful transitions between each move and animation cancelling, I wanna
create that, so I'll dump plenty of 2B animations your way to take inspiration from." And: "Unlike 2B however, she's also Goofy,
like my wife, so I want her to have little silly animations too, cute little dances whole idling, tripping over sometimes like a
looney toons character when running too fast or jumping from a uncomfortable height etc."

**What the research says about 2B (verified):**
- Takahisa Taura (PlatinumGames, action director) pictured "a dancing woman" for the game's theme; 2B's first inspiration was
  Alita (Battle Angel), with "a more elegant and refined feeling" added to set her apart ([Siliconera](https://siliconera.com/?p=781429)).
- Takayuki Muranaka (animation lead, the Platinum blog) on 2B's "sense of elegance that we try to capture in all of her
  animations", and the trap: an animation that "looks super-cool and flows nicely" goes into the engine and is "too slow and
  clunky". It has to feel good to control first ([Siliconera, the team's process](https://www.siliconera.com/nier-automata-team-shares-development-processes-challenges/)).
- Cancels "placed throughout so actions become cancellable all the time", tuned in play ([God is a Geek interview](https://godisageek.com/2017/02/nier-automata-interview-yosuke-saito-takahisa-taura/)).

**What elegance is made of, as craft** (our reading; each is checkable on a pose sheet):
1. **Stillness.** An elegant idle barely moves: the breath, a weight shift every few seconds, nothing else. Fidgeting reads nervous.
2. **Contrapposto:** the weight on one leg, the hips tilted one way and the shoulders the other; the S-curve is the core of a
   graceful standing figure.
3. **Long lines:** the limbs extended to their ends (the fingers, the pointed toe, the blade continuing the arm's line), never
   tucked or bent without a reason.
4. **One line underfoot:** a walk whose feet land on one line (the catwalk), so the hips swing; a heel-toe roll.
5. **The head leads and stays level;** the body follows it. The eyes (here the head, she has no face) arrive first.
6. **Overlap that settles:** the ponytail, the scarf and the trouser flares arrive after the body and settle, never snap.
7. **Transitions that never pop:** every move begins from wherever the last one was, at its speed. (The evaluator carries the
   body's speed into a new clip since 2026-10-07; what's missing is moves *designed* to flow into one another.)
8. **Cancel everywhere,** and the cancel still looks chosen: the new move blends out of the old in a few frames.

**Goofiness, and the rules it must keep** (the critique): it's a great contrast, and the shadow look suits it (no face, so all
emotion is the body, which is what a pratfall is). But **rule 6 (everything is player driven)** means a trip can never take
control away, and a trip in a fight would be maddening. Proposed rules: the silly moments never cost a frame of control (a
stumble is a layer over a run that keeps its speed: arms windmilling, a skip); a full pratfall only out of danger (no threat
near) and only after something the player chose (a very long drop taken without diving, a sprint into a wall); any input cancels
it at once; rare enough to stay a treat (a pratfall every time is a bug report). The approved landings (§5: "Jump is perfected")
stay the landings; a flop would be a rare variation, never a replacement.

**2B, studied frame by frame (2026-10-09):** the full report is `docs/refs/2b/NOTES.md` (with contact sheets; the user's video,
"the best collection of video visualisations of 2B animations"). What it changed here:
- Confirmed: stillness (her base idle stays within ±1% of her height for 16 s; variety comes from rare, long idle performances),
  one line underfoot (seen from behind, like our camera), overlap that settles (~10-15 frames), long lines (tight then open in the
  air), moves that chain with no recovery pose (a dodge straight into an attack).
- Refined: contrapposto shows in her combat stances and the arms-crossed wait (5-7°), not the neutral stand (nearly square); the head
  isn't level, it bobs gently (~2% of her height walking, ~4.5% running).
- The rhythm to steal: a light hit is ~3 frames of wind-up, 6-7 of swing, 8-14 of follow-through. "Responsiveness lives in the front
  of the move, elegance in the back." Heavy is a held top (14 frames) and a fast fall (8), with the hips leading the blade by 10-15.
- Her weapon rest is our auto-sheathe: a flourish, one held beat, the weapon away; her stance closes from wide to narrow.

**Settled (2026-10-09):** "goofy should be once every 10 times or something, not an actual gameplay thing". About one in ten of the
moments that qualify (a very long drop, a sprint stopped hard, a long idle), never in a fight, never costing control.

## 1. The blade: a Masamune?

**The user, 2026-10-09:** "I want her to have a Sephiroth like sword, this is not a must have, but if we can, it'd be great. The
Masamune, extremely loong and stylish sword. 1) We have plenty inspiration to draw from his rebirth moveset 2) It's fucking badass"

**Facts (verified):** there is no canon length. Nomura's guideline is "around 10 feet" (about 3 m), set per game, and he calls the
blade organic: it lengthens and shortens as needed, and it first grows on screen in Ever Crisis
([Nintendo Life](https://www.nintendolife.com/news/2025/05/random-sephiroths-sword-changes-size-to-fit-the-story-in-final-fantasy),
[Inverse](https://www.inverse.com/gaming/final-fantasy-7-sephiroth-sword-grows-shrinks-masamune-cloud)). An iaido master
demonstrated Rebirth's moves with a 180 cm (5-shaku) sword ([Automaton](https://automaton-media.com/en/news/is-sephiroths-super-long-sword-in-final-fantasy-7-rebirth-usable-in-real-life-japanese-martial-arts-master-demonstrates-with-effortless-ease/)).
Real long swords (ōdachi) were carried on the back; Enshin-ryū wore "short" ōdachi at the waist by **pulling the scabbard off the
blade** instead of drawing the blade out of it (*saya-biki*) ([Wikipedia, Ōdachi](https://en.wikipedia.org/wiki/%C5%8Cdachi)).

**Vee now:** a 0.98 m blade and a 0.26 m hilt (`BUILD.vee`, js/dress.js); her hip is at 0.96 m.

**For it:** on a small dark screen, seen from behind, a long bright line is the most readable shape there is; it fits "tiny, very
bright highlights" on black; long arcs are elegant by nature; Rebirth is a big library of moves to learn from.

**Against it, or what it costs:**
- **It's Sephiroth's object.** A 3 m Masamune on a woman in black reads as cosplay, and it's a villain's signature. Better to take
  the approach (long, thin, nearly straight, effortless one-handed) and make the sword hers.
- **Reach is power.** Her hits, the parry's contact and the Wall were all made for a 1 m blade. Twice the length is twice the
  reach, unless the hit reach stays where it is and the blade only *looks* long (which players feel as a lie when a tip passes
  through an enemy and nothing happens).
- **The camera and the walls:** a 2 to 3 m blade held upright or over the shoulder covers the screen in third person and goes
  through walls in tight rooms (the arcade).
- **It fights the sheath (§2).** A scabbard longer than about 1.3 m worn at a 0.96 m hip drags on the ground unless it's angled
  steeply back. A true Masamune can't be worn Demon Slayer style; it can only be carried or summoned.
- **Weight against speed:** a long blade reads slow, and Vee is the fast one. Sephiroth sells it by making it effortless, which is
  a character trait; Vee can have it, but every swing has to look light.

**Three ways to have both** (the user saw the contradiction: "which directly contradicts with my wish to try Masamune"):
- **A. A long katana, worn back and drawn by pulling the scabbard off** (recommended to try first): a nodachi-length blade, about
  1.4 to 1.6 m (half again as long as now), worn high at the left hip and angled back. Her left hand pulls the scabbard back as
  her right draws forward, the real Enshin-ryū trick. A clear outline without the costs.
- **B. Nomura's own rule, the blade that grows:** sheathed, a normal katana; on the draw, light runs up the edge and the blade
  lengthens to full Masamune length, shrinking again when sheathed. It sells "procedurally extreme" and the draw becomes a show.
  The risks: it's an extra effect to keep in check, and canon has to allow it (PROJECT0 says nothing about her sword).
- **C. On the back:** a true long blade carried diagonally and drawn over the shoulder (Ghost of Yōtei's ōdachi). The most
  realistic for a true Masamune, but it loses the Demon Slayer hip sheath, and it fights her ponytail and scarf.

**Settled (2026-10-09): B, the blade that grows.** The user: "A blade that grows is also what I was thinking, and it can still go
into the sheethe and we can be soo cool with it's experimentation." Sheathed it's katana length; out of the scabbard it can grow.

**Open: when does it grow?** Its length is the reach, so it's gameplay, not only a look (no visible blade that passes through an
enemy without a hit). Options:
- **B1. Long whenever it's out:** grows on the draw, shrinks on the sheathe. Simplest; one length for every move.
- **B2. Each move picks its length:** short and quick for the light string and close work, long for sweeps, heavy blows and the
  Counters, and growing out of the scabbard on a draw-cut. The most expressive (Kokushibo's blade lengthens as his fight escalates;
  Nomura's "lengthening and shortening as needed").
- **B3. Speed decides:** the faster she runs, the longer it trails behind her ("procedurally extreme", the run sketch).
- **Settled (2026-10-09): B2, with B3 on the run.** The user: "Yea it's gameplay, not just visualisation. B2) Each move has it's own length and B3 on the run." Recommended as proposed: The growth itself: light running up the edge (her amber), a rising ring of its own (rule 9),
  and a setting (rule 10).

**Superseded proposal (lengths trial):** the length is one number, so a Try option could switch between 0.98, 1.3, 1.6 and 2.2 m,
the hit reach unchanged, to see what reads from the play camera and on the phone before anything else is decided.

## 2. The sheath, and sheathed or drawn

**The user, 2026-10-09:** "giving her a demon slayer sheethe, and work her moveset around having her sword sheethed or unsheethed
at all times with either an input key to sheethe or unsheete, and or automatically do it based off of gameplay context. All my
drawings have sheethed and unsheeted variants."

**What already exists:** a scabbard mesh along the blade's curve (`katanaGeometry`, js/rig.js) shown only while `sheathed` (the
iai stances in the Counters, the sheath click), and moving *with the blade*: when the sword is out, there's no scabbard on her at
all. `sheathed` is already sent to the partner in co-op. Her flourishes include a half-sheathe (`noto`, js/vee.js) and the click
has its own sound (`sheathClick`, js/audio.js).

**For it:** two moods from one body (sheathed: calm and elegant; drawn: combat), the Demon Slayer look the user wants, and a real
verb: **the draw-cut** (iai), the first strike out of the sheath.

**Settled (2026-10-09):** "Sheethe has to be on her waist, it sounds great!" And the parry from the scabbard: "There's no risk with
the sheete, if anything it's even cooler if she pulls her sword out of the sheethe and parries with it, wouldn't that be FANTASTIC!"
Agreed: the draw-parry is the parry with the draw as its first frames (the same window, sound, freeze and darkness: rule 1's one
parry, its texture from where the blade started). **Settled (2026-10-09): automatic, with an optional key** ("I think automatic and optional key is a good call").

**Critique:**
- **The scabbard must live on her hip,** empty when the blade is out, with its own swing. Her sketches already know why: samurai
  hold the scabbard to stop it swinging, which is the hand on the sheath in her sheathed walk.
- **It doubles every move only if we let it.** The legs, hips and torso can be shared; only the arms (and the blade) change. Her
  own notes say so ("same pose except blade is in sheathe"). Proposed: every move has one body and two arm layers.
- **Automatic, not a key, by default.** The blade comes out the moment she attacks, parries or is threatened; it goes home after a
  few calm seconds with a flourish (the `noto`, finished with the click). A manual toggle for style when it's calm, on a key that
  exists already, never a new button on the phone (CS-119's HUD is already full).
- **Rule 1, one parry:** a parry from the sheath must be the same parry (code path, sound, look, freeze, animation family). So the
  draw has to *become* the parry's opening frames, never a separate "sheathed parry", and never slower.
- **Agency (rule 6):** the draw-cut must be at least as fast as her first attack is now. Sheathed must never be a state you get
  punished for being in.
- **Overlap to watch:** her sheathed run sketch (both hands on the hilt) is close to the Thunderclap dash that was removed on
  2026-10-08 with the other sprints. It was rejected as a sprint pose, not the idea of a hand on the hilt, but it's worth
  remembering.

## 3. The idle (round 1)

**The sketches** (sheet 1): **Base:** the blade held upright by her head, point up (a *hassō*-like guard: the sword vertical at
the right shoulder), the scabbard a diagonal line behind her left hip. **Idle 2:** "leaning on sword", the point grounded, her
hands on the pommel, her weight on one hip. **The user:** "After a while or maybe on a keypress she puts her sword into her
sheetle, Demon slayer style. Another idle could be her getting her hair fixed."

**Vee now:** one guard pose and a breath (`procIdle`, js/anims.js); after 6 calm seconds she rests the blade on her shoulder or
settles her scarf (js/vee.js).

**Critique:**
- **Base:** the upright guard is a real samurai *kamae* and a strong vertical shape from behind. With a long blade it towers above
  her, which is good from behind but has to stay out of the camera. Elegance here is stillness and contrapposto (the weight on one
  leg), not motion.
- **Idle 2 works with a sheathed blade too:** the scabbard's tip on the ground, both hands stacked on the pommel. That makes it the
  calm idle after she sheathes. At 1.5 m the pommel sits at her chest, the right height to lean on; at a 3 m Masamune it's above
  her head, and the pose is gone (one more reason for option A).
- **Hair:** fixing her ponytail reads well **from behind**, both hands up at the back of her head, and the play camera always
  sees her back (rule 5). Most of her idles should be judged from behind.
- **A ladder of idles, elegant first and goofy last:** drawn guard → (calm a few seconds) the sheathe, Demon Slayer style →
  sheathed contrapposto, a hand on the scabbard → leaning on the sword → the hair → the goofy treats (a little dance, a stretch
  that goes too far). Any input cancels any of them at once.
- **Ideas of mine** (both liked, 2026-10-09: "I love the idea of health deciding which idle it should be, good call. And yeah
  animations with eachother would be soo cute."): **(1) The idle follows her state.** Hurt, she leans on the sword and breathes hard; after a big fight, a
  chiburi (the flick that clears the blade); in the dark, she looks round. **(2) In co-op she notices Clyde:** idle near him, a
  poke, leaning on his shoulder. The co-op moments are where the goofiness lands (the user and their wife).

## 4. The rest of the sheets, transcribed (their rounds come later)

- **Walk** (sheet 1). Drawn: "on combat she just walks around sword pointing infront, onehanded" (two sketches: the blade low
  across her, and the arm extended forward and up with the blade). Sheathed: "she walks around with one hand on her sheath".
- **Jog** (sheet 2). Sheathed: "same as walk but with a light lean forward". Drawn: "Look at 2B's animation with swords."
- **Run** (sheet 2). Sheathed: "still the same idea as walk/jog except, now the second hand also holds hilt". Drawn: "This is an
  important pose, it needs to be procedurally extreme, the faster you go, the more she leans forward, arms extend further" (the
  sketch: leaning far forward, the arms and blade trailing behind; arrowed on to the charged sprint).
- **Charged sprint / ultra speed** (sheet 2; `sprint-sword-back.jpg`). Drawn: "same as last gets procedurally extreme" (the pen
  sketch: almost horizontal, the sword arm back, the blade arcing back over her, the free arm forward and bent). Sheathed: "same
  pose except blade is in sheathe". (The sprinter's form built 2026-10-08, FB-472, is not yet played.)
- **Dash** (sheet 3): standing → "sprinting sport pose" (a sprinter's start) → the sprint pose.
- **Back dash** (sheet 3): standing → leaning back as she glides away, speed lines.
- **Slide** (sheet 3): "any pose" → low on her back, feet first: "check Apex".
- **Charge jump** (sheet 3): a low coil: "check Nefer Pitou" (Hunter x Hunter).
- **High jump** (sheet 3): straight up, body long: "Super man ???"
- **Air time** (sheet 3): arms out, knees bent.
- **Dive** (sheet 4, "two perspectives"): from the front and below, the legs split wide; from the side, knees drawn up, falling.
- **Dive land** (sheet 4, `dive-land-closeup.jpg`): on one knee, a hand to the ground, the blade planted upright beside her, the
  head down. The user: "I am unable to draw it as well as I'd like."
- **Dive recovery:** "is all perfect" (keep it: rule 12).

## 5. The dash, the charged sprint, the high jump (round 2) and the Wall's reference

**The user, 2026-10-09:** "For the dash and charged sprint I have two ideas (images attached) 1) All dashes start with a none leg
work pose, with the idea being she pushed herself forward really hard with one of her feet so she's like a couple centimeters above
ground hence doesn't need to run, like 2B 2) And I want to be able to charge sprint before running like how I can charge the jump,
where the idea is she explodes off of the ground". On Pitou: "not exactly her flying but focus more on how she expands her thighs,
super charges them and launches herself forward cracking the ground beneath her. What I do want you to focus on is how pitou looks,
like her body and effects around her and her pose when she's travelling at that disgusting speed". On Superman: "a great reference
when a character is jumping max speed upwards and how they should be posing". And a Demon Slayer clip "for you for a reference on
parrying ... of how I envisioned The Wall/Flurry parrying originally."

**References** (`docs/refs/vee/dash/`): three sprint-start photos (`sprint-start-*`); contact sheets of the clips (`ref-pitou-launch.jpg`,
`ref-pitou-flight.jpg`, `ref-superman-launch.jpg`, `ref-parry-flurry.jpg`). The clips themselves are in `dev/refs/clips/`
(in the repo since 2026-10-15; was `~/Movies/CounterstanceRefs/`): Hunter x Hunter, "Neferpitou's legs" (YouTube `MwoPUt7r91Q`); Man of Steel, breaking the sound barrier
(`LNWUiOFB0ac`); the user's Demon Slayer screen recording (Tanjiro against Gyutaro's blood sickles, Entertainment District).

**What exists now (GDD 1.3, 1.7):** a tap of Shift while moving is the dash (0.15 s at 22 m/s, `MV.DASH_T`, js/movement.js), and the
sprint latches after it. Holding Shift *while sprinting* is the charged sprint: she coils while running, and letting go breaks the
barrier into the rush (the break: a flash, a ring, ground shards, a sonic crack). **Standing still, Shift is the backstep, the dodge**
(its dodge window opens on the press). The rush's pose is the sprinter's form built 2026-10-08 (FB-472), not yet played.

### What the sprint-start photos show (the drive phase)
One straight line from the back foot's toe through the hip to the head, 40-45° off the ground; the back leg fully straight; the
front thigh driven up to level, the shin hanging under the knee; the arms opposite the legs and bent ~90°, the back arm thrown high
behind her (in the woman's photo almost vertical); open, flat hands; the head in line with the spine, looking down the track, not up.

### Idea 1: every dash is a push and a glide
**For it:** 2B's dash is exactly this (a blurred, low glide for ~10 frames, the body almost gone, then straight into the next move
with no recovery pose). Our dash lasts 9 frames: there's no time for steps anyway, so the pose is the whole move. It sells one huge
push better than legs ever could.
**Concerns:**
- **A held pose that glides too long reads as skating.** Fine at 9 frames; then the front foot (already reaching in the drive pose)
  must strike the ground and become the first step of the run, so the glide hands over without a pose of its own.
- **The dash goes any direction.** The drive pose only works facing forward. Settled 2026-10-09 ("Yeah Dash directions are correct too"): forward and diagonal dashes in the drive pose;
  a sideways dash as a low side-push (the trailing leg straight, the body tilted away); the back dash her own sketch (leaning back as
  she glides away).
- **From behind** (the play camera), the most readable part is the arm thrown high behind her: take the woman's photo.
- **The blade:** drawn, the sword hand is the back arm, so the blade sweeps up and behind her, which is the user's own sketch
  (`sprint-sword-back.jpg`) and B3's long trailing blade; sheathed, her left hand pins the scabbard and the right arm drives.
- **Details that sell it:** she really is a few centimetres up; one puff of dust at the push foot, the trailing toe skimming a line
  of grit; an amber afterimage trail as an option (2B's blue ghosts; a setting, rule 10).
- **Overlap:** the drive pose is the same family as yesterday's rush form (torso 36°, back leg straight, lead thigh level). The dash
  can be that form, frozen, before the rush exists at all.

### Idea 2: charging the sprint standing still
**What Pitou does** (frame by frame): (1) **the load:** a deep crouch, the camera tight on her thighs as they swell, the veins
standing out, the ground under her feet cracking and sinking; (2) **the launch:** radial speed lines, a burst of earth, and she's a
dot in the sky by the next shot; the launch frame itself is barely shown, and the absence sells the speed; (3) **just after:** a
tight ball, the knees up to the chest, the legs folded under, the body hunched, the head down, the hair streaming straight back;
(4) **at speed:** fully stretched like a glider, arms flung wide (one ahead, one behind), legs trailing straight together, the body
nearly flat, and a white wedge of shockwave peeling off her, a plume of earth left where she took off.
**The catch: standing Shift is the dodge.** If holding Shift charges, a tap can't backstep on the press any more, and the dodge
would wait. **Proposed (my idea): the press still backsteps at once, and holding past it turns the backstep into the load.** She
skids back and sinks into the blocks (anticipation in the opposite direction, the oldest trick in animation), her thighs load, the
ground cracks; let go and she explodes forward. A tap is still the dodge, never delayed.
**Settled (2026-10-09):** "I love the idea of back-dash transitioning into a sprint charge, it's AWESOME!" The press backsteps at
once; held, the backstep becomes the load; let go to launch.

**One system, two ways in:** the standing charge leads into the same charged sprint (the same Weight burning, the same break, the
same rush); only the start differs (planted, so the ground cracks).
**Pitou on Vee:**
- **No swelling** (settled 2026-10-09: "No we shouldn't swell it necessarily but we do need something to portray the pressure and
  charge in legs"). The pressure, without changing her shape (options to pick from when it's built):
  - **Light:** amber cracks of light climbing her legs from the feet, brighter as it charges (the GDD's crackle that "climbs the body").
  - **Strain:** a fine tremor in the legs and hips that grows with the charge, the knees sinking deeper in small steps, the feet
    grinding a few millimetres back (the backstep's skid never quite stops).
  - **The ground giving:** cracks spreading out from her feet in stages, grit and small stones lifting and hopping round her feet, a
    ring of dust pushed outward (the anime sign of pressure).
  - **Her clothes:** the flared trousers pressed to her legs, ripples running up the fabric, the ponytail and scarf lifting.
  - **Sound:** a rising groan of strain and the ground crunching under her (rule 9).
  - **Camera:** drawn in low towards her legs as it charges, never turning (rule 5).
  - Recommended together: the strain, the ground and the light; the cloth and the sound on top.
  - **The user, 2026-10-09:** "I like all the suggestions, especially the clothes, sound and ground giving way." All of them, as options.
- The ground: cracks with glowing amber seams that sink and fade (a decal; a setting).
- The launch is a flat leap, not a run: the tight ball for the first moment, then the glider stretch while airborne (the blade
  trailing far behind, long, B3), landing into the sprinter's run.
- The wedge peeling off her is Superman's vapour cone turned on its side: the break's "ring around the body" becomes a cone.

### The high jump (Superman)
**What he does:** the body perfectly straight, arms down along his sides, legs together, utterly still while he rises; a flat disc of
cloud bursts at his feet as he breaks through, and stays behind; then one thin contrail. The stillness sells the power (no flailing),
and it matches 2B's rise (long and pointed). It's arms down, not the fist up, as in the user's sketch.
**On Vee (the charged jump's top):** rising straight, arms along her sides, toes pointed, the blade point-down along her leg (drawn)
or sheathed, the ponytail and scarf streaming straight down; a flat ring of dust and air at the take-off that stays where it was;
then at the top she opens out (the "air time" sketch; tight, then open).

### The Wall and the flurry (Demon Slayer)
**What Tanjiro does:** stays planted in a low, wide stance, the legs barely moving; the blade traces one continuous figure, meeting
each sickle from a new angle without ever going back to a guard; each meeting is a starburst of yellow-orange sparks that lights him
(his face lit orange in the close-ups); the incoming blows are visible red streaks, so you see what he's parrying.
**For us (its own round later):** one continuous blade path through a chain of parries (each starts from where the last ended, which
is rule 1's "just another parry, happening right after the other"); the sparks as the only light on her after the parry cuts the
world's light (rule 3, already the look); the incoming blows readable as streaks; a composed camera beat that glides back is allowed
(rule 5), never a cut that takes control.

## 6. The slide (round 3)

**The user, 2026-10-09:** "It's not as smooth as I'd like, I want you to do deep research on what makes Apex slide so good and it
works exactly, how you can cancel into it at any point, how it transitions in and out of crouching, how the character prematurely
poses to visually confirm that you will be sliding when you hit the ground etc etc etc etc". The sketch (sheet 3): "any pose" →
low, feet first: "check Apex".

### How Apex's slide works (measured)
From the Apex Movement wiki and ApexRuntime (an Apex movement re-implementation measured tick by tick against the game; converted at
sprint 300 hu/s = 10.5 m/s, as the GDD does):
- **Starts:** crouch on the ground above ~200 hu/s (7 m/s); or **in the air with crouch held** above 90 hu/s across and falling
  faster than 200 hu/s: you land already sliding. Crouch-walking off an edge counts. No direction input is needed.
- **The boost:** +150 hu/s (5.25 m/s; 172.5 with the weapon holstered) on the first frame, capped at 400-460 hu/s (14-16 m/s), once
  every 2 s. **Only a slide started from a sprint on the ground gets it**: landing slides get none (156 of 168 measured).
- **No timer.** Friction is a constant plus a share of the speed (98.9 u/s² + 0.356 × v), so a fast slide sheds fast and then
  tails off; it ends at 125 hu/s (4.4 m/s). Slopes add gravity along them (downhill it speeds up).
- **Steering:** short taps ignored, held input steers a little and costs speed, pushing against it costs a lot.
- **Getting up:** letting go of crouch above 350 hu/s (12.25 m/s) **doesn't stand you up**: the slide goes on, with extra drag
  (310 u/s²) until it's slow enough. Standing early (but not too early) is faster than sprinting.
- **Crouching isn't instant:** the view goes down over **0.38 s** and back up over **0.22 s**, but the body's collision snaps to
  crouched on the slide's first frame. (The look eases; the gameplay doesn't wait.)
- **Out of it:** a jump keeps the speed (×0.94, at least 350 hu/s); jumping in the first 0.206 s throws the boost away (the
  "deadslide"). Coyote time 0.2 s off an edge, and off an edge in a slide you keep the slide.
- **Titanfall's lessons** (Respawn, the same movement's origin): the slide was nearly cut, then "people loved it"; a baseball slide
  "looked wrong", so it became a John Woo knee slide, the gun tipped ~45° to show the pose; **the camera tilting *before* a wall-run,
  as you jump toward the wall, "immediately improved the feel"**: anticipation shown before the move starts.
  ([Game Developer: Titanfall's controls](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right),
  [Apex Movement wiki: Slide](https://apexmovement.tech/wiki/tech/General_Tech%3EFundamentals%3ESlide%3EFundamental_Slide_Tech_Article),
  [ApexRuntime](https://github.com/ixbh/ApexRuntime), `sheets/constants.tsv`)

### The premature pose: what third-person Apex shows (frame by frame)
Two third-person clips (`docs/refs/vee/slide/`; the clips in `dev/refs/clips/apex/`): **with crouch held in the air, the
legend pulls her knees up into a compact tuck and holds it all the way down** (Wraith, held for most of a second), so from behind
you can see the slide coming before she lands; on contact she drops straight into it, one leg out, the other folded under, an arm
out for balance, dust thrown back at the camera. The crouch in the air is the confirmation; nothing else is needed.

### What our slide does now (js/movement.js, js/anims.js)
The mechanics already follow Apex's numbers (GDD 1.8). **The animation is where it isn't smooth:**
1. **One frozen pose** (`A.SLIDE`, `procStatic`), blended in over **0.06 s** (a 4-frame pop) and out over 0.12 s.
2. **Nothing shows when it's armed in the air** (`slideArmed` changes no pose): the landing slide comes out of nowhere.
3. **The pose doesn't respond** to speed, slope, steering or time. (Clyde's own slide, `mvSlide` in js/moves.js, gets lower and
   leans back with speed and banks into turns: a start, but no entry, no tuck and no exit either.)
4. **No entry:** no drop into it (the lead foot shooting out, the hips falling, the knee folding, a hand to the ground).
5. **No exit:** standing up or running out of speed goes straight back to the run or the idle.
6. **The camera is already good:** it drops 0.55 m (easing in ~0.17 s), widens 5°, and rolls into a steer.
7. **Small differences from Apex:** our landing slides get the boost (Apex's don't); a tap stands her up at any speed (Apex keeps a
   fast slide going). Both make ours a little more generous; neither is what feels rough.

### Proposed: a slide in five parts (each from the evidence above)
1. **The tuck (armed in the air):** the moment C arms the landing slide, she pulls her knees up and leans back a touch, one hand
   reaching down, and holds it to the ground. The camera starts its drop in the air (Titanfall's lesson). Tap again to disarm: she
   opens out.
2. **The drop (the first ~0.1-0.15 s):** the lead leg shoots forward, the hips fall past the slide height and settle (the squash is
   already there), the back knee folds under, the free hand plants and drags. The collision is crouched at once (Apex); only the look
   eases.
3. **The ride (alive, not frozen):** faster, lower and leaning further back, the hair and scarf streaming; downhill, more lean;
   steering, a bank into the turn with the trailing hand dragging on the inside; a fine judder from the ground. **As it slows, she
   rises a little toward a crouch**, so the end is visible before it comes.
4. **The exits, each its own:** fast (a tap, or a jump): the folded leg pushes and she pops straight up into the run at the run's
   speed, no stop; slow (it runs out): she rises through a crouch in ~0.22 s (Apex's crouch-out) and settles, the arms out and in
   (2B); a jump: the push off the folded leg, into the tuck; an attack: the rising cut (`slideCut`, exists).
5. **The blade and the sheath** (her own touch): drawn, the blade trails low behind her and **its tip drags on the ground**, the amber
   scrape line and sparks coming off the steel instead of the heel; sheathed, her left hand pins the scabbard and the right trails its
   fingertips through the grit.

**Cancelling into it:** it can already start from a dash, a free state, a landing, an iai stance and an attack's recovery, but not
inside an attack's cutting frames, and a press there is forgotten after 0.12 s. Proposed: a press that comes during those frames
**waits** and fires on the first frame it can (a longer buffer), so it never feels eaten.

**For the builder:** the body procedurally (Clyde's `mvSlide` is the pattern: speed, bank, judder), with the tuck as a pose over the
air when `slideArmed`, and timed entry and exit layers; look with `dev/scenarios/moves.js --arg xray=1` from the side and from behind.

**Settled (2026-10-09):** "I like all your suggestions" (the five parts and the waiting buffer).
1. **The pose: the knee slide** (Apex and Titanfall: the lead leg out, the other folded under, an arm out). The user: "My pose was the
   best I could portray it, but your research seems tighter, so go with that".
2. **The blade drags its tip in sparks, with a sound of its own** ("Absolutely! With a sound!"; rule 9: synthesized, a level trim
   against the slide's scrape).
3. **Kept generous for now** ("Keep it noted somewhere, later if the sliding feels too much then we'll come back to it"): our landing
   slides get the boost and a tap stands her up at any speed. **If the slide ever feels too strong,** the two Apex rules to bring in
   are: no boost on a landing slide, and no standing up above ~12 m/s (the slide carries on with extra drag).

## 7. The charge jump, the dive, the dive landing (round 4)

**The user, 2026-10-09:** "Alright let's do charge jump. dive and dive landing now". The sketches (sheets 3 and 4): the charge jump,
a low coil, "check Nefer Pitou"; the dive from two angles (from the front and below, the legs split wide; from the side, knees drawn
up); the dive landing (`dive-land-closeup.jpg`, the user's wife's drawing); "Dive recovery is all perfect".

**What exists (GDD 1.4, 1.6):** hold Space on the ground and a jump leaves on the release; a free charge, then tiers bought with Weight;
the crouch deepens with the charge (`PROC_CROUCH`). The dive (hold C in the air) is one frozen pose (`A.DIVE`: both hands on the hilt,
the point straight down, both knees drawn up), its effects starting only once you dive. The landing kneels with the blade buried
point-first (`A.HERO_BURIED`); holding C charges the second wave; the pull-out is approved.

### The charge jump: Pitou's coil, Superman's launch
**What Pitou does** (`docs/refs/vee/jump/ref-pitou-coil.jpg`): she drops into a **deep squat, the knees wide and high, the hands
planted on the ground between the feet**, the head low between the knees (a cat's crouch, all of her folded into one compact shape);
then the camera goes tight on the thighs as the ground cracks under them; then the launch.
**On Vee:**
- **The coil:** the Pitou squat, deeper with each tier; the free hand flat on the ground; drawn, the blade's point stabbed into the
  ground beside her as a lever (the same planted blade as her wife's landing drawing); sheathed, both hands down, the scabbard up behind.
- **The pressure:** the same language as the charged sprint's load (settled, §5: the clothes, the sound, the ground giving way, the
  strain, the light), so every charge in her kit speaks one language.
- **The launch:** Superman's rise (§5): straight, arms down, toes pointed, the ring of dust left on the ground; open out at the top.
- **One thing to protect:** the two charges must read apart at a glance. **The sprint's load is a sprinter in the blocks** (one foot
  back, the weight thrown forward, horizontal); **the jump's coil is the Pitou squat** (knees wide, hands down, vertical). Different
  shapes, so you always know which you're charging.

### The dive
**The sketch:** from the front and below, the legs split wide (one down, one out); from the side, the knees drawn up, falling. The
user can't draw it as they'd like; the wife's redraw is coming.
**Now:** one frozen pose (the slide's problem again: §6). **Proposed:** a **drop into it** (the body pitches over, the blade swings
point-down in ~0.1 s) and **a fall that's alive**: faster, tighter and more vertical, the hair, scarf and trousers streaming straight
up, the blade's point leading. From the play camera (behind and above) the readable shape is the blade's line pointing down and the
legs: the split from the sketch reads better from above than both knees up. The settled rule stays: the effects only start once she
dives.

### The dive landing
**The wife's drawing:** on one knee, the other foot planted, a fist on the ground, the blade planted upright beside her, the head
bowed, a ghost of the descent behind her (the arc she came down). That is what exists now (kneeling, the blade buried), sharpened:
the line of the back bent over the knee, the fist planted, the blade the upright counterweight. **Proposed:** match the drawing's shape
(the fist down, the head bowed, the blade vertical beside her rather than in front), keep the impact, the wave and the approved
pull-out exactly as they are (rule 12).

## 8. The basic attack chain (round 4)

**The user, 2026-10-09:** "I also want to talk about her basic attack chain, I also want something 2B inspired there, how 2B throws
her sword around. And like Sephiroth we can also do more impaling forward thrusts and spin around with extended sword?? Or do flurry
attacks by making it smaller and using it like a knife? Do u see the ideas here?"

**Yes, and they fit together:** the blade that grows (§1, settled: each move its own length) makes these three one system: **long**
for Sephiroth's impaling thrusts and extended spins, **short, a knife,** for a flurry, **thrown** for 2B's flourish.

**What exists (GDD 3.1):** one button; the string is 1 the draw (horizontal), 2 the return (a rising backhand), 3 the thrust (long and
narrow, pierces a line), 4 the wheel (the body turns once, hits all round), 5 the fall (a hop and a slam, the ink frame). Out of a dash,
a sprint, a slide and the air, each its own attack; holding attack is the charged attack (3.2); no heavy button (3.3). **The thrust
and the wheel are already Sephiroth's two ideas:** they only need their lengths.

**What 2B does** (`docs/refs/2b/NOTES.md` §5-6; the crossover attacks, `docs/refs/vee/attacks/`):
- The rhythm: ~3 frames of wind-up, 6-7 of swing, 8-14 of follow-through; ~20 frames hit to hit; no dead holds in the string.
- Each cut changes plane (flat, rising, falling): the string draws a sphere round her, never one line repeated.
- **The weapon leaves her hand:** in her two-weapon combos the second sword flies out in wide arcs around her and cuts on its own
  while her body poses; a weapon is thrown to stand planted in the ground, she swings round it and kicks off it, and it comes back;
  her spins keep the blade at full stretch on a long radius; between swings the weapon is parked on her shoulder or back.
- Heavy is a held top and a fast fall, the hips leading the blade by 10-15 frames.

**What Sephiroth does** (FF7 Rebirth): played, square and triangle chain into branching finishers (Pierce, a thrust; Sword Dance);
as the boss, Skewer (a stab), Zanshin (three waves off one swing), Octaslash (eight quick cuts). His character is economy: one hand,
the body barely moving, the long blade doing the work. ([mp1st](https://mp1st.com/news/final-fantasy-7-rebirth-how-to-beat-sephiroth-in-3d-brawler),
[esports.gg: the Nibelheim demo](https://esports.gg/news/gaming/ff7-rebirth-demo-fall-of-a-hero-in-nibelheim),
[Game Guides: Sephiroth](https://gamerguides.com/final-fantasy-vii-rebirth/guide/walkthrough/chapter-14/sephiroth-boss-guide))

**The question that decided it: how does she pick the length, with one button?** (Answered by the build, 2026-10-14: hold Attack and the thrust charges, a level every 0.3 s; the options below are history.) Options:
- **A. Distance decides** (my recommendation): an enemy close, the blade shrinks and the string becomes a knife flurry (Octaslash's
  eight quick cuts); at normal range, the string as now; far, the blade grows and she impales from out of reach (Skewer, Pierce);
  surrounded, the wheel at full length. The player chooses by where they stand (rule 6 holds), nothing new to press, which matters on the
  phone. (Clyde's aiming prototype picked the same idea, "distance decides", 2026-10-07.)
- **B. Rhythm decides:** a pause in the string switches to the other branch (a pause combo, DMC and Bayonetta; GDD 3.2b's just-time
  continuations are the start of it).
- **C. Both:** distance picks the length, a pause picks the branch.

**The throw, three kinds** (which is "2B throwing her sword around"?):
- **a. Let go and catch:** in a spin she lets the hilt go, the blade turns in the air round her hand and she catches it, sometimes in a
  reverse grip (her `reverse` flourish exists). Real, elegant, no new rule.
- **b. Planted:** she throws it point-first into an enemy or the ground, dashes to it, swings round it and kicks off, and pulls it out
  (2B's planted weapon). Physical, very 2B.
- **c. A boomerang:** it spins out through a line of enemies and comes back to her hand. The most spectacular, but it needs a rule for
  why it returns (the growing blade's own "organic" nature could be that rule).

**Concerns:**
- **Two blades' worth of 2B:** her flying second sword is half her look. Vee has one blade; the throw (a, b or c) is how one blade
  gets that freedom.
- **Reach is gameplay** (§1): a long thrust from out of reach is strong; it needs its wind-up (2B's held top) so it can be read and
  parried in co-op and by enemies.
- **The approved string:** the five cuts were built as "pass 1 ... details PROPOSED in play", so they can change, but anything the user
  liked in play (the fall's slam, the ink frame) stays.

### Settled (2026-10-09)
- **The two charges read apart** (agreed), and more: "one of my biggest problems is that we re-use too many sfx and fx for all kinds of
  things, it's very annoying." So every one of her new moves gets its own sound and its own effect (rule 9 already says it for sound);
  the charge jump's pressure and the sprint's load share a *language* (cloth, ground, strain), never the same sound or effect.
- **The length is authored, never chosen** ("I don't think length should be a player decision or something they can control, it seems
  too crazy and risky"): not A, B or C. Each move in the string has its own fixed length (B2 as settled in §1), so a cut's reach is
  always the same and can be learned.
- **All three throws** ("I love all 3 a, b and c. if possible I want all of them").
- **The dive and its landing follow the wife's drawing** ("focus on the drawing my wife made, it's close as I got with the vision in my
  head"); her redraw of the dive itself is to come.

### Proposed: the string with its lengths, and where the throws live
- **The string** (each cut its own fixed length; planes changing every cut, 2B's sphere; 2B's rhythm):
  1. **The draw:** horizontal, katana length.
  2. **The return:** a rising backhand, katana length.
  3. **The flurry (new):** the blade shrinks to a knife and she cuts close and fast, a burst of short cuts (Octaslash's idea).
  4. **The thrust:** the blade grows long as it goes out: the impaling thrust, a long line (Sephiroth's Skewer and Pierce).
  5. **The wheel:** at full length, the body turning once: the extended spin. **Throw a** lives here: at the end of the turn she lets
     the hilt go, the blade turns once round her hand and she catches it.
  6. **The fall:** the finisher as now (the slam, the ink frame), the blade back to katana length.
- **Throw b, planted:** her reach past the lunge. With a target locked beyond the basic attack's lunge, she throws the blade point-first
  into them, closes on it, swings round it and kicks off, and pulls it out (the lock's lunge is already "Cloud's gap-closer", GDD 3.1;
  this is the same idea for far targets).
- **Throw c, the boomerang:** proposed on a hold after the string's last cut (holding from the start is the charged attack, holding
  mid-string the rising cut): she throws it spinning out through the line and catches it on its return. Its reason to come back: the
  blade is organic and goes home to her hand (the growing blade's own rule, §1).
- **Each with its own sound and effect** (above).

## Open questions (round 4)

1. ~~The string as proposed~~: **settled 2026-10-09**, the six cuts with the throws where proposed. The user: "Yeah 6 cut string is
   perfectly fine by me, I hated how basic and one way our basic string was to begin with, very unfun and painfully static." (So the
   builder's brief is as much the *motion* as the moves: every cut changes plane, no dead holds, the body leading the blade.)

## 9. The flurry and the Wall: the blade meets the blow (round 5)

**The user, 2026-10-09:** "Let's talk flurry, cuz that's another one that stands out to me alot, I want her to swing her sword around
the match the hits coming towards her rather than rotate around, I want her parries to be stylish, and dynamic based off of hits
coming her way, her arm movement, the direction of her sword. I have a prototype my wife's drawing where she walks around with her sword
in reverse grip, and if she the.n parries she uses the reverse blade to parry it and then spins it back into her two hands to continue
normal combat. In the tanjiro clip I sent you he matches all of Daki's attacks perfectly timing the direction and orientation of the
sword with the incoming attack. I have much more prolonged scene of that fight I really lick for you to review."

**References:** two more screen recordings of Tanjiro against Daki's sashes (Entertainment District arc), 18 s and 27 s, in
`dev/refs/clips/demonslayer/`; contact sheets in `docs/refs/vee/parry/`.

### What Tanjiro does (frame by frame)
- **He stays planted.** The feet hardly move through a whole barrage; the hips and chest twist a little toward each blow. He never
  turns his whole body to face each one.
- **The blade goes to the blow:** each sash is met where it arrives (high, low, left, right, in front of his face), so the contact points
  move round him, not one spot.
- **The blade's angle is set by the blow:** across the line the sash travels, so each contact deflects it (a vertical blade for a sideways
  lash, a flat one for a downward one, diagonal for a diagonal). In the close-ups his hands and blade change angle on every hit.
- **One continuous path:** the blade never returns to a guard between contacts; it travels from one meeting straight to the next, and its
  trail draws the whole defence as one figure (in the opening shot, a full ring of flame in front of him with the sashes breaking on it).
- **Every contact is a starburst where they meet,** and the sparks are the light on him (his face lit orange in the close-ups); the
  incoming sashes are visible lines, so you see what he's meeting.

### What ours does now (js/player.js `onParry`, js/anims.js, js/vee.js)
1. **Every parry turns her whole body to face the attacker** (`faceTo`), which is the "rotate around" the user sees in a flurry from
   several sides.
2. **The pose is picked by height and then cycled or random** (`pickFrom`), the side flipping every quick parry: it knows high, mid or low,
   but **not where the blow comes from or which way it's swinging**.
3. **Each parry clip goes back to the stance in 0.38 s,** so in a flurry the blade keeps resetting instead of travelling on.
(Rule 1 is fine as is: one code path, one sound, one freeze; only the pose is chosen.)

### Proposed: the blade meets the blow
1. **The feet stay planted** in a flurry: the hips and chest twist toward the blow (up to ~60°), the body only turns fully for a blow
   from behind (that already draws the blade's path round, `parryRound`).
2. **The pose comes from the blow's geometry:** where it arrives on her (a clock face round her body, and its height) and which way the
   attacking weapon is travelling (down, across, rising, a thrust). The blade is placed across that line at the contact point.
   - Built as a **set of authored strikes** (eight directions round her, forehand and backhand, high and low: stylish poses, 2B's
     elegance) **chosen and blended by the blow's angle**, rather than pure maths (which would be accurate but stiff).
3. **No reset:** after a contact the blade stays near where it met the blow and drifts home slowly; the next parry starts from there.
   In a fast barrage the blade travels straight from contact to contact, and **its trail draws the figure** (Tanjiro's ring).
4. **The sparks at the meeting point are the light on her** (rule 3's darkness already makes the sparks the only light).
5. **The incoming blows read as lines** (the enemy's weapon trails), so the player sees what she's meeting.
- **Rule 1 holds:** still one parry (path, sound, look, freeze); the texture comes from the blow's weight and now its direction.

### The two moments the user loved
**The user, 2026-10-09:** "I also absolutely love the sparks work in the clip, especially when that horizantal slash comes his way and
slices it clean into two and the sparks blasting backawards with it, it's SO clean. And the final rush he does towards Daki too."
(`ref-ds-split.jpg`, `ref-ds-rush.jpg`)
- **The split:** first the attack alone, a thin line growing across an empty sky (a beat of anticipation with nothing else on
  screen); then he sets his edge straight into its line, and the sash is **split lengthwise**, the two halves peeling past either side
  of him while **the sparks stream backward along them, carried by the attack's own momentum**; he doesn't move; his clothes whip; the
  halves flap away and embers drift. Why it's clean: one line in, two lines out, the sparks travelling the way the blow was already
  going, and a still defender. **For Vee:** a long, straight blow met edge-on (a thrust, a lash, an arrow, a beam: the beam already
  splits in two, `Deflect`) splits along its line, the halves passing her on either side, the sparks streaming past her with the blow's
  speed. Its own sound and effect (FB-508).
- **The rush:** after the barrage he charges *up the line of it* toward Daki, cutting through the sashes on the way, and every arc his blade
  draws **stays behind him as a corridor of fire** while he's already at the front; it ends on her face, shocked. **For Vee:** the answer
  to a Wall: straight after it, her dash or attack becomes the rush up the barrage's line to its source, cutting what's in the way, her
  amber trails hanging in the air behind her for a moment. **Rule 6:** it has to be the player's press (never automatic, never a cutscene);
  the Wall's end opens a short window for it.

### The reverse grip (the wife's prototype)
**The idea:** walking in combat with the blade in reverse grip; a parry uses the reversed blade; then she spins it back into two hands
for the string. **It fits three things already settled:**
- **It solves the drawn walk** (the blade pointed forward is hidden from the play camera, §4): reversed, the blade lies back along her
  forearm and shows behind her elbow toward the camera.
- **The spin back into two hands is throw a** (let go and catch, §8): the same move, one language.
- **One parry, three openings:** from the sheath (the draw-parry, §2), from reverse grip, from the forward grip. Same parry, different
  first frames, as rule 1 allows.
**Concerns:** the reverse grip is compact, so it suits close, fast blows (a knife's reach, like the flurry cut); a heavy blow taken on a
reversed blade should look like it costs her (the strain, then the spin back). And the first attack out of reverse grip must not be
slower than now (the spin back is fast, inside the first cut's wind-up).

### Settled (2026-10-09)
1. **The blade meets the blow,** as proposed ("Yeah love that").
2. **The reverse grip** as her stance in combat: sheathed out of combat, reverse grip in combat, the forward grip once she attacks
   ("Yeah I love that").
3. **The rush is not the Wall's follow-up** ("No maybe that could be a potential counter or something, idk"): kept as an idea for a
   Counter (CS-207 / the Counters' design), nothing tied to the Wall.
4. **The split,** as proposed ("Yeah would love that").

### The longer fight (2026-10-09)
Two more recordings, 21 s and 30 s, a higher-quality cut of the same fight (`dev/refs/clips/demonslayer/fight-*.mov`;
`docs/refs/vee/parry/ref-fight-*.jpg`). New in them:
- **The calm parry** (`ref-fight-calm.jpg`): with the lighter lashes he stands almost still, the blade low, and the sashes burst into
  sparks off small turns of the blade; the effort grows only with the blow. For Vee: **light blows take the wrist and the blade, heavy
  ones the whole body** (the texture from the blow's weight, rule 1); a fast light barrage should look effortless, which is mastery.
- **The beat before the big move:** a still wide shot, her face, a white flash frame, then the flame rush: a silence before the
  spectacle (the GDD's presentation grammar already has the silence before the clang).
- **Running along her attack:** he runs up a sash itself to reach her; and a dodge leaves blue rings in the air where he was. Noted for
  later (a movement idea and a dodge read), not this pass.

## 10. The wife's pages (2026-10-09)

**The user:** "my wife got tired bless her should couldnt redo all my sketches, so I guess we go with what we have. She did try to
convey a very special idle we want, it's a dance she does all the time and she tried to explain it in the drawing, I'll also try to
record her doing it to further help pulling it off and she tried to refine I think two of my poses." (`docs/refs/vee/wife/`)

### Page 1: the idle and the walk, refined (`wife-1.jpg`)
- **Idle ①, a sequence:** the blade upright by her head → the blade crossing down her body into the scabbard at her left hip (the
  sheathe) → standing sheathed, the weight on the back leg, the hand at the hip → **breathing** (two figures, the chest falling and
  rising). This is the start of the idle ladder (§3), in the order proposed.
- **Idle ②, leaning on the sword:** "Slight lean back to portray putting weight on the sword. Head slightly bent forward. One arm
  straight and on the sword handle. Other arm bent at the elbow with hand placed on the sheath." The blade is out and planted; the
  free hand rests on the empty scabbard. (Her version replaces the sheathed lean proposed in §3.)
- **The walk** (headed "Sheathed", but drawn with the blade out): ① the blade held up over her shoulder pointing forward, walking up a
  slope; ② **the blade held behind her in reverse grip, standing up along the back of her forearm** (the close-up shows the grip), →
  **the parry: the reversed blade brought across in front of her chest.** "Sword held behind VEE at all times while walking. ↳ Load of
  the sword being carried by forearm muscles and triceps." That is the reverse-grip stance (§9, settled) and the drawn walk (§4): the
  blade shows behind her from the play camera, and the weight is in the forearm and the back of the arm.

### Page 2: her dance (`wife-2.jpg`)
**The steps:** standing → the arms bent, hands up near the shoulders → swaying side to side; **the shoulders** alternating (one up and
forward, the other back, then swap); **the torso** rocking left and right from the waist like a pendulum; **the neck** short: the head
pushed slightly forward and the chin tucked down. Her notes: "Hips and shoulders move parallel to one another. Legs stay facing forward
and barely sway with the hips. Head slightly extruded forward, while chin moves closer to chest. Making neck appear shorter. ↳ held
constant while dance animation is active."
**Why it will read:** it's the exact opposite of her elegance. Elegant Vee is contrapposto (the hips and shoulders tilting *against*
each other, §0); dancing Vee tilts them *together*, the whole torso rocking as one block, the neck tucked: it reads as silly and cute
at once, which is the goofy side the user asked for (§0). It reads from behind too (the shoulders and the rocking torso are big shapes;
the play camera sees her back).
**Where it lives:** the goofy end of the idle ladder (§3), rare (one in ten, §0). In co-op, a natural one to do near Clyde.
**The recording:** the user will try to film her doing it; the rhythm and the size of the sway are what the drawing can't give.
(The filming advice below applies: fitted clothes, a plain wall, from behind and the side, slow motion.)

## 11. Air time, the air string, the jog and run (round 6)

**The user, 2026-10-09:** "Yeah that's the drawn walk" (the wife's walk, §10). "Air string is essentially just the wheel for now, but
that's more of a thing like a way she goes from one target to another, the attacks after that are still shit, more inspiration to draw
from Nier??" "Air time is her being at height without necassarily diving, I think her pose for that is not great currently and needs to
be more in vein of how you'd actually be in air, my drawing is shit but that's roughly the ida in mind" (sheet 3: arms out, knees bent).
"For jog and run, for now just use my sketches."

### The jog and run: the user's sketches, as transcribed (§4)
Sheathed: the jog is the walk with a light lean forward, a hand on the scabbard; the run adds the second hand on the hilt. Drawn: the run
"procedurally extreme" (the faster, the more she leans and the further the arms reach back), the blade trailing; the drawn jog "Look at
2B's animation with swords" (2B's run: ~15 frames a step, the feet on one line, the arms low; `docs/refs/2b/NOTES.md` §1). The drawn
walk is now the wife's reverse grip, so the drawn jog and run carry the blade the same way, along the forearm, as speed builds.

### Air time: how a body really is in the air
**Now:** `procAir` blends two poses by the vertical speed (`A.AIR_UP` to `A.AIR_DOWN`) with a small nod of the head: the same shape
every jump, whatever the speed, the height or the fall.
**A real airborne body** (parkour drops, long jumps, 2B's "tight, then open"):
- **Rising:** long, the legs trailing, toes pointed, the arms low.
- **The top:** a brief float, the knees coming up, the arms spreading for balance.
- **Falling:** the knees bent and the legs a little apart (one leading), **the arms out and rising for balance**, the head and eyes down
  on the landing spot, the hair and clothes streaming up harder the faster she falls.
- **Out of a run** the legs keep a stride (one forward, one back, the long jump's hitch); **out of a standing jump** they come together
  under her.
- **The blade:** drawn, held out to the side like a tightrope walker's pole, or along her forearm in reverse grip; sheathed, a hand pinning
  the scabbard.
**My idea: the pose tells you how far you're falling.** The knees give from 5.5 m and real damage starts past 26 m (GDD 1.5). So: a short
drop, the relaxed fall; past the knees' height, **her arms start windmilling** (a cartoon balance-flail: it's the goofy side, and it
warns the player to tap C for the landing slide, §6, whose tuck then shows it's armed); past the dangerous height, the flail turns
desperate. The pose becomes the warning, with no HUD.

### The air string (after the wheel): what 2B does
2B's aerial attacks (`docs/refs/vee/air/ref-2b-airlight.jpg`, `ref-2b-airheavy.jpg`; the showcase's Small Sword chapter):
- **She rises with the enemy** (the launch takes both up) and **stays with it**: the string moves where the target goes.
- **The cuts orbit the target:** each cut comes from another side (over it, beside it, under it), so the enemy is the centre and she
  moves round it; the body stays upright with long lines (never tumbling: the user's 2026-09-28 dislike).
- **Each cut changes plane,** at the ground string's rhythm.
- **It ends hard:** a knock away, or the **plunge** (the large sword's air heavy): she rises above, drives the blade straight down through
  the enemy and pins it to the ground, landing on it.
**Ours now** (GDD 3.4): four cuts in place (the rising cut, the turn, the split, the send-off); the user: "the attacks after that are still
shit".
**Proposed:**
- **The air string orbits:** each cut carries her round the target in a short air step (under it, over it, beside it), the target the
  centre; four positions, four planes.
- **The lengths** (authored, §8): the rising cut at katana length, a knife flurry close in, the split over the head long, the send-off a
  long thrust that sends them off (and earns the wheel, as now).
- **The pin as its other ending:** the plummet (C, exists) becomes 2B's plunge: from above, the blade driven down through the juggled
  enemy, pinned to the ground, her landing on the hilt.
- Each cut its own sound and effect (FB-508).

**Settled (2026-10-09):** both ("yea I like both those ideas"): the fall that warns (the windmilling arms past the knees' height,
desperate past the dangerous one), and the air string that orbits the target, with the plunge-and-pin on C as its other ending.

## Recording the user (2026-10-09)

**The user:** "I was also considering recording my self in the future, I have a big broad sword like Cloud and a katana. Only problem
is, my body figure doesn't match Vee at all and my clothing and background might make it impossible to actually track the intent and
look." **The answer: worth doing; the body doesn't matter,** because what we take is the timing, the line of action, the weight shifts
and the joint angles, then stylise (2B's numbers are used the same way). Pose tracking works far better on a real person than it did
on 2B. How to make it trackable:
- **Fitted clothes that contrast with the wall** (dark on a light wall, or light on dark), no loose layers; a plain background.
- **The whole body in frame**, the phone still on something at hip height, 3-4 m away; once **from the side** and once **from behind**
  (the play camera's view).
- **Slow motion** (120 or 240 fps) if the phone has it; each move at full speed, then once slowly.
- **Bright tape on the sword's tip and pommel**, so the blade can be tracked by colour (pose tracking finds the body, not the sword).
- **The katana** for Vee's normal-length moves, **the broadsword** for the long-blade moves (its weight shows how the body throws a
  heavy blade, 2B's lesson). Clear space round you.
- Drop the files anywhere and say so: frames, a skeleton and the angles come out with the tools installed.

## Open questions (round 2)

1. ~~The standing charge~~: the backstep becomes the load (settled 2026-10-09).
2. ~~Dashes in other directions~~: the drive pose forward and diagonal, a side-push sideways, her back dash backwards (settled 2026-10-09).
3. ~~The Pitou thighs~~: no swelling; the pressure shown by strain, the ground, light, cloth and sound (settled 2026-10-09).

## Open questions (round 1)

1. ~~The blade~~: B, the blade that grows; each move its own length, speed on the run (B2 + B3, settled 2026-10-09).
2. ~~A blade that grows in her world~~: yes (the user, 2026-10-09).
3. ~~The sheath~~: automatic, with an optional key (settled 2026-10-09).
4. **Base idle:** is the blade upright by her head (as read), or resting on her shoulder?
