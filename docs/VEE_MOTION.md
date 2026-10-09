# Vee's motion: the user's vision, researched and critiqued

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

**Where it stands (2026-10-09):** round 1 is the direction, the two big ideas (the long blade, the sheath) and the idle. The rest of
the sheets are transcribed below, waiting for their rounds.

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

## Open questions (round 1)

1. ~~The blade~~: B, the blade that grows; each move its own length, speed on the run (B2 + B3, settled 2026-10-09).
2. ~~A blade that grows in her world~~: yes (the user, 2026-10-09).
3. ~~The sheath~~: automatic, with an optional key (settled 2026-10-09).
4. **Base idle:** is the blade upright by her head (as read), or resting on her shoulder?
