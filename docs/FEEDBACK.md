# Feedback ledger

Every line the user writes in `TEST_FEEDBACK.md` (and `THINGS_THE_ USER_WAS_WONDERING.md`) lands here with where it went, so nothing is silently dropped (AGENTS §2: "Address every item"). `node dev/tools/feedback.mjs` lists any line of `TEST_FEEDBACK.md` that isn't here yet (and `node dev/check.mjs` warns about it). Newest batch first. The user's words are quoted exactly; a status is one of **built** (and where), **approved** (nothing to do), **open** (the card), **question** (QUESTIONS #), **noted** (no action, and why).

Batches before the 10-01 playtest were sorted straight onto the board at the time (BOARD session log, 2026-09-30 and 2026-10-01; now `docs/archive/changelog/board-session-log.md`); `node dev/tools/feedback.mjs --history` lists their lines for an audit.

## 2026-10-09 (in chat): the score's direction for the game's sounds

| # | The user | Status |
|---|---|---|
| FB-503 | "In the UI redesign session I loved the SFX you eventually made using the Hans Zimmer idea, I want a similar direction for SFX across the board, the interstellar, Hans Zimmer sound and feel, I want you to put together a small revamp of some of our main sounds in the game and figure out what they'd sound like with that new direction" | **open** CS-228: a listening booth (`dev/ui/score.html`), eight big moments as Now and Score in three characters, nothing in the game yet. **Misread** (FB-505): built orchestral layers, removed |
| FB-504 | "If it helps some of my favourite composers are hans zimmer, Hiroyuki Sawano, love me a good double bass you know something like Bowed contrabass." | **noted** the taste (Zimmer, Sawano, bowed contrabass): for depth, not instruments on the effects (FB-505) |
| FB-505 | "No no my guy you fundamentally misunderstood my request... I gave you a flavor and the problem is that our sounds are still beeps and boops with orchestral braams and roars... it's now epically silly instead of just being silly. Our whole problem is that everything sounds like poom, pim, pam, bim, bom, basic early 2000s nintendo beeps and boops, rather than diverse, in depth multi layered sounds." | **open** CS-228, QUESTIONS 153: the booth removed (REJECTED); the kit measured and diagnosed |
| FB-506 | "Yes please, a, rebuild it, and I request to involve a Fable instance of sub agent, I like Fable's tastes in some regards." | **built** CS-228: the deep kit (`dev/sound/deep-kit.js`) and the four sounds in two takes, A (lead) and B (Fable), in `dev/sound/booth.html` |

## 2026-10-09 (in chat): Vee's motion, round 6 (air time, the air string, the jog and run)

| # | The user | Status |
|---|---|---|
| FB-522 | "Yeah that's the drawn walk" | **noted** VEE_MOTION §10 |
| FB-523 | "Air string is essentially just the wheel for now, but that's more of a thing like a way she goes from one target to another, the attacks after that are still shit, more inspiration to draw from Nier??" | **open** CS-207; VEE_MOTION §11: 2B's aerial attacks studied; proposed, the string orbits the target, the plunge-and-pin |
| FB-524 | "Air time is her being at height without necassarily diving, I think her pose for that is not great currently and needs to be more in vein of how you'd actually be in air, my drawing is shit but that's roughly the ida in mind" | **open** CS-207; VEE_MOTION §11: the real airborne body; the fall that warns, asked |
| FB-525 | "For jog and run, for now just use my sketches" | **noted** VEE_MOTION §11 |

## 2026-10-09 (in chat): Vee's motion, round 5 (the flurry and the Wall)

| # | The user | Status |
|---|---|---|
| FB-518 | "1) Yeah love that 2) Yeah I love that, my wife's nearly done sketching 3) No maybe that could be a potential counter or something, idk 4) Yeah would love that" (the blade meets the blow; the reverse grip; the rush after a Wall; the split) | **noted** settled, VEE_MOTION §9 (the rush kept as a Counter idea) |
| FB-519 | "5) Here you go a much higher quality collection of the Tanjiro and Daki fight" (two recordings) | **noted** studied, VEE_MOTION §9 "The longer fight" |
| FB-520 | "my wife got tired bless her should couldnt redo all my sketches, so I guess we go with what we have" | **noted** the user's sketches stand; hers refine the idle and the walk (VEE_MOTION §10) |
| FB-521 | "She did try to convey a very special idle we want, it's a dance she does all the time and she tried to explain it in the drawing, I'll also try to record her doing it to further help pulling it off and she tried to refine I think two of my poses." (two drawings) | **open** CS-207; VEE_MOTION §10: the dance transcribed, the idle and the reverse-grip walk refined; the recording awaited |
| FB-517 | "I also absolutely love the sparks work in the clip, especially when that horizantal slash comes his way and slices it clean into two and the sparks blasting backawards with it, it's SO clean. And the final rush he does towards Daki too." | **open** CS-207; VEE_MOTION §9: the split and the rush studied; both asked |
| FB-514 | "Let's talk flurry, cuz that's another one that stands out to me alot, I want her to swing her sword around the match the hits coming towards her rather than rotate around, I want her parries to be stylish, and dynamic based off of hits coming her way, her arm movement, the direction of her sword." (two Demon Slayer recordings) | **open** CS-207; VEE_MOTION §9: studied; ours turns to face every blow and picks the pose by height only; proposed, the blade meets the blow |
| FB-515 | "I have a prototype my wife's drawing where she walks around with her sword in reverse grip, and if she the.n parries she uses the reverse blade to parry it and then spins it back into her two hands to continue normal combat." | **open** CS-207; VEE_MOTION §9: fits the drawn walk, throw a and the draw-parry; asked |
| FB-516 | "In the tanjiro clip I sent you he matches all of Daki's attacks perfectly timing the direction and orientation of the sword with the incoming attack. I have much more prolonged scene of that fight I really lick for you to review." | **open** asked for the longer scene |

## 2026-10-09 (in chat): Vee's motion, round 4 (the charge jump, the dive, the basic chain)

| # | The user | Status |
|---|---|---|
| FB-508 | "I agree on your charge jump point to protect, one of my biggest problems is that we re-use too many sfx and fx for all kinds of things, it's very annoying." | **open** VEE_MOTION §8 (every new move its own sound and effect); the game-wide reuse flagged for its own audit |
| FB-509 | "I don't think length should be a player decision or something they can control, it seems too crazy and risky." | **noted** settled: each move's length is authored and fixed, VEE_MOTION §8; a string proposed |
| FB-510 | "AS for 2B throwing her sword around I love all 3 a, b and c. if possible I want all of them." | **open** CS-207; VEE_MOTION §8: where each lives, proposed |
| FB-511 | "And for dive, yeah focus on the drawing my wife made, it's close as I got with the vision in my head" | **noted** VEE_MOTION §8 settled |
| FB-512 | "I was also considering recording my self in the future, I have a big broad sword like Cloud and a katana. Only problem is, my body figure doesn't match Vee at all and my clothing and background might make it impossible to actually track the intent and look." | **noted** VEE_MOTION "Recording the user": how to film it so it tracks |
| FB-513 | "Yeah 6 cut string is perfectly fine by me, I hated how basic and one way our basic string was to begin with, very unfun and painfully static." | **noted** settled, VEE_MOTION §8 |
| FB-506 | "Alright let's do charge jump. dive and dive landing now" | **open** CS-207; VEE_MOTION §7 (Pitou's coil, the dive alive, the wife's landing drawing) |
| FB-507 | "I also want to talk about her basic attack chain, I also want something 2B inspired there, how 2B throws her sword around. And like Sephiroth we can also do more impaling forward thrusts and spin around with extended sword?? Or do flurry attacks by making it smaller and using it like a knife? Do u see the ideas here?" | **open** CS-207; VEE_MOTION §8 (2B's crossover attacks studied, Sephiroth researched); how the length is picked and which throw asked |

## 2026-10-09 (in chat): Vee's motion, round 3 (the slide)

| # | The user | Status |
|---|---|---|
| FB-502 | "I like all your suggestions, as for the questions: 1) My pose was the best I could portray it, but your research seems tighter, so go with that 2) Absolutely! With a sound! 3) Keep it noted somewhere, later if the sliding feels too much then we'll come back to it." | **noted** settled, VEE_MOTION §6 (the knee slide, the blade's sparks with a sound); the generosity noted in GDD 1.8 |
| FB-500 | "I like all the suggestions, especially the clothes, sound and ground giving way." (the charge's pressure in her legs) | **noted** all as options, VEE_MOTION §5 |
| FB-501 | "I think let's next talk about slide? It's not as smooth as I'd like, I want you to do deep research on what makes Apex slide so good and it works exactly, how you can cancel into it at any point, how it transitions in and out of crouching, how the character prematurely poses to visually confirm that you will be sliding when you hit the ground etc etc etc etc" | **open** CS-207; researched (Apex measured, Titanfall's designers, third-person Apex frame by frame), VEE_MOTION §6; three questions asked |

## 2026-10-09 (in chat): Vee's motion, round 2 (the dash, the charged sprint, the high jump, the Wall's reference)

| # | The user | Status |
|---|---|---|
| FB-497 | "I love the idea of back-dash transitioning into a sprint charge, it's AWESOME!" | **noted** settled, VEE_MOTION §5 |
| FB-498 | "Yeah Dash directions are correct too" | **noted** settled, VEE_MOTION §5 |
| FB-499 | "No we shouldn't swell it necessarily but we do need something to portray the pressure and charge in legs" | **open** CS-207; VEE_MOTION §5: strain, the ground, light, cloth, sound (options) |
| FB-491 | "I agree with your concerns on the blade pointing forward while walking, I'll trust you with the call there, I bet the 2B animations also have something to learn from." | **open** CS-207; the walk's round (2B's walk studied, docs/refs/2b/NOTES.md §1) |
| FB-492 | "My wife's redrawing the poses for that too, so hopefully it should draw better too." | **noted** (VEE_MOTION header) |
| FB-493 | "For the dash and charged sprint I have two ideas (images attached) 1) All dashes start with a none leg work pose, with the idea being she pushed herself forward really hard with one of her feet so she's like a couple centimeters above ground hence doesn't need to run, like 2B" | **open** CS-207; VEE_MOTION §5, idea 1 |
| FB-494 | "2) And I want to be able to charge sprint before running like how I can charge the jump, where the idea is she explodes off of the ground" (Hunter x Hunter, MwoPUt7r91Q) "not exactly her flying but focus more on how she expands her thighs, super charges them and launches herself forward cracking the ground beneath her. What I do want you to focus on is how pitou looks, like her body and effects around her and her pose when she's travelling at that disgusting speed, how her body is posing, her body's shape and pose etc etc" | **open** CS-207; VEE_MOTION §5, idea 2 (standing Shift is the dodge: proposed, the backstep becomes the load); question asked |
| FB-495 | "This super man video is also a great reference when a character is jumping max speed upwards and how they should be posing" (LNWUiOFB0ac) | **open** CS-207; VEE_MOTION §5, the high jump |
| FB-496 | "I also got a small video from demon slayer for you for a reference on parrying I have as well, of how I envisioned The Wall/Flurry parrying originally." (a screen recording) | **open** CS-207; VEE_MOTION §5, the Wall (its own round later) |

## 2026-10-09 (in chat): Vee's motion, the info dump, round 1 (the direction, the blade, the sheath, the idle)

Six sketch pages in `docs/refs/vee/`; everything researched and critiqued in `docs/VEE_MOTION.md`. No implementation this round (the user: "No implementation this round unless I explicitly say so for trial purposes").

| # | The user | Status |
|---|---|---|
| FB-488 | "Yea it's gameplay, not just visualisation. B2) Each move has it's own length and B3 on the run." | **noted** settled, VEE_MOTION §1 |
| FB-489 | "I think automatic and optional key is a good call." | **noted** settled, VEE_MOTION §2 |
| FB-490 | "Here's the link to the best collection of video visualisations of 2B animations to study, I trust you the best way to decide and figure out how to study them" (https://www.youtube.com/watch?v=5wnEV02So34) "Maybe you can also have another instance of you do that for you? While we discuss other things? Your call." | **open** CS-207; a background agent studies it, findings to `docs/refs/2b/` and VEE_MOTION §0 |
| FB-482 | "I agree goofy should be once every 10 times or something, not an actual gameplay thing..." | **noted** settled in VEE_MOTION §0 (about one in ten qualifying moments, never in a fight) |
| FB-483 | "A blade that grows is also what I was thinking, and it can still go into the sheethe and we can be soo cool with it's experimentation." | **open** CS-207; settled B in VEE_MOTION §1; when it grows (B1/B2/B3) asked |
| FB-484 | "Sheethe has to be on her waist, it sounds great!" | **noted** settled, VEE_MOTION §2 |
| FB-485 | "There's no risk with the sheete, if anything it's even cooler if she pulls her sword out of the sheethe and parries with it, wouldn't that be FANTASTIC!" | **open** CS-207; VEE_MOTION §2: the draw-parry, the parry with the draw as its first frames (rule 1 kept) |
| FB-486 | "apparently my wife's WAY better than me at drawing, she's currently redrawing all the poses, the last one I sent, the one for the landing after the dive, she drew it, isn't the difference in quality night and day??" | **noted** her pages replace the sketches as they come (VEE_MOTION header) |
| FB-487 | "I love the idea of health deciding which idle it should be, good call. And yeah animations with eachother would be soo cute." | **open** CS-207; VEE_MOTION §3 |
| FB-474 | "I want her to be as elegant as 2B, if possible I'd like to recreate someone as elegant and sexy as 2B. How they recreate it through subtle animations and beautiful transitions between each move and animation cancelling, I wanna create that, so I'll dump plenty of 2B animations your way to take inspiration from." | **open** CS-207; researched, VEE_MOTION §0 (Platinum's own words, what elegance is made of as craft) |
| FB-475 | "Unlike 2B however, she's also Goofy, like my wife, so I want her to have little silly animations too, cute little dances whole idling, tripping over sometimes like a looney toons character when running too fast or jumping from a uncomfortable height etc." | **open** CS-207; VEE_MOTION §0: proposed rules so a trip never costs control (rule 6) and never replaces the approved landings |
| FB-476 | "I want her to have a Sephiroth like sword, this is not a must have, but if we can, it'd be great. The Masamune, extremely loong and stylish sword. 1) We have plenty inspiration to draw from his rebirth moveset 2) It's fucking badass" | **open** CS-207; VEE_MOTION §1: the costs (Sephiroth's object, reach, camera, the sheath) and three ways to have both; a lengths trial proposed |
| FB-477 | "giving her a demon slayer sheethe, and work her moveset around having her sword sheethed or unsheethed at all times with either an input key to sheethe or unsheete, and or automatically do it based off of gameplay context. All my drawings have sheethed and unsheeted variants." | **open** CS-207; VEE_MOTION §2: the scabbard on her hip, one body with two arm layers, automatic with a style key, rule 1 for a parry from the sheath |
| FB-478 | The idle sheet: "BASE", "Idle2, leaning on sword", "After a while or maybe on a keypress she puts her sword into her sheetle, Demon slayer style. Another idle could be her getting her hair fixed." | **open** CS-207; VEE_MOTION §3: a ladder of idles, elegant first and goofy last |
| FB-479 | The rest of the sheets (walk, jog, run, charged sprint, dash, back dash, slide, charge jump, high jump, air time, dive, dive land; "Dive recovery is all perfect") | **open** CS-207; transcribed in VEE_MOTION §4, each to its own round; the dive recovery kept (rule 12) |

## 2026-10-09 (in chat): the trial options cleaned up

| # | The user | Status |
|---|---|---|
| FB-480 | "Clyde's new shotgun build is fully approved soo.... yeah, clean it up.." | **done** (CS-222): the Kit row and its swap gone, heroDef gives Clyde the shotgun build always; the gun kit's own paths out of clyde.js, measured with Chrome's branch coverage over a run of everything the shotgun does (dev/tools/coverage.mjs, dev/scenarios/clyde-everything.js): the pistol's charged breaker round, gun-fu (its clips and attacks), the pistol's magazine reload pose, the tech man's idle, the four-gun ladder; his Counters, the gold reload and the aim kept (the shotgun runs them); the clyde and clydeLadder checks rewritten for the shotgun; a bug found doing it: empty, his R press jammed the reload every time |
| FB-481 | "They are all approved, and are supposed to be user configurable, I havent decided what's default tough" (the parry's darkness) | **done** already (b041488): Settings → Vee's and Clyde's parry darkness, none to as it was, the Try row gone; BOARD §5; the defaults (Vee 50%, Clyde none) are the user's to pick |
| FB-473 | "Also cleanup trial options, none of Vee's new poses are great and Clyde's new shotgun build is fully approved soo.... yeah, clean it up.." | **built** (Vee's half, this session): the Charged sprint row and the sword-arm-back and Naruto versions deleted, the sprinter's form stays as the one rush, its pose open (CS-207); **handed to the CS-222 session** (Clyde's half): the shotgun is Clyde, the kit row and the gun kit's code to go; the Parry darkness row is the last Try row: asked whether "half as long" is the pick |

## 2026-10-08 (in chat, afternoon): Vee's sprint, the references

| # | The user | Status |
|---|---|---|
| FB-472 | "Still not a fan of Vee's pose during any of the new extreme sprint, here's some references" (three images: an anime girl's sprint from the side with "pro tips" marked, a boy's sprint from the front, a woman sprinting from the side) | **built** (CS-207, js/anims.js procRush, Try options → Vee → Charged sprint): what the three share, as numbers (RESEARCH "Anime high-speed runs", the references): the torso one line from the push-off foot to the head, 30-40° forward, the head up; the rear leg straight behind at toe-off; the lead knee driven high, the thigh level; the arms bent ~90° pumping front and back opposite the legs, the back elbow high; hair and dust streaming. 'sprint' (the default) and 'blade' (the sword arm trailing) are that form on her fast steps (9.8 a second at 17 m/s); 'naruto' kept to compare; bounding and Thunderclap rejected and gone |

## 2026-10-08 (in chat, afternoon): the phone, researched

| # | The user | Status |
|---|---|---|
| FB-465 | "I want to improve the mobile experience, the controls other than the movement stick just don't feel great, the menus, the UI, the game as a whole just isn't optimized for mobile gaming at all... Perform deep research on what most popular games do and how they approach mobile ports." (Control, Genshin and HoYoverse, CoD Mobile, PUBG, Apex Legends Mobile) | **researched** RESEARCH "Mobile: how the big phone games do touch" (CS-119); measured our phone first; proposals and a question in chat (it overrides FB-443 "PC first" and the bodies-only phase); nothing built |
| FB-466 | "I told the redesign pass to ignore mobile at the time yeah, so that we can work on it here right now." | **taken** the phone is the work of this session; FB-443 was for the other pass |
| FB-467 | "Heroes bodies are sorted how has that not updated yet, we are currently at the animation pass. I have said it like 10 times already." | **fixed** CLAUDE.md's phase line said "the heroes' bodies, nothing else" since 2026-10-06; rewritten (the animation pass, the phone), with a rule that whoever hears a phase change rewrites it the same pass |
| FB-468 | "okay yeah reducing darkness helps alot, make it a tweakable thing in settings" | **built** Settings → Vee's parry darkness and Clyde's parry darkness (100% as it was, less shorter and lighter, none); the Try row gone |
| FB-469 | "how about, no darkness on Clyde parrying, but yeah darkness on Vee?? That works right????" | **built**, the user's exception to rule 3 (AGENTS, noted there): Clyde none by default, Vee 50%; his parry keeps the freeze, the ring, the sparks, the flash and the lit limb; in co-op only her parries darken the world |
| FB-470 | "CLyde seems to be parrying even the brute with his arm... Where's bigger parries? Like using his kick to parry. I do so his Knee parry against the duelist though." | **built** (the arm was FB-374's "with the brute he needs his whole arm"): the brute's slam from above keeps the whole arm; his sweep is met with a push-kick, the sole into the club hip-high, then the hips driven through it, the brute shoved off his feet |
| FB-471 | "using his hands to parry the flurry away, it's looking quite nice, I do wish it was a bit cooler though, the motion is very stiff still" | **built**: each chop now sinks into the knees, turns the hips and chest with the cut, whips the arm past its stop and springs back before it's held, the head snapping on |

## 2026-10-08 (in chat, morning): the evaluator kept, the cleanup, Vee's sprint

| # | The user | Status |
|---|---|---|
| FB-460 | "1) Keep" (the evaluator, the motion curves) | **approved** (BOARD §5); the old evaluator, its Try row, the tools' --old and the check's other half deleted the same morning |
| FB-461 | "2) Can't tell" (the options cleanup: nothing should look or feel different) | **noted**: the right answer; the body hashes and the fingerprint said the same |
| FB-462 | "3) Not a fan of new Vee's sprint, I like her accelerated steps, now her speed isn't sold as well... and I want more cooler poses, like naruto run or something similar from Demon slayer at high speed, whatever anime characters do at high speed running." | **built** (Try options → Vee → Charged sprint): her fast steps back (the Iansan cadence, ~10 steps/s at 17 m/s) with two anime poses, the Naruto run (the default: low and forward, both arms and the blade streaming back) and Thunderclap (Zenitsu's dash: crouched, both hands at her left hip on the hilt, feet skimming), afterimages at speed; the bounding run kept to compare |

## 2026-10-08 (in chat): Earth too much, the Cyberpunk HUD per hero, colour, animation everywhere, settings at a glance

| # | The user | Status |
|---|---|---|
| FB-460 | "Earth does look pretty in the latest draft... but now it looks a bit too much doesn't it, is it even possible to have this many satellites surround earth??" | **answered, toned down** the count is plausible (about 11,000 working satellites today, Starlink alone ~8,000; far more by 7755); seeing them from that far isn't (their size is the exaggeration). Halved to ~2,400 and dimmed |
| FB-461 | "Yeah let's go with Cyberpunk 2077's HUD without necessarily taking all it's colors, I also want per character optimized UI, so Vee's UI should be more specialised for her, compared to Clyde's." | **built** js/hudimplant.js, Settings → HUD style: implant (the default, switched on once for everyone): skewed cut-corner panels, Rajdhani, words split red and cyan toward the edges; Vee's panel her blade (streak, tiers), Clyde's his gun (form, ladder, magazine, reload) |
| FB-466 | "Also we don't have to only white or red, some variation of colors wouldn't kill us." | **built** a palette per hero (Vee red with gold Weight, Clyde cyan with amber), each Counter's stretch of Weight in its colour, tiers in theirs, the ability in its own |
| FB-463 | "Plenty animation, every single instance UI should be animated, for example overhealing should represented in some way, and all weight should be visualized in some way shape or form as well." | **built** panels boot in, numbers roll and flash, cells glide and drop out on a hit, a heal scans, overheal as shimmering gold cells past the bar with its amount, Weight a cell per point (new ones flash in, spent fly off, gains fly from you, they pulse while you gather), the ability's cost as cells, a radar sweep, the lens shakes and tears on a hit |
| FB-464 | "Go for it! Also as much as I love the toml settings, they are a nightmare to navigate and understand at a glance" | **built** settings, controls, Tuning and Try options as a settings screen (like VS Code's editor, not its settings.json): sections on the left, plain names with what each does, switches, bars you click or drag, choices side by side, keys as keys; typing searches |

## 2026-10-07 (in chat): yellow shotgun numbers, Cyberpunk's HUD, Earth a jewel

| # | The user | Status |
|---|---|---|
| FB-448 | "You say you updated the shotgun damage numbers but I still see so many yellow numbers on each shotgun shot..." | **fixed** (with the Clyde session's reading): a blast split into several numbers whenever its pellets differed (a guard breaking partway turned some yellow, the meteor and howitzer counted as ENV); now anything on one enemy within 0.15 s is one number, a broken guard keeps it white with a gold ×2, his blasts aren't ENV |
| FB-449 | "I like Cyberpunk 2077 UI the most off of the options you just gave me." | **next** the HUD rebuilt toward Cyberpunk 2077's (researched first) |
| FB-450 | "I like the idea of Earth being wrpaped in thousands of tiny station lights like a jewl, not the idea of it being at the center of every route. And Mars being second and similar too, but we don't have to add that to our existing intro, it's already spectacular. Just the earth's look" | **built** ~5,000 stations in real orbital shells round Earth (53° constellations, polar, an equatorial band, a 55° middle layer, a few high), gold glints where the Sun catches them, only windows in Earth's shadow, drifting along their orbits; the equatorial ring and elevators kept, the polar pair gone; Mars not in the intro |
| FB-451 | "Clyde's camera work and turn around is much nicer now good job. His arm/hand having a highlight on parry is phenomenal" | **approved** (BOARD §5) |
| FB-452 | "I just wish the position of the arm matched the point of contact of parry, he stays facing the same direction and swings the arm the same way independant of the direction he's parrying a hit from" | **fixed**: the parry turned him to the blow and his facing rule turned him straight back to the camera the next frame; now a parry faces the blow for its half second, then he comes back round (a blow from his left: 0° off it at the parry, 0° off the crosshair 1.2 s on) |
| FB-453 | "Also don't make him crack his neck every heavy parry, jeez lmao." | **fixed**: a 30% chance, never within 25 s of the last |
| FB-454 | "Also the kick to parry the wave coming on ground needs to be more obvious and agressive, too subtle." | **built**: the sole driven through it knee-high, his body thrown back off it (stone thrown back the way the wave came, a crack, the camera kicked), then the heel stomped into the roof (cracks out, a ring along the roof, dust, the thump) |
| FB-455 | "Loving Clyde's animations, love that he flips his gun after reloading, also love it that he does it after finishing a wave off, I do wish the two animations varied though. Too similar." | **approved** (BOARD §5: the flip-cock and the kill's flourish); **built**: the kill's is now a revolver's twirl, the arm down at his side, the gun spun flat twice round his trigger finger, then racked (the flip-cock stays end over end in front of him) |
| FB-456 | "Also I think we make the parry too dark, or darkness is prolonged for too long, I still can't make heads or tails of how Clyde parries each hit." | **built** Try options → Both → Parry darkness: as it was / half as long (the new default) / half as long and not as deep (the world keeps ~30% of its light); measured: a light parry under half light 333 → 83 → 50 ms, a heavy one 683 → 267 → 217 ms; only the parry's dark (Counters, kills and the arcade keep theirs) |
| FB-457 | "What would lifting Clyde do?? I don't get it." | **answered**: his body kept a little lit in the parry's dark while the world goes black; folded into the darkness options instead |
| FB-458 | "Go in Vee's flourishes." | **go** (CS-207) |
| FB-459 | "Also Clyde's hands need animation his hands are just wide open at all times, either make his hands less detailed like Vee or make sure his fingers positioning and bends make sense" | **built** (the detail kept: his hand was designed in rounds against the references): the same hand at three bends blended per hand (dress.js HAND_SHAPES: flat, the approved relaxed, a fist), from what he does (Gun.hands): a knife-hand to chop, slap or take a beam, a fist behind a forearm, shoulder or elbow, round the pump to rack and load, closed as he runs, loosely curled at rest, the palm open for the barrel's taps |

## 2026-10-07 (in chat, late): the options cleanup

| # | The user | Status |
|---|---|---|
| FB-439 | "Go for it, clean up" | **built**: the six hidden design rows, the Ink silhouettes setting and the off paths of Reactive everything and Speed hits deleted with their code (variant.js, dress.js, bodies.js, speed.js, vee.js, enemies.js, breakables.js, rig.js, player.js, index.html, menu.js, input.js, the tools' --arc, a scenario); the drag slam (CS-146) measured already fixed and given a check; the bodies and the simulation unchanged (body-hash, fingerprint) |

## 2026-10-07 (in chat): the HUD unloved, Earth's purpose, the rest of the menus, scrolling, PC first, shells, the old backdrop

| # | The user | Status |
|---|---|---|
| FB-439 | "On Decisions, Iam not happy with either of the HUD layout really..." | **asked** what's missing, with references to react to (no third blind round) |
| FB-440 | "As for earth's rings, I don't know what am not a fan of ... what I want is to make it super obvious that Earth is humanity's prized possesion, their absolute kingdom center, and the most decorated, followed closely by Mars, as stated in the lore, I figured rings would make that work but maybe not???" | **pitched** decoration that says centre, not only rings: every route in the system converging on Earth in the wide shot, a glittering shell of stations, traffic to the Moon; Mars the same, smaller |
| FB-441 | "Redo the ones that aren't done yet" | **built** the Playground and the town's menu as palettes (search everything: "brute", "cd the-club"; the Playground's options as flags), Tuning a tune.toml, Try options a try.toml, the co-op panel a terminal session (shell.js, skin.js) |
| FB-442 | "also scrolling in the settings menu doesnt quite work consistently, the menu keeps teleporting around if I stop scrolling and continue scrolling." | **fixed** (mine): the wheel changed whatever slider it passed and the file redrew to the top, then jumped to that line; now the wheel only scrolls and the file keeps its place |
| FB-443 | "Ignore all iPhone testing for now, lets perfect PC first." | **noted** PC first |
| FB-444 | "Also the shotgun damage numbers need to be worked in to your new style too please" | **built** Clyde's damage already ran through the callouts (a blast's pellets add up into one per enemy); the gold +2/+3 he saw are shells back on a kill, now callouts tagged SHELLS |
| FB-445 | "Whenever I reload the page for half second I still see the old Ashina backdrop before it switches to pitch black, still remnants?" | **fixed** the old title was a see-through gradient over the game's old 3D title scene, drawn whenever the new title wasn't covering; the game no longer draws it while the new title exists, and the old section is solid black |
| FB-446 | "Iam starting to think maybe it gets too dark on parry as well for me to see anything, and unlike Vee's sword his arm doesnt have a glowing outline..." | **built** the outline (his parrying limb's edges drawn as light, both sides of each bone, held through a heavy one's strain); the thick backlight behind it out (it bloomed into a white cloud over him). **Asked**: the darkness itself is rule 3 and a kept choice: lift *him* a little in it (his own body, not the world), once dress.js is free |
| FB-447 | "Also the camera shift is extremely jarring, undo that and also the pubg/fortnite like rig is very much not in, he still jitters back and forth between where he should be naturally facing vs snapping back to the camera facing direction..." | **fixed**: the parry camera beat removed (render.js back as it was; the UI session asked to drop its settings row); the jitter: every blast that moves him counted as fighting (Heavy's loads and blasts, and each pellet set the aim timer), so each Shift turned him to his run and the fight turned him back; now only shots, aiming, loading with attack, a charge, a parry, the meathook or guarding count, a sprint holds the fight's 1.5 s, the turn ~150 ms. Measured: 3 s of Shift blasts 0 flips; shooting on the run and sprint-shooting 1 turn in, none back |

## 2026-10-07 (in chat, late evening): the board cleanup's eight decisions

| # | The user | Status |
|---|---|---|
| FB-429 | "Enemies will be like our player characters" | **decided**: CS-191 to READY (the cast as shadows in clothes on the heroes' build); QUESTIONS 138 answered |
| FB-430 | "We'll build the shell closer to game's competition" | **parked** CS-204 (the shell and the platform cluster) until the game is nearer completion |
| FB-431 | "The arcade needs to be much bigger experience, upto 6 co op people can join and everyone can use both Clyde and Vee and switch in realtime, absolute mental chaose fun, dynamic difficulty, crazy fun terrain and constantly moving scenarios to be able to destroy new and bigger environment." | **examined, to PITCH** (CS-227, READY): what it changes is named on the card (a link built for two, `Partner` singular, pillar 7's one difficulty, the enemy count); options first, then the tech in steps (heroes as instances, CS-051) |
| FB-432 | "I still wish we could do eyes yeah, but claude just isn't able to pull off expressive eyes..." | **parked** CS-190, with a challenge: what failed were faces on the 3D heads; the drawn 2D strip was never mocked up, and a mockup is an hour when asked |
| FB-433 | "I do wanna redo Vee's hook too, make it work more like the attack on titan games." | **decided**: CS-186 to READY, research first (the AoT games' ODM), versions beside the approved Pathfinder grapple; CS-137 (Levi's catch cut) merged into it |
| FB-434 | "DMC style grade sounds fun but none of our attacks combo into eachother..." | **rejected** CS-136 (BOARD §6): the streak stays |
| FB-435 | "Thunder clap is completed for now, maybe minor pose updates, sfx or particles, but as a concept it's complete" | **closed** CS-117 (the sound card); the Counter list (CS-011, with CS-118) parked until its own session |
| FB-436 | "Keep the storyboard going alongside the mechanics. We'll figure shit out as we go." | **decided**: CS-123 (the storyboard, written with the user) stays in progress; the story's building (CS-030, CS-035 and the rest) parked |

## 2026-10-07 (in chat, evening): the critique, the options, the evaluator, Q144, the arcade

| # | The user | Status |
|---|---|---|
| FB-422 | "I have been developing this game extensively for the last couple weeks and have been trying to make it for about a year now, what do you think of it? Iam just hear for your opinions and critiques. What am I doing great? What's stupid? What's so obvious I could have done but haven't been." | **answered** in chat, from the docs, the code and harness fights: great: the signature (one parry, lights out), the rules, the tooling, everything in code, co-op played; stupid: breadth over depth (77 ready, 30 to test, 22 waiting), rebuilding as a habit, the options tax, Q144 unanswered, a canon bigger than the game, co-op first but solo-shaped, one tester; obvious: the first five minutes, strangers playing, the enemies' bodies, the evaluator, the AI partner, a phone frame time, music, section two |
| FB-423 | "No deleting trial options is not me, I assumed when I approve a design the other options get deleted, apparently not." | **noted**, the agent's miss: when the user picked, rows were hidden (`hide: true`) and their code stayed (six: the old outfits, the suit's tubes, Clyde's old bodies, the two craft options). `node dev/check.mjs` now warns on every hidden option (tryHidden); the cleanup pass deletes them (lessons.md) |
| FB-424 | "I also wanna fix the animation evaluator asap, as Iam in the middle of animation improvement pass." | **built** (CS-207, js/rig.js: Motion curves) |
| FB-425 | "Yes reactive everything, speed hits are good, Clyde's kit is good and wip. Still working on the rest." | **picked**: Reactive everything and Speed hits on by default (BOARD §5; the losers to delete in the cleanup pass); Clyde's kit: the shotgun stays the direction, in progress (CS-222, the session on it told); the settings rows (Poses, damage numbers, HUD style, Earth's ring, cached sounds): waiting |
| FB-426 | "Please fix the evaluator and notify the other Claude instance thats busy animating Clyde." | **built** the evaluator; the CS-222 session told before and after (it paused its posing until this landed) |
| FB-427 | "I still don't understand why I should bother finishing a vertical slice until I am satisfied with the mechanics and systems. So No on Q144, I am not gonna build a night that I might have to scrape later because I make a drastic lore change or system change." | **answered** QUESTIONS 144: no; CS-201 to REJECTED (BOARD §6) |
| FB-428 | "Arcade mode needs a overhaul too." | **open** CS-227 (NEEDS THE USER): what's wrong with it as it plays, and what it should be, then a PITCH |

## 2026-10-07 (in chat, night): Clyde's style, Vee's turn

| # | The user | Status |
|---|---|---|
| FB-401 | "Clyde's animations are fantastic, the reload animations, how he plays around with the gun, it's AWESOME" | **approved** (BOARD §5 with the next pass): the reload a shell at a time, the left hand racking and thumbing shells in |
| FB-402 | "more of that, I want him to be even more stylistic with the gun and his body, crack his neck, flip around the gun, twist or whatever" | **examined, proposed** (CS-222 flourishes, FB-378 widened): what's loved is the procedural layer on the gun (Gun.pose), so more of it can be built without waiting on the evaluator; when they fire is the question asked |
| FB-403 | "I also want Vee to have the aniamtions redone and more fun now that we have the animation evaluator update" | **examined, question asked** (CS-207): her strikes are approved; proposed her own personality layer first (the blade's flourishes), the strikes re-cut only where the new curves show a flaw |
| FB-404 | "Ah fine, I got over excited, we don't need to redo her. And yeah I like your suggestions alot like neck crack after a heavy parry or a gun spun after a kill. Those are the kinda things I also want for Vee and general clean up for her, like improved sprinting posing etc" | **go** (CS-222 flourishes, earned moments, any input cancels); Vee's flourishes and clean-up (her sprint) next, CS-207 |
| FB-405 | "Clyde looks hilarious when he's flying upwards using the drum, cuz of the repeated shots he keeps shaking and squeezing in and out." | **fixed**: past the burn's first shot no squash a shot and the recoil a fifth: squash frame-to-frame 0.059 → 0.005, the lean's 4× steadier, the same climb (15.4 m in 1.2 s) |
| FB-417 | "Vee's animations are fun but her charged sprint still looks so weird, she's like so ducked down and taking 100s of small steps, it looks so weird." | **fixed** (d00b3c5): the rush bounds, 10 → 5.5 steps/s at 17 m/s (14.6 → 5.8 at 26), 3.1 m a step, the lean 50° → 26°; to judge by feel (docs/TO_TEST.md) |
| FB-418 | "Clyde's parry animations need to be at least 10 times more obious to convey what he's doing, still can't tell that he's parrying with his limbs..." | **built** the readability pass (82d4d8e: the parry owns his arms from its first frame, follow-throughs across the screen, the limb backlit with a stroke arc, the flare on their weapon) and a camera beat on his parries, eased out once per flurry (d00b3c5); still to judge by feel |
| FB-437 | "camera with Clyde is a bit awkward cuz he's always facing in the direction of the camera ... work more like Fortnite/PUBG" | **built** (d00b3c5, the CS-222 session): out of a fight he faces where he runs; in one he faces the crosshair (for 1.5 s after any shot, aim, blast or parry; he turns in ~80 ms); the setting row asked of the UI session |
| FB-438 | "Also I want varrying animations for each action the same repeating animations look a bit weird for example when Clyde keeps shooting from the back with the same exact movement and speed etc" | **built** for his blasts and shots (Heavy.blastV: four ways round behind and under him, never the same twice, the approved low-along-his-side the commonest; the kick, the twist, the free arm, the head varied; each shot's kick its own); the push and speed kept identical on purpose (it's what you steer by). Next: the same for his other repeated actions, then Vee's |

## 2026-10-07 (in chat): the docs, legacy or needed

| # | The user | Status |
|---|---|---|
| FB-380 | "How much of the documentation history is technically irrelevant for the agent to their best job? There's alot of documentation in this project and Iam not certain if all of it's necassary and not just legacy fun facts." | **answered**: ~2 MB of text, but a session loads ~8k tokens; the cost was stale docs that still sounded in charge (OVERVIEW) and writing every pass into 4-6 files |
| FB-381 | "Sounds good I like all the suggestions and recommendations" | **built** `docs/archive/` (the CHANGELOG, OVERVIEW, VISION, TOOLING, TESTED, the audit, Codex's briefs, June's docs; its README says why each); the CHANGELOG retired: the commit message carries Asked / Checked / Not checked (AGENTS §6), the digest shows the last three; TOOLING's reference pipeline moved into `docs/guide/testing.md`; TESTED's one approval missing from BOARD §5 (Tombaugh destruction) added |

## 2026-10-07 (in chat): the parry vision, the chain's speed

| # | The user | Status |
|---|---|---|
| FB-374 | "Parry with limbs is a good start but needs to be much much more good looking and obvious, for dancer for example he can parry the whole flurry away with essentially just his hand parrying everything away with a chop at super fast speed, with the brute he needs his whole arm, the on ground layer can be kicked away to parry, Kagero or any bigger hits require his knee or elbow. Beem can be split in half with his hand and bigger projectiles slapped away, smaller ones also slapped away at high speed with hands. DO you understand the vision???" | **built** 2026-10-07 (js/clyde.js `Limbs`): the dancer's flurry on one knife-hand round four ways with afterimages and a crack each; the brute on the whole arm and shoulder, then shoved off his feet; Kagerō's and bigger blows the knee or the elbow, the sole at his shins; a low cut kicked away; a beam split on his palm, a fireball slapped off to burst out there, bullets flicked; each limb its own sound (pChop ... pShove) |
| FB-375 | "The current animations for parries you just made are too primitive and have very obvious fx and sfx remnants from Vee." | **built** with FB-374: for him the parry keeps the ring, the lights out and the freeze; the blade's parts are gone (the shing and the scrape in the sound, the sparks along a blade in the strain, the cut through a fireball, the bolt down a blade, the beam's sword flick, the Wall's chiburi) |
| FB-376 | "You know what am realizing, I think the meathook might be pulling me in a bit too fast, I see that I can swing about a little with movement keys but it's so fast, it barely makes a difference." | **fixed** the reel 34 → 21 m/s, the keys 20 → 30 m/s²: from 22 m holding D, an arc ~6.5 m wide (was 4), there in 1.1 s; 2.4 s to get there at most |
| FB-377 | "Still not a fance of the visualisation and fx work of loading all shells into one shot, at any of the shotgun level really..." | **next pass** (the tiers and the brace proposed, unanswered) |
| FB-378 | "I like the personality ideas but none of them are visible in game yet." | **next pass**: build 1-4 (the neck roll and rack after a heavy parry, rising from the crater gun on shoulder, the finale spin, the gold reload's flip-cock) |
| FB-379 | "Also would our work benefit from me restarting this continuation in a different thread? I keep having to compact conversation every 5-9 messages." | **answered** yes; the handoff is BOARD CS-222's "Next" |
| FB-380 | "No Clyde's parries should feel like the same mechanic but with the style, personality and weight of his own" | **settled** the shared signature stays (rules 1, 3: lights out, the ring, the freeze); his own motion, impact and sound layered on it; Vee's sword leftovers out (BOARD CS-222 Next) |

## 2026-10-07 (in chat): leaps, his left hand, his parries, the chain

| # | The user | Status |
|---|---|---|
| FB-364 | "Incredible work so far, the crater looks much nicer" | **noted** (the crater kept) |
| FB-365 | "I don't like how his fast sprint animations look, he looks weird when he's running at such high speeds, I understand his strides should be bigger, but at that point make them leaps, and to sell the weight, leave some debris or mini craters where-ever his footlands." | **built** past 9 m/s the steps get fewer (to ~2.5 a second at 15 m/s), each a leap (the push leg trailing, the next reaching far ahead); each landing scorches and chips the roof, a puff, a ring, a dip of the camera, its own thud (`leapLand`) |
| FB-366 | "His arm on the back and underneath look awesome, love it." | **approved** (BOARD §5) |
| FB-367 | "his very detailed other arm doesnt look great though, it's so detailed with fingers and all it's kinda doing nothing most of the time, it should incorporated into the animations, reload animations, restocking the gun etc etc." | **built** his left hand racks the pump after each shot, thumbs each shell in as a shot is loaded, and the reload is a tube's: the gun canted, a shell at a time from his belt to the port (a click each), then racked |
| FB-368 | "Still missing also extensive animations for him parrying everything with his limbs like we discussed a while ago." | **built** by the blow's weight (GDD 3.7c): light blows and bullets his open hand; medium his forearm (kept); heavy his legs: a knee check, high the gun held over his head as a bar, low his sole; still the one parry (rule 1) |
| FB-369 | "Meat hook feels great, I like it, slight wish is that I could strafe him as well, in the air with movement keys, a bit more control and more chain like feeling?" | **approved** (§5); **built** a chain: it reels in, he swings under it and carries his momentum, the keys push him round them (from 22 m holding D: an arc ~4 m wide, there in 0.73 s), the chain sagging when he's inside its length |
| FB-370 | "Still not alot of worth in spending all my shells in one shot, it doesnt feel great." | **proposed** (reply): tiers that do what a single shell can't |
| FB-371 | "His posture is much better though I like it. Now we need some personality and style like Vee, how she shakes her sword after a heavy parry or pulls her sword out of the ground after a dive etc." | **approved** the posture (§5); **proposed** (reply): his flourishes |
| FB-372 | "I must mention again, I FUCKING love our ragdoll system, It has given the game 10x more life." | **approved** (§5, with FB-356) |
| FB-373 | "Also a sidenote for future, both their clothes, like pants are waay too reactive, ofc the idea is for them to be flowy and animated, but they are waaay too much." | **card** CS-226 (later) |

## 2026-10-07 (in chat): the icon, a shotgun and a sword

| # | The user | Status |
|---|---|---|
| FB-421 | "I give up, we can't do logos, I'll get an image gen model. Anyway where are we, with our UI and design accent." | **noted** the user makes the logo; the heart-knot icon stays until then (any PNG goes in at every size); **answered** where CS-202 stands |
| FB-420 | "The idea is of course these are the primary weapons of our main couple, and I need to make it look like they are in love." | **built** three: tied together (leaning, bound at the top, rings hanging), a heart knot (crossed, the red cord tied in a small heart at the cross, two rings on it: in the app), a heart-shaped spark; the rings are theirs (she proposes, he pulls out his own) |
| FB-419 | "I have an idea, for the icon, a shotgun and a sword, make it work." | **built** Vee's katana and Clyde's pump shotgun as flat vectors (`dev/ui/icon-weapons.mjs`), three arrangements (A crossed, B the parry: the blade down on the barrel, a spark at the contact, C side by side); B in the app and the favicon; the silhouette options removed |

## 2026-10-07 (in chat): the beam behind Earth, the icon again, Pluto restored, callouts lighter

| # | The user | Status |
|---|---|---|
| FB-413 | "I'd rather have the beam shoot into the other side of the planet that I can't see, I don't like it shooting into a receiver into the orbit." | **built** the beam ends on Earth's day side, behind the planet from the opening; the receiver gone |
| FB-414 | "Also god awful logo my guy... genuinely.... Really? You want two cropped images of them as our logo?? Seriously wtf." | **owned, options** the crops are gone; three flat silhouettes cut from the models (`dev/scenarios/icon-sil.js`, `dev/shots/icon_sil.png`): A back to back from the chest up, B back to back whole (in the app as a stand-in), C one figure split |
| FB-415 | "Pluto looks good again, I don't know why it keeps changing, but yay restored!" | **approved**; why it changed: the year moved the season, and my earlier checks started the flight from the wrong place |
| FB-416 | "Damage numbers look great, just a bit too opaque and prominent and their point of origins doesn't follow the point of origin if the body moves for example." | **fixed** callouts smaller, see-through (box 42%, the whole ~72%), a thinner leader and less glow; each follows the body it hit (HUD.update) |

## 2026-10-07 (in chat): the heart at the top, the rings and beam, two number systems, callouts, the icon

| # | The user | Status |
|---|---|---|
| FB-406 | "I must be crazy cuz look at the pluto that am seeing, the love town is facing the top." | **fixed** (my miss: I'd checked a flight started early, from near Earth). In 7755 the north tips toward the Sun, and from the wide shot's side the heart sat on the far upper limb; the last stretch now orbits over Pluto's north (the approach far out unchanged) and the heart arrives upright, facing you |
| FB-407 | "Also not a fan of the earth's rings still, not to mention the sun's beam seems misaligned." | **fixed** the beam lands on a lit receiver (it ended on bare ring between hubs); **asked** the rings: what bothers you, the look or the layout? |
| FB-408 | "None of the damage numbers look great, I can't lie I don't even notice a difference ... I tried turning damage numbers off and it also didn't make a damn difference ... Oh I figured it out, the shotgun numbers are different than damage numbers I think." | **answered** Clyde's gold +2/+3 are the shells a kill gives back (heavy.js), not damage |
| FB-409 | "Knowing that, I switched to Vee, I like the way Callouts look the most, just wish the text had some more fx." | **built** callouts the only damage numbers (strike, data, classic and the setting removed): a spark along the leader, a scanline as the box opens, the number decoding in split and glowing, a flurry pulsing the box with ×N, a Counter gold with brackets and a CTR chip, a folding exit; a merge no longer replays the entrance |
| FB-410 | "Make the icon half Vee half Clyde" | **built** the game's own render of each hero's bust on black, the left half Vee (her katana), the right Clyde (his circuits, the gauntlet), aligned at the face (`dev/scenarios/icon-heroes.js`); every icon size and the favicon |

## 2026-10-07 (in chat): Earth's spin, the icons, Pluto turned, damage numbers, the rings' layout

| # | The user | Status |
|---|---|---|
| FB-395 | "Now the earth is rotating too slow, it doesnt it even seem like it's rotating" | **fixed** the opening's clock at 15 min a second (a turn in ~1.5 min; 1 h was 15°/s, 2 min looked still) |
| FB-396 | "all the icons suck that you presented" | **removed** the five candidates; directions pitched in words, nothing drawn until one is chosen |
| FB-397 | "also why did pluto turn?? Is it updating according to Pluto's rotation in realtime." | **answered** the season: 7755 puts the Sun 46.7° north on Pluto, so the heart's north is in daylight (its lights off) and the axis sits at another angle to the Sun line; not real time (a slow drift, ~1.4° a minute). Camera further behind Pluto tried (140°, 152°): the heart drops behind the menu, so 126° kept |
| FB-398 | "Health bar looks good" | **approved** (the readouts' RESOLVE) |
| FB-399 | "the damage numbers on hitting enemies could be cooler" | **options** Settings → Damage numbers style: strike (default: slammed, split, flared, bracketed on a Counter, ×N on a flurry), callout (a leader to a tagged box), data, classic |
| FB-400 | "The rings look cooler but I think their positioning could be either cooler or more scientifically accurate." | **built** both: one equatorial ring (with elevators) and two polar ones, the only tilts Earth's bulge doesn't twist (nodal precession is zero at 0° and 90°), one nearly face-on as a halo, one near edge-on: a gyroscope |

## 2026-10-07 (in chat): the icon, one cursor, Earth's rings, 7755, the HUD's motion

| # | The user | Status |
|---|---|---|
| FB-389 | "I am not a fan of the icon, the game needs a stronger identity than that, focus less on the code and more on story for that." | **options** five story marks (`dev/ui/icons/`, sheet `dev/shots/icon_options.png`): the heart's lights at night, the parry's spark, Pluto halved, the gate, the eye's glint; the shipped icon unchanged until one is picked |
| FB-390 | "Also there are two blinking cursors on the main menu, one next to counterstance and one at the bottom, less is more, keep that in mind." | **fixed** the prompt at the bottom lost its cursor (the logo keeps it); the HUD's caption and banner cursors show only while typing; the rule kept (memory) |
| FB-391 | "Fine earth can keep the ring, except give it multiple, give it a couple more intersecting rings, I'll work it into lore." | **built** three rings at 1.30, 1.55 and 1.80 Earth radii, crossing on screen, never in space: the station, the equatorial one with its elevators, a third crossing the station at 34°; the ring setting removed; LORE noted |
| FB-392 | "Okay sounds good, we'll stick to the original 7755." | **built** the title in 7755, Tombaugh on the heart's western rim at 11°N (a 2.8-day night); the last shot still has the heart's lights on the night side; LORE, QUESTIONS 152 |
| FB-393 | "The new HUD is nice, it looks great, but needs alot more motion, fluidity and clarity. it's not very obvious what is what." | **built** plain caps labels (RESOLVE, PARRY STREAK, WEIGHT, WAVE), big rolling numbers that flash which way they moved, bars that glide, panels that slide in when they matter, Weight flying from you into the meter, READY as the key to press with the Counter's name, the state tag only when it means something, the perks only as a tier lands, the hints kept to the left third |
| FB-394 | "The earth's roation is ridiclously fast" | **fixed** the opening's clock starts at two minutes a second (it was an hour: 15° a second); a turn now takes ~12 minutes |

## 2026-10-07 (in chat): the rest of the UI, the ring, the intro skip, the year, the HUD

| # | The user | Status |
|---|---|---|
| FB-382 | "The UI still doesnt feel fully overhauled, I still see bits and pieces here and there like the favicon, loading screen etc" | **built** the icons (the title's prompt and block cursor, from `icons/icon.svg`, `dev/tools/icons.mjs`), an SVG favicon, the loading veil as the title's prompt over a running rule, the manifest (no "A game about answering"), the last 応 seals gone |
| FB-383 | "I like that the menus are search based, but they should also still be clickable, it's a little unintuitive." | **fixed** a hover re-rendered the list under the pointer, so a click's press and release landed on different rows; now every row, tab and value answers one click (‹ › step a value, a key's name starts its rebind, a switch flips), and close is clickable; a check guards it |
| FB-384 | "Love the earth, it looks so good, something about it's ring still doesnt feel quite right, it looks unrealistic, where are you getting the ideas from? the lore?" | **answered, options** the storyboard says only "Earth's shining structures and its direct connection to the Sun"; the ring and its tilt were mine (tilted so the camera could see it; nothing real orbits like that). Built the real one to compare: an orbital ring on the equator turning with Earth, hung with space elevators, the camera at the ecliptic so it opens ~23° (Settings → Earth's ring on the equator; mockup keys 7, 8) |
| FB-385 | "I'd also love a way to cut the intro short ... Don't let the user input decide when we should start transitioning to pluto, let the whole sequence play out at the perfect pace ... with an option to skip if any other key is pressed, and a option in the settings to always skip it for like dev purposes." | **built** keys no longer start the flight; once it runs, any key cuts to black and lands on the arrival (the sounds silenced, the clock run forward as the opening would have); "press any key to skip" shows while it runs; Settings → Skip the intro |
| FB-386 | "The year, how consequential is it to our plot?" | **answered** very, for the canon, not for play: Pluto's blast is what starts Project_0's war early (prologue 7765, its hero born ~7757); 7645 puts a century in between. Recommended keeping 7755 with the town low on the heart (a ~2.5-day night inside a 6.4-day rotation); QUESTIONS 152 |
| FB-387 | "Yeah revamp all the HUD, battle too, and retain if not upgrade the hud animations and visuals." | **built** `js/hudcode.js`: Settings → HUD style: readouts (default), status line, classic; every old animation kept or translated (cells falling out, a heal scan, a torn signal for the ink, READY in inverse video, a tier's brackets, the split) |
| FB-388 | "There's also alot of moves with some kinda kanji or katakana in them, revamp those to match the theme too." | **built** the abilities' marks (✚ ✦ ◈ ➶ ⇡ ✺, likely what read as kanji) as code: `+ <3 [ ] -> ^ x2`; no CJK left in the game's text or fonts (the Japanese serif only in classic); asked which move if any remain |

## 2026-10-07 (in chat): the meteor, the crater, the point blank, the blasts' arms

| # | The user | Status |
|---|---|---|
| FB-356 | "Small mention I love that when I shoot the caster in the air he genuinely flips and drops, ITS SO GOOD, our ragdoll system is working SO WELL!" | **approved** (BOARD §5: the reactive bodies, thrown whole; not the removed ragdoll) |
| FB-357 | "Why is his dive lacking all the work we put in to sell the epicness of Vee's dive? The sounds are missing, his pose is also so straight up for falling from such a height and such a speed." | **built** the meteor with the dive's start, drone, wind, swell and fire; pitched over head first, legs trailing, swinging under him before the roof |
| FB-358 | "Also the crater is sad. It's very shit." | **rebuilt** the dive's impact in full (a hole in the roof, freeze, ink, zoom blur, glowing cracks, shockwave, km/h) with his gunfire (a fire ring, spent shells, a smoke column); he lands in it, a knee down, the gun smoking |
| FB-359 | "I like the special kill on meat hook if it's timed correctly, it needs to be conveyed better though, and also have specialised animation on success. Feels nice too." | **built** a ring closing on them as he's reeled in (gold as he arrives), a cue sound and a white ring for the window; on success the gun kicked up, spun a full turn round his hand and racked (its own sound) |
| FB-360 | "Reload is painfully slow and that's intended so it's good, not getting enough shells per kill though." | **kept** the reload; **raised** shells per kill: a swordsman 2, a brute 3, the duelist 6, the herald 8 (elite +1) |
| FB-361 | "The blast streak still does feel like a fart because I can't visually see him bringing his arms around to shoot the shotgun behind or under him." | **built** the gun swings round while the blast is held (there before it fires); behind him his chest turns so it comes out along his right side, low; held after, kicked by the recoil, the free arm flung out |
| FB-362 | "His basics are nice, his idle is great too, I also like the current flowing through his cricuits, but he still stands too stiff and awkward." | **approved** the idle and the circuit (§5); **loosened** the torso and neck: settled into the gun, shoulders against the hips, the head off his line, a slow drift; running, the chest and head take each step a beat late, the shoulders work more |
| FB-363 | "Small thing I noticed as we are coming up on Pluto and also when we are zooming away from Earth, they booth become light squares for a bit, can we fix that?" | **fixed** a planet's lights (cities, ring, Pluto's settlements) fade as it shrinks below ~15 px; together in a pixel or two they bloomed into squares |
| FB-364 | "ALso I noticed your menu redesigns are essentially just re colors, feel free to change whatever, swap the whole UI/UX design" | **built** js/shell.js: pause a command palette (type to filter), settings a settings.toml edited in place, controls a keybindings.json, death a crash log, victory a clean exit, how it plays a man page; the dev panels keep the skin only |
| FB-363 | "Also stop checking vercel deployments everytime and comparing it to vercel, just focus on localhost until we actually finish something, feel free to commit and push but don't have to check vercel every single time." | **noted** (memory; no deploy checks per push) |

## 2026-10-07 (in chat): his basics and the shotgun pass, played

| # | The user | Status |
|---|---|---|
| FB-349 | "I think low ready is my personal favourite, he looks very cool, the leg work is great too, extremely happy with the animations there," | **approved** (BOARD §5); **settled** low ready his carry, always on (the Moves row, one hand and port arms removed) |
| FB-350 | "his torso and neck feel very stiff still and I still cant visually see the concept of his movement coming from him shooting his shotgun in varying direction." | **proposed** (reply): the torso and neck on springs and the blasts' poses that sell the push, as options (CS-207) |
| FB-351 | "Meat cleaver is starting to feel ever so better, but still not as fun as it's in doom eternal, doesnt mean we need to emulate doom eternal, we just need to find our own reasons to make it cool." | **proposed** (reply): our own reason for it (CS-222) |
| FB-352 | "His charged shotgun, so loading up many shells into one shot towards enemy, outside of damage numbers, doesn't quite convey how cool that is and how much more stronger that makes your shot." | **proposed** (reply): loading and release that read without numbers (CS-222) |
| FB-353 | "THE GUNS TRANSLATE SO WELL TO MOVEMENT IT"S INCREDIBLE. 10/10 LOVE IT!" | **approved** (BOARD §5) |
| FB-354 | "Also the meteor keeps killing me, leave me at 1 hp." | **fixed** its landing went through the fall's damage (it can kill past ~26 m); now it lands only as its crater and costs what a dive does, never the last point (60 m at 5 HP: 1 HP after; the `moves` check) |
| FB-355 | "did I forget to give feedback on anything??" | **answered** (reply): the untested items listed |

## 2026-10-07 (in chat): his basics, while the shotgun pass waits to be played

| # | The user | Status |
|---|---|---|
| FB-348 | "I dont have time to test the latest pass, but until I do continue on to animations of the basics, better walk run, jump etc etc all the basics that have a lower likelihood for drastic change. Do proper extended research before you begin so that you can deliver a spectacular product." | **researched** (RESEARCH "Clyde's basics") and **built** as an option: his own stand, walk, run, strafe, backpedal, stop, turn on the spot, jump, landing, wall run and slide, the gun carried three ways (Try options → Clyde → Moves, moves.js); his blasts' poses left for after the combat settles. TO TEST |

## 2026-10-07 (in chat): Clyde, go on the batch

| # | The user | Status |
|---|---|---|
| FB-343 | "There was a gun beyond Howitzer!? I didn't know that, I had 320 parry streak and didn't see it." | **answered** there isn't: four rungs, the howitzer (the explosive one) the last, from 50 parries; the ladder checked |
| FB-344 | "And yeah I like the meathook ideas, they don't still sound all that great but lets see." | **built** a shell on the bite; a shot as he arrives, point blank (twice the damage, guards broken) |
| FB-345 | "For meteor make him shoot above himself, to further increase his speed, and crater the ground he drops on" | **built** the meteor: C held in the air, the gun up, blasts over him drive him down; the crater by speed |
| FB-346 | "I also love the suggestion of overkill animations deaths, and I agree it happening on every single kill is noise, we need to somehow give it as a reward for cool points, I want it to be a cool thing, like an ending to a sick combo, like player should know that if they see the special kill death animation they have done something cool or good." | **built** the run: chained kills score (air, variety, the big moves, overkill); at 8 the kill that gets there is the finale (the duelist's death, the magazine filled), the run ended; Settings → Finale kills |
| FB-347 | "Other than that, go for it, implement it all!" | **built** the rungs moving him (double, drum jetpack, howitzer explosions), more distinct shotguns, the blasts streaked; his animation pass next (CS-207, options) |

## 2026-10-07 (in chat): Clyde, every move a blast, played

| # | The user | Status |
|---|---|---|
| FB-334 | "Good good good great work, Iam really liking how we are progressing, this is awesome, Clyde's really starting to take shape." | **noted** |
| FB-335 | "1) Why are my gun upgrades not reflected into my movement? A double barrel for example should mean that much stronger push in movement, similarly the drum should be even crazier, and the last one, the explosive one should be ridiclous" | **proposed** (reply): each rung its own way of moving, with FB-341 |
| FB-336 | "2) Meat hook works well but isn't nearly as fun for some reason, Iam just pulling into enemies and that's it, there's nothing special about it" | **proposed** (reply): a payoff on arrival, the hook feeding the shells, the slingshot |
| FB-337 | "3) We need a special dive for him, given that unlike Vee he can reach ridiclous heights much easier." | **proposed** (reply): the meteor, the drop paid by height |
| FB-338 | "4) THe gun swinigng and pointing in the direction of propulsion isn't very obivious, his animation work across the board is very poor, his walking anaimation sucks, his gun holding sucks, all his animations look exceeedinly awkward" | **proposed** (reply): the blasts read by FX now; his base set (CS-207) next |
| FB-339 | "5) Good calls u made, and R should let me reload unless I have overflow shells, but if I have even one less shell than base capacity, let me reload." | **approved** the calls; **fixed** R reloads whenever short of a full magazine |
| FB-340 | "6) I LOVE THE DRUM SO MUCH" | **approved** (BOARD §5) |
| FB-341 | "7) Shotguns don't feel unique enough, each upgrade should be more distinct" | **proposed** (reply), with FB-335 |
| FB-342 | "8) Vee's brutal kills are fun, I also love the heavy death FX on Kagero or duelist whatver his name is, more like that, typical finishers like Doom or Sekiro, we don't have the animation budget to pull it off, you are awesome at fx work, so let's do that." | **kept** Vee's brutal kills (FB-326 answered); **proposed** (reply): overkill deaths, FX in place of finishers |

## 2026-10-07 (in chat): Clyde's shells: kills, holds, Weight, the reload

| # | The user | Status |
|---|---|---|
| FB-325 | "1) Killing an enemy puts one shell back is great" | **built** a kill's shells go straight into the magazine |
| FB-326 | "our finishers never look great, I don't think we should bother with finishers, the kinda animation excellency we need to make finishers worth putting in, we don't have it...." | **built** Clyde's finisher removed (the slam, the hurl, the heal, its sounds; BOARD §6); Z on one lying down punts it; **asked** whether Vee's kills go too (untouched) |
| FB-327 | "But yeah, one shell on basic enemy and maybe two shells on bigger, three on bigger etc, that's a good flow, shells should also overflow, if you get kills beyond your max reload capacity." | **built** 1; a brute 2; the duelist 4; the One Cut 6; an elite one more; past the magazine's size (gold pips) |
| FB-328 | "If possible holding primary fire should let you load in multiple shells, and if shells run out, use weight/parries to further charge, same for jump, same for slide, same for dash. Except it costs lets say 4 or 5 weight per shell." | **built** attack, jump and Shift held load a shell every 0.14 s, one blast on letting go; past the magazine, 4 Weight a shell (Tune) |
| FB-329 | "2) Yeah standing shift should be a blast point blank forward too, and unlike Vee, no dodge there, and hence also spammable." | **built** a point-blank blast in front that kicks him back 2.3 m; no dodge window, no cooldown |
| FB-330 | "Make the reload a punishment, all spam will be punished by painfully long reload, hence forcing player to be careful with their amno budget." | **built** the reload only when empty, by itself, 3.6 s (Tune), the gold still finishes it; a kill's shells can be fired during it |

## 2026-10-07 (in chat): Clyde all shotgun, played

| # | The user | Status |
|---|---|---|
| FB-315 | "This is incredible, so much fun, especially him having seemingly infinite jumps, dashes and slide boosts thanks to his shotgun back shots ... BUT THIS IS GREAT!" | **approved** (BOARD §5: Clyde all shotgun, the blast movement); **noted** part of "seemingly infinite" is a fallback: empty or reloading, Shift and jump fall back to the plain dash and double jump, which FB-318 takes away (the empty gun, asked: GDD 3.7d) |
| FB-316 | "(need to do a better job eventually animating it to convey what the idea is though, cuz now it just looks like he's farting)" | **built** the cheap half: the gun arm swung the way each blast fires, the flash at its muzzle (behind him, down beside his leg, into a wall); the animation itself in CS-207 |
| FB-317 | "Also let's replace his grapple hook for a shotgun meat cleaver just like Doom eternal." | **built** as proposed: X fires a chain from the barrel at whoever's nearest the crosshair (an enemy, or the partner), he's reeled in, the small ones held, a jump lets go with the speed, a 2 s recharge, no shell; no grapple for him |
| FB-318 | "Also take away his other movement options, no double jump, no dashes for him, all movement is shotgun based." | **built** no double jump, no dash, no air dash; the jump off an enemy and the kick off a wall are blasts; his legs stay (the run, the ground jump, the slide, the wall-run, the climb); the empty gun answered (FB-325, FB-328) |

## 2026-10-07 (in chat): the ragdoll out; the props loved; the shells; the Sun Gun's Counter

| # | The user | Status |
|---|---|---|
| FB-311 | "The ragdoll is ragdolling a bit too much, it doesnt look as clean as it did before and getting back up animation for enemies is even worse...." | **built** the ragdoll removed (`js/ragdoll.js` deleted; BOARD §6): Reactive everything is the approved one piece again, with the hits' rock, every hero's heavy hits and the clutter; the get-up redone for every thrown body, on or off: a spring back to the feet (a hop, the body upright in it, landing crouched, up at 0.45 s) in place of a plank hinged up off the roof (CS-224, GDD 8.1) |
| FB-312 | "Props reacting is nice, it's funny, I like it alot." | **approved** (BOARD §5: the clutter, shoved, tumbling and settling) |
| FB-313 | "As for your two questions 1) Spend shells from the magzine" | **built** every blast costs a shell from the magazine; the last one starts the reload (GDD 3.7d) |
| FB-314 | "2) A while back I showed you Bahamut Arisen from FF7 Rebirth's exit animation, that." | **noted** the Sun Gun becomes his biggest Counter on Bahamut Arisen's exit, the Gigaflare (RESEARCH "Gigaflare, and guns that are arms": the charge, the beams raking the floor, the white-out, the gold wave); built with his Counters, next (CS-222) |

## 2026-10-07 (in chat): the UI's design language

| # | The user | Status |
|---|---|---|
| FB-302 | "Counterstance's UI and design language etc is still a far cry from the roughly drafted eventual actual lore and story, could you start working on that?" | **built** the direction board, three languages on the same screens (`dev/ui/language.html`, CS-202); nothing in the game yet |
| FB-303 | "The bodies and character designs are for now finalised, so no ned to worry" | **noted** the bodies phase no longer blocks other work |
| FB-304 | "Held like a draw sounds the coolest" | **built** the draw (CS-225): hold at speed, a ring closing on the one ahead, let go in the gold for a free JUST flash |
| FB-305 | "I am not fully understanding anymore how it'll work, just build it, I'll test and opefully understands what the heck to do with it." | **built**; the rule put in one line in TO_TEST and the Try options row: hold to draw, let go to flash, let go in the gold for free |
| FB-306 | "Good work, everything works quite nicely, it does a bit too much damage, or the enemies are too weak? Idk, also why does the back dash also trigger it??" | **fixed** the Flash's damage down (16 at a sprint, JUST ×1.25; the enemies untouched); never out of the backstep |
| FB-304 | "I am sure you can make an even prettier hud, so don't worry, plus we always have the approved implementation to look back on" | **noted** the HUD may be redrawn; the approved one is the reference (git) |
| FB-305 | "Ink impact frames stay, they are fun." | **kept** |
| FB-306 | "You are going too deep, I just asked to focus on the UI design language, everything else like Vee's weapon or Impact frame have nothing to do with it." | **taken** CS-202 stays the UI's language: type, colour, framing, the screens |
| FB-307 | "There are other instances of you working on other feature right now, so account for that." | **taken** the board is its own folder (`dev/ui/`); no game file touched |
| FB-308 | "a is complete dogshit, I like the linking neon sign of B, nothing else from B, C's title screen is the closest to what I described in my storyboard but nowhere near good enough." | **rejected** A, and B but for its blinking neon sign (kept, as the title's sign); **built** round 2's title from C: a live 3D scene of the storyboard's shot and the warp to Pluto (`dev/ui/title.html`) |
| FB-309 | "C's in game hud is the better out of the three, but not nearly good enough." | **built** two takes on C: 1 the instrument, 2 the tapes (`dev/ui/hud.html`) |
| FB-310 | "Why are you making a litteral heart on Pluto, use the actual Pluto's imagery as refrence, we want to be as realistic as possible." | **fixed** Pluto painted from the New Horizons images (Sputnik Planitia's ice, Cthulhu Macula, the pale north, the blue haze at the limb); the town a small cluster of lights on the heart's western edge, just past the terminator |
| FB-311 | "That title screen is awesome, I love it, conveys alot of lore like earth getting all the sun's love etc incredibly well right away. The press any key text and style is also incredible." | **approved** (BOARD §5); kept in round 3 |
| FB-312 | "I don't like the viewpoint of the solar system though. I want to incorperate the cool fact that our solar systme is also always moving too ... our whole star system is also on the move revolving around the galaxy" (two videos, the helix model) | **built** round 3: the camera rides with the Sun at 230 km/s, the planets' plane ~60 degrees to the heading, their paths as trails; true speed by default (nearly straight paths: the videos' corkscrews are time-compressed), a slowed version |
| FB-313 | "Pluto's model looks great, but the town glowing so obviously and unrealistically doesnt look great" | **fixed** no glow or haze; ~150 dim points, a speck from orbit |
| FB-314 | "the counterstance logo also looks very tacky and doesn't match the vibe" | **built** three logos in the press-any-key family and the code language: the prompt, the twin of Press any key, the release tag |
| FB-315 | "Not happy with the UI either." | **taken** both HUDs dropped (`dev/ui/hud.html` removed); the next HUD pitched in words first |
| FB-316 | "For the UI I want to use as much code language, and realism as possible, everything should be represented in a coding/software developent like theme with small hints and refrences for any actual developers, but be still legible enough for anyone to play the game" | **taken** the direction for CS-202; the title's readouts, logo and menu already speak it |
| FB-317 | "Iam not a fan of the orange, can it be litteraly anything else" | **built** the accent as one variable: mint (recommended), violet, white; blue stays the hack's |
| FB-318 | "Mint isn't great either, but its better than orange." | **built** white by default (a terminal's own; selection in inverse video); mint and violet kept as links |
| FB-319 | "The speed lines look god awful" | **removed**; the flight to Pluto is a clean move |
| FB-320 | "the solar system is much more in line with how I had it in my head but it's waay too much visual noise and not very clear as to what's going on, the camera needs to be much much further back" | **built** round 4: to scale, wide enough that Pluto is barely in frame; short trails and one heading arrow instead of long lines; labels |
| FB-321 | "do some research into our solar system and make it as sceitinfically accurate as possible and then match it with my story, there's a chance my story doesn't match what's sceintifcially possible, in which case we'll address it" | **built** the real geometry for 7755 (RESEARCH, 2026-10-07); the mismatches as QUESTIONS 152 |
| FB-322 | "remove the whole "A game about answering" all these things are remnants of the original prototype." | **removed** from the title, with "headphones on" (the game's own copies are for the build) |
| FB-323 | "The whole coding look is great though, I love the flags in the ui options, it's great." | **approved** the code language and the flags (BOARD §5) |
| FB-324 | "Maybe we should make the UI look like operating the terminal???" | **built** for the menu, as a mockup: a shell session; recommended against for the HUD in a fight (legibility); a status line instead, to pitch |
| FB-331 | "I love it, I love the solar system representation SO MUCH, INCREDIBLE WORK! I love the animation, and the massive zoom out, I love the realtimeness, ITS SO GOOD!" | **approved** (BOARD §5) |
| FB-332 | "When zooming into Pluto after pressing play, there's a sudden jump, the transition isnt nearly as flawless as it was with zooming out of earth" | **fixed** one continuous move (it was two, stitched at a standstill), the same stars, Sun and Pluto dot on both sides of the scene change, the roll eased in, orbits and trails faded |
| FB-333 | "The FPS is understandably a struggle, but I also don't want to sacrifice the visual fidelity, its SO GOOD!" | **fixed, nothing given up** measured: painting Pluto's map took ~55 ms of every frame; now a worker paints it in ~1 s with the craters bucketed; 64 → ~7-10 ms a frame at Retina |
| FB-334 | "It looks soo good I love it, I love it so much! 1) Earth is shaking alot for the first couple seconds, is it cuz it's in motion???" | **fixed** a bug, not the motion: the camera aimed at the previous frame's Earth, a frame's orbital motion behind (17 Earth widths a second at the opening's pace), jittering as frame times varied; Earth now moves first. Measured: its wobble on screen 1.25e-2 → 2.7e-3. Also rendered camera-relative |
| FB-335 | "FPS is incredibly stable all be it stars look too thick now... they don't look as starry, the dots are too thick" | **fixed** stars one fine device pixel (were 2.6), the brightest 2% larger and soft |
| FB-336 | "The last 1-2 seconds of panning into pluto and transitioning to UI reveal don't look that great, camera work needs improvement" | **built** an ease that settles long, an arc round Pluto through the approach (the terminator sweeps, the heart turns into the light), a slow drift after; the UI in steps (logo, the prompt typed, the output printed); Pluto's scene drawn once at the start (its first draw stalled the GPU at the hand-over) |
| FB-337 | "Also we need SFX for all of this." | **built** all synthesized: a bed widening with the view, Earth's beam hum, the swell when the system is whole, label ticks, keystrokes, the engage, a rush following the flight's speed, the arrival, the terminal; a boot prompt so sound can start (browsers need a key first); M mutes. Not heard |
| FB-338 | "Why are there two press any keys now...?" | **fixed** one prompt: the title waits on black with the logo and PRESS ANY KEY (a browser starts sound only on a key); that key starts the sound and the opening, which runs on to Pluto by itself after 9 s on the whole system (any key skips ahead) |
| FB-339 | "the transition from earth to the whole system, especially the move from earth to sun isn't as cool as it was in the previous pass" | **asked** the two passes compared frame by frame are the same there; what changed in that stretch: the thinner stars, the fade in from the boot screen, the sound. Which one? |
| FB-340 | "Transition from the entire system to pluto also has a very violent camera shift now for some reason, the arrival at pluto is great though love it." | **fixed** measured: a 567°/s snap at the hand-over (it came before the view had turned to Pluto); now both cameras share one view direction, the arc only close in, a slow start back: peak 51°/s (the pass before: 39°/s). The arrival kept (BOARD §5) |
| FB-341 | "The sfx is not great, it doesnt convey the gravity and scale and heft of an interstellar spectacle" | **rebuilt** as a score in two characters (S switches): organ (pipe-organ chords, Interstellar's spirit) and abyss (brass-like drones, a growl); a 9 s dark hall, a braam when the system is whole, a Shepard tone for the flight, a deep impact on arrival, a beat of near-silence before each hit. Levels measured, not heard |
| FB-342 | "The sound effects are much much better, I love the oen that player during the solar system's full shot" | **approved** (BOARD §5) |
| FB-343 | "still not a fan of the way we end up at pluto, it doesnt feel connected to the rest of the solar system like earth does." | **rebuilt** the ending as the opening mirrored: the camera pushes in from the wide shot's side (no swing; peak turn 31°/s), orbits, trails and labels fade with the distance, time slows back to real time, the readouts count down to Pluto; the end frame holds Pluto backlit by the Sun in the same frame, its haze bright on the Sun's side (`?phase=`, 126° by default: a crescent, the heart on it) |
| FB-344 | "Love the braaam, more braam like things." | **built** one braam, reused: soft on the first key, bending down on the jump, deep on the arrival, besides the whole system's |
| FB-345 | "Arrival hit is a bit too high pitched, it works but it's a little annoying how long it goes and how high it is" | **fixed** the high shimmer (1.2-2.6 kHz, 5 s) gone; the arrival is a low braam; Pluto's chord moved down two octaves (C3-E4) |
| FB-346 | "The SFX is DAMN NEAR perfect, I actually got chills looking at it. SO GOOD. I LOVE IT, ITS PERFECT! And for future I don't know what this taste or direction of sound is called, but this, this is what I want, always!" | **approved, settled** named (cinematic hybrid trailer scoring) and written as the direction: GDD §17; BOARD §5 |
| FB-347 | "Yeah absolutely, we'll get around to seeing what the existing audio when reworked with this style would sound like." | **later** the game's sounds in the score's direction, a pass of its own |
| FB-348 | "Where can I see the logos?" | **answered** keys 1-3 in the mockup, and the board's links; logo 1 ships |
| FB-349 | "The earth to sun and half way to pluto is perfection, no notes, the final transition is still not as perfect, I do love the final shot of pluto in comparision to the sun though, it's incredible." | **approved** the opening to halfway and the final shot (BOARD §5); **open** the last stretch |
| FB-350 | "The in fight hud needs to be changed to, but lets get this hud live first, I still see the title screen etc on the existing game." | **built** the title live in the game (`js/title.js`); the HUD next |
| FB-351 | "We need better loading handeling, when I drop for a good minute or so counterstance logo is redering on top of a black screen, compared to what I'd imagine would be an endless shot of earth until u hit start and then we begin our incredible intro." | **built** waiting on the key is the opening's first frame, live: Earth turning, its beam, the logo; the key starts the pull-back from there |
| FB-352 | "And i think the final transition is good, Iam happy let's conclude it here." | **approved** (BOARD §5) |
| FB-353 | "1) Yeah swith to winter, I can't have a daylight game" | **built, year asked** the heart's winter is ~7640-7660 (or ~7890, after Project_0's war began); the title runs in 7645 with Tombaugh on the heart's northern rim (38°N: polar night for years); which year Counterstance takes (it was ~7755, "a decade before" Project_0's prologue) is QUESTIONS 152 |
| FB-354 | "2) Yes domes, the story's end is also pluto's end so it dome breaching should work right" | **canon** Tombaugh lives under domes; a breach is a weapon (LORE) |
| FB-355 | "3) They have fake gravity inside the dome for human's qol" | **canon** artificial gravity inside the domes (LORE); Charon's question unanswered (it never rises over the heart) |
| FB-356 | "5) Sure why not" | **canon** light from Earth takes ~5-6 hours (5.4 h in 7645, 5.9 h in 7755); usable in the story |
| FB-357 | "For the finale, yeah it aint great that we can't see the iconic heart, if possible maybe have it night lit? Like building lights and what not? How earth looks like at night due to all light pollution? Something similar? To make the heart visible??" | **built** the colony's lights along the rim of the ice plain (organic, broken, like coastlines on Earth at night), roads, outposts, Tombaugh the brightest; only on the night side; Pluto turned so the heart faces the camera from the night. Works in the heart's winter (in its summer the heart faces the Sun) |
| FB-358 | "I love the sun in shot its cool" | **approved** |
| FB-359 | "And yeah continue on to revamp the whole UI and everything else" | **next** the rest of the UI in the code language, the HUD |
| FB-360 | "The light ring around earth is too thin, the camera work from earth to sun for some reason got worse" | **fixed** the sweep: the wide shot's azimuth back to 108° (letting it follow Pluto in 7645 had cut the Earth-to-Sun sweep from ~126° to 12°), its elevation picked to keep Pluto clear of the readouts; the ring: wider bands and opened ~28° toward the camera (it was seen edge-on) |
| FB-361 | "the night lights on pluto look INCREDIBLE" | **approved** (BOARD §5) |
| FB-362 | "just make the earth look a bit more prettier and the ring a bit more realistic, and I think its perfect, it can't get better than this" | **built** Earth from the real continents (a day map with climate, ice and clouds, a night map of cities along the coasts), turning on its real axis; the ring an orbital station (rails, modules, hubs, sunlit metal, Earth's shadow, windows), the beam landing on its hub |

## 2026-10-07 (in chat): Vee's hair at speed

| # | The user | Status |
|---|---|---|
| FB-299 | "Are Vee's hair stretchy? At high speeds they get so ridiculously long." | **fixed** measured up to 7× at 30 m/s; the hair ropes capped at their length (CS-208) |
| FB-300 | "a little stretch is fine, but ideally none. 110% is acceptable." | **built** none (`cap(1)`); 1.1 if it looks stiff |
| FB-301 | "Oh it's not just her hair, her scarf too" | **fixed** her ribbon's ends (4× at 30 m/s) and every other outfit rope, Clyde's wraps and straps included, capped (CS-208) |
| FB-302 | "That is extremely cool, but it feels too strong to be just given away for free now... I especially love the just time concept of her streaking back to others, and I also wish it killed momentum at the end of her landing." | **built** she stops dead on landing; **loved** the chain's timing (kept as it is); the cost asked (FB-303) |
| FB-303 | "Yeah lets make the weight cost for each flash, no cooldowns, fuck that. How would u gate the first press behind timing?" | **built** 2 Weight a flash, chain links too, no cooldown; the timing gate answered in chat (not built) |

## 2026-10-07 (in chat): Vee's speed hits

| # | The user | Status |
|---|---|---|
| FB-296 | "one of the biggest gap for me in her combat right now is her speed, if she comes with high speed into enemies, it's just a sorry little spin attack, her momentum doesn't give her power, which is sad, what can we do, what can we add to her combat kit to make speed a viable play path, the faster you come into enemies the more it delivers" | **built** as a prototype (CS-224, Try options → Vee → Speed hits): why it was sad (the ground spin cut zeroes her speed; flat damage), the slash-through and the beyblade |
| FB-297 | "Thunderclap is too fast, I don't think it's a problem. Damage scaling with no cieling is also fine, I don't think players will achieve ridiclous speeds easily. We'll worry about Co OP later, hit-stop is a thing, and we are gonna have to tone it down to retain speed for sure." | **built** no ceiling on the damage; hit-stop scaled down with speed; co-op not designed yet |
| FB-298 | "I like the idea of a heavy slash through on ground and Levi ackerman spinnning beyblade the one that never got built if you are  coming from the air (double jump or grapple etc). Lets get prototyping" | **built** (CS-224): the slash-through on the ground (tiers at 18 and 28 m/s), the beyblade from the air held (FB-064's, never built) |
| FB-299 | "I don't get it, I sprinted full speed into enemies, and it looks about the same, I grappeled into them, also looks about the same... wht changed???" | **fixed** the tiers were out of reach (18 and 28 m/s against a 10.5 sprint); the grapple yanks a light enemy, so the catch cut came first. Then rebuilt (FB-301) |
| FB-300 | "It's not great... I don't like it, the slash isn't nearly as cool as you'd want, and it's blocked half the time... no amount of speed seems to make an impact really... grapple's horizantal spin cut is also mid as hell. I don't know how what to do" | **answered** the impact lives in the victim; Levi's spin is a corkscrew, not a top; the second press met the guard (not reproduced on the first). **built** the Flash (CS-225) |
| FB-301 | "Okay go for it, rebuild it. Air spin is already so good, the auto wheel into whatever enemy, feels INCREDIBLE, DON"T TOCUH IT. You can wait for other threads absolutely, or even comunicate with them, we are in no hurries." | **built** the beyblade removed, the air as it was; the Flash (CS-225) on bodies.js, coordinated with Clyde's session. **approved** the wheel (BOARD §5) |

## 2026-10-07 (in chat): the shotgun ladder; reactive everything

| # | The user | Status |
|---|---|---|
| FB-306 | "You know what yeah I like that, screw the weapon ladder, its a shotgun ladder. Make him all shotgun focused, the original idea I had, he boosts himself with shotgun, he jumps high by shooting underneath himself. Heck we can even give him the Doom eternal meat cleaver hook." | **agreed** (GDD 3.7d, the direction); **built** the same day: the ladder all shotguns (the pump, the double barrel, the drum, the howitzer), the blasts (Shift, the jump in the air, Shift in a slide), the meathook (TO TEST) |
| FB-307 | "Bun the sun gun, its great and all, but it doesnt work with the ladder, if anything I have a really cool idea to use it as one of the bigger counters, remember we still need to make all his counters." | **agreed** out of the ladder (built: the shotgun kit has none), kept as a Counter; **asked** the user's idea for it (FB-314: Bahamut Arisen's exit); his Counters still to make (CS-222) |
| FB-308 | "And yes Reactive enemies, reactive environment, EVERYWHERE!" | **built** Try options → Both → Reactive everything (GDD 8.1): a ragdoll, every hit rocking the body where it lands, every hero's heavy hits throwing, the clutter shoved; CS-224, TO TEST |

## 2026-10-07 (in chat): the heavy played; the bodies loved

| # | The user | Status |
|---|---|---|
| FB-299 | "Oh my god, I love the enemies tumbling SO much! Why did we not have this before! ENEMIES SHOULD HAVE BEEN THIS REACTIVE TO EVERYTHING, THIS IS SO GOOD! I LOVE IT!" | **approved** (BOARD §5: the reactive enemies, js/bodies.js); why not before: every reaction was a 0.3 s flinch clip and a little push. **Proposed:** reactive to everything, both heroes (CS-224) |
| FB-300 | "I also really love playing with the shotgun, it' s the most fun weapon. I ADDORE that the shotgun at point blank sends enemies flying too! IT'S SO GOOD! We need to make it a whole system." | **approved** (the point-blank throw); **proposed:** the throw by force as a whole system, every hit of both heroes (CS-224), and Clyde built round the shotgun (CS-222) |
| FB-301 | "I love that they stick to the wall too, IT'S SO GOOD!" | **approved** (the splat) |
| FB-302 | "Clyde still feels about as fun as he was 24hrs ago, no improvement yet, I absolutely love this new reactive enemy system though. IT'S SO GOOD!" | **noted** the heavy kit's thrust, boot, finisher and props didn't move him; the fun was the shotgun and the bodies (GDD 3.7d, played) |
| FB-303 | "I love it, and I want more of it. Ideally if possible for it to be procedural, idk if you did ragdolls, or a scripted animation, but we need this, we need enemies to be more reactive. This is incredible." | **answered** procedural: one thrown body (its speed, gravity, spin, the roof's friction, walls) wearing a few limp poses; not a ragdoll yet. **Proposed:** a true procedural ragdoll (joint by joint, as the hair is), hits by where they land, every hit (CS-224) |
| FB-304 | "I also love playing shotgun with him, it's the most fun weapon he has. I don't know what that means, but just lettting you know." | **answered** (the reply): one click, the biggest result (a body thrown into the others or onto a wall), at point blank in the thick of it, forgiving to aim; the fists' "shotgun fire on contact" without the fists. **Proposed:** Clyde built round it (CS-222) |
| FB-305 | "Clyde's kit as a whole is still nowhere near fun." | **noted** CS-222 open; the proposal above |

## 2026-10-07 (in chat): Clyde, the heavy

| # | The user | Status |
|---|---|---|
| FB-288 | "1) Yeah ranged first was the original idea so let's stick to it" | **agreed** the gun stays his first tool (GDD 3.7d); the fists prototype lost, to be removed with the next build (AGENTS §4) |
| FB-289 | "2) Yeah lets rebuild him with the new set of ideas you just suggested see how that feels" | **built** after the design was discussed (FB-295, FB-298): GDD 3.7d's thrusters, the slide's boost, the boot, the finisher, lifting and throwing, a heavier shot, bodies that fly, skid and splat (CS-224) |
| FB-290 | "3) What I love about Sifu is how incredibly smoothly the combat flows, how awesome the envoirnment reacts to the character and enemies, like I can just pick a bottle up and chuck it at an enemy or kick a table into their knees to stagger them, its soo cool, and the finishers are ven cooler." | **built** for Clyde (GDD 3.7d): hold Z by a prop to lift it, a click or Z throws it; tap Z kicks it along the roof into their knees; finishers by place (a wall behind them: the slam; else the hurl). The flow from the loop (every action cancels, the burn rewards chaining), not from combos. **Question:** this lifts GDD 3.6's settled "no throwable objects" for him (QUESTIONS 151) |
| FB-291 | "Don't know if we can exactly work that into our game, but it's the only game that has succesfully translated badass slick action from the likes of Donny Yen and Bruce Lee and John Wick succesfully into a game." | **noted** what carries is what physics sells (the room, the bodies, the finishers); its choreography doesn't (round 6, RESEARCH) |
| FB-292 | "My big fantasy is having a game that has a marraige between Modern Warfare 2019's gun play and feel, with Sifu's hand to hand combat mixed in and Apex's + Sojourns movement while having Hulks build." | **built** as one design (GDD 3.7d, each game for what it's best at): MW's shot (light, a throw by calibre, heads, hit markers), Apex's slide with Sojourn's and Vanquish's boost and launch, Sifu's room, Hulk's lifting; his body stays as approved |
| FB-293 | "I also deeply love Doom eternal, I love that game SO much. Low key if CLyde just could be esssentially DOom eternal, I'd be happy too." | **built** Doom's loop as his spine (GDD 3.7d): the burn refilled by impact, finishers that heal. **Question:** healing from finishers changes GDD 5's "no healing" for him (QUESTIONS 151) |
| FB-294 | "I totally understand if am asking for the impossible here. and most of my choices and ideas directly conflict with what makes the other as good as it is. But you know, Iam just conveying everything that made my eyes pop. And then use your endless intelligence to help figure out the best possible gameplay we can make for our guy here." | **answered** GDD 3.7d: where the five games fight, and the call for each |
| FB-296 | "Doom's loop in third person sounds awesome, as long as our animations deliver" | **agreed** the mechanics first with placeholder poses (the user's order), the animation pass right after it's played (CS-207); the moves chosen to read through physics, light and sound |
| FB-297 | "Isn't F already taken? I like the idea of a dedicated melee button though for sure" | **built** melee on its own action, **Z** (rebindable; V swaps heroes, G gives Weight in the Playground; F uses the ready ability and is story mode's interact); the pad's D-pad up for now |
| FB-298 | "And yeah lets get building, Iam very curious to see what this feels like" | **built** GDD 3.7d's first playable: Try options → Clyde → Kit → the heavy (new) (CS-222, TO TEST) |
| FB-295 | "Wow wow why you already coding?? We were still discussing" | **owned** I read "lets rebuild him... see how that feels" as a go (AGENTS §2: a pick isn't a go-ahead); stopped with no code changed, only these notes, now marked as a proposal |

## 2026-10-07 (in chat): the designs done; Clyde from scratch

| # | The user | Status |
|---|---|---|
| FB-261 | "I like the display on Clyde's arm alot, the console, just wish it was a little bigger and more obvious to see, other than that." | **built** the deck is his (the bracer and holo went): 11 cm long and 5 across its top (it was 8 and 3.7), the glass lit between the marks so far off it reads as a panel of light, the marks bolder, turned a little back toward the play camera |
| FB-262 | "That would be it for our design pass I think." | **approved** Clyde's final design (BOARD §5); both designs done: CS-208 and CS-220 closed; the old switches the pass left (the old outfits, the tube suits, Clyde's old bodies) to be removed |
| FB-263 | "Now I want to begin on animations... Clyde needs to be redone on pretty much all levels, but should we figure out a gameplay loop for him first? I wanna rethink him from scratch, get all his mechanics figured out from scratch." | **discussing** CS-222: yes, the loop first (animated before it, his moves would be cut or retimed); then a greybox played, then his animations; meanwhile CS-207 starts on the movement and Vee. Directions and questions put to the user |
| FB-264 | "Good job on the console, it's good size, nicely done, love the animation on it." | **approved** the deck's size and its live screen (BOARD §5, Clyde's design) |
| FB-265 | "And yeah, lets brainstorm the mechanics in chat first then build, then animate." | **agreed** the order for CS-222: brainstorm in chat, build, then animate |
| FB-266 | "I want him to have a big focus on sliding, I think that could be his thing. You must have noticed I don't have nearly as many bright ideas for him compared to how many I had for Vee with a sword. I want to change that, I want to make the most enjoyable gun man ever." | **brainstorming** CS-222 (GDD 3.7c): the slide his home; ideas pitched in chat |
| FB-267 | "I have had several ideas for him, one where his movement is gun powered, uses shotgun to launch himself forward and upward, can also use that in air to propell himself forward, but that directly contradicts with the idea of him upgrading guns..." | **proposed** GDD 3.7c: two hands, two jobs (the Kicker, constant: his movement and point-blank, loaded by parries; the Gun, climbing with the streak) |
| FB-268 | "No fucking hate tech man, genuinely, fuck that." | **rejected** (BOARD §6): hacking and tech as his gameplay. The lore keeps that he builds his own guns |
| FB-269 | "He needs to be fast, he needs to be heavy, and he needs to be extremely fun to move around with, and if possible some hand to hand melee combat too." | **pillars** GDD 3.7c: fast and heavy as momentum (never input lag); hand-to-hand from the slide (the slide-kick, the blast punch, gun-kata) |
| FB-270 | "Gold reload is great, Sun gun is great too, but Sun gun's concept is great, I love the idea and the sfx you built for it, but we can make it much crazier." | **kept** the gold reload, the Sun Gun's idea and its sound; crazier proposed (sweep, ride, stack parries, drain the lights) |
| FB-271 | "I want slick sliding shooting, I want the player to feel so cool shooting, and i want some of the guns to feel like, that shouldnt be possible, why's that gun doing so much collateral." | **pillars** GDD 3.7c: speed is power, full aim while sliding, no-look shots, overpenetration, the ladder as impossible guns |
| FB-272 | "Don't implement yet, we are still brainstorming." | **noted** nothing built until the brainstorm settles |
| FB-273 | "Hmmmmm not a fan... not a fan... maybe making the slide a main focus isn't that great of an idea..." | **heard** GDD 3.7c: the first pitch set aside; why (a list of other games' mechanics, not a fantasy; "slick sliding" pulls against "heavy") |
| FB-274 | "And alot of his cool is very reliant on having cool animations..." | **agreed, the real risk** GDD 3.7c: his guns as the actors, his body the stage (a few strong, heavy poses; the cool from what each shot does to the world: light, sound, impact, destruction, our proven strengths) |
| FB-275 | "But we also can't make him exclusively first person to save our ass..." | **discussed** first person when aiming, third for his big moves and the partner, offered as a design choice for the shooting, not a cover; the user's call |
| FB-276 | "I love a mix of A and B, wrecking ball of a guy, whos' punches and kicks can shoot things, a punch lands and on contact shotgun fire, coming straight out of his knuckles, as the punch is point zero in somone's face, his feet can shoot too, hence the mobility, he can use all his limbs in one direction to increase the punch to dash/slide/jump faster, charge them for a bigger shot, excel his kick speed with thrusters in his arms and legs.... How realistic is that to pull off? Would explain his monstrous strength too, he doesnt need a weapon, he is the weapon and the thrusters and launchers enable such a ridiculously heavy and strong body to move unnaturally fast speed, and we need to convey that using sound, fx and weighty animations. What do you think???" | **the direction** GDD 3.7c round 3: "he is the weapon"; answered: realistic (what we have, what's new, the hard part), how to make it better, the worries (range, aim, what limits it, the rejected harsh jet), questions |
| FB-277 | "And because of that concept he wouldn't even need a weapon to parry with, he's monstrously strong and tough to parry everything away with his limbs, we could do some really cool stuff like parrying away light hits with hands, stronger with his arms and even stronger with legs and knees, could be extremely sick" | **agreed** GDD 3.7c: rule 1 as written (one parry, its texture from the blow's weight; the approved varied parry animations): light blows slapped away with the open hand, mid ones on the forearm, the heaviest checked with the shin or the knee (Muay Thai's check) |
| FB-278 | "Range won't be a problem, not everything is point blank, but the fact that it can be is what makes it so cool." | **agreed** GDD 3.7c: blasts at range; point-blank the special |
| FB-279 | "Yeah targetting is a tough one, I want the traditional smooth, flawless FPS feel... but also need a Sifu style brawler to work in there... And Iam not sure what that looks like...." | **approaches** GDD 3.7c round 4: the crosshair is the fist (Halo, Destiny, Doomfist); look with the mouse, punch with the keys (Sifu, Arkham); distance decides (Warframe); to be settled by feel, all three switchable in the first test |
| FB-280 | "Thrusters will sound like a deeb burn, fuck the hiss, they need to big powerful to drive such a beast of a human being around at super sonic speeds" | **agreed** the burn: an ignition whump, a low roar with a crackle that survives phone speakers (CS-112), a cough at cutoff; a sonic boom at top speed proposed |
| FB-281 | "Yeah every limb doesnt need to necesaarily shoot, it's just an idea.... We should continue brainstorming, more ideas more approaches." | **brainstorming** GDD 3.7c round 4: more ideas, and three engines for him (shells, heat, momentum) |
| FB-282 | "I think C is the way, the aiming strategy adjusts according to scenario" | **built** as the default in the aiming prototype (CS-222), beside A and B to compare (Z in play) |
| FB-283 | "I love the idea of momentum being damage, also something I really wanna work on with Vee, her high speed attacks are sad..." | **built** for Clyde in the prototype (a punch's damage doubles at 12 m/s); **open** CS-224 for Vee's high-speed attacks |
| FB-284 | "Body as projectiles is great too, love the idea..." | **built** in the prototype: a punched body knocks down whoever it meets, one more along; through walls above 11 m/s (Breakables.bodyCheck, as before) |
| FB-285 | "I love majority ideas here, but we need to figure that aiming part first." | **noted** the aiming first; the rest of GDD 3.7c waits |
| FB-286 | "Let's build a prototype to test aiming strategies to see how it works and which one actually is fun to play" | **built** Try options → Clyde → Kit → fists (prototype); Fists: aiming A, B, C (Z switches in play) |
| FB-287 | "Yeah this doesnt feel great at all, I always had this problem to be honest... hand to hand combat never feels great in action RPGs, never felt great in Naraka or Warframe. We gotta fully commit to Sifu, which is kinda impossible because we don't have the kinda animation expertise to pull off something so perfect..." | **discussed** GDD 3.7c round 6: agreed it doesn't (a fist has no reach and no trail; its feel lives in body animation and the victim's reaction, our weakest; a shooter's camera mixed with melee is Warframe's and Naraka's trouble); challenged "fully commit to Sifu" (mocap and a master's choreography, 160+ moves; the game has its melee hero); proposed Clyde ranged first with the fantasy kept, melee only where physics sells it, and enemies that sell every hit (both heroes, CS-224). The prototype stays behind its row meanwhile |

## 2026-10-06, night (in chat): the clothes

| # | The user | Status |
|---|---|---|
| FB-253 | "His arm console doesn't look great, neither" | **options** CS-220: why (a flat card stood off the arm, a grey screen); Try options → Clyde → Console: deck (the default: a wrist computer curved to the forearm, a live screen, the ring filling with the Weight, his log scrolling), bracer (a slim plate, one slit of light), holo (an emitter on the wrist, a panel of light over the forearm) |
| FB-254 | "his straps on pants are great but maybe one too many, don't bother with pockets" | **built** CS-220: the pockets gone; the long strap from his right hip gone (two a leg, each out from under a small tab now there's no pocket to hang from); the Trousers row settled (cargo is his; plain and none went) |
| FB-255 | "also his leg wraps knot shot be at the bottom end of his straps, like next to his ankles" | **built** CS-220: a knot over each outer ankle bone, 12 cm up, two wide ends, short (10 and 7.5 cm) so they hang clear of the floor (at the very bottom they splayed on it behind the heel); the Wrap ends row settled |
| FB-256 | "and I need something similar on his arms as well, as arm wraps." | **built** CS-220: a knot on the outside of each wrist, two ends (15 and 11 cm), in place of the thin single ends |
| FB-257 | "And also if possible like current lines in in neck going into his chest or something, and not like shaky rounded lines, like tech patterns, you know what I mean?" | **built** CS-220: why they wavered (each drawn round the body by its angle, so over the chest's curve it bent); his now drawn flat on his bind pose: a circuit's traces down the neck, 45° over the collarbones into the chest, ending in pads; up the spine from the core; the light runs from the core round to the chest. Two options (circuit, seams) until FB-260. Vee's lines untouched (final) |
| FB-258 | "(small note for future, Iam playing overwatch and I love Sojourns boosted slide in air and on ground, I really want it badly in my actual gameplay for Clyde too)" | **noted** CS-222 (his combat, after the designs); researched (RESEARCH.md): a ground slide on a cooldown that jumps out into a leap, two charges since June 2026 with the jump going long; his own move beside the approved Apex slide, not in place of it |
| FB-259 | "Also side note, if some future LLM release is giga smart to pull it off, I wish Vee looked exactly like Overwatch's Shion and Clyde looked like Hanzo. I love their designs for these two characters." | **noted** CS-223 (parked, a future model); researched (RESEARCH.md). Challenged: exactly is Blizzard's characters in a public game, and Vee is final; take what makes them work (Shion's light through her mechanical seams, Hanzo's asymmetry and one signature piece), not the designs |
| FB-260 | "WOW I just saw Clyde's pattern popup in my viewer, ITS SO GOOD! SO are his pants! GREAT WORK!" | **approved** his circuit lines and his trousers (BOARD §5); the seams option removed |
| FB-248 | "I am happy to announce that Vee as of now is perfected, and hopefully won't need huge reworks in the future. This is it, this is our final design." · "And mark Vee as completed for now." | **approved** her final design (BOARD §5); her Try options removed (the other hair styles, the old legs, her clothes switch) |
| FB-249 | "I want smol things in the future like her core dynamically lighting or reacting based off of attacks or weight count etc, but as base design, this is perfect." | **open** CS-221, after the designs |
| FB-250 | "Clyde is pretty good too, his pants just look a little too fluff, like too much, and or like too wide I don't know, I don't know how to describe it, but it doesnt look as stylish as I was hoping for, like he looked better naked... I like his leg wraps alot, all be it the stray straps, like the leftover flying ribbon thingies of his leg wraps seem misplaced and also a little too thin. But yeah give me some suggestions what to do with him..." | **options** CS-220: why (the balloons made his V a bowling pin, as wide at the knees as the shoulders; the ends hung edge-on behind the calf); Try options → Clyde → Trousers and Wrap ends |
| FB-251 | "I think the next big jobs after this is to redo anims, and rework Clyde's combat from ground up. But that's after we have the designs completed." | **noted** CS-207 (the animations), CS-222 (his combat), after the designs |
| FB-252 | (eight references: techwear cargo joggers) "Here's some pants inspirations I had in mind, just the pants though not the socks or the shoes, the leg wraps and current feet stay as is" | **built** Trousers → cargo, the default: roomy seat and thigh, tapering, stacked over the wraps, bellows pockets on the thighs, webbing straps with clips (one from his right hip); in the dark only shapes read, so no zips, mesh or lettering |
| FB-241 | "Alright I think the models are officially good enough, lets put some clothes and accessories on them, I am sure you can find some notes with regards to the ideas I have." | **building** CS-220 from GDD 16.1 (agreed 10-06): challenged first (the wraps would cover his approved hands; black cloth on the black suit needs its own edge; her old waistband sat where the core goes; the 10-04 trousers never flowed in motion); ideas from the story offered (his console, the implants behind the ear, her katana) |
| FB-242 | (picked) Clyde's hand wraps: "forearms, al the way to wrists, not the hands" | **built** wraps from below the elbow to the wrist, the hands untouched, an end loose at each wrist |
| FB-243 | (picked) Vee's trousers: "Floor-length wide" | **built** her wide trousers to the floor on the new body (one cut, no options) |
| FB-244 | (picked) "their core at the lower back like we discussed as well and small little data lines, razer thin streaks here and there across the body for a stylish look." · "Vee's katana" · "Clyde's console" | **built** CS-220 stage 2: the cores just above the waistbands, the data lines drawn into the suits (two whites, brighter with the Weight, out with every parry), his console on his left forearm, her katana (CS-180); the implants behind the ear not picked |
| FB-245 | "Her trousers are too flowy I think, everytime she walks they bounce around so much I can see her whole leg, also I think her butt is too exxagerated? Unlike a human's butt that gets like flattened a little by their pants and more defined and attractive since it's so soft, our Vee's 3D butt is hard and when the pants go over it, from the side prespective especially it looks even more bizzare." (mid-pass) | **done** found: the leg hung straight from the thigh at a walk, so the shin swung out through it, and the cloth could go 34 cm off its shape; now it follows the leg from a walk, held closer. Her glutes pressed flatter under the trousers (VEE_DRESSED), the fabric bridging between them |
| FB-246 | "okay yeah much better, they don't flow like crazy but her ass is still INSANE, it needs to match the rest of her physicuqe, tone her hip down by like at least 35%. also the pants need to come up a little higher, they feel like they are hanging to her buttcrack..." (mid-pass) | **done** on the body itself (the bare suit too): measured, her hips 38 cm across on an 18 cm waist (2.1 times, image 20's extreme); now 31 cm (the curve over the waist 37% less: the hip joints 2.3 cm in each side, the thighs' tops narrower, the hips' rows), the seat 25 → 21 cm deep from the side; the trousers' rise 7 cm higher, a shallow dip behind |
| FB-247 | "Clyde's trousers are also looking great, but once again are waay to reactive when in motion, when idle they look so good, so did Vee's but in motion its too much." (mid-pass) | **done** the cloth loses its swing fast now (damping, cloth.damp), less air and flap, held closer, both heroes; the idle untouched |

## 2026-10-06, night (in chat, after the viewer and the hair)

| # | The user | Status |
|---|---|---|
| FB-227 | "I love it, the models are looking so good, I also love Vee's hair, awesome work! We can still do better though, I believe in you!" | **approved** the direction; which hair "Vee's hair" means: asked (the blade tail assumed) |
| FB-228 | "You are allowed to use the design sheets or the original images, endlessly for however long you need." (20 images, 14 new: Alien X's official art and the show, the female Celestialsapien from the show, fan art) | **noted** saved in dev/refs/alienx (`official-*`, `show-*`, `fan-*`, `ai-*`) |
| FB-229 | "The jaw needs imrpvoement on both characters" | **done, round 1** in clay both were a boot from the side (a flat shelf under the jaw, the chin a corner); now the jawline climbs from a rounded chin (Clyde: broad, a little square; Vee: fine) (dev/scenarios/jaw-lab.js) |
| FB-230 | "the butt and boobs on Vee are not quite right yet" | **done, round 1** found: the bust a cone, the glutes a wedge (a bustle) from the side: the old glute lobes ran under the new ones, twice the glutes, and the hip had 6 rings to draw them; now round forms (VEE_FORM), the small of the back hollowed, 12 rings across each hip; compared against both design sheets (dev/scenarios/torso-lab.js) |
| FB-231 | "her hairstyle is great but needs further imrpovement." | **done, round 1** (the blade tail, FB-239): the scalp a sleek thin cap with fine comb lines to the tie (it was plates, grooves and a ledge at the hairline: a helmet in clay); the arc one smooth curve (twice the points along each lock); the face locks flat ribbons, not wires; the shape and the lift kept |
| FB-232 | "Clyde's frame remains still too wide" | **done, round 1** measured: shoulders 37.7% of his height (the pair sheet's front view 34%, its back 31.6%); now 35.3%: the frame 13% narrower than the approved body at the shoulders all told, the deltoids' caps slimmer at the side, the upper arms 5% slimmer (they read as pads) |
| FB-233 | "but hsi hands, general shape and feet are looking INSANELY good. Love em." | **approved** Clyde's hands, general shape and feet (BOARD §5) |
| FB-234 | "Keep itterating, keep reviewing, every angle as zoomed in as possible, be the judge, be critical, be creative!" | **noted** the way of working for this pass |
| FB-235 | "Iam looking at the model as you are working, Vee's and I think the biggest thing missing for her to make her face look right is a slightly thicker neck/throat, It's WAY too thin." (mid-pass) | **done** 6 → 8.8 cm, the throat as full as the nape; the turtleneck block under it gone |
| FB-236 | "Now her neck+body suit is a bit too long, like distance of her head to her torso" (mid-pass) | **done** her head seated 2 cm lower on the neck (the rig unchanged, so every pose is the same pose) |
| FB-237 | "All good, also her neck still feels too tall, the distance between her head and torso vs the provided design sheet, doesn't match" (mid-pass) | **done** measured against the pair sheet's front view (dev/scenarios/proportions.js) and matched: her head 4.4 cm lower than this morning in all; the sheet's head is also ~15% bigger against her height (7.3 heads, hers 8.55): asked, not changed |
| FB-238 | "why does clyde have middle boobs" / "from the sides he looks fine but from front and back he has two fat boobs right next to each of his bicep" (mid-pass) | **fixed** tonight's narrowing faded in from mid-chest up, so the lats kept their width, wider than the chest above: a lump beside each bicep; now narrowed from the lats up, a steady V (and his pecs a plate, not two mounds, while looking) |
| FB-239 | "also where are Vee's hair that I liked?? Why's she back to a basic pony tail??" (mid-pass) | **answered** nothing was removed: a pick is saved in the browser, my renders run with none, so they showed the default ponytail; the user picked the blade tail, now her default everywhere |
| FB-240 | "Also why do you keep testing things in the vercel deployment? Test it local my guy" / "I meant your browser tab in the Claude harness it keeps opening counterstance's vercel url" (mid-pass) | **done** the pane's local server couldn't start (Xcode's python3 can't read ~/Documents); `dev/serve.mjs` (Node) and the launch config `counterstance-node`; the pane on http://localhost:8765 since (the Documents prompt allowed); memory and docs/guide/testing.md |

## 2026-10-06, evening (in chat, after the side-view pass)

| # | The user | Status |
|---|---|---|
| FB-219 | "Okay we are getting very close to perfection, the jawline on Clyde still looks a bit too extreme, but the model itself is great." | **done** the jaw's angle narrower and rounder, the chin a little less forward (dev/shots/onion_clyde_head.png) |
| FB-220 | "I think Clyde is more or less perfect, his neck and shoulders are bit too extreme. But Iam happy with his hair and the rest of him." | **done** the neck 14 cm wide (was 16, wider than his 12 cm jaw: the head sat on a cone) and 13.5 deep (was 15), the trapezius ~26° (was 33°) leaving it lower; his 5%-narrower frame kept (it answers the handoff's question) |
| FB-221 | "Ears on, ridge on." | **done** settled: the ears and the ridge built in, both rows gone from Try options |
| FB-222 | "I wish there was some kinda model viewer where I could play around and view models from all angles." | **built** title → Model viewer (also pause, and counterstance.vercel.app/#viewer): the real hero posed by the game, drag round, pinch or scroll in, turnaround / idle / walk / run / sprint / rush / jump, slowed or held, a grey sheet with lines a head apart, the silhouette, a picture from the device beside or over the model, the body options; check `viewer` |
| FB-223 | "As for Vee her feet are much better, but for some reason, some part of them is a flat line, and is also highlighted which is why from the sides it looks like she's walking with flat feet." | **fixed** a bug: her right foot (and Clyde's) was drawn inside out, so from the side you saw the inside of its sole, lit; check `feetOut`. Also found: the feet never tip (they stay level all through a stride): flagged, not changed |
| FB-224 | "Her heel is also a little too fat, I think it's called Calcaneus??? That's too fat." | **done** the heel 1.2 cm shorter behind the Achilles (3.6 → 2.4 cm past it) and narrower; the arch higher, the outer edge lifted (`VEE_SOCK`) |
| FB-225 | "I like the pony tail the most on her but that's only because it's the one that looks the most normal... I need something cooler for her." | **built** the ponytail the default; the loose hair and the braid gone; three new to try (pause → Try options → Vee → Hair, or the model viewer): a blade tail (tied high, arcing over, staggered points, two face locks), a sharp bob (to the jaw, the neck bare, two long front locks), swept to one side (one side short, the other long over the shoulder). Fixed on the way: hair stood 1.7 cm off her temples (it collided with a ball, her head is 14% narrower) |
| FB-226 | "I asked multiple AI models to help you understand the design better, and have more angles to compare against. I don't know how useful it is, but I figured it might help looking at the design from multiple angles to compare against." (six images; two are the same) | **noted** saved in dev/refs/alienx (`ai-*`); what they're good for and not: RESEARCH "The heroes from Alien X" |

## 2026-10-06 (in chat, the heroes' designs)

| # | The user | Status |
|---|---|---|
| FB-183 | "I don't like any of Clyde's designs, we need to do something new, he needs to look like how he's presented in the story, same for Vee to be honest... neither of their attires, look and feel match whatever Humanity is upto in the Seven thousandth era." | **pitched** directions from the canon (QUESTIONS 150, CS-208) |
| FB-184 | "Lets go with (a), we are not gonna divulge into VR aspects just yet, maybe a stray piece of dialogue somewhere, I don't think we have the kinda horse power to pull off two layered world, with a normal top layer and a broken under layer..." | **paused** challenged before building (chat, 2026-10-06) |
| FB-185 | "I need you to do better, when I say something, don't just go with it, challenge me, cross examine my choices. You are not some ultra powerful coding slave, I want you to be my second brain, who's also way better than me at coding." | **noted** a working rule (memory: challenge-the-user) |
| FB-186 | "body suit, sleek bodies, very obviously, attractive male and female sleek designs, with than some kinda stylish pieces of clothing on top to retain the flowiness, cuz current Vee's clothes REALLY sell the animation ... random little lights on the body suit ... a very obvious reactor like core in their chest or back ... little implants" (brainstorm) | **agreed** after review (GDD 16.1) |
| FB-187 | "glowing streaks, like cable linnig but like razer thin lines ... core at the back? What makes more scientific and biological sense? ... two different shades of white ... Her trousers can survive ... her current goggles ... make no fucking sense ... give Clyde big baggy pants ... long cloth ribbons ... bandaged hands ... Vee could have long beautiful hair, and a very thing piece of little clothe wrapped around her neck with two stray ends" | **agreed** (GDD 16.1): the core at the lumbar spine; the hair a high ponytail (it would hide the core) |
| FB-188 | "Limit the current to their body suits, they both wear full latex like body suits ... I am fine with you with going type c for Clyde's body type, but what's in the image looks god awful, we are gonna need to do a much finer design job ... we are not putting her scarf back, more like a thin ribbbon ... full black ... Gogetas very high leg wraps, nothing else" | **building** the bodies first (GDD 16.1) |
| FB-189 | "Vee's thighs are a bit much, and Clyde just looks like a robot... I found some incredible refrences for both of them for you" (six images: Ben 10's Alien X and the female Celestialsapien) | **building** (RESEARCH, "The heroes from Alien X"; GDD 16.1) |
| FB-190 | "Much better, but I also deeply hate Clyde's hair... I want you to pretty much itterating endlessly until you can recreate that alien X look one for one, and no that doesnt mean those white outlines, it's the body shape and design." | **building** a measured loop (`body-match.js`) with judges; hair as options |
| FB-191 | "Juvenile affection plays during the opening cutscene." (THINGS_THE_ USER_WAS_WONDERING.md; the song is in music/, never committed or served) | **noted** for the opening montage (CS-030) |
| FB-192 | "Once and if we manage to nail the model... I really hope we can learn some way we can re use that formula or way of working, to hopefully not burn this many tokens and effort next time." | **planned** in chat: references first, a number before eyes, the body as data, the recipe as a project skill |
| FB-193 | "No for now the most expansive (not expensive), is the idea, I want the agent to have free hand, and do as perfect of a job as possible ... once we have it figured out, then we do a efficiency pass, learn from the process and make it as efficient as possible. And then attempt a third character with the new approach" | **built** the relaunched loop (free hand on the technique, a round log, a distilled recipe); the third character: the priest suggested |
| FB-194 | "Iam not pleased with how many times I have to specify that my messages aren't orders. If I say anything to you, I expect you to question me or help me reach an idea ... you used to be so critical and had such creative ideas, the deeper we are getting into the project the more it's lacking for me..." | **noted** (memory); rewriting AGENTS §2's framing asked, not done |
| FB-195 | "Looking great, great progress, the. face and feet shape need some work but otherwise loooking great!" (Clyde after the overnight rounds) | **approved** the direction; face and feet next (chat, 2026-10-06) |
| FB-196 | "Yeah no genuinely fuck that hair, we desperately need something else" | **built** four new cuts as options (Try options → "Clyde's hair") (chat, 2026-10-06) |
| FB-197 | "We can skip the ears if it helps" | **built** as an option ("Clyde's ears" B) |
| FB-198 | "What if we give the chin some kind outline?" | **built** two versions as options ("Clyde's chin": a lit line, a rim-only ridge); flagged: a lit line is close to the reference's white outlines the user ruled out, and light outside the suit |
| FB-199 | "For the feet, let me test them and the rest of the model in gameplay quickly, then lets see what stands out the most" | **waiting** on the user's play |
| FB-200 | "start with Vee too, I noticed that the run was hanging waiting on me for some basic permissions this morning despite me having enabled bypass permission ... lets do focused runs from now on instead of multi agents, that way I can also keep an active eye on what you are upto" | **done** Vee's shoulders, neck and hair; focused single-agent passes from now (memory, lessons) |
| FB-201 | "For Clyde I love his C silhouette the most because of those hair strands sticking out but overall A is his best hair." | **built** F: A with C's strands (Try options → "Clyde's hair"); questioned: A was "genuinely fuck that hair" this morning (chat, 2026-10-06) |
| FB-202 | "Vee's figure is starting to come together but still looks no where near as sleek as the original design reference. I'll get you more reference to compare from multiple angles and perspectives...." (14 images) | **built** measured against image 20 and reshaped; heels and longer legs as options |
| FB-203 | "Heels are fully optional man, none of my old requests really matter until we get the bodies right, and we'll come up with something new as we go, forget every existing feature or choice, we have a sharp goal right now, which is to get the bodies right, nothing else matters." | **noted** the phase's rule (GDD 16.1, memory); heels on by default (chat, 2026-10-06) |
| FB-204 | "I tested Clyde's body in game, and it looks INCREDIBLE compared to everything so far" | **approved** his suit body (BOARD §5) |
| FB-205 | "try options are confusing as hell I have no idea what am turning off or on" | **fixed** the page cut to the body parts, by hero, in words, each row saying what's on; picks reset once |
| FB-206 | "I can't test a thing about Vee's body because all her clothes are still on." | **fixed** the suits are the default for both heroes |
| FB-207 | "What's that weird translucent, white block I keep seeing on both characters everytime I move the camera even the slightest bit...? It's really annoying." | **fixed** the body blur drew copies when only the camera moved, sized for the old clothes; check `blurOrbit` (chat, 2026-10-06) |
| FB-208 | "Whatever that blur implementation is, it's terrible remove it" | **done** the body and blade blur removed, its settings too (GDD 16.2) (chat, 2026-10-06) |
| FB-209 | "also Vee has two swords it feels?" | **fixed, most likely** the blur's ghost copy of the blade; gone with it (she carries one katana; the scabbard shows only in the iai stances) |
| FB-210 | "Vee's body looks soo good! Some small polishes are needed of course but her body looks AWESOME! We are so close to perfection!" | **approved** (BOARD §5) |
| FB-211 | "Her feet flat look better, but I can tell that you only tried to optimise her feet matching the refrence from one perspective ... it's like little paper boats for feet ... the Alien X female designs essentially just have human shaped sleek fleet without toes. Like how beautiful feet would look in perfect socks or latex" | **done** the heels removed; human feet in a sock, checked from six sides (`sockFootGeometry`) |
| FB-212 | "Vee's hair also aren't great... it's just not good, I don't like the style" | **built** three styles to try (long and loose, the default; a fuller ponytail; a braid), on strands that lie on her body |
| FB-213 | "Her face looks perfect from front but looks very wrong from the side, her chin is all sinked into her throat..." | **done** a jaw of her own (the chin 7 cm forward at its lowest), the throat set back and sloping |
| FB-214 | "Her thighs are also very thin, her thigh to calves ratio don't match at all, from the side." | **done** the thighs deeper (quadriceps, hamstrings), the calves leaner: ~1.45 to 1 |
| FB-215 | "All the issues are from every angle except the front, which makes sense whatever your desing method is, only accounts for front." | **agreed** the measuring was front-only; side and 3/4 views from now (lessons) |
| FB-216 | "Clyde also looks incredible from the front, his chest/frame feels a little too wide, but in general he's the best he's ever looked in a long time. Needs hefty reviewing from his sides, all his animations especially need to be redone, they don't suit his body at all" | **done** the frame 5% narrower; from the sides: feet in a sock, thighs deeper, a man's ankles; **queued** his animations, after the bodies |
| FB-217 | "Nevermind on Clyde's hair I just tried the last variant, the one with points, it looks great from the side too, a bit more physics I think, like if his hair could be just a bit more flowy, the points, it'll be perfect I bet." | **done** F is his hair (the other cuts removed); the points on their own looser spring with a flutter |
| FB-218 | "Chin line looks great best, except it also highlights how humanly incorrect his chin is.... It doesn't look bad, but it does look very inaccurate..." | **done** the lit line by default; a man's jaw (wide to its angle, a square chin, the lower face shorter) |

## 2026-10-05 (in chat, after the subtle prompt)

| # | The user | Status |
|---|---|---|
| FB-153 | "Lvl 3 is perfect, I don't think we can do a better job. Let's call that closed." | **approved, closed** (BOARD DONE) |
| FB-154 | "The wheel is also AWESOME! Great work." (the wind-up cutting) | **approved** (BOARD DONE) |
| FB-168 | "Great job on audio, it sounds good on extreme charging, it's lacking complexity, make it more deeper and diverse, you know the kinda sound we have for diving down? ... a sound that starts getting as full as that. (I must mention, the dive sound is one of my favourites, that and level one counter, love em)" | **built** held strain beds like the dive's drone; **approved** the dive sound and the level 1 Counter (BOARD DONE) |
| FB-169 | "Sprint charge should sound different than jump charge though, I see you reusing again." | **built** a body per move (jump, sprint, wheel, wave) |
| FB-170 | "Why are the streak rewards exactly what I said, be creative man, add more shit, that the player might enjoy and wanna hound after." | **built** a perk per tier (GDD 6.1) |
| FB-171 | "Yeah no streaks ending is the whole point, you dont loose the weight you have built up, but you still have a streak to defend!" | **built** a hit ends the streak, never the Weight (option removed) |
| FB-172 | "Once all this is addressed, Iam plenty satsified with our girly's combat for now... lets start with Clyde ... hair's good (ish? it's the least uggly part), he doesn't look great... at all... faar too muscular torso? Bizzarely small and rounded face... everything about him so oblong. I hate it. We can't do anything until we fix his design." | **started** CS-208 |
| FB-173 | "the sound effects are much more in the direction of what I like, could do a better job still they kinda start abruptly and don't feel like they belong, maybe some particle effects from the body itself might look good? Like little sparks or electric streaks or smoke? Idk you be the boss" | **built** the bed grows in from silence two levels early, the ticks ease in; `strainFX` per move (Settings → Strain effects) |
| FB-164 | "Sounds at extreme charges just keep getting higher pitched, I was hoping for more bassy, hefty gnarly sounds, like the body struggling to keep up." | **built** `Sound.strain` past the old ceilings; the pitches stop rising |
| FB-165 | "And it's MAD fun, I am testing as I go and am loving the limitless charging." | **approved** no ceilings (BOARD DONE) |
| FB-166 | "No no counter doesnt spend all parries, only however many it costs. Counter charging further doesnt cost parries, that's just you taking the risk to get hit traded in for more damage/impact/range etc etc" | **built** the price only; interrupted, the price is gone (QUESTIONS 148) |
| FB-167 | "Streaks should have bonuses, for example more weight per parry, increased damage or something? Streaks should defietely reward you." | **built** +10% Weight, +5% damage a tier; whether a hit ends it: an option (`streakHit`) |
| FB-159 | "okay wow, perfect, much like everything else, let's let the user charge it further using parries." | **approved** the cap; **built** 4 marks free, then 2 Weight a mark (GDD 3.2) |
| FB-160 | "Parries will no longer be lost on hit. And we are removing charge caps on things like sprint and jump. Parries stack infinitely until spent. On hit you take damage, that's it." | **built** (GDD 6.1; check `weightRules`) |
| FB-161 | "Iam perfectly fine if the audio genuinely starts falling apart at ridiclous charge levels, it kinda conveys how much stress the body is going through" | **built** the sounds take the real level (guards only against breaking) |
| FB-162 | "u begin charging star, and you spend 50 out of your 70 parries, and get interrupted, you loose 50 parries, not 70 ... 500 parries into worlds highest jump ... interrupted before launch, all 500 gone" | **built** for the jump, sprint, wheel, dive wave (paid as they charge); the Counter: QUESTIONS 148 |
| FB-163 | "We'll rework Clyde extenisvely after this too" | **noted** (CS-208); his gun keeps its rungs on a hit now |
| FB-158 | "That works phenomenal, a bit broken, there should be a limit on how many people can be tagged... It works SO well" | **approved** the pair (BOARD DONE); **built** at most 4 marks, nearest first, a new spray replaces the old (Playground slider "Marks per spray", 1-8) |
| FB-156 | "B sounds good, on charge let go at lvl 2 basic attack, she does a quick spray of light or something? Whoever gets hit gets tagged, then if you lvl 1 basic she chains across them at lightning fast speed. Otherwise lvl 1 basic remains the simple dash attack it is currently." | **built** CS-218 (GDD 3.2) |
| FB-157 | "I have much flashier ideas too but they are too crazy for basic attacks." | **noted** worth hearing later (for Counters or abilities) |
| FB-155 | "Lvl 2, needs to be utility, 3 is plenty cool, one is a joke ish (need to come up with something), maybe someway 2 compliments 1?" | **pitched** level 1 and 2 as pairs (QUESTIONS 147, CS-218) |

## 2026-10-05 (in chat, after the chase's timed presses)

| # | The user | Status |
|---|---|---|
| FB-147 | "It's perfect, no notes. It's genuinely perfect. I love all of it" (level 3, the chase) | **approved** (BOARD DONE) |
| FB-148 | "the visual cues, to let the player know that they are supposed to input something should be stronger, could be a subtle UI thing, and also one to let them know that they could have charged the final hit" | **built** a glint of sound when the window opens, HOLD under the last ring, a thin charge arc (or HOLD fading) in the hang |
| FB-149 | "the ring is ugly and waay too big, subtle, small, missable!" | **built** a thin coin-sized ring closing to a dot; the glow, the flash and the edge-glow option removed |
| FB-150 | "We need to also now come up with something half decent for lvl 2, I am not a fan of it just being a vertical launcher." | **pitched** CS-218, QUESTIONS 147 |
| FB-151 | "when charging the wheel, am spinning already, yet if there are enemies in physical range they dont take any damage from me while am charging" | **built** the winding wheel cuts whoever it touches (check `wheelChargeCuts`) |
| FB-152 | "Are u the one who keeps hijacking my pointer? ... my mouse keeps teleporting" | **answered** not Claude (headless runs); a Codex Computer Use service was running on the Mac |

## 2026-10-05 (in chat, the sweep)

| # | The user | Status |
|---|---|---|
| FB-140 | "Pretty much perfect on the lvl 3 charge, it's a bit too quite between hit 2 and 3, could use maybe some kind of a build up sound? Maybe give the character a movement sound too considering how rapid the movements are?" | **approved** the chase; **built** the build-up (rising cut to slam) and a rush on every blink and the plunge |
| FB-141 | "Jump is perfected, I love it. The damage, the fall recovery, its great!" | **approved** (BOARD DONE) |
| FB-142 | "The build up is now too intense compared to the rest of the sounds of the attack, either to match the audio, make our girly stay in the air and prolonge the build up a little, make her charge further with the audio in the air for a second, so it truly delivers on heavy, incoming overhead strike... or somehow, retain the build up and tone it down a bit." | **built** the build-up levelled under the slam (-18 LUFS); the long hang became the player's charge (below) |
| FB-143 | "Iam testing it as you are building" | **noted** |
| FB-144 | "The charge looks much better, but she drops the sword before the charge is complete and then the rest of her comes down with it... And at the floor for some reason the visual fx plays, the red rounded streak of her striking the blade down?????? For the last one maybe it should a vertical light shaft, that comes alongside her charged glowing blade, otherwise just the standard white steelish afterimage we have." | **built** the blade held up for the whole hang; no red crescent; a charged slam's shaft of light, else the white steel afterimage |
| FB-145 | "I like the charged one alot, but it's a bit too good. Let's make the player work for it with just timed input, so they get half a second prompt on screen, like Tifa's Trinity strike from FF7 Rebirth, if you fail the timing then yeah, no further continuation, the last one's charge is also player optional, if they forget to charge then no charge." | **built** timed presses with a 0.5 s ring prompt (miss it and it ends); hold attack at the third beat to charge (GDD 3.2a) |
| FB-146 | "Also don't make the enemies body wait in the air floating for the last hit, let it drop, the player is gonna come down for the slam anyway." | **built** they drop while she hangs |
| FB-133 | "Oke, that is MUCH more inline with what I had in mind, instead of sending the guy forward, he's sent more diagonally" | **approved** the chase's direction |
| FB-134 | "also I wish considering how strong the hits are, the hit stop would be better" | **built** the chase's hit-stops 65-110 ms (were 30-55): taken as rule 2's 55 ms being for parries (QUESTIONS 139) |
| FB-135 | "and also the sound cuts out a little just before the last hit..." | **built** no hush before the chase's slam |
| FB-136 | "Overall good job! We are getting there! Could do with a bit more particles/fx work too." | **built** a trail on whoever flies, a skid where they touch the roof, a pillar of light on the rise, a ring at the hover, a heavier slam |
| FB-137 | "It doesnt work great with having multiple enemies struck, I'd expect that the'd get draggedd along too..." | **built** everyone by the target goes with them: flies, rises, hangs and comes down together |
| FB-138 | "there's a general rigidness towards how enemies are treated, they feel too much like a block that can't be juggled around, like ragdoll? Ragdoll would be nice?" | **open** CS-216 |
| FB-139 | "Also fall damage is bad... I am taking fall damage for the last strike alot... Make it so that for a certain height, the character just falls and stumbles, its not high enough to trigger a dive, but also not small enough to land without breaking momentum, the only work around being slide, if they slide then they retain momentum otherwise hardstop and half second-second long recovery with animation to go with it to sell the impact on the poor knees." | **built** GDD 1.6: the stumble (5.5-26 m, no damage, 0.5-1 s), slide keeps momentum, damage only past ~26 m, the chase never hurts |
| FB-131 | "I refreshed the page, tried it again with preset B, I must be blind, but the enemy still only goes up, never further..." | **built** the wide cut now sends them across the screen (sent straight ahead they flew down the camera's line of sight and seemed only to go up); the camera pulls back for the chase; the confusing second level 3 option removed |
| FB-132 | "Codex is also officially no longer involved in the project in any capacity (hence the max plan now), so you are in charge of EVERYTHING!" | **noted** AGENTS.md, BOARD.md, docs/guide/working.md; memory |
| FB-123 | "Level 3 Rising cut, I can't tell the difference between A and B really... The problem I have wit it in general is that all of it very limited to the area it started in, my hope was a wide cut to launch the enemy off into distance, than tp behind them to launch them in the air, then tp infront above them, accounting for roughly where the enemy's juggling ragdoll would end up and overhead slashing them back into the ground. Make it far more mobile, fast and cool I think. I also think that's why the last pose especially doesnt work, cuz it looks like she's charging mid air about to slash down... but she's static on the ground so it looks off." | **built** as an option: Try options → "Level 3: the route" B, the chase (CS-212) |
| FB-124 | "I like the sfx and particle work alot though." | **approved** level 3's sound and particles (kept in the chase) |
| FB-125 | "we desperately need to expand our destruction system, its the same two or three broken rock effects  and a shitty looking crater used for everything... It all needs to be unique to each attack..." | **open** CS-215 |
| FB-126 | "I like all the parry effects, why dont we give player the option to choose, whatever they like from settings." | **built** Settings → The parry's darkness (Swell / Steady / Tight); the option removed |
| FB-127 | "Thunder god has always worked for me so Iam not sure what was breaking for you..." | **noted** answered in chat: only the landing's last line threw (the crater, prop blast and closing thunder); the rest played |
| FB-128 | "The audio on iPhone works, despite closing the app, which is great, but also it keeps playing after I exit the app too lmao." | **built** the sound sleeps when the app is hidden and wakes when it's back |
| FB-129 | "It also seems 120FPS now, with the safari 60 cap disabled, it's SO smooth." | **answered** QUESTIONS 141: 120 fps works on the iPhone with Safari's flag off; for players, the shell (CS-204) |
| FB-130 | "If I understand your comment on WebGPU correctly... that means that our game is running fully CPU? That can't be great, especially if we want hordes of enemies or crazy particle effects...?" | **answered** in chat: it draws on the GPU (WebGL2); some per-frame work (particles, the heroes' bodies) is computed on the CPU and can move to the GPU (CS-205) |
| FB-108 | "lovely work! (Side note, we need a UI rework, this is awful to read, problem for later I guess)" | **open** CS-202 (with the design language) |
| FB-109 | "you see the Safari problem? These kinda little defaults that the player would be a drag to go switchup, is exactly I want my own little web engine to resolve all these small things, perfected for our own game..." | **open** CS-204 (a native shell first) |
| FB-110 | "it'd be nice to be able to cap framerate like any other game yourself to whatever you want in settings, I want all the standard AAA settings, benchmark being the level of customisation The Last of us allows u to do, with realtime preview of what tweaking each setting does" | **open** CS-203 (with CS-021) |
| FB-111 | "we have tech like WebGPU, web workers, Service workers etc etc, is that anything our game could benefit from?" | **answered** in chat (2026-10-05); CS-205 |
| FB-112 | "Eventually for Counterstance and for general devs too, I want to make a platform that makes it ultra easy to ship. web games under native wrappers like IOS, Android and Windows etc... Like a unity builder" | **open** CS-204 |
| FB-113 | "if maybe, writing out a more concrete version of Project_0 would help us tighten our writing for Counterstance...?" | **question** CS-206 (answered in chat: yes, as a bible written together) |
| FB-114 | "I am very curious as well all the existing animations we can improve now with our new and improved systems and breakthroughs..." | **open** CS-207 |
| FB-115 | "I also want to improve Clyde's game play and model design... still not happy with it him at all." | **open** CS-208 |
| FB-116 | "Need to figure out a good way to do custscenes, and story telling" | **open** CS-209 |
| FB-117 | "Need to do the UI and design language again, you know since it isn't a samurai story" | **open** CS-202 |
| FB-118 | "Need to also map the world out, like an actual physical location and general lay of the land for the location where our story takes place for further writing and gameplay consistency." | **open** CS-210 |
| FB-119 | "airial versions for all our counters" | **open** CS-211 |
| FB-120 | "level 3 charge attack for Vee being too spatially limited compared to Viktor's inspiration, I in general have a much better idea for it I think" | **question** CS-212 (the user's idea first) |
| FB-121 | "We could also leverage hitstop better, by making it variable for each hit to convey the weight and impact properly" | **open** CS-213 (as an option; QUESTIONS 139) |
| FB-122 | "I also want a dynamic sfx system that procedurally scales based off of charge, so there's no cieling to the audio... It can keep sounding crazier and more and more ridiculous" | **open** CS-214 (as an option) |
| FB-098 | "Do a complete sweep of this app, analyse every single thing ... every single layer of this game" (six points: the best way, LLMs seeing posing, code/DX/docs efficiency, everything as code, breakthroughs, principles research, how to convey ideas) | **built** docs/AUDIT_2026-10-05.md; cards CS-193 to CS-201; QUESTIONS 139-146 |
| FB-099 | "I have a gut feeling, that we can do SOO much better than we currently are, and we are limited by something that neither of us have picked up on" | **built** AUDIT §1 (the answer: checks read intent, not the screen; my view is the one that hides flaws; approvals aren't machine-protected; runs don't repeat; more asks than one person can judge) |
| FB-100 | "session limit was in fact a problem, but as of today, I am officially on the 5X max plan, so hopefully it should help" | **question** QUESTIONS 143 (reword rule 13) |
| FB-102 | "Wow wow wow Iam very confused from that report... Also where are the breakthroughs? What do u need me to do exactly...? What happened, where are we?" | **noted** reports are short and plain now (AGENTS §2; memory "plain, short reports"); the plain version was given in chat |
| FB-103 | "I love the breakthrough ideas, I feel like that is what we were lacking the most, every session you were complaining that you didn't understand what am saying or can't hear/see, so if you can, that would be INCREDIBLE" | **built** CS-194, the LLM's eyes (pose-read, pose-sheet, model-sheet, fx-booth, cam-trace, frame-metrics, sound loudness); the rest of the plan is CS-197 to CS-200 |
| FB-104 | "Yes please go ahead, all forces ahead! Do you need to turn on Ultra code? Can u do it yourself? Is it not needed?" | **built** CS-193, CS-196, CS-170 in the same pass; **noted** not needed (building is one line of work: the pieces share files) |
| FB-105 | "Yeah optimize the docs absolutely" | **built** CS-195 (QUESTIONS 146) |
| FB-106 | "Yeah I love the idea of options, the more the merrier, that way we can hopefully always get better out of what we already have..." | **built** AGENTS §2 "Options first" (QUESTIONS 145); the in-game switcher is CS-199 |
| FB-107 | "And no, with silent mode on iPhone makes no sound." | **built** CS-196: the game plays on silent; Settings → Audio → "Mute with the silent switch" (QUESTIONS 141, partly) |
| FB-101 | "the documentation, yeah I agree, while useful, its also getting enormous and a drag to keep up with and we need some way to make it more efficient" | **question** QUESTIONS 146 (the docs diet); the urgent part done: CHANGELOG split by month |

## 2026-10-04 (in chat, after the heroes as shadows; logged as FB-098 to 104 on the branch heroes-models-pass, merged 2026-10-05 and renumbered FB-174 to 180)

| # | The user | Status |
|---|---|---|
| FB-174 | "Yeah I think shadow figures is the way to go, Iam still not happy with the model quality though." | **open** the models pass (CS-192) |
| FB-175 | "Clyde's pants/legs exceed his body, his hair's a spiky mess (just make it flowy heavy volume slick back, or maybe u have a creativer idea instead that'll look better?), he also feels a little too bulky and wide," | **open** the models pass (CS-192) |
| FB-176 | "Vee's pants on the other hand only animate and flow when she comes to a still stand and are more or less static for the most part during motion." | **open** the models pass (CS-192) |
| FB-177 | "Also why does she still have a scarf, her sword's glow should represent her parry streak not her scarf, I don't like a scarf on her to begin with," | **open** the models pass (CS-192) |
| FB-178 | "similarly why are Clyde's shoe straps blue still..." | **open** the models pass (CS-192) |
| FB-179 | "also the bug still persists, no matter how many parries I have, I always have a handgun..." | **open** the models pass (CS-192) |
| FB-180 | "I want you to spend an entire pass, focusing on nothing but creating THE BEST models you can create, absolutely best work you can pull off. We can tweak animations and what not after. Just get the models right, do all the research in the world, do as big of a pass you need, just get that shit right. Get us the best looking models you can pull off, review harshly every single angle you can." | **open** the models pass (CS-192) |
| FB-181 | "DESTRUCTABLE ENVOIRNMENTS (WIP)" (THINGS_THE_ USER_WAS_WONDERING.md, marked work in progress) | **open** CS-215, CS-181 |
| FB-182 | "Clyde should have alot of his maneuvers with his shotgun, charge his shotgun downwards for a high jump, charge his shotgun aimed at his back for charged sprint, use his shotgun for both offensive and mobility purposes." | **open** CS-208 (his rework, after his look) |

## 2026-10-03/04 (in chat, the approach)

| # | The user | Status |
|---|---|---|
| FB-093 | "Are we giving them kinda clothing still? I was under the impression that clothes are nice, cheap and easy to pull off and it'll make our existing shadow shapes even more fluid. Giving them like flowy, baggy clothes to imply even more motion" | **answered** in chat (yes: flowing ends, a fitted frame); **built** 2026-10-04 |
| FB-094 | "Wow wow that's not what I meant, what do u mean confirmed? I didn't ask to do it, I asked your opinion brother." | **noted** (AGENTS §2: an opinion question is not a go-ahead; the half-built start went into a stash until they said go) |
| FB-095 | "1) Is shadowy really the best we can do? Will it work with the type of story we are trying to convey?" | **answered** in chat: the best we can make well; the story is told in gestures and light, its horror is glowing eyes in a dark crowd; the face beats need close-ups (CS-190) |
| FB-096 | "2) What's best for our goals? Will flowy baggy help? not help?" | **answered** in chat (flowy yes, baggy everywhere hides the pose: fitted at the frame, loose at the ends); **built** 2026-10-04 |
| FB-097 | "Okay, make the best possible call you can on the clothes, I am on board with the shadowy figures, make them look as good as you can in that form and as expressive as possible with their movements, and distinctive atributes that are lore friendly and very obviously separate the two." | **built** CS-006, CS-189 (2026-10-04; TO_TEST "The heroes as shadows") |

## 2026-10-03 (in chat, after the heroes' second pass)

| # | The user | Status |
|---|---|---|
| FB-088 | "Vee still looks half decent, save for her weird hair coming around her ears..." | **built** 2026-10-04: the locks at her temples are gone |
| FB-089 | "but Clyde, especially his face and hair look god awful..." | **built** 2026-10-04: shadow shapes (QUESTIONS 135); his face and hair are a silhouette now |
| FB-090 | "I don't think expressions are working at all... we need something different, some stylized solution that makes them work..." | **built** body language (`manner`, 2026-10-04); **open** the eye close-ups, CS-190 (QUESTIONS 136, 137) |
| FB-091 | "And both their animations continue to look much worse now that they are much more humanoid... Clyde hunches too much when sprinting etc..." | **built** CS-189 (2026-10-04): Clyde runs tall (sprint lean 19° against Vee's 38°); the shadow look hides what the humanoid bodies showed |
| FB-092 | "I want you to take a good minute, forget how I told you to make them look, and how our current implementation works. Just take a moment and lets figure out what is the best way to go about this... cuz we need to do alot more characters... Do some reasearch, ask me questions, take a good long look at how we do characters or how others have pulled it off... We need to figure out our approach first." | **built** the research (RESEARCH "Characters: how others make simple figures look alive"), the diagnosis and the options (CHARACTERS §0), a mockup of four looks (`dev/scenarios/heroes-looks.js`); **question** QUESTIONS 135-136 |

## 2026-10-03 (in chat, after Clyde's proposal)

| # | The user | Status |
|---|---|---|
| FB-064 | "we need to change some commons like dive and parry ideas for clyde, maybe Vee has some kinda ability to help her launch very high to get crazy Dives and Clyde can be the grapple hooks guy?" Then: "Vee is high jump dive girly, Clyde is essentially Spiderman Vee's spin cut can be a thing when she's charged sprinting into enemies or just dashing into enemies in general, with the hold attack letting her do continous spins, speeding up based off of how many parries she got." | **open** CS-186: each hero their own traversal (Vee: a launch and the dives; Clyde: the grapple, Spider-Man's way); Vee's spin cut off a charged sprint or a dash into enemies, held for continuous spins faster with her parries |
| FB-065 | "I like the always aiming idea, but I also deeply love the aiming in idea, you know hipfire vs aimed down sigthts? We need to figure out some perfect middle ground." Then: "No no, the lock on mechanics are completely different for clyde. No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock. Constant crosshairs. A very shooter as shooter." | **answered** QUESTIONS 125: free aim, the crosshair always there, no lock of any kind (CS-178) |
| FB-066 | "Yeah gun's level should follow the streak, and however much weight you loose on hit, it drops u by that much" | **answered** QUESTIONS 126 (CS-178) |
| FB-067 | "Yeah in CO OP, you stick to who u chose." | **answered** QUESTIONS 128 (CS-184) |
| FB-068 | "Sounds bug is addressed, but it also doesnt have as many sounds as it used to I feel like." | **built** (2026-10-03): the cache folded every repeat of a sound inside 12 ms into one (on a 120 Hz screen, even the next frame's); now up to three play together and an enemy's tell is never folded; six takes instead of four; each play a little louder or softer |
| FB-069 | "Other than that, go for the next pass." | **noted** |
| FB-070 | "I also want you test the new soft body thing that the research docs mention." Then: "by Soft bodies I mean there was an idea somewhere in our research about not having bodies divides in capsules like we have currently but one full soft body with bones or something to improve our visualsiation and then clothes on top to further improve visual and fidelity I think" | **open** CS-187: a test of one continuous body with bones and clothes on it, against the capsules (CHARACTERS.md, CS-006) |
| FB-071 | "Also I understand that CODEX working alongside is not great, if you can give me or codex directly a task to delegate that way you can both work together in harmony." | **built** `docs/tasks/CODEX_CS-181_SHAPED_DESTRUCTION.md` (CS-181, then CS-180); AGENTS §12 "Two agents in one repo" |
| FB-072 | "Also there's alot of testing logic still in the game, like switching versions of the dragon etc when we have clealry settled on one already, make sure the AGENTS mentions cleanup after feature completion." | **built** (2026-10-03): the original Flame Dance removed (its dragon, its sounds, two settings, N in the Playground); AGENTS §7: clean up once the user settles; BOARD "Still to be settled" |
| FB-073 | "speaking of I just realised I DO HAVE SOME INSPIRATION OF ONE OF CLYDE'S MOVES! Shion! The new overwatch character! I love her ultimate! It's so good! We need something like that! ANd reaper oh my god! We can draw SO MUCH inspiration for cool gun ideas from Overwatch!!!" | **open** CS-178: researched (RESEARCH "Overwatch for Clyde") |
| FB-074 | "I also have some inspiration for Clyde's version of the star. All be it, for this requires a new idea I have been having where all the ranged weapons are just his arms, upgrading and modifying as we go ... for gigaflare for example, a bunch of canons build around both of his arms etc... do u see the vision? Do u like what am talking about?" (with Bahamut Arisen's Gigaflare) | **agreed** (QUESTIONS 127 and the gun-arm answers): CS-188, next pass; RESEARCH "Gigaflare, and guns that are arms" |
| FB-075 | "Iam not too too happy with Clyde's counters, but for now I quickly wanna shift focus to character design." | **question** QUESTIONS 129; the focus moves to CS-006 |
| FB-076 | "For starter they need to be skin colored, not pitch black." | **built** CS-006 first pass (TO_TEST "The heroes dressed") (supersedes GDD 16.1's ink silhouette for the heroes) |
| FB-077 | "me and my wife have selected clothing for both of them. So I want to perfect our character models with these cloth designs to the best possible extend you can pull it off." (Vee: the cream cropped shirt and the black wide-leg trousers; Clyde: the navy linen hooded henley and the black cargo joggers) | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-078 | "I also need to understand how far can we push the body models... can we do smiles? Can we do eyes? Like stickman eyes? They'd go really far in conveying alot of emotions..." | **built** CS-006 first pass (TO_TEST "The heroes dressed") (faces behind a setting, to judge in play) |
| FB-079 | "I have also attatched refrence image for Vee's boots, I want them like 2B's from Nier Automata, except not as long, so they terminate at her ankles, no further." | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-080 | "I have also attatched shoes for Clyde ... with long ribbons tailing behind them, like whatever strap he used to tie them up with tailing behind a little to add a bit more flowiness." | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-081 | "Make vee quite busty, and exxagerated on the hips, and clyde extremely wide in frame, like David after Episode 6 in Cyberpunk edgerunners, big buff guy." | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-082 | "I take back everything I said about their figures, please do whatever will look best, that looks horror. Skin tones are good, the clothes also translate very well, all be it the purpose of clothing is to make them look better, and now they look considerably worse..." | **built** CS-006 second pass (the night cel, outlines, shapes) |
| FB-083 | "Clyde's hair just look like a bowl, his hood doesn't work, both of their proportions are off and the animation flaws are more obvious than every..." | **built** CS-006 second pass (spikes; the hood as a roll and a fall; heads, necks, sleeves, legs; the dark hides the flaws again) |
| FB-084 | "Also a bug, Clyde's gun stopped upgrading it seems like..." | **fixed** CS-178: a hit costs the same share of the ladder as of the Weight (it was costing more rungs than parries earn) |
| FB-085 | "Vee's hair looks good, could be longer. Her pants could be flowy?? Shirt could pull a little at high speeds?" | **built** CS-006 second pass (a longer ponytail and temple locks; trousers on springs; the shirt billows and pulls) |
| FB-086 | "Come on man, we discussed this, the reason we are trying this new technique is to improve our visual fidelity... it's your job to pull them off in the most impressive way possible... you made the call yourself to make them fully dark ... Still do that, be creative, take my ideas, but be still smart enough to pull it off in the best way possible. And if your approach for some reason doesn't land, I'll let you know and we try something different..." | **noted** (AGENTS §11: the art calls are ours to make; colour the light finds) |
| FB-087 | "Please review each model from every angle, and make sure that the model look good from all angles and their animations continue to make sense and look good. I don't care much for realism, but I do care for it looking stylish, fluid and animated (not animated as in anime, but animated the word itself)." | **built** `dev/scenarios/heroes-review.js` (every side, every kind of move), and the fixes it found |

## 2026-10-02 (in chat, after CS-182)

| # | The user | Status |
|---|---|---|
| FB-055 | "I gotta say, idk how u always get the star counter so good. I love the sfx, I love the way the laser beam looks, charges and shoots. IT'S LOVELY! Awesome work!" | **approved** Clyde's Sun Gun (the laser cannon, his top rung): its sounds, the beam's look, its charge and its shot (BOARD DONE) |
| FB-056 | "We do need to obviously also redo counter charge animation, cuz it doesnt make any sense for the gun to be charged like that." | **open** CS-178: his own Counter charge, in the design proposal (it borrows Vee's sword gather today) |
| FB-057 | "And both players need to be on field at at all times, and then on V you just swap the character like FF7 remake series." | **open** CS-184: both heroes on the field, V swaps who you play (FF7 Remake); needs heroes as instances (CS-179, CS-051); replaces CS-033's "no switching" |
| FB-058 | "I also like the ability to reload quickly" | **approved** the reload in the gold (BOARD DONE) |
| FB-059 | "Audio is still bugged, akimbo machine gun is the perfect example, as soon as too many audios play, the game lags and then the audio goes mute." | **built** CS-183: measured, Twin Storm took 35% of an M4's audio thread (~920 audio nodes a second); sounds that come many times a second are now cached (4.3%), held sounds stop flooding the audio thread with updates, and a watchdog restarts a stalled clock or rebuilds a poisoned compressor |
| FB-060 | "And I agree on all things u said should be done next; Consolidation pass (CS-179) ... Clyde, designed properly (CS-178) ... Destruction that follows the attack's shape (CS-181) ... Vee's katana (CS-180)" | **noted** the order agreed (BOARD) |
| FB-061 | "Aiming in third person: ... no button to aim in, he's aiming at all times? Oh wait there's also first person... damnit, should we make parry a different button then? I dont want two different buttons for each character, parry has to be a consistent key" | **answered** QUESTIONS 121: the parry stays one key for both heroes; the aim and the first-person view are designed in CS-178's proposal |
| FB-062 | "I don't have refrence clips for u this time, unfortunately, but I did have GPT research my favourite titles for gunfu (see attachted)." | **noted** the report is in `docs/refs/GPT_RANGED_ACTION_RESEARCH.md`; its claims checked in RESEARCH (CS-178) |
| FB-063 | "I was thinking, as the parry count goes up the gun automatically upgrades ... 10 parries gives u a shotgun, the 10 to 20 the shotgun keeps improving, better firerate, more dmaage and then at 30 it auto upgrades to next level... and then we need counters on top of it, like a big, cinematic really sick attack. Like the character goes around in a dome circle really fast and shoots from all directions for like 5 seconds." | **answered** QUESTIONS 123; designed in CS-178's proposal |

## 2026-10-02 (in chat, after Clyde's fixes)

| # | The user | Status |
|---|---|---|
| FB-045 | "1) Why do I loose camera control for a gun during counter?" | **built** CS-182: Clyde's Counter skipped the clean-up after the gather; from the Star's rung its composed camera never let go. `Game.settleGather` |
| FB-046 | "2) Why can't I aim the gun? I want both TPP and FPP options" | **open** CS-178: a design pass first (aim, camera, controls): QUESTIONS 121 |
| FB-047 | "3) Why's it X to reload? Make grapple X" | **built** CS-182: grapple X, reload R (saved keys carried over) |
| FB-048 | "4) Why am I permanently slowed down after a counter??" | **built** CS-182: the gather's 55% clock was never put back after Clyde's Counter |
| FB-049 | "5) The animations across the board need to be redone for a gun first character" | **open** CS-178: QUESTIONS 122 |
| FB-050 | "6) We might also need to rethink the counter system for a gun..." | **open** CS-178: QUESTIONS 123 |
| FB-051 | "Your output quality is degrading over time ... Why are the features you are building feeling less and less thought out?" | **noted**: answered in chat; a consolidation pass proposed (CS-179) |
| FB-052 | "Also another bug is constant audio loss, at extreme moments my audio stops working" | **built** CS-182: a death's muffle was never lifted on a retry; the mix restored on every start, and a watchdog. Not found: a cause for a total, lasting silence (no stuck hush) |
| FB-053 | "also why's Vee's sword a fucking stick?" | **open** CS-180: it's the original placeholder (a flat grey blade, no curve, no edge line, a guard too dark to see). QUESTIONS 124 |
| FB-054 | "Also why's the star... a linear attack, leaving patches of circular creators in it's way? Is it a hardcoded effect? Shouldnt a system as versatile as environmental destruction be procedural?" | **open** CS-181: yes, it was hardcoded (a circle every 9 m); destruction to be rebuilt as shaped damage (a line carves a trench) |

## 2026-10-02 (in chat, after Clyde's first build)

| # | The user | Status |
|---|---|---|
| FB-043 | "Can u take away the new sfx except charge basic lvl 3?" | **built** (2026-10-02): the original sounds are back by default (a migration flips everyone's setting once); level 3's four sounds stay; Clyde's gun keeps its own (it had none before) |
| FB-044 | "Also jesus did u test anything before u shipped it to me to test!? the Clyde is so buggy" | **built** CS-176: four bugs found by watching him play (not just numbers) and fixed, each now a check; AGENTS §11 lesson |

## 2026-10-02 (in chat, after the second 10-02 build)

| # | The user | Status |
|---|---|---|
| FB-040 | "the new SFX aren't bad but they have too much reverb/echo." | **built** CS-172 (2026-10-02): Settings → Audio → Echo, 30% by default |
| FB-041 | "As for the environmental brekage, it's a good start but needs plenty work, what I actually meant was being able to break walls, floor and roofs, large counters leaving enormous marks or craters etc etc" | **built** CS-121, second step (2026-10-02): walls and structures break and collapse; floors and roofs take enormous craters (GDD 16.3) |
| FB-042 | "Also after this, let's start on our gun play" | **built** CS-005, first playable (2026-10-02): the modular gun (GDD 3.7a); Q109-112 answered |

## 2026-10-02 (in chat, after the 10-02 build)

| # | The user | Status |
|---|---|---|
| FB-034 | "Body can blur too, as long as the world around me doesn't blur. I love the blur in FF7 Rebirth and weapon blur in COD MW2019." | **built** CS-166 (2026-10-02): researched; the body's smear shaded like the body, its own slider |
| FB-035 | "Also I just saw the mercy kill death animation... did the guy really just squeeze vertically!? For mercy kill, the falling animation is (fine ish) but the actual fading away from the world, don't bother... just let the body be there." | **built** CS-167 (2026-10-02): the mercy body stays |
| FB-036 | "Brutal kill is great though love, it, still suffers the same "Squeezing away into nothing problem" but great otherwise." | **approved** the brutal kill; **built** CS-167: its pieces stay |
| FB-037 | "Also I really like the stones flying away on the failed wheel, we need more environment FX like that." | **approved** CS-156's stones; **built** CS-168: chips at landings, wall kicks, dashes, slides, skids, slammed bodies |
| FB-038 | "I have also mentioned destructible environment many time but you never commented on it." | **built** CS-121, first step (2026-10-02): props that break, rubble that stays (GDD 16.3); the roofs themselves are next |
| FB-039 | "Also a small bug I notice is that the dragon's final hit is always happening at my point of origin not where I end up being after chasing the enemies down." | **built** CS-169 (2026-10-02): it comes down where you ended up |

## 2026-10-02 (in chat, after the 10-01 night build)

| # | The user | Status |
|---|---|---|
| FB-028 | "I love the Viktor animations, they are goddamn perfection! So is the sfx work, I love it!, great work!" | **approved** CS-155's clips and level 3's four new sounds (DONE) |
| FB-029 | "Only problem is that the enemy character on the last hit for some reason is on top of my sword rather than infront of it." | **built** CS-163 (2026-10-02): the last blink stops short of the tip, and a popped enemy is driven down before the overhead |
| FB-030 | "Also speaking of motion blur, why dont we have it? I hate world motion blur, but character blur or object blur like on the gun or sword is great!" | **built** CS-164 (2026-10-02): bodies and blades blur, the world never; a setting (GDD 16.2) |
| FB-031 | "As for the shared sfx and fx, let's revamp them with the new system, and I want u to continue to improve the sfx system!" | **built** CS-161 (2026-10-02): 67 actions with their own sounds; the kit grew (roof space, swish, gas, cloth, scuff, cable, plate); shared effects split (ink frame and slam styles) |
| FB-032 | "We can't involve third party sfx, unless u can avail them yourself somehow. I rely on you for all content generation. Feel free to rebuild the sfx, and give me a toggle to switch to switch back and forth between the two." | **built** Settings → Audio → Classic sounds; everything synthesized (Q119-120 answered) |
| FB-033 | "Also I don't know who said I am having fx issue or sfx issue on iphone, I don't know why u keep hammering on to it." | **noted**: no phone caveats in reports unless something measured shows a problem |

## 2026-10-01 night (in chat)

| # | The user | Status |
|---|---|---|
| FB-023 | "Lets start by building victor fixes, a special problem I notice with the victor move is as that it's locking character into a position, so my final smash can't dmaage everyone in the area if they happen to be nearby. It's not as free flowing as the rest of the game." | **built** CS-155: the stick steers each blink, the overhead walks, a dash or jump leaves at any beat, the slam takes everyone within 6 m (GDD 3.2a) |
| FB-024 | "Also yeah I get the ground parry in, also the emptu wheel, thunder clap and older animation clips" | **built** CS-157 (ground parry), CS-156 (the wheel's stone), CS-158 (Thunderclap's poses); CS-159 reviewed (the remaining clamps are straight arms in approved moves: left alone, rule 12) |
| FB-025 | "also am noticiing reused sfx and fx again, everything must be unique and impactful." | **open** CS-161: the audit (CHANGELOG 2026-10-01 night); level 3's sounds and effects are now its own; the rest waits on QUESTIONS 119-120 |
| FB-026 | "Could you do some research specifically into making better SFX? Your capabilities are too basic and retro, I want more punchy and power sfx. Dont misunderstand the current sfx is good, but it's still too old timey nintendo cartooney gamey." | **built** the research (RESEARCH "Punchy sound, not cartoon sound") and the new kit in audio.js; **question** QUESTIONS 119 (which route) |
| FB-027 | "just added the victor clip to downloads" | **built** tracked into `dev/refs/victor` (CS-155) |

## THINGS_THE_ USER_WAS_WONDERING.md

| # | The user | Status |
|---|---|---|
| FB-W01 | "All counters need an air variant, with distinct poses more matched for air use, star for example needs an air freindly pose, thunder clap and flash needs to be Z axis to begin with, same for dragon as well, release too." | **open** CS-143 |
| FB-W02 | "DESTRUCTABLE ENVOIRNMENTS." | **open** CS-121 |

## 2026-10-01 evening (after the 10-01 build)

| # | The user | Status |
|---|---|---|
| FB-020 | "The level 3 charged attack isn't nearly as visually impactful, cool or fun as victors... Also it keeps getting blocked, I think level 3 shouldnt be blocked, it should break enemies gaurd." | **built** CS-155 (2026-10-01 night): every beat its own clip from the clip, crescents, cyan ghosts, the burning wall, new sounds; every hit breaks a guard |
| FB-021 | "The wheel's ending on nothing is good, it does look like a bunch a turd on the ground though, should be more like stone particles flyin about" | **built** CS-156 (2026-10-01 night): stone chips and grit thrown along the spin, cut lines instead of the stain |
| FB-022 | "Also why can't I parry fall damage??" | **built** CS-157 (2026-10-01 night): the ground is a blow from below; the one parry answers it (GDD 1.5) |

## 2026-10-01 playtest (built in 8ce61b9, CS-142)

| # | The user | Status |
|---|---|---|
| FB-001 | "Counter kills are beautiful and perfect" | **approved** (BOARD DONE) |
| FB-002 | "I like the sliders for tuning alot, but our UI in general needs a revamp, all be it that's a much bigger pass, also not enough sliders, give me even more tuning options." | **built** more sliders (CS-142); **open** the UI revamp, CS-127 |
| FB-003 | "The colors improved on counters are nice, but I wish that the parry bars also represented which counter am I on right now, with some kinda rough indicator how long until the next one, previous one, etc." | **built** the Counter ladder on the HUD (CS-142) |
| FB-004 | "Thunderclap pose is indeed improved but at some points it still doesn't quite add up, he's randomly up and then back down again without a clear transition or intent." | **built** the pose held (CS-142); **built** CS-158 (2026-10-01 night): one low family matched to the clip; no more rising 40 cm per flash |
| FB-005 | "Mercy kill does look alot better, the death animation is just a bit sad though, the character in the crouching pose just turned 180 degrees, clipped through the ground and disapeared." | **built** the body laid on its side, motes (CS-142) |
| FB-006 | "The brutal kill is great, keep the blood red not green and the SFX for both mercy kill and brutal are not great" | **built** red blood, new sounds (CS-142) |
| FB-007 | "I see the lightshafts indeed, all be it, I have a feeling they can look much prettier than they currently do, they don't look great yet" | **open** CS-133 |
| FB-008 | "Even though there's no impact frame with the wheel when nobody's there, it now feels a bit unstisfying, as if it never ended... which isn't great, it does need a conclusionary feeling without feeling like it acc hit something." | **built** the wheel bites the stone (CS-142); its look followed up in FB-021 |
| FB-009 | "The wave is much much more sane now, it does however now lacks some sfx at the smaller levels" | **built** `Sound.waveRoll` (CS-142) |
| FB-010 | "We need FAR more marks in the world, I really really really badly want a physics based, destructive envoirnment, where every little player's move leaves a visible impact on the environment, maybe something even more needed now to look into Bruno Simon's guidance." | **open** CS-121 (louder), CS-125 |
| FB-011 | "Let's do resonance in a different way, maybe DMC style combo grade system?" | **open** CS-136 (research first) |
| FB-012 | "I like that I can summon 60 dudes, make it unlimited though." | **built** (CS-142) |
| FB-013 | "Catch cut works now, all be it, it isn't exactly great. Visually I mean, I was thinking more in the lines of Levi Ackerman, in S3, in the Arfumi Imai cut, he grapples a guy from a distance, launches himself into the guy and uses his blade with his iconic grip style to cut through the guy." | **open** CS-137 (a reference-pipeline candidate) |
| FB-014 | "Damage numbers are still alright, it's okay though, we have too much samurai, japan katana lingo and feel already going on, we'll eventually fix it all when we do a lore pass." | **open** CS-138 (later, with the lore pass) |
| FB-015 | "Yeah the counter failing on a single hit is good if being mid charge, idk how the wall could have protected you inside it to begin with" | **approved** |
| FB-016 | "Star is great too, I like just nuking the whole battle field." | **approved** |
| FB-017 | "Grapple is still not letting go in time, but it's oke, this is fine, I let go and time myself using the jump button to cancel out of it" | **noted** the user is fine with it; no change |
| FB-018 | "I havent tested the iPhone audio but the UI and game palcement accoutning for dynamic island is indeed much nicer" | **approved** the layout; the phone audio still in TO_TEST |
| FB-019 | "ALso why can I move forward when charging a jump" | **question** QUESTIONS 114 |
