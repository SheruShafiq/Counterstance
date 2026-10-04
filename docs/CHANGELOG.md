# Changelog

## 2026-10-04 · Destruction that leaves a battlefield (CS-192; CS-181 first integration)

- **Asked:** "INCREDIBLE work on destruction!"; "need a bit more fx and sfx work to sell the destruction"; "playground like test options to try fights in these environments and bigger abilities"; "I can't seem to wall run across majority buildings and I keep clipping through"; "also upgrade and improve the existing destruction and impact(weapons impact left on the field etc) however well u can."
- **Built:** Explore Tombaugh's Tab menu now summons fights and hazards on surviving clear footing, grants Counter/ability Weight (50/250/1000), adds ten parries to the gun ladder, swaps heroes, restores health, offers practice invulnerability and rebuilds the area. Four fight presets: street, heavy demolition, swarm, duel. The on-screen Fights · powers · rebuild button exposes it on touch.
- **Physical buildings:** wall-running joins adjoining live facade panels into one usable face; tangent motion no longer smashes windows; contact tolerance prevents losing the wall at exact touch. Reachable outer towers now have real breakable walls and floors. Missing walls remain missing.
- **Impact:** distinct glass, metal, stone, collapse and pressure sounds; cached synthesized recipes with separate trims. Material-specific chips, dust and sparks have a bounded emission budget and a Destruction effects scale. Unsupported floors become parryable falling slabs, capable of smashing floors beneath them. Enemy brute impacts and the Lance affect architecture.
- **Scars:** pooled surface-facing bullet chips, blade cuts and hot scorch trails (240 marks, three instanced draws, cool after impact, expire after 15 minutes). They belong to the struck surface and vanish when it breaks. Marks on the world controls them; reset clears them.
- **Shaped damage:** `Destruct.damage({kind,from,to,radius,force,ground})` accepts point, line, sweep and cone; one host-owned query reaches campaign panels and props. The Star cuts a continuous trench, Thunderclap sweeps its path, and the dragon uses a point blast without reducing its reach. Old callers remain compatible. **CS-181 remains partial:** campaign holes still open to the -6 m service bed, not a graded terrain bowl; legacy geometry still uses the older block carving. Clyde integration is handed off in `docs/tasks/CS-192_CLYDE_DESTRUCTION_HANDOFF.md`, respecting the other session's ownership of clyde.js.
- **Co-op:** protocol 12; guest summons include height, clearing propagates, falling slab identity is mirrored, host damage and surface scars replicate. Destruction snapshots restore geometry after reconnect; cosmetic scars are not in reconnect snapshots.
- **Checked:** real facade wall-run 8.54 m and upper-window run 6.16 m; parallel glass survives; collapse produced 11 slabs and 15 secondary broken pieces. A 28 m trench sampled every 2 m had no floor gaps; surface scar normal, destroyed-owner cleanup and reset passed. Metal/M4 captures of the scar and trench reviewed. Desktop and 390×844 menu fit without horizontal overflow. Two local WebRTC clients matched guest-shaped damage, summons, clear and reconnect geometry, without runtime errors. Final offline peaks: glass −18.1, metal −13.6, stone −15.1, collapse −6.7, pressure −10.3 dBFS (old collapse −6.7).
- **Not checked:** physical iPhone frame rate, live audio heard by a person, long co-op play or every facade by hand. Release check: **34 passed, 3 warnings, 0 failed**. Existing clip/determinism warnings remain; Thunder damage measured 531 against baseline 266 (earlier runs of this pass measured 266), so the baseline was not overwritten. Two dev-check setup fixes: force sound scheduling while measuring a suspended browser audio context, and keep the head-turn target stationary instead of letting random AI strafing change its angle.


Newest first. Each pass lists what changed, why, and how it was checked. "Checked" means scripted runs and captured frames unless it says played. Audio is measured, never heard.

## 2026-10-04 · The heroes as shadows: their clothes as shapes, what tells them apart, how they carry themselves (CS-006, CS-189)

- **Asked:** after choosing shadow shapes, the user asked: "Are we giving them kinda clothing still? I was under the impression that clothes are nice, cheap and easy to pull off and it'll make our existing shadow shapes even more fluid", "Is shadowy really the best we can do? Will it work with the type of story we are trying to convey?", "What's best for our goals? Will flowy baggy help? not help?" (answered in chat: yes, it fits the story, which is told in gestures and light, and its horror is glowing eyes in a dark crowd; flowy helps, baggy everywhere hides the pose). Then: "Okay, make the best possible call you can on the clothes, I am on board with the shadowy figures, make them look as good as you can in that form and as expressive as possible with their movements, and distinctive atributes that are lore friendly and very obviously separate the two."
- **The shadow look** (`makeShadow`, the shared `SHADE`, dress.js): the ink figure's law (near-black, a crisp rim from the moon and the fires) on the dressed bodies, plus a faint edge on the moon's far side (0.3) so a shape always closes. Colour only in the light: the rim takes the colour of what it lands on (a dark cloth's edge lifted to show its hue); the dark keeps 2% of it (a cream shirt is about 13% warm grey, black trousers nothing); a flash lights its own side in their colours with a hard edge (a flat fill made grey mannequins).
- **Removed** (the losing looks, AGENTS §7): the night cel (the camera key, the coloured shadow), the ink outlines, the faces (`Face`, the expressions, Settings → Characters → Faces), Vee's locks at the ears (FB-088). Draw calls: Vee 67 → 38 meshes, Clyde 98 → 37.
- **The clothes: fitted at the frame, loose at the ends.** The shoulders, chest, waist and sword arm stay readable; what flows is at the ends. **Vee:** the trousers flare and trail more (flare 0.32, the hem swings up to 27 cm), the cuffs bell out and flutter, the shirt billows more; the ponytail to her waist (11 links) and fuller. **Clyde:** the henley oversized below the chest, the shirt-tail hem longer and swinging like a short coat; the hood bounces; baggier joggers; flat soft pockets (they read as boxes).
- **What tells them apart** (lore: "the hardware girl, a salvage cutter" and "the tech man ... salvaged kinetic-field rigs"): **Vee:** her white scarf back, her one bright thing that moves, gold with the Weight again (QUESTIONS 133); her cutter's goggles pushed up on her head (brass rims that catch tiny highlights; they never glow, LORE 26). **Clyde:** his teal wraps' ends brighter, resting behind his heels at a stand (they splayed on the floor like claws) and streaming on the move, gold with the Weight; his field rig on his left forearm, a gunmetal bracer with a small teal screen that fills gold with the Weight. Her bright lines ride high, his low, and his width and hood do the rest.
- **How they carry themselves** (`manner`, anims.js: a layer over every procedural pose, tuned by each hero's definition; the partner receives it in the pose): breath that follows effort (Vee 15 breaths a minute at rest, 31 after a sprint, 20 after 6 s; Clyde 12, 24, 16, and deeper), the chest swelling with it; the head on the nearest threat or the lock (Vee 57°, Clyde 31° to one at their side) and into a turn; the lean into a turn (Vee 8°, Clyde 5° on a run curving at 1.4 rad/s); the lean into a start; the chest carrying on past a hard stop (6.7° forward, then 2.4° back). **Clyde runs tall** (sprint lean 19° against Vee's 38°, head up): the hunch was the shared sprint pose plus his hood on his upper back (CS-189). **His own idle:** at rest with the pistol and nobody near, he brings his left forearm up and reads his rig.
- **Dev:** new `dev/scenarios/heroes-manner.js` (the numbers above, close-ups, each from the play camera), a `manner` check, the movement state reset on a restart; removed the scenarios of the losing looks (`heroes-light.js`, `heroes-tones.js`, `heroes-look.js`, `heroes-looks.js`).
- **Checked:** `node dev/check.mjs`: 34 passed (new: `manner`), the 2 known warnings (clips CS-154, determinism CS-170). Both heroes from every side in every kind of move (`heroes-review.js`), full-size frames (`heroes-hero.js`), the close-ups and measurements (`heroes-manner.js`). Cost on the Mac: about 0.27 ms a hero a frame (as before), about 9,000 triangles. **Not checked:** played by hand; phones; co-op on two machines (the partner wears the same figure; its breath runs on its own clock); the eye close-ups aren't built (CS-190, a mockup first).

## 2026-10-03 · The characters' approach, reconsidered (CS-006: research and a mockup)

- **Asked:** "Vee still looks half decent, save for her weird hair coming around her ears... but Clyde, especially his face and hair look god awful... I don't think expressions are working at all... we need something different, some stylized solution that makes them work... And both their animations continue to look much worse now that they are much more humanoid... Clyde hunches too much when sprinting etc... forget how I told you to make them look, and how our current implementation works... cuz we need to do alot more characters... Do some reasearch, ask me questions... We need to figure out our approach first."
- **Research** (RESEARCH "Characters: how others make simple figures look alive", with sources): Superhot took its faces off because they "gave too much definition"; Playdead's figures are faceless and alive through animation; Journey's emotion is in the cloth; Ape Out's silhouette took "a lot of time and experimentation"; Hollow Knight's masks; Sable's lines; Ōkami's ink; Guilty Gear Xrd "competing with anime" with a dedicated team; Overgrowth's fluid motion from 13 keyframes; Rain World's paper dolls; McCloud's "amplification through simplification"; the uncanny valley of motion; VRoid and three-vrm.
- **The diagnosis** (CHARACTERS §0): the drawing outran the motion (procedural motion reads on an abstract figure and is judged as human on a human one); faces and hair need an artist or a tool; the poses were made for one body (Clyde's hunch); and whatever we pick has to make a new character cheap.
- **Four options** (CHARACTERS §0): shadow shapes (recommended), masks, anime models from a character creator (VRoid), brush ink; plus what applies to any of them (a posture per hero, CS-189).
- **A mockup, nothing in the game changed:** `dev/scenarios/heroes-looks.js` plays the same moments for both heroes in four looks (now; the old ink; the outfit shapes in shadow; the same with colour only in the edge light). Sheets: `dev/shots/looks_vee.png`, `looks_clyde.png`. The shadow shapes read better than both; the old look's real star was the white scarf; Clyde's hunch is in every look.
- **Checked:** the mockup runs without errors on the Mac (Metal). **Not checked:** masks, eye marks and anime models weren't mocked; nothing was played; phones not measured (nothing shipped).

## 2026-10-03 · The heroes, second pass: back in the dark, drawn, moving (CS-006)

- **Asked:** "I take back everything I said about their figures, please do whatever will look best, that looks horror. Skin tones are good, the clothes also translate very well, all be it the purpose of clothing is to make them look better, and now they look considerably worse... Clyde's hair just look like a bowl, his hood doesn't work, both of their proportions are off and the animation flaws are more obvious than every... Also a bug, Clyde's gun stopped upgrading it seems like... Vee's hair looks good, could be longer. Her pants could be flowy?? Shirt could pull a little at high speeds?" "you made the call yourself to make them fully dark to give the feeling of the animation being as pretty as it ended up being... Still do that, be creative, take my ideas, but be still smart enough to pull it off in the best way possible." Then: "Please review each model from every angle ... I don't care much for realism, but I do care for it looking stylish, fluid and animated".
- **Why the first pass failed:** fully lit, flat-coloured bodies show every lump, seam and pose flaw that the ink silhouette hid. So the dark comes back and the colour becomes something the light finds.
- **The night cel** (`SHADE`, dress.js; compared four settings from the play camera and the front, `dev/scenarios/heroes-light.js`): a coloured shadow (a quarter of the colour, tinted toward night blue, never near-black), a dim hard-edged key that rides with the camera (so a figure reads from any side), the moon catching the tops, and the rim, tinted by what it lands on. **Faces are lit evenly** (an anime face has no half in shadow: the first try put a dark "beard" under every jaw). **Ink outlines:** every part drawn again, its back faces pushed out a few millimetres in near-black, the drawn line round a cel figure.
- **Cloth that moves:** loose rings ride on springs (they lag, swing, and trail behind at speed): Vee's trouser legs (fitted at the hip, then flowing, flaring and rippling as she runs), her shirt (billows on the side away from her motion; the open front pulls back), Clyde's hem and hood (sway and bounce), a little in his jogger legs. Vee's ponytail is longer (to the middle of her back, 9 links) with a lock at each temple; all ropes start where they hang.
- **Shapes:** smaller heads with a jaw (Vee's narrowing to a point, Clyde's square), shorter necks, rounder torsos; Clyde's sleeves sized to his arms (they ballooned past his chest), heavier legs, his hair in swept-back spikes with a few over the forehead (it was a bowl), his hood a thick roll round the neck falling to a point between the shoulder blades (it was a lump); Vee's trousers wide but not a bell (her boots show), her camisole a little higher. The torso's spine follows the pelvis, not world up (it would have knotted in the wheel's flips). The afterimages and the body blur take each hero's dressed shape (they were the ink figure's thin capsules).
- **Clyde's gun "stopped upgrading":** it was climbing (checked with real parries), but a hit cost half your Weight in rungs, and a parry earns one rung but ~1.5 Weight, so one hit took more rungs than the parries had earned and the gun hardly left the pistol. **A hit now costs the same share of the ladder as of your Weight:** half (36 → 18), all of it through a charge.
- **Reviewed from every side** (`dev/scenarios/heroes-review.js`: each moment held and photographed round the hero): standing from eight sides; running, sprinting, the jump's peak, a dash, a slide, strikes (Vee's string, Clyde's gun-fu and a shot), a parry, a hit, a charge, the Spree's spin, from four.
- **Checked:** `node dev/check.mjs`: 33 passed, 2 known warnings (`clydeLadder` now expects the share rule). 0.25 ms a frame per hero on the M4; Vee 67 meshes and Clyde 98 with their outlines.
- **Not checked:** played by hand; the phone; co-op with two tabs; Vee's wheel in the review (the flyer wasn't caught: a scenario problem, not the model); the clips that clamp (the bust and the arms in the tightest stances).

## 2026-10-03 · The heroes dressed: skin, your outfits, faces (CS-006, first pass)

- **Asked:** "For starter they need to be skin colored, not pitch black. Secondly, me and my wife have selected clothing for both of them. So I want to perfect our character models with these cloth designs to the best possible extend you can pull it off." "can we do smiles? Can we do eyes? Like stickman eyes?" Vee's boots "like 2B's from Nier Automata, except not as long, so they terminate at her ankles"; Clyde's shoes as in the reference, "with long ribbons tailing behind them"; "Make vee quite busty, and exxagerated on the hips, and clyde extremely wide in frame, like David after Episode 6 in Cyberpunk edgerunners, big buff guy". (And earlier, FB-070, the soft body: "one full soft body with bones ... and then clothes on top".)
- **A new body** (`js/dress.js`, `HeroFigure`): each limb and the torso is one continuous surface lofted through the joints the rig already solves, every frame (rings along the chain with their own radius and shape; the elbows and knees rounded), so nothing seams at a joint and the rim runs in one line. The torso is a profile from the crotch to the neck (width, front and back depth, a bust and glutes as lobes), twisting from the pelvis to the chest. Clothes are the same kind of surface, shaped as the garment; only the skin that shows is skin. 0.17-0.22 ms a frame per hero on the M4, ~5,300 vertices, 33-36 meshes.
- **Shading:** a cel material: two tones from the moon (the shadow side a cool fraction of the lit colour), the fires' warm edge, the hero's rim on top, patent leather's one hard highlight; lights out, the ink frames and the parry's flash take it like every figure.
- **Vee:** busty, the hips exaggerated, a narrow waist. The cream cropped shirt: a spread collar, open down the front in a deep V to a fitted band with two snaps, the elbow sleeves gathered into wide turned-back cuffs, over a cream camisole with a sweetheart top. Black wide-leg trousers: a high waistband with three buttons, fitted at the hip, front pleats, widening to the floor, the hem hanging level and just off it. Glossy black heeled ankle boots (2B's, cut at the ankle). Long dark hair swept back into her ponytail.
- **Clyde:** a bigger build (shoulders 0.235 m from the neck against 0.18, taller, thicker arms, a cable forearm, a thick neck) with sloping traps and round deltoids. The navy linen hooded henley: the hood down on his back, a three-button placket with skin in its V, drawstrings, the sleeves rolled to the forearm, a curved shirt-tail hem. Black cargo joggers: baggy, flap pockets on the thighs, long ribbed cuffs. Teal cloth wound round his shins over grey slip-on shoes, the wrap's ends trailing behind (ropes: they lie on the ground standing and stream behind him running). A short crop.
- **Faces** (Settings → Characters → Faces): stickman eyes, brows and a mouth drawn on the head, changing with play: neutral, fierce in a fight (brows down, teeth set), a smirk just after a parry, happy on a deep streak, pain when hit, eyes shut charging a Counter, tired at low health, X X when down; a blink every few seconds (on the game's clock: never `Math.random`, CS-170).
- **The old look stays:** Settings → Characters → "Ink silhouettes" (enemies keep it). The scarf and the coat tails aren't part of the outfits, so a dressed hero doesn't wear them; the Weight's gold, which used to stain the scarf, now glows in Clyde's trailing wraps (Vee: QUESTIONS 133). The body blur smears a dressed hero in their own colours.
- **Fixed on the way:** the single-file build (`dist/`) exposed `GUN_FORMS`, removed in the last pass, and would have failed at start; `check.mjs` now fails on any exposed name that no longer exists.
- **Checked:** `node dev/check.mjs`: 33 passed, 2 known warnings. Frames looked at (`dev/scenarios/heroes-look.js`, `heroes-feet.js`, `heroes-tones.js`): both heroes from six sides standing, running, attacking, hit; the faces up close (neutral, fierce, parry, hurt) and every expression drawn flat; the feet, hands and the wraps' ends standing and running; six skin tones each; the ink look still working.
- **Not checked:** played by hand; co-op with two tabs (the partner wears their hero's body: written, not run); the phone; extreme poses (the wheel, the Zenitsu crouch, level 3) for clipping between the bust, the arms and the sleeves; the cutscene test's figures (still ink); the faces at gameplay distance on a small screen.

## 2026-10-03 · Clyde's gun ladder, the Spree and the Dome (CS-178, part 2)

- **Asked:** "gun's level should follow the streak, and however much weight you loose on hit, it drops u by that much"; Shion's ultimate ("I love her ultimate! ... We need something like that!", with footage) and the dome ("goes around in a dome circle really fast and shoots from all directions for like 5 seconds"); "redo counter charge animation, cuz it doesnt make any sense for the gun to be charged like that". Then, mid-pass, the arm idea ("all the ranged weapons are just his arms ... for gigaflare ... a bunch of canons build around both of his arms") with Gigaflare footage, and the answers: the Sun Gun tops the ladder, Gigaflare becomes his biggest Counter, the arm is "a rig he built", the arms come next pass.
- **The ladder** (clyde.js `GUN_LADDER`, `Gun.setLevel`): a rung per parry (the streak's count, through a new hero hook `onStreak` in `Combat.gain`); a hit takes off as many rungs as the Weight it costs (`onHitLoss`, from `Combat.breakStreak` and from a hit that breaks a charge, which costs all of it). Forms: **pistol** 0-9 (as it was), **shotgun** from 10 (6 shells, 9 pellets, 0.62 → 0.36 s a blast and 7 → 11 a pellet across its band), **sniper** from 30 (5 rounds, through everyone in the line and their guards, 80 → 130), **Sun Gun** from 50 (4 charges: a click fires a quick beam, a hold fires the full one, the Counter's beam made smaller; 55 → 95, best at rung 80). Each form has its magazine and reload; the gold reload works in all of them. A change of form is a beat on the move (the gun unfolding, its name, its own sound up; a new `gunFold` down). The rung each form starts at is a slider (Playground → Tuning → Clyde); **N** in the Playground gives ten parries' worth.
- **His Counters** (E, the Weight ladder): **the Spree** (Weight 6-15): three beats, each on a press of attack or dash: a 0.24 s dash of up to 10 m where the crosshair points (into the enemy it's on), a 0.6 s spin with both guns straight out to his sides hitting everyone within 7.5 m as each gun passes (once a pass), a held gun-kata stance, then the next; the last ends in a pillar of light that throws everyone near up into it. **The Dome** (16-21): he springs onto a dome of light round the fight and runs its rim at 17 m/s (twice round in five seconds); push along it to go round (and turn back), in or out to tighten or widen it, jump to hop; hold attack: the right gun fires where the crosshair is, the left at each enemy inside in turn. The camera frames the fight on your own yaw and pitch (a new `Cam.focus` point; it never turns) and glides home. **The Sun Gun** (22+): exactly as it was, until Gigaflare replaces it (CS-188). First person steps out to third for a Counter and back after.
- **His charge** (the gather, a new hero hook `gather`/`gatherPose`/`gatherTint`): no sword stance. Feet planted, the coming Counter's gun out and braced (the twin guns crossed for the Spree and the Dome, the Sun Gun at the hip), turning to the crosshair, and light from the air streaming into the barrels in that Counter's colours (cyan, gold, pale gold).
- **Fixed on the way:**
  - The enemy gunner's rifle aim pose had been Clyde's one-handed pistol pose since 2026-10-02: both were named `A.G_AIM` and clyde.js loads later. Clyde's is now `C_AIM`, and `node dev/check.mjs` fails on any pose, clip or attack defined in two files (a new static check, `names`).
  - Any hit on an enemy whose guard was broken froze the world for 60 ms; a stream of rounds (22 a second in the Dome) held it frozen 60% of the time. A round from a stream (`light`) no longer freezes the world (the double damage stays).
- **Sounds:** eight new, synthesized on the kit and levelled offline against a sound of their kind: `gunFold`, `sunShot`, `spreeIn`, `spreeDash`, `spreeSpin` (one voice for the whole spin, three chains), `spreePillar`, `domeRise`, `domeEnd`.
- **Removed (superseded):** the timed Counter guns (the Scatter, the Long Shot, Twin Storm) and their table `GUN_FORMS`; `dev/scenarios/clyde.js` (it only tested them).
- **Checked:** `node dev/check.mjs`: 33 passed, 2 known warnings (clips; determinism CS-170). New check `clydeLadder` (each rung fires and hurts; the shotgun gets faster through its band; a hit with 10 Weight: 36 → 31; a hit through a charge of 8: → 23); `clyde` now plays the Spree, the Dome and the Sun Gun and checks nothing is left behind (no Counter, no framed camera, no Dome state). `dev/scenarios/clyde-ladder.js`: pistol −45 in 3 shots, shotgun −189 in 3 blasts, the sniper −480 to the one in front and the one behind, the Sun Gun −275 to both; the Spree hit all three targets (−320, −169, −399); the Dome −129/−92/−129 in 3 s; 3 parries → rung 3. Sound load in the Dome with eight enemies: 4.9% of the audio thread (`akimbo-audio.js`). Frames looked at: the ladder forms side-on, the charges, the Spree's beat (dash, spin, stance) and the Dome from the player's camera with the HUD (`clyde-counters-view.js`).
- **Not checked:** played by hand; the Dome's framing on a small or tall screen and on the phone; co-op (a partner sees his form and position, but not the Spree's or the Dome's own body); the Spree and the Dome against a flying enemy; the arms (next pass).

## 2026-10-03 · Tombaugh is physical: break, climb, explore (CS-185)

- **Asked:** "The quality is dogshit, its waay too dark, its not destructible." "I want beautiful environments, that are fully destructible, extremely fun to explore with out movement options and make sense in the context of our existing systems. Study the lore, storyboard, Project_0 deeply and build accordingly! DESTRUCTIBLE, REACTIVE, FUN ENVOIRNMENT!"
- **Problem:** CS-177 drew decorative instanced boxes and separately made permanent collision. None of that architecture was registered with the destruction system. Dark materials hid the routes. The user rejected that pass's environment quality.
- **Built:**
  - `js/town.js`: a shared physical architecture kit for all ten districts. Each visible panel has health, collision and support relationships. Draw calls remain batched by shape/material. Towers have hollow rooms, breakable glazing, floors, roofs, service terraces and roof equipment; they are no longer filled blocks.
  - Sword cuts, ordinary gun rounds, breaker rounds, thrown bodies, enemy projectiles, dives, slams and Counters reach the same architecture. Destruction removes collision as well as the visible panel. Beam/line damage queries its swept path. Pavement and ice open real holes into a **6 m service bed**; the underlying foundation remains the finite floor of the level.
  - Supports carry balconies and upper floors. Removing them cascades through dependent pieces, including attached signs and lights. Some falling pieces use the existing **parryable debris** system. Pressure vessels rupture after **0.38 s**, damage nearby panels, and throw **8 parryable fragments**. They are pressure hardware, not personal reactors.
  - Street → service terrace → roof routes, stairs that carry a run, long wall surfaces, grappling crossings, slide-height service passages and elevated launch points for dives. Glazing can be smashed by movement above **17 m/s**; structural walls remain available for wall-running.
  - Brighter material values, bevelled edges, inset window frames, coping, pipework, equipment, actual lamp/sign light on nearby surfaces, warm/cool local colour, and distant service buildings. All light still obeys the parry blackout. Settings: **Town visibility** and **Town reflected light**, alongside Things that break / Rubble that stays.
  - Distinct spaces from the story: the chapel's warm nave and antenna tower; neon approach; club mezzanines, bar and breakable service wall; garage benches, loft, jar and Stuxnet print; salvage stacks and crane; market canopies; outer shielding's two-metre braces and retired panels; **heart-shaped frozen pools** and linked resort roofs; grounded port lounge; quarantine street barriers. Detailed rationale and routes: `docs/ENVIRONMENTS.md`. No plot or Project_0 canon changed.
  - Co-op **protocol 11**: guest requests damage, host resolves health and support collapse, both apply identical broken-node IDs. Joining/reconnecting receives the current damaged architecture. Retry restores panels, stairs, lights and collision.
  - Found while connecting the gun: `World.raycast` returns `d`, but Clyde read `t`, producing invalid endpoints when a shot hit scenery. Fixed the gun's read.
- **Checked, kept brief at the user's request:** syntax, startup/visual captures, a short input scenario, and one focused two-client architecture check. Actual attack input opened the club wall with both heroes (Vee: 3 panels, Clyde: 1); an impact/crater removed 86 pieces and lowered ground from 0 to -6 m; a vessel emitted 8 fragments. Running up the chapel stairs reached 3.65 m in 1.8 s; destroying a step removed its slope collider. Guest damage matched the host; a reconnect snapshot restored the same damage; no frame errors. Inspected gameplay-height chapel, garage, resort and before/after club frames. These measurements precede the final small dressing/ground-joint corrections where applicable.
- **Not checked:** a full regression sweep, physical iPhone frame rate, prolonged destruction across a full campaign, or co-op on separate machines. No baseline updated. Procedural panel destruction is not arbitrary mesh fracture; rubble is bounded by the existing setting, and the deep foundation is fixed. The final story scenes and AI companion are still separate work. Environment quality awaits the user's play; it is not marked approved.
- **Working preference:** "You are wasting faaar too many tokens in testing, just focus on building systems for now." This pass prioritised construction and used bounded checks, not a broad test campaign.

## 2026-10-03 · Clyde, a free-aim shooter (CS-178, part 1)

- **Asked:** "No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock. Constant crosshairs. A very shooter as shooter." And first person: "I want both TPP and FPP options".
- **Built:**
  - **The crosshair is the aim.** A small cross in the middle of the screen, always there (wider for the shotgun and the twin guns, warm over an enemy); the rounds and the reload bar sit under it. Each frame the camera's line through it finds the first enemy or wall, and every shot goes from the muzzle to that point. Anything between the camera and Clyde doesn't count; something right in front of him does.
  - **No lock of any kind** for him: no hard lock, no soft lock, no aim assist (his definition: `lock: false`).
  - **He faces his crosshair, his legs go where you push:** the run's stride is turned toward his motion, so he strafes, sidesteps and backpedals with the gun on target, the hips going some way with the legs and the chest staying on the aim. A sprint faces the run.
  - **Over his right shoulder,** a little closer than Vee's camera, with the aiming pitch range.
  - **First person on the middle mouse button** (his has no lock to put there): the view from his eyes, his head out of the way, the gun out at arm's length in the lower right of the view, the same crosshair. The camera never turns by itself.
  - **Gun-fu takes the nearest enemy within arm's length in front of him,** not only one under the crosshair: a strike a step away shouldn't need the crosshair exactly on a body (a shooter's quick melee).
  - The hero hooks grew three seams: `postUpdate` (after the move), `lock`, `cam`.
- **Found while testing:** the crosshair's line started at a fixed distance from the camera, so an enemy right in front of Clyde could be skipped. It now starts just before Clyde himself.
- **Checked:** a new scenario `dev/scenarios/clyde-aim.js`: two swordsmen side by side. Crosshair on A: A −60, B 0; on B: B −60, A 0; between them: nothing; in first person on A: A −45 (3 of 3). No lock after the middle mouse; first and third person frames; a strafe sheet from the side (right, left, backpedal, forward). The `clyde` check now aims through the crosshair (`aimCross`) and passes: shots −45, gun-fu −33, every form hits. 30 checks pass.
- **Not checked:** played; on a pad or a phone (no aim assist there yet either, as asked); first person with every form.

## 2026-10-03 · More sounds again, the old dragon gone, a task for Codex

- **Asked:** "Sounds bug is addressed, but it also doesnt have as many sounds as it used to I feel like"; "there's alot of testing logic still in the game, like switching versions of the dragon etc when we have clealry settled on one already, make sure the AGENTS mentions cleanup after feature completion"; "if you can give me or codex directly a task to delegate that way you can both work together in harmony".
- **Sounds (CS-183, a fix to the fix):** the cache folded any repeat of a sound within 12 ms into one louder one. On a 120 Hz screen frames are 8 ms apart, so even the next frame's repeat was lost: two enemies cut back to back, two swings, two chips. Now up to three of one sound play together (25 ms) before the rest fold in. An enemy's tell is never folded (each one is a read). Six takes instead of four, and each play a little louder or softer (±1.2 dB, no resampling, so nothing dulls). Checked: the cached sniper still equals live (29.08 / 29.10); a round costs 8 nodes, not 71.
- **Cleanup:** the original Flame Dance is gone (the new one was approved: "10/10 the new dragon is FANTASTIC"). That's its dragon (~130 lines), its four sounds, the two settings (ribbon dragon, new sounds), N in the Playground and its menu button. **AGENTS §7:** when the user settles one version, the next pass removes the others. **BOARD "Still to be settled":** the switches left (classic damage numbers; Cached sounds). Kept on purpose: Classic sounds and the level 3 press mode, which are choices.
- **Codex:** `docs/tasks/CODEX_CS-181_SHAPED_DESTRUCTION.md` hands it destruction that follows the attack's shape (CS-181, then the katana, CS-180), with the files that are its and the ones that aren't. **AGENTS §12, "Two agents in one repo":** claim the card, brief in `docs/tasks/`, stay in your files, take the next free card number, rebase and re-check before pushing, no stale worktrees.
- **Checked:** 31 checks pass, 2 warnings (clips, determinism).

## 2026-10-02 · Clyde, designed (a proposal: CS-178, CS-184)

- **Asked:** "Why can't I aim the gun? I want both TPP and FPP options", "The animations across the board need to be redone for a gun first character", "We might also need to rethink the counter system for a gun"; then the user's answers: "parry has to be a consistent key"; the gun upgrading "as the parry count goes up ... and then we need counters on top of it ... the character goes around in a dome circle really fast and shoots from all directions for like 5 seconds"; "redo counter charge animation"; "both players need to be on field at at all times, and then on V you just swap the character like FF7 remake series"; and their GPT report on gun-fu.
- **Written, not built (GDD 3.7b):** the parry one key for both, Clyde always aiming (no aim button), first person on T. The gun grows with the streak (shotgun at 10, sniper at 30, twin guns at 50, each getting better through its band; a hit drops it a form). His Counters: the Dome (the user's idea) and the Sun Gun, kept as it is. A gun's own charge. His own animation set from Center Axis Relock and gun kata, shown as sheets first. Both heroes on the field, the one you're not playing fighting modestly, FF7 Remake's way, V to swap. The build order.
- **Research (RESEARCH "Clyde, gun-first"):** the report's claims that matter were checked again (its citations have no links). Verified: FF7 Remake's switching and its slower gauges for the allies, Bullet Climax, Rain Storm, gun kata, Control's modular Service Weapon, Center Axis Relock, Bleszinski on active reload. Said plainly what the design doesn't use.
- **Questions:** Q121-124 answered; Q125-128 open (the aim, the ladder's rule, where the Sun Gun goes, the swap in co-op).

## 2026-10-02 · The audit: nothing fills the lens, a restart is a clean slate (CS-179, part 2)

- **Asked:** "watch everything shipped on 10-01 and 10-02 in real play and fix what I find" (the plan the user agreed).
- **Watched:** a full fight as each hero (`dev/scenarios/audit-fight.js`: six mixed enemies with their own AI, guards and attacks, the whole screen as you see it every fifth of a second, tiled into sheets). Vee: run in, the string, a launcher and the air string, the wheel at a flyer, a brawl, a Counter, level 3. Clyde: shots, running and jumping shots, gun-fu, a breaker, an empty magazine and both reloads, then three forms. Also every feature scenario from both days: blur, body blur, breakables, walls and craters, chips, the empty wheel, level 3 from the side, the ink frames, Clyde's models, the campaign. **No errors anywhere.**
- **Found and fixed:**
  - **A lamp's head beside the camera filled a fifth of the screen** as a flat orange disc. Posts already faded when they stood *between* the camera and you; one right beside the lens, off that line, didn't. Now it fades there too.
  - **A body the camera came to rest beside filled a corner of the screen** (the dead stay now, CS-167). A body at the lens steps out of the picture and comes back when the camera moves on. Only the dead: a live enemy there is a threat you need to see.
  - **A restart carried things over:** the hero's clock and when it last parried, dashed, stepped or mended; the next parry's side and variant; a backstep; the stride's phase; the camera's roll and idle timer. A retry's first parry could play unlike the first run's. A fresh start now resets all of them (`Player.init`, `Game.begin`), and the restart check that warned about seven leftovers reports none.
- **Found, for Clyde's design (CS-178), not patched:** the body's shared moves still assume a sword when you play him. His heavy parries use Vee's two-handed brace, the superhero landing plants a blade, a fight's end plays the blood flick with sparks off a blade he hasn't got, a read dodge gives Vee's draw-cut, and the Counter charges in her pose. They're the checklist his own animation set covers.
- **Found, not fixed (CS-170):** why repeat runs of a test differ. The game draws from the same random numbers as three.js, which takes four for every new 3D object's id, and as the title screen, which draws for however many real frames it gets. So the first fight in a page, which makes things for the first time, shifts every random thing after it. The fix is a random stream of the game's own. The determinism check still warns; its detail now shows both results.
- **Checked:** new check `nearLens` (a body and a lamp at the lens step out, and come back); `restart` passes clean; 30 checks pass, 2 warnings (clips, determinism). The fingerprint is the same run after run (3 of 3; a warm-up nobody records takes the first fight's firsts).
- **Not checked:** played. Live enemies near the lens are left as they are, on purpose.

## 2026-10-02 · Each hero a definition, not patches on Vee (CS-179, part 1)

- **Asked:** "Is the codebase too much of a mess for u to handle? Do you need to do some passes to get shit under control?" Then, agreeing the plan: "Consolidation pass (CS-179). Make each character a proper definition (moves, poses, controls, Counters) instead of patches."
- **What was wrong:** Clyde was wrapped round Vee. clyde.js replaced `Player.update`, `Player.render`, `Player.init` and `Partner.render` with wrappers, and "is this Clyde?" checks sat in six files (the attack button, the charge, the parry pose, the arms, the blade trail, the Counter, the HUD). Every one of his bugs came from that seam, and a second gun-first character, or both heroes on the field (CS-184), had nowhere clean to go.
- **Built (no change in play):**
  - **`js/heroes.js`:** a hero is a definition, and the one body reads it at its seams. They are: what a press of attack does (`offence`), what holding it does (`hold`), what runs first (`preUpdate`, Clyde's gun reading its own presses), which pose catches a blow (`parryClip`), what rides on the pose (`pose`), what's in the hands (`render`), whether a blade leaves a trail (`blade`), what a Counter becomes (`counter`), its own HUD (`hud`), its state at a fresh start (`reset`), and taking it up or putting it down (`enter`, `leave`). `Player.def` is the hero being played; `Player.setHero(id)` switches (it was `Gun.setHero`).
  - **`js/vee.js`:** Vee's definition and her whole moveset, moved out of player.js unchanged. That's the strings and every branch off a press (finisher, wheel, catch cut, air lunge, blink, follow, spin cut, dash and sprint cuts), the charged draw-cut, follow, drag slam, level 3, the beams and the finishers. player.js went from 1,646 lines to ~950: the body both heroes share.
  - **`js/clyde.js`:** his definition replaces the four wrappers. The partner's puppet (net.js) reads the same definitions, so a partner playing Clyde holds his gun and draws no blade trail, through the same code.
  - AGENTS: "Never write `if (hero === 'clyde')`: add a hook." The board's code map lists every file again (campaign, Clyde, breakables and the cutscene were missing).
- **Proved unchanged:** a new fingerprint, `dev/scenarios/fingerprint.js`. It plays a fixed script for both heroes (Vee's string, launcher, charge, level 3, wheel, parries and a Counter; Clyde's shots, gun-fu, breaker and reload, a form and parries) and folds every frame's body, pose and every enemy into a hash per segment. **All 12 segments are identical before and after.** Making it repeatable found two things worth knowing (CS-170):
  - the title screen runs for however many real frames it gets before a script takes over, and every frame draws random numbers (rain, embers), so the playground is built from a different place in the sequence each run. The harness can now start the sequence over (`__reseed`);
  - three.js draws random numbers for every new 3D object's id, so building anything earlier or later (Vee's figure used to build Clyde's five guns on its first frame, unused) shifts every random thing after it.
- **Checked:** 28 checks pass; the partner and the player hold the right weapon for each hero, both ways (pistol, the two SMGs in akimbo, the katana, no trail on Clyde).
- **Not checked:** co-op with two real machines (the partner's path was checked in one page).

## 2026-10-02 · A storm of rounds can't choke the sound (CS-183)

- **Asked:** "Audio is still bugged, akimbo machine gun is the perfect example, as soon as too many audios play, the game lags and then the audio goes mute." (And approved: the Sun Gun, "IT'S LOVELY!", and the quick reload. The rest of the message, Clyde's design and the party, is CS-178 and CS-184.)
- **Measured first** (`dev/scenarios/akimbo-audio.js`: Twin Storm into eight enemies with the live audio running, every call into Sound recorded with its game time, then the same stretch rendered offline to time the audio thread; on the Mac's M4):
  - every round made three sounds (the shot, its impact, the enemy's own hit); a new-set sound builds its own glue chain, a 2x-oversampled shaper and a compressor of its own, ~25-40 audio nodes;
  - **~920 audio nodes a second and 35% of the audio thread** with eight enemies; the shotgun 27.5%, with eighteen sounds starting in the same instant per blast; Vee's busiest sword fight 4.5%. A slower laptop's audio thread can't keep up with that, and the browser then plays silence;
  - `dev/scenarios/sound-cost.js` times every action in both sets: at 20 a second one action alone costs 10-50% of the audio thread.
- **Built:**
  - **Sounds asked for many times a second are cached** (`HOT` in audio.js: the gun's 15, the enemy's hit, death, block and swing, steps, dashes, glints, chips and prop breaks). Each is rendered once, offline, in four takes: the same synthesis through the same chain, each take its own roll of the dice. It then plays as one buffer: a source, a gain and a panner, plus its send to the rooftops. That's ~5 nodes instead of ~25-40. Pan, the Echo setting, the master compressor, the duck and the world's muffle stay live. The first call of each plays live while its takes render. `Sound.prebake` renders the fight's sounds at every start, and Clyde's when you switch to him.
  - **Cached = live:** three things made a take differ, all fixed and measured. The slap off the buildings follows the Echo setting but goes to the dry bus, so it now has its own track. A chain built ahead and left waiting started 1 dB louder, so each take is now built at its own moment of the render. A playback-speed nudge for variety dulled the top through the browser's resampling, so it's gone (the four takes are the variety). After: **the sniper's shot (no dice in it) matches to 0.02 dB dry and at full echo**; over all 27 cached sounds the average difference is 0.04 dB, and the rest is each sound's own randomness over four takes.
  - **The same instant twice plays once,** a little louder (up to 1.6×). Past eight of one sound at once, the oldest fades out.
  - **Held sounds** (wind, the slide, the dive drone, the rush hum, the lift, the winch) sent new targets every physics step, 120 a second and mostly the same zero: ~2000 updates a second. Now they send one only when the value moves.
  - **A watchdog for the two ways Web Audio goes silent for good,** checked once a second: the clock stops while the context says it's running (it's restarted), or a not-a-number sample poisons the master compressor (a fresh compressor and limiter). F3 shows them, with the cache: `sound 28 cached (22 MB) · restores · stalls · heals`.
  - **Settings → Sound → Cached sounds** (on) to compare. "Play as Clyde" moved from Sound to Combat, its text saying R to reload.
- **After:** Twin Storm **35% → 4.3%** of the audio thread, the shotgun **27.5% → 3.9%**; the main thread's time in sound 13.5 → 8 ms a second; per round **71 → 6.6** audio nodes. The cache is ~22-26 MB, rendered in ~2.3 s in the background.
- **Checked:** new check `soundLoad` (nodes per round with the cache off and on; the sniper cached = live, dry and at full echo; no not-a-number samples through a storm); `sfx` (all 102 actions play in both sets). 28 checks pass.
- **Not checked:** heard (audio is measured, never heard here); a slower Mac than the M4; whether "the audio goes mute" had a third cause besides the overload and CS-182's death muffle (the watchdog counts on F3 will say).

## 2026-10-02 · After a Counter, the game is as it was; grapple X, reload R; the mix restored (CS-182)

- **Asked:** "Why do I loose camera control for a gun during counter?", "Why's it X to reload? Make grapple X", "Why am I permanently slowed down after a counter??", "constant audio loss, at extreme moments my audio stops working" (and items 2, 5, 6, the sword and the Star's craters: QUESTIONS 121-124, cards CS-178 to CS-181).
- **Found and fixed:**
  - **Clyde's Counter skipped the clean-up after the gather.** The gather slows the world to 55% and, from the Star's rung, gives the camera to a composed shot. Vee's Counters put both back; Clyde's never did, so after one the whole game ran at 55% for good and, from the top rung, the mouse no longer turned the camera. `Game.settleGather()` now does it. Measured after: full speed, the camera free, at every rung. (His forms' damage in the check doubled: they had been running at 0.55.)
  - **Audio:** dying muffles the world to 260 Hz, and a retry never lifted it (only the title and unpausing did), so after a death the enemies and the weather stayed smothered. Now every start restores the mix (`Sound.restoreMix`). A watchdog restores it if the master duck stays down over 1.5 s or the world stays muffled over 4 s in plain play, and wakes an audio context the browser suspended. Measured too: 40 rebuilt hits at once need ~40% of the audio thread (the originals ~14%), a reason dropouts are likelier with the new set (now off by default). Not found: anything that would silence everything for good.
  - **Keys:** grapple on X, reload on R; anyone's saved keys carried over once.
- **Checked:** `afterCounter` (Clyde at rungs 1 and 4, Vee: full speed, the camera turns, a retry restores the mix). 25 checks pass.
- **Not checked:** a long real play session with sound on (the cause the user hears may also be elsewhere); co-op.
## 2026-10-02 · Tombaugh: the first campaign locations (CS-177)

- **Asked:** "I want you to look at the storyboard and start building the main campaign, locations, areas etc."
- **Problem:** the player-facing story was still the rejected Burning Ward prototype. `Storyboard.md` describes Tombaugh, but none of its locations existed as playable campaign spaces. Read the storyboard, STORY v5, GDD, LORE and the private Project_0 canon before building. No plot decisions changed.
- **Built:**
  - **Ten playable layout blockouts:** chapel square (90 × 120 m), long streets (66 × 210 m), club (62 × 90 m), home/garage (64 × 90 m), scrapyard (104 × 130 m), lower ring (90 × 180 m), outer works (44 × 150 m), honeymoon strip (110 × 190 m), port (90 × 130 m), quarantine line (86 × 220 m).
  - Distinct architecture: chapel nave/pews, the Heart's shielding and radiators, optional street wall-runs and elevated crossings, club balconies and ramps, garage benches/the jar/Stuxnet print, salvage gantries, market stalls, containment braces every 2 m, empty hotels/pools, departure seats/gates, staggered barricades. Buildings are preliminary static geometry; loose crates use the existing breakable system.
  - **New campaign**: square → long streets → club → home. Five walking dialogue lines from the storyboard. At the bar, F/tap **Wait at the bar · 00:17** skips to the outbreak. Two placeholder combat waves: **8 + 6 enemies solo**, **12 + 10 in co-op**, with at most 6/8 alive together. Existing enemy models and combat; blue eye glints. The service exit becomes usable when the fight is over.
  - Entrance/encounter checkpoints, retry and Continue. A separate versioned campaign save; exploration never overwrites it. A colony clock and world clocks; it runs in real time, pauses solo, and is synchronized from the host in co-op. The bar interaction is an explicit prototype time skip, not the final dance.
  - **Explore Tombaugh** on the title and campaign pause menus: visit all ten districts, then walk to their exits to continue the location tour. Later districts are layouts only, clearly labelled in progress. One district loaded at a time; repeated architecture uses instancing, materials/textures disposed on leaving.
  - Co-op from the start: host owns progression/spawns; both players must be alive at the exit; either can request travel/retry. Joining follows the host. `NET_PROTO` **10**. Guest progression stops if the host disconnects, with reconnect/retry guidance.
  - The title backdrop is now chapel square. The old rooftop night remains dev-only for existing harness coverage. Arcade and Playground stay available.
  - Found during phone checks: the performance display called `toFixed` on an uninitialized dynamic scale; it now shows the base scale until the first measurement.
- **Checked:**
  - `node dev/check.mjs`: **25 passed, 4 warnings, 0 failures** in the final run. Three existing warnings: clip IK/contact findings, determinism's first run, restart state carryover. After changing the initial title world, the Thunderclap damage sample moved **266 → 531** (baseline warning); no Counter code or damage values changed. A different shared random state from world construction is the suspected cause, not yet isolated. **The baseline was not changed.** Before the title change, the suite was 26 pass / 3 warnings with the baseline matching.
  - New `campaign` check: all ten spawn/exit points, a ground route with body clearance in every district, 14 enemies through both solo waves, escape/home, saved Continue, retry after combat, exploration preserving the campaign save, pause clock/HUD cleanup, switching modes and phone performance display initialization.
  - `node dev/campaign-coop.mjs`: two real local WebRTC clients; guest joins, host cannot abandon partner, guest-triggered travel, replicated enemies, guest damage applied on host, host and guest retries, clock difference **0.05 s**, no frame errors.
  - `campaign-play.js`: both heroes walked **43.4–43.6 m in 6.1 s** through the street and jumped. Ten seconds of club combat with ordinary inputs, live AI and guards: Vee finished at **62 HP**, Clyde at **100 HP**, one parry each, no errors. Looked at walking/jumping frames and combat contact sheets; this is not a complete player-clear of the chapter.
  - Looked at desktop location captures, the location menu and **852 × 393** landscape touch UI. Six district views measured **44–53 total draw calls**, **1.2k–6.4k triangles**, including post passes, on the Mac GPU. The harness has a fake clock: **these are not measured hardware FPS**.
- **Not built / not checked:** montage, dance/crowd/changing score, separation/reunion/healing scene, breaking the escape wall, Rafe's street scene, the oath scene, solo AI partner, later chapters/bosses/finale, story unlocks, secrets/rewards, chapter records, full destructibility of architecture. The opening is a traversal/combat skeleton, not the finished chapter. Full street art and world geography need the user's playtest. No physical iPhone performance, two-MacBook internet session, gamepad play, audio audition or full chapter clear by a human checked. No new story music/SFX authored. Existing movement/attacks/Counter feel left intact.

## 2026-10-02 · The original sounds back; Clyde's bugs fixed (CS-176)

- **Asked:** "Can u take away the new sfx except charge basic lvl 3? Also jesus did u test anything before u shipped it to me to test!? the Clyde is so buggy"
- **Sounds:**
  - "Classic sounds" is the default again, and a one-time migration flips it for everyone who had the new set.
  - Level 3's four sounds play the same in both.
  - Clyde's gun keeps its own sounds in both (before the new set there were none; the stand-in was a distant enemy's shot).
- **What went wrong:** Clyde was checked by scripts that measured damage and ammo, and by still poses. The checks switched enemy guards off and never watched him move. Watching him in ordinary play (idle, running, jumping, sliding, reloading, attacked, every Counter) found:
  1. **His arms were Vee's sword poses** except for an instant at each shot: the pistol trailed behind him running, and was held two-handed like a katana standing. Now `Gun.pose` gives him his own hold every frame (low ready, aimed and pitched at the target, the kick on top, each form its own carry). It hands over to whips, kicks, parries, hits and the gather.
  2. **Clicks during the cooldown were thrown away** (0.17 s between pistol shots, longer for the forms and right after a transform), so fast clicking dropped shots, and a form's first presses did nothing. Presses are now kept for 0.25 s until the gun can answer. 20 clicks in 2 s now fire 12 shots.
  3. **A standing swordsman's guard stopped every round** (an idle swordsman is always guarding). A guard now halves a plain round and wears down.
  4. **A phantom sword:** Vee's blade trail and blade blur still drew where the hidden katana was. They're off for Clyde, his partner's view included.
  5. Plus: **the reload has an animation** (the gun comes up, the off hand drops for the magazine, seats it, racks the slide); switching to Vee ends a form.
- **Checked, by watching:** side-on and face-on sheets of idle, running, run-and-shoot, jump-and-shoot, landing, the slide, the reload, being attacked and parrying, and each form gathered, unfolding and firing. The `clyde` check now also requires 10+ shots from 20 fast clicks, damage through a real guard, no blade trail, and the first press after a Counter landing.
- **Not checked:** co-op with two tabs; touch (no reload button yet); the story and the Arcade as Clyde; hearing anything.

## 2026-10-02 · Clyde's gun, first playable (CS-005)

- **Asked:** "let's start on our gun play", then the answers: "a modular weapon ... a heavy pistol by default that becomes like a powerful shotgun on counter lvl 1, an ultra powerful sniper on counter lvl 2, akimbo machine guns at 3, and laser canon or sum lvl4"; a magazine with a timed reload; "Any range"; "His forearm".
- **Built (js/clyde.js, GDD 3.7a):**
  - Clyde, playable (V in the Playground, or Settings): a heavy pistol. Hitscan shots at the lock or the enemy in front, with the body squaring to the aim; an upper-body recoil, so you shoot on the move.
  - Gun-fu close in (whip, shot, kick, shot); a held breaker round (pierces two, breaks guards).
  - Twelve rounds; reload on X with a gold sweet spot (fast, plus a breaker chambered) or a jam.
  - **The Counters transform the gun:** shotgun, sniper (through everyone and through walls), akimbo (hold to hose), laser cannon (charge; a 70 m beam with craters). The transformation itself hits. All of it is played.
  - The forearm parry; five gun models in his hand (the pistol, the shotgun, the sniper, two machine guns, the cannon).
  - The HUD: rounds as pips, the reload bar with its gold, the charge ring, the form's time.
  - 23 synthesized sounds, levels set by role.
  - Co-op: the partner's gun and form show (`NET_PROTO` 9); a new reload binding.
- **Checked:**
  - `clyde`: 3 shots −45; a perfect reload chambers a breaker; gun-fu −33; shotgun −71, sniper −153, akimbo −41 in 1.2 s, cannon −264. 102 sounds play in both sets.
  - Frames: shots and gun-fu from the gameplay camera, every form close up in its pose.
- **Not checked:**
  - **Heard:** the gun sounds (levels set by role, not by ear).
  - **Co-op** with two tabs.
  - **The forearm parry in motion.**
  - **Touch controls for the gun** (the attack button works; reload has no touch button yet).
  - **The story and the Arcade as Clyde.**

## 2026-10-02 · Walls come down, enormous craters, less echo (CS-121, CS-172)

- **Asked:** "the new SFX aren't bad but they have too much reverb/echo." "it's a good start but needs plenty work, what I actually meant was being able to break walls, floor and roofs, large counters leaving enormous marks or craters etc etc." "after this, let's start on our gun play".
- **Echo (CS-172):** one amount scales everything the new sounds send to space (the rooftop send, the echoes off the buildings, the old hall): Settings → Audio → **Echo**, default 30% of the first pass. Measured: tails 3-12 dB lower (the glint, the dash, the sheath most). Level 3's sounds (approved) are unchanged.
- **Walls, floors, roofs (CS-121, GDD 16.3):** `Destruct` (js/breakables.js).
  - 39 pieces of the Playground (every wall, block, pillar, platform, plank) and every story wall break into a grid of blocks with their own collision.
  - Blows knock blocks out; anything unsupported falls; a restart restores it all.
  - Rooftops and floors take **craters**: a bowl, a rim of slabs, a scorch that stays, glowing fissures, embers.
  - Wired to level 3, the slams, the dive, the dragon, the god's landing, the Star (a trench of craters and a 10 m one at the end), the Thunderclap's flashes and level 3's beam (cutting walls along a line), explosions, and enemies thrown into walls.
  - New sounds: a wall blown out, a collapse.
  - Co-op messages 'dst', 'dsl', 'crt' (`NET_PROTO` 8).
- **Checked:**
  - `walls`: the 9 m climbing wall, hit at its base, comes all the way down (14 blocks), its space is clear, a crater is made, a restart puts both back.
  - 24 checks pass.
  - Frames: the wall collapsing, a 4 m crater just made and 4 s later.
- **Not checked:** a full Counter tearing through the Playground's structures in motion; the story level; co-op with two tabs; falling through a roof (not possible yet: roofs crater rather than open).

## 2026-10-02 · Things that break, the roof answering, the dead stay, body blur, the dragon lands where you are (CS-121, CS-166 to CS-170)

- **Asked:** "Body can blur too, as long as the world around me doesn't blur. I love the blur in FF7 Rebirth and weapon blur in COD MW2019." "did the guy really just squeeze vertically!? ... just let the body be there." The brutal kill: "great ... still suffers the same 'Squeezing away into nothing problem'". "I really like the stones flying away on the failed wheel, we need more environment FX like that. I have also mentioned destructible environment many time but you never commented on it." "the dragon's final hit is always happening at my point of origin not where I end up being".
- **Things that break (CS-121, GDD 16.3):**
  - 67 props in the Playground, around the arena and beside the story's lanterns: crates, pots, vents, tile stacks, stone pillars.
  - Cuts, flung bodies and every area attack break them, each material its own way and with its own sound.
  - The pieces are physical and stay as rubble; the prop's collision goes with it.
  - Co-op sends each break (`NET_PROTO` 7).
  - Settings: "Things that break", "Rubble that stays".
- **The roof answering (CS-168):** `FX.chips` (stone chips with streaks) at hard landings, wall kicks, dash push-offs, slides, heavy-parry skids, and bodies slammed into the roof.
- **The dead stay (CS-167, GDD 16.4):**
  - The mercy body no longer squashes flat and vanishes; a kill's pieces no longer shrink away.
  - Settings → "Bodies that stay" (12, the farthest cleared first). A settled body costs nothing.
- **Body blur (CS-166, RESEARCH "Body and weapon blur"):**
  - The body's smear copies are shaded like the figure (ink with a rim) and pushed behind it, so the smear shows only outside its outline.
  - Found on the way: the old rim streaks washed the whole body grey during lunges.
  - The blade smear now starts a third of the way up the blade.
  - New slider "Body blur". The world still never blurs.
- **The dragon lands where you are (CS-169):** the crash comes down on the living enemies within 10 m of where you ended up, or on you. It used the Counter's starting point whenever your cuts had already killed everyone.
- **Checked:**
  - `node dev/check.mjs`: 23 checks. New: `dragonLands` (fails on the old code: crash 11.8 m from the hero; now 0), `breakables` (a crate cut twice breaks into 14 pieces, all at rest, its collision gone; a slam breaks one more). `kills` now requires the remains to stay, unshrunk.
  - Frames: a crate breaking, a landing's chips, blur in a combo and a dash (on, off, zoomed).
- **Found, not fixed (CS-170):** with breakables on, a prop broken mid-run makes repeat runs drift about 0.3 m (the cause isn't found; it isn't the sound's random numbers). Play doesn't depend on it (co-op sends breaks), and the determinism check now runs with breakables off. The Flame Dance's damage in the check also wobbles (1340 or 1072 with the same code), the same untraced leak as CS-149.
- **Not checked:**
  - **Heard:** the break sounds (measured, trimmed by ear-less numbers).
  - **Co-op:** breaks over the network (not run with two tabs).
  - **The story level's props** (only the Playground's were looked at).

## 2026-10-02 · Every action its own sound (67, with a Classic toggle), body and blade blur, level 3's last hit fixed (CS-161, CS-163, CS-164)

- **Asked:** "I love the Viktor animations, they are goddamn perfection! So is the sfx work, I love it!" Then: "the enemy character on the last hit for some reason is on top of my sword rather than infront of it"; "why dont we have [motion blur]? I hate world motion blur, but character blur or object blur like on the gun or sword is great!"; "the shared sfx and fx, let's revamp them with the new system, and I want u to continue to improve the sfx system!"; "We can't involve third party sfx ... I rely on you for all content generation. Feel free to rebuild the sfx, and give me a toggle to switch back and forth between the two."
- **Level 3's last hit (CS-163):**
  - Measured side-on: the enemy stood 1.3 m out while the blade's tip came down 1.5 m out (the sword buried under their feet).
  - With no guard to break, the rising cut left them 2.3-2.9 m up for the whole overhead, right above the raised sword.
  - Now: the last blink stops 1.5 m + half their width short; anyone still up is driven to the roof as the overhead begins (down in about 0.15 s); the slam is centred on the tip.
- **Body and blade blur (CS-164, GDD 16.2):**
  - In-between copies of whatever moved fast relative to the camera: dense steel streaks for blades, dark copies with a rim streak for limbs. The world never blurs; a blink doesn't either.
  - A hit-stop freezes the contact frame's smear.
  - New setting: Effects → "Character and blade blur".
- **Sound (CS-161, GDD 17):**
  - **67 actions** now ask for their own sound (`Sound.say`). Each has its old sound as "classic" and a new recipe; Audio → **"Classic sounds"** switches the whole game, level 3 included.
  - What used to be shared, now split:
    - `dashTear` (dash, blink, follow, finisher step, enemy dash, wheel launch);
    - `gasBurst` (air dash, wheel charge, grapple arc, wheel kick, spin cut, catch, the pod);
    - `flip` and `wallKick` (double jump, wall kick-off, vault, climb, wall catch, wall kick, slide jump, wheel spring, enemy step, grapple hop and landing);
    - `slashHit` (the string's hits, the wheel's, the beam's, the Flame Dance's, the dragon's);
    - `cut` and `swing` (each swing, the wheel's whir, plummet, drag, the finisher's swing, chiburi, the flick, the parry round, the shove);
    - `kneeLand`; `sheathClick` (each Counter's end its own); `explosion` (near, far, a wave dropping in, the god's landing); `thunder` (strike, far, god, the charge);
    - the charge ticks (were tuned bells: now steel waking up per charge type); `jumpTier`; `glint` (enemy steel, the sky's static); `iaiRelease`; `delayedCut`; `groundSlam` (slam, plummet, drag).
  - **The kit grew:** materials `cable` and `plate`; `swish` (a blade through air with its edge whistle), `cloth`, `gas`, `scuff`, `vary`; **`roof`**, the rooftops as a space (echoes off walls 19-171 ms, alternating sides, a dark 1.3 s tail); `bus2` (its own glue, the roof send, a level trim).
  - **Levels:** each new sound is trimmed (`TRIM`) to its classic level + 3 dB, measured offline. Untrimmed, they ran 10-15 dB hot: a vault as loud as an explosion.
  - **The Lab:** Sound → "Every action: New against Classic" renders both and plays A then B.
- **Effects (CS-161):**
  - The ink frame has four shapes: burst (the parry's, unchanged), **cut** (lines along the blade's on-screen angle: heavy cuts, the catch), **drop** (lines raining onto a ground line: plummet, drag slam, the wheel on the ground), **ring** (shock bands: finishers, the wheel's last hit).
  - The ground slam has three looks: slam, **column** (plummet), **crater** (drag slam).
  - Left as approved: the parry, level 3's slam, both kill finishers, the Counters.
- **Checked:**
  - `node dev/check.mjs`: 21 checks, 3 known warnings. New: `elimLast` (they stand 1.69 m out, on the roof, at the slam) and `sfx` (67 actions × New and Classic play offline, none silent).
  - `elimFree` was made stable (dummies pinned in place; frozen ones take no hits). 10 runs out of 10 pass.
  - Every new sound rendered and measured against its classic one (peak, loudest 400 ms, bands).
  - Frames looked at: the slam side-on, a combo with blur on, the four ink styles.
- **Not checked:**
  - **Heard:** nothing (measured only).
  - **The trims** are level-matched by numbers, not by ear: some may need a nudge.
  - **Blur on enemies' blades and in co-op (the partner):** coded, not captured.
  - The new slam looks in motion (code only).
  - The Lab's new compare buttons (the smoke test doesn't press them).

## 2026-10-01 · Level 3 free and Victor's, parry the ground, the wheel's stone, Thunderclap's body, punchy sound (CS-155 to CS-159, CS-161)

- **Asked:** "Lets start by building victor fixes, a special problem I notice with the victor move is as that it's locking character into a position, so my final smash can't dmaage everyone in the area if they happen to be nearby. It's not as free flowing as the rest of the game. Also yeah I get the ground parry in, also the emptu wheel, thunder clap and older animation clips, also am noticiing reused sfx and fx again, everything must be unique and impactful. Could you do some research specifically into making better SFX? Your capabilities are too basic and retro, I want more punchy and power sfx." Then: "just added the victor clip to downloads".
- **Level 3 (CS-155, GDD 3.2a):**
  - **Free flowing:** the stick steers each blink to another enemy; the overhead walks (5 m/s) and aims; a dash or jump leaves at any beat.
  - **Area:** each cut cleaves 3.2 m around the target; **the slam takes everyone within 6 m** (36) and 9 m (12).
  - **No guard stops it:** every hit shatters a guard (`breakGuard`, sent to the host in co-op; `NET_PROTO` 6).
  - **Victor's, beat by beat:** four new clips (`elimLow` with a held low draw, `elimDown`, `elimRise`, the tracked `elimOver`). New effects: thick crescents (`FX.crescent`), cyan holographic ghosts, a burning wall on the slam's line, slabs thrown to the edge of the reach. Four new sounds (below).
- **Parry the ground (CS-157, GDD 1.5):** a hard landing is a blow from below, answered by the one parry (`Combat.ground`). A press up to 0.45 s before or within the grace after means no damage and no knees. The Wall carries it. No Weight, no dodging it.
- **The empty wheel's ending (CS-156):** stone chips and grit thrown along the spin, cut lines in the roof. The scorch and the dust puffs that read as "a pile" are gone.
- **Thunderclap's body (CS-158):** the crouch, deep crouch and drawn cuts are re-posed from the user's clip as one low family (lean 74-78° crouched, 56-58° drawn, was 34-38°). Every flash used to stand the hero up about 40 cm and drop him again.
- **Old clips (CS-159):** reviewed. Only new clips were fitted. The 38 remaining clamps are straight arms in approved moves, left alone (rule 12). The 7 big blade sweeps are marked as intended (`spin`, read only by the lint).
- **Sound (CS-161, RESEARCH "Punchy sound, not cartoon sound"):**
  - **Research:** why ours reads "Nintendo": audible pitch slides (`sub` 120→36 Hz, the saw 180→60, `chirp` 2.6 kHz→36 Hz), clean waveforms, and bass-heavy hits that phones drop.
  - **A new kit** (`bus`, `modal`, `thump`, `snap`, `crunch`, `grit`, `air`, `slap`, `roar`) and level 3's four sounds built from it. Phone loss is 4.5-7 dB, against the old finisher's 17.
  - **The old sounds are untouched** (Q44, now QUESTIONS 119-120).
  - **The reuse audit:**
    - `dashTear` is shared by 6 moves (dash, blink, finisher, follow, an enemy's...);
    - `gasBurst` 7 (grapple, spin cut, wheel charge, wheel kick...);
    - `flip` 6;
    - `wallKick` 6 (climb, vault, wall kick, enemy step);
    - `slashHit` 5 (cuts and two Counters);
    - `kneeLand` 4;
    - the gold ink frame and `groundSlam`'s look for every heavy landing.
- **Tools:** the clip lint names the limb that can't reach (`RigDebug.by`). New scenarios: `elim-area.js` (who the slam takes), `wheel-empty.js`, `pose-side.js` (poses side-on, for references the tracker can't read). `dev/tools/setup.sh` run on this Mac (Python 3.11 via Homebrew).
- **Checked:**
  - `node dev/check.mjs`, 18 checks. New: `elimFree` (around the target 72 each, a dash leaves, the stick steers) and `groundParry` (20 m: −41 unanswered, 0 pressed 0.2 s before, 0 pressed 0.03 s after). Baseline moved: `charge3` 82 → 164 (the guard now breaks, so double damage: the change asked for).
  - The defence benchmark (the parry path changed): perfect 0 damage, mashParry 312, mashBackstep 323, mashSideDash 155, guard 249, idle 388. Reading beats every mash.
  - `elimFree` was flaky at first: the dummies wandered while level 3 charged, and the cuts knocked the target 3-4 m from its group. The second is a real fix (juggled enemies stay where they stand until the slam); the first was the check's (now frozen while charging). 10 runs out of 10 pass.
  - Frames looked at: level 3 in a crowd, a crescent close up, the wheel's ending, the Thunderclap poses side-on.
  - Sounds rendered and measured (energy by band, onset, phone loss), and their spectrograms looked at.
- **Not checked:**
  - **Nothing was heard** (audio is measured only).
  - The ground parry's look in motion (only its numbers).
  - The Thunderclap in a full Counter run (the poses only, side-on).
  - Co-op: the guard break forwarded from a guest (the field is sent; not run with two tabs).
  - Phones: the crescents and chips add quads, not measured on an iPhone.
  - The level 3 crowd at higher enemy counts.

## 2026-10-01 · Tools: the reference pipeline, one runner and one check, the feedback ledger

- **Asked:** "Optimise your workflows, optimise your harnesses, your tools, your configs, your means of testing, verifying, understanding my input and comparing it against your output, the docs ... If I give you a refrence you should be able to animate it 1:1." Then: "Yes yes please continue building tools! Also a remote session of yours built some already but I can't pull those in, so account for that too."
- **The remote session's work** (the headless check, the Lab, TOOLING.md) was on `origin/main`; the Mac just hadn't fetched. Merged under the local work (package.json the only conflict).
- **Built (dev only; nothing in the game changes):**
  - **Animation from a reference** (TOOLING §6): `ref_pose.py` (MediaPipe 0.10.21, 33 joints per person) → `pose-to-clip.mjs` (bone-direction retarget, solved by the game's own rig in Node, the error per bone and joint) → `compare-ref.js` (the reference beside our figure). New rig channels `eR/eL/kR/kL` (elbow and knee twist; 0 keeps every old pose; `NET_PROTO` 5), `markers.contact` on clips (read before the snap key), `RigDebug` (IK clamps counted). `--grip 0`: Victor's overhead 8.4° → **5.2° RMS**, arms exact.
  - **One runner:** `dev/tools/run.mjs` on the remote's `dev/headless.mjs` (which gained `gpu: true`, Metal on the Mac). The smoke scenario: 2.7 s.
  - **The check** (`node dev/check.mjs`): + `clips` (35 clamps, 8 wraps, 3 without contact: a warning, counts in the baseline), `feedback`, `charge3` (82 automatic, 82 press each), `kills`, `cutscene` (27 s, Esc skips). 16 passed, 3 warnings (clips, determinism, restart: all known), 0 failed, ~7 s. Baseline saved.
  - **`dev/tools/setup.sh`** (`npm run setup`): everything, once, on a new machine.
  - **The feedback ledger** `docs/FEEDBACK.md` + `dev/tools/feedback.mjs`: every line of TEST_FEEDBACK with where it went. The 10-01 batch (19) and the 3 new lines are in it: level 3 not like Victor's and blocked (CS-155), the wheel's ending a "turd" (CS-156), parrying fall damage (CS-157).
- **Fixed:** 135 dates written as "2026-10-02" on 2026-10-01 (docs, code comments, memory; not the trailer's files).
- **Checked:** the full check (above); the smoke and compare scenarios headless on the GPU; setup.sh run end to end on the Mac; the Victor comparison sheet looked at (2.42 s now matches with both arms up).
- **Found:** in one of ~12 full check runs the Thunderclap dealt 531 instead of 266 (alone it's always 266); with the Star's known ±5% this is the same untraced leak between checks (CS-149). A baseline warning on `counters.thunder` is that, not a regression.
- **Not checked:** setup.sh on a clean machine or in a cloud session (the hook still only installs npm packages); the 2.55 s Victor frame, where our left arm may be foreshortened (needs a second view); any game change (there is none).

## 2026-10-01 · The Lab: tools to make sounds, particles, cloth, motion and music (CS-153)

- **Merged into `main` at the user's word** ("looks good merge it, and make sure u update the docs accordingly"), with the tooling pass below: both are live. What a player sees: the Arcade fix (CS-145) and the F3 overlay's audio line; the rest (the check, the Lab, `dev/`, `.claude/`, `package.json`) never deploys (`.vercelignore`).
- **Asked:** the answers to the tooling pass: "1) No, no github checks 2) What? 3) I like all the tools suggestions, all be it i was hoping that the focus would be more things like animation toooling, sfx creation, music creation, cloth sim, particle sfx etc etc etc".
- **Recorded:** CS-152 (GitHub checks) rejected; QUESTIONS 116 asked again in plain words; all four tool ideas wanted (CS-046, CS-148, CS-150, CS-151).
- **The Lab** (`dev/lab/`, http://localhost:8767/lab through `dev/serve.py`; dev only, never shipped, wraps the game without editing it). The research behind each tab is in `docs/TOOLING.md` §5.
  - **Sound:** the game's 162 sounds, each rendered offline through the game's own chain, drawn (loudness, a spectrogram) and played as drawn; A/B; WAV export; a printed checklist from the bible's spectrogram rule (onset, energy in five bands, darkening, lows vs highs, laptop and phone loss). **A builder** from the kit `audio.js` uses (nine primitives), with start times and a charge `k` (0.5, 1, 2 in a row), writing code that pastes into `audio.js`; **edit a copy** of any game sound.
  - **Particles:** 20 effect calls with every knob, aimed (drawn on screen); a composer with delays, saved presets and code export; "on every parry / on every hit" fires the composed effect in real play; live pool meters.
  - **Cloth:** the scarf, hair and tails tuned live as multipliers (1 = shipped); an alternative rope solver (iterations, a bend link, inertia, collision with body spheres) to compare against the game's; a cape of real cloth (stretch, shear and bend links, body collision, every knob live).
  - **Motion:** any of the 16 attacks, pause and step by frame, a slowed view (the Lab only), fixed side/front/top/¾ cameras, the paths of the blade tip, hands and feet; **Measure** charts blade-tip speed against the strike key, the active window and the real hit, its path from the side and above, on-screen speed from the game's camera and a fixed one, and every IK clamp; a lint over every clip.
  - **Music:** your own files (drag in; they stay in the browser), a tempo (or tap it), roles (base, layer by heat, held, stinger); heat from the fight or a slider; layers move on the bar, the gather pulls back at once, the release plays the stinger on its frame and restarts the bars.
- **For sessions:** `node dev/lab/report.mjs` runs the Lab headless (`sound`, `code`, `motion`, `smoke`, `boot`); `dev/headless.mjs` is the shared headless opener (the check uses it too).
- **In the game, two inert hooks:** `Sound._render` (`_measure` uses it; the live graph is now restored before the offline render runs) and `Sound._kit` (read-only building blocks). No sound changed.
- **Found (CS-154):** the real hit lands before the clip's strike key on s1 (48 ms), s3 (22 ms) and s5 (15 ms); the arms clamp in IK on most attack frames (s1 up to 15 cm, s5 31 cm; s3's lunge clamps a leg); eight clips turn the blade more than 180° in 70-140 ms. For the animation session; nothing changed.
- **Checked:** `node dev/lab/report.mjs smoke` passes every tab with no page errors (a built sound and a copy of `block` rendered; 20 effects and 3 presets fired, 182 particles alive; the cape's 108 points all finite after a second of running with the alternative solver on; the clip lint and a measurement; music heat rising to 1.0, the gather pulling back to the held voice, the bars restarting on the release frame); motion reports for s1, s2, s3, s5 and air2 looked at; spectrograms of the parry and the heavy block looked at; a screenshot of the Particles tab; `node dev/check.mjs` (below).
- **Not checked:** nothing was heard (the sound and music tabs were only measured); the Lab on a real screen with a mouse, and on Safari; drag-and-drop of real audio files (generated buffers were used); the cape and the solver judged by eye in motion (only numbers and one frame); co-op with the Lab open.

## 2026-10-01 · Tooling from the research: a headless check, a cloud that can run the game, the Arcade crash fixed (CS-147)

- **Asked:** "go over all of them [the research docs], compare our current harness, tooling and configuration and the way you have been working ... focus on other things that the research docs list and suggest" (another session takes animation from video clips, so this pass left the rig alone). The review is `docs/TOOLING.md`: every suggestion in the five reports against what we have, what was built, and what to do next.
- **`node dev/check.mjs`** (`npm run check`): syntax, the boot list, the build, then the game headless (Chromium, Playwright) with 12 checks in `dev/checks.js`: modes, stations, enemies, parry, Counters, abilities, movement, bindings, determinism, restart; plus `--perf`, `--shots`, `--bench`. About 20 s: the logic checks skip the GPU drawing (software WebGL drew ~4 frames a second; skipping it made them ~100× faster). Results in `dev/shots/check.json`, exit code 1 on a failure.
- **Approval baselines:** `--save-baseline` keeps the checks' numbers (`dev/baseline.json`, saved at this commit); a full run warns when one moves more than 15%.
- **A cloud session can run the game:** jsDelivr is blocked from the cloud container, so the game never booted there. three r170 is a dev dependency now (`package.json`, `node_modules` git- and Vercel-ignored); the check serves it in place of the CDN; a SessionStart hook (`.claude/`, cloud only) installs it.
- **Repeatable runs:** the check seeds `Math.random`. Two things still made runs differ, both found by measuring the first frame where two runs split: game code scheduled with `setTimeout` (sparks, sounds, prompts) fired on the wall clock, and sound drew from the same random stream on the audio clock. The harness now runs timers on the game's clock (`__realTimeout` for a real wait) and gives sound and music their own random stream. Full runs now repeat exactly, except the Star's damage (±5%, not traced).
- **Fixed, CS-145 (was a second CS-140):** every Arcade run threw at its first wave (`arcade.js` assigned `Combat.tokens.melee`, a getter since the tuning panel, 2026-09-29), skipping the wave card, its sounds and the ranged tokens. The wave's extra attackers are `Combat.tokens.meleeBonus` now, on top of the tuned number, reset with `Combat`. The trailer's workaround is removed.
- **The F3 overlay** shows the audio latency the browser reports (base and output; Bluetooth shows as a big output figure), groundwork for CS-056.
- **AGENTS.md:** name the problem before solving it, measure before optimising; run the check before every push and add a check per fixed bug; the update order written down (§5); cloud sessions push to a branch, which isn't a deploy.
- **The board:** CS-139, CS-140 and CS-141 had each been given to two cards. The trailer is CS-144, the Arcade bug CS-145, the drag-slam bug CS-146 (older CHANGELOG entries keep the old numbers).
- **Found, not fixed:** (1) the first Counter of a session compiles 2-7 shaders mid-play (a likely hitch, worst on phones; CS-148); (2) a Playground restart keeps `Player.backstep`, `parryVar`, `parrySide`, `hitTick`, `runPhase`, `rimT` and the camera's idle timer from the last fight (CS-149).
- **Checked:** the full check twice from scratch with identical numbers, and against the saved baseline; the Arcade starts (wave 1, 5 enemies coming, no error); the headless numbers match the F3 overlay's on the user's machine (197-208 draw calls, 37-39k triangles against 203 and 39k); a captured dojo frame looked at; the SessionStart hook run by hand.
- **Not checked:** the F3 overlay's new line on a real screen, and what Safari reports for `outputLatency`; co-op (the check runs one page; no two-tab test); the Arcade by hand beyond its start; the trailer recorder after its workaround's removal (no shot re-recorded).

## 2026-10-01 · The gameplay showcase: extreme play in long takes (CS-139)

- **Asked:** "all I wanted was a cool looking gameplay showcase ... I do wish u showcased more extreme scenarios too, like a really high jump or a super charged sprint, or 100 parries or a an extended combo chain that then transitions into a counter". Then: "we don't need the whole, available now on so or so platform or the url. All be it I do love the ending, transition of star into drop is BEAUTIFUL! I prefer option 1".
- **Built:** `dev/trailer/out/counterstance_showcase.mp4`, 62.0 s, `edit3.py`, cut to Mechanical Tension (0:00 → the bar at 0:51.223, spliced beat to beat into its outro at 2:42.934). No cards, no captions, no platform or URL; labels lower left; it ends on the Star whiting out into the title.
  - **0:08–0:25, one take (`x_sky`):** onto a launch pad in the Love Town plaza, 250 m up (6 s; the colony drops away under the camera), the dive the whole way down (up to 198 m/s, "748 km/h"), the landing's ink frame on the song's drop (22.38 s), the full wave through a crowd.
  - **0:25–0:32, the Wall (`x_wall`):** four dancers' hundred cuts from every side, swordsmen and a brute between; the streak climbs 0 → 175 on screen (the dancers' reset is cut out, in the dark). The recording reached 200 by 14 s, one unbroken Wall of ×115.
  - **0:32–0:39, the rush (`x_rush`):** the coil through its charge and five Weight burns, the break on the bar, 25 m/s down a new 250 m boulevard, the spin through a crowd.
  - **0:39–0:43:** the Thunderclap at level X (the hundred flashes, the sky falling).
  - **0:43–0:51, one take (`x_chain`):** the string, the held launcher, the air string, the leap after him, the wheel up at a flyer, down, straight into the Star's charge: the beam clears the plaza, white on the splice, the title.
- **Love Town additions:** a launch pad helper and the boulevard; the boulevard's crowd is held where it stands until the hero is close (on a 9 m roof they walked into the drop).
- **Checked:** state logs for every take; every cut's frames; the full sheet; flashes (max 3 in any second); green frames (none; a smoothing filter switched on mid-clip had turned the Star's frames green, fixed by splitting the take there).
- **Not checked:** nothing heard, the splice at 0:51.2 included.

## 2026-10-01 · The trailer, version 2: Love Town, the movement, your track (CS-139)

- **Asked:** "It's a very sick trailer, I like thd irection alot, but I do wish you reviewed the transitions, and the audio a bit more thoroughly. Too many sfx cut into eachother, the air combat isn't presented nearly as smooth as it is, it's all combat too, where's the gorgeous movement system we have... Don't limit yourself to the arcade, make some backgrounds up that match with the lore or whatever. Also I added a new music track in the musics folder for u to use." Then, mid-pass: "Everything looks great, except the non stop random hearts. I do not like the hearts."
- **The music: "Mechanical Tension"** (music/, Suno). Measured: ~100 BPM (a beat 0.6004 s, a bar 2.4015 s), a swell to 1.7 s, quiet to 6.4 s, a build, the drop at 22.384 s, the most intense section from 1:53, an outro hit at 2:42.9. The cut uses 0:00 → 0:48.832, spliced beat to beat (a 25 ms crossfade) into 2:42.934 → the end: 59.65 s that ends on the song's own ending. The splice shows no step in the spectrogram; it was not heard.
- **Love Town** (`dev/trailer/sets.js`, trailer only, from LORE 11 and 21): Pluto's black sky with stars, its blue horizon haze, the Sun as one bright star; Charon huge and mostly in shadow, a dark red cap (Mordor Macula); dead resort towers with a few lit windows; the nitrogen-ice plain far below with its cells; neon tubes, some dead; the hotel's sign "LOVE TOWN · HONEYMOON SUITES" with letters out; a plaza lit by its neon (every light goes out with a parry). A route runs through it: the first roof, a 64 m runway with a sign to slide under, an alley of walls, grapple pillars, gaps, a 46 m dead hotel, the plaza. **The hearts are gone** (the user, mid-pass): neon tubes instead, and the plaza's backdrop is the colony's name with a dead letter.
- **The movement, the whole build (8 s to the drop):** one take of the sprint, the charged rush (Weight poured in), the slide under the sign, the alley's wall-run and two kicks across (7.2 s); the grapple to a pillar, the swing 33 m over the colony, the second pillar, the spin cut (4.8 s); off the hotel, the dive, **the landing on the drop**, then the wave. A trailer chase camera (low, behind, easing; the player's camera rules are untouched in the game) keeps the hero lit against the haze.
- **The air combo is one take** on a steady side camera: two cuts, the held launcher, the leap, the four-cut air string, the send-off.
- **Transitions:** cuts on the bar or on an impact; ink frames carry the Counter section; text sits over the picture (no black cards); the Star whites out into the title; every cut checked from its two frames (`cuts.py`). Two fixes from that review: the cold open reframed (the hero was cut off at the edge), the air take ended before a prop drifted into frame.
- **The sound:** shots recorded without the game's rain and wind bed; each shot's sound rings 0.45 s past its cut and fades instead of stopping; one quiet wind bed runs under everything; the song ducks a little under the big moments. Loudness ~ -13.6 dB RMS in the loud part, peak 0.81.
- **Found (CS-141):** C dragging an enemy down (the drag slam) hurts the hero (−33, fall damage) on landing, in the Arcade and on level roofs; and on a level roof the dragged enemy is put inside the roof and falls through it. Not fixed (no game code changed).
- **Checked:** state logs for every shot (rush, slide, wall-runs and kicks, swing and release, the dive's landing and wave, Counters to level X); contact sheets of every shot and the cut; every cut's frames; flashes (max 3 in any second); the mix per second and at every cut.
- **Not checked:** nothing heard, the splice included. The grapple yank and the gap jumps were recorded and left out (they read small); the finisher cuts on its white ink frame before the green alien blood (CS-132).

## 2026-10-01 · A one-minute trailer (CS-139)

- **Asked:** "Could you record some sections of the game showcasing the mechanical depth and how cool and sick our combat system and movements and visuals and sfx and fx work and create a 1 minute trailer out of it? I want to showcase it on LinkedIn, Twitter and Reddit. A very typical action game trailer, feel free to either create some music or I can provide you with something."
- **Built** (`dev/trailer/`, README inside; the output is `dev/trailer/out/counterstance_trailer.mp4`, git-ignored):
  - **A frame-locked recorder:** the game runs headless at 1920×1080 on the GPU, stepped at 60 fps on a fake clock; its own WebAudio graph renders into an OfflineAudioContext suspended at every frame, so the sound is the game's own mix, sample-aligned to the picture. The fixed HUD is masked (world text, damage numbers, the streak and the letterbox stay); prompts, wave cards and the Arcade tally are off; the streak's drum pulse is muted under the music.
  - **15 shots, all real gameplay from scripted input:** the cold-open parry, the Wall against a dancer's hundred cuts (12 carried), the One Cut's cleave and its quick one (+100 Weight), a brute's slam, string → launcher → air string, the sprint spin, grapple yank + catch cut, the wheel, a crowd, charged jump + dive + wave, an alien's brutal kill, the Flame Dance and its dragon, the Thunderclap at level X (the map, a hundred flashes, the sky falling), the Star, and the title shot.
  - **The music:** written for the game's own synth orchestra (`music_trailer.js`, rendered by patching `js/music.js` in memory only): 120 BPM, D minor; a quiet open (−29 dB), the build, the fight (−14 dB), half-time Counters, the climb, 1.5 s of silence for a lone parry, the title hit.
  - **The cut:** 60.0 s, 34 cuts on the beat grid, impact frames and parry contacts landed on beats; three cards ("Read one blow. Answer them all." / "Every parry stores its weight." / "Then spend it."), mechanic labels lower left, the title and an end card (the URL, solo or co-op, desktop and phone) in the game's fonts. H.264 1080p60 BT.709 TV range, AAC 320k, ~87 MB (fits X, LinkedIn and Reddit).
  - **Flash limit (CS-110):** a 9-flashes-in-2-s montage was cut down to three shots and the Star's whiteout flicker smoothed: max 3 flashes in any second (measured).
- **Found:** starting an Arcade run throws: `arcade.js:83` assigns `Combat.tokens.melee`, a getter since the tuning panel (f0039be, 2026-09-29). Worked round in the recorder only; not fixed in the game (CS-140).
- **Checked:** every shot's state sequence logged (e.g. the Thunderclap reaching level 10 and its storm, the finisher on an opened alien); contact sheets of every shot and of the whole cut; the mix's loudness per second; flashes per second.
- **Not checked:** nothing was heard. The music is synthesised by the same engine whose ending songs were judged "nothing like" the references (CS-009), so it may need replacing with a track of yours; the edit is set up to re-cut to any track. No vertical (9:16) version yet.

## 2026-10-01 · Tools before guns and cutscenes

- **Asked:** "is there anything in your systems, tools, implementation or configuration you'd like to address before we continue?"
- **Fixed now (dev only):** the harness mirrors `console.error` into `__errs` (the game loop catches its own errors, so in-frame errors never reached it); `__cam(pos, look)` and `__camSide(dist, h)` pin the camera for captures (AGENTS §8). AGENTS' stale "STORY v2 is current" pointers now point to `Storyboard.md`, STORY v5, LORE, PROJECT0 and TIMELINE.
- **Found with the new side camera:** level 3's rising cut launched the enemy 3 m up, so during the overhead hold they were far above and got pulled down at the slam. Now a short pop (launch 6): measured, they hang 0.41 m up, 1.32 m in front, through the whole hold; the overhead pose reads from the side.
- **Not found on this Mac:** GPT's gun research (asked the user for it).

## 2026-10-01 · The 10-01 feedback built; level 3 the Victor way; a cutscene test; Clyde's guns designed

- **Asked:** "if we can somehow reference an ancient incident related to Stuxnet somewhere in the background of the game that'd be great"; "frame it as a spreading infection"; "Hal or someone should mention the constant inability of the locals to do one job"; "address the feedback, Victor level 3 and let's also start working on the gun's mechanics. I also want to test making cutscenes, for example the prologue of the game". Mid-turn: "I can make sketches for you, if it helps for cutscenes, or everything really."
- **Story** (`Storyboard.md`): a framed "W32.STUXNET, 2010" over Clyde's bench and his line about a worm that broke centrifuges "almost six thousand years ago" while "everyone blamed the engineers"; Hal's cranes and coils and the report's "Persistent inability of local crews to do one job" ("I don't remember Tuesday, though"); the quarantine says "A NEURAL INFECTION IS SPREADING".
- **Built:**
  - **Charge level 3, the Victor rework** (player.js `elimTarget`, `startElim`, `stateElim`, `elimSlam`; anims.js `A.elimOver`, `A.ELIM_OVER`, `A.ELIM_SLAM`; GDD 3.2a): blink-in low cut (launch) → blink above, cut down → rising cut → blink, overhead held 0.5 s → slam (the one ink frame, a scorch, amber and flame eruption). Guarded → straight to the overhead. Nobody in reach → the beam. Setting: Settings → Combat → "Charge level 3: press each blink".
  - **Mercy kill:** a new body (kneel, bow, fall on the side, rest on the roof, rising motes after ~5 s), hats and accessories dimmed (`Figure.dimAccessories`); new sounds `mercyCut`, `mercyRelease`, `mercyFall`.
  - **Brutal kill:** red blood (`BLOOD`, `BLOOD_HI`, `BLOOD_POOL`; the floods and frames red too); a new tearing sound `brutalTear`.
  - **The empty wheel:** its last turn bites the stone (a 35 ms beat, a gold ring, a spark fountain, dust, a scorch, `Sound.wheelGround`).
  - **Small dive waves:** a new layer `Sound.waveRoll` (a crack, a ring, grit rolling outward), loudest at level 0, gone by the big waves.
  - **The Counter ladder** (hud.js): a line above the Weight count, the four Counters at their costs, the current one lit in its colour, the next one "· N MORE".
  - **Thunderclap pose:** the drawn pose is held through the lull and the landing (it used to stand up and drop again), then a 0.4 s rise after the sheath.
  - **Tuning:** enemy movement speed, parry window, charge speed, ability costs, heal per Weight; summons have no limit.
  - **Performance overlay** (hud.js `Perf`, F3 or Settings → HUD): FPS, average / p95 / worst frame, draw calls and triangles summed over all passes, geometries, textures, shaders, render scale, simulation steps.
  - **Cutscenes** (`js/cutscene.js`, GDD 12a): a shot list on one clock, posed figures, its own game state; the birth test in the Playground menu.
- **Found in the user's files:** a new note in TEST_FEEDBACK ("why can I move forward when charging a jump", QUESTIONS 114) and `THINGS_THE_ USER_WAS_WONDERING.md` (air versions of every Counter, CS-143; destructible environments, CS-121).
- **Designed, not built:** Clyde's guns (GDD 3.7a, QUESTIONS 109-112; RESEARCH "John Wick's gun-fu").
- **Checked** (harness, dojo, `__errs` empty; console errors trapped for the cutscene):
  - level 3: Automatic 82 damage (18 + 14 + 14 + 36), beats at 0 / 0.33 / 0.67 / 1.07 s, slam ~1.57 s, done 2.13 s; Press each with timed presses: the full chain (82); with none: stops after the first cut (18); guarded: straight to the overhead (36). A bug found and fixed: the general attack handler swallowed the presses meant for the combo;
  - the mercy body in contact sheets (kneel, bow, side, rest, motes); the hat glow fixed;
  - the Thunderclap: head height through a whole run (crouch 0.7 → drawn 0.97 held → sheath 0.83 → smooth rise to 1.59 over ~0.35 s);
  - the HUD ladder and the overlay captured (203 draw calls, 39k triangles, 60 FPS in the harness with five swordsmen);
  - the cutscene played through at 1280×720, reframed three times; the baby's view checked with a real screenshot (the CSS grey/upside-down layer doesn't show in canvas captures).
- **Not checked:** level 3's poses by eye (the harness camera lags the blinks); the brutal kill's look; any sound by ear; the new sliders beyond loading; phones; co-op (level 3 and the kills on a guest); the defence benchmark (the parry window is a multiplier at 1 by default, so nothing changes unless you move it).

## 2026-10-01 · Tombaugh; the reveal after the credits; level 3's setting

- **Asked:** "Tombaugh is good"; "how's making everyone go cookoo stopping the gate from being built?"; the reveal as a post-credits scene on the aliens' world ("Hypothesis confirmed; annihilation necessary"); "lets make that a setting" (level 3's chain); "what should we do next?"
- **Done:** the town is Tombaugh across the storyboard, PROJECT0, TIMELINE and Project_0's World.md (7836c62); "LOVE TOWN" stays as the faded sign over the old strip (LORE 45). The reveal written into the title screen: Vee's strike kills the priest; the next Continue warps to the aliens' world (LORE 46); the chapel's overlay flicker removed; investigators no longer find a body (nothing survives ground zero). Level 3 SETTLED with an Automatic / Press each setting (GDD 3.2a). The gate question answered with "the violence is the cover" (STORY v5 round 8; QUESTIONS 108).
- **Not done:** no code changed.

## 2026-10-01 · Storyboard round 7, Victor's level 3, GPT's reports

- **Asked:** a performance and fidelity pass ("I had GPT prepare some research for u, not sure how much of it is worth while"); level 3 as "a teleporting combo like this" (Victor's Heat Smash, a clip); 17 notes on the storyboard; image prompts for GPT; Nolan's research for dialogue.
- **The storyboard** (`Storyboard.md`), revised: no early assumption about their gear; a believable news caption ("31 DEAD. CAUSE UNDER INVESTIGATION."; Clyde: "Thirty-four. The feed's eleven minutes behind."); the priest preachy (the empty house of Matthew 12:43-45; "pray you're still your own"); the street-fight man horrified at himself, not blaming them; the regional key explained in the module scene as a question ladder ending "Every implant we ever sold"; no "hacking"; the tunnels as their shared childhood ("Never through."); the old honeymoon strip replacing the icy plains; Rafe's daughter; the chapel: the tower is the transmitter and the mesh hides it, the priest keeps pretending, Vee says nothing and charges, his face's overlay fails for one flicker.
- **Project_0 changed:** the aliens lie to outsiders and do anything for the whole (World.md, 290682b); PROJECT0.md and LORE 43 updated.
- **Victor's clip,** measured (12 fps contact sheets; fast, fast, hold, fast, hold, slam; a ghost per teleport) and researched (*Élimination Samouraï*); level 3 proposed in GDD 3.2a; CS-124 to READY.
- **GPT's three reports** filed in `docs/refs/` and checked against the code (IK clamps silently, contact inferred from the snap key, no interpolation between steps, no pre-warming: true; resolution cap: already done); RESEARCH sections for all three; the plan is CS-139.
- **`docs/VISUAL_PROMPTS.md`:** a style block and 12 prompts (the town map with a numbered legend, the Heart and chapel, the club, the garage, the Playground, the tunnels, the old strip, the port, the gate, the title, the ending); CS-140.
- **QUESTIONS 104-107:** the town's name, the chapel reveal, level 3's control, the perf pass's order.
- **Checked:** the claims in GPT's reports by reading the code; the clip by eye. **Not done:** no game code changed; level 3 not built.

## 2026-10-01 · One storyboard

- **Asked:** "Remove the whole AGreed, proposed bs, it's impossible to read, the whole reads like a git diff, I also don't like two different storyboard files, there's one that we keep updating end editing until we are satisfied".
- **Done:** `Storyboard.md` rewritten as the one living storyboard, start to finish, with no status tags: a one-paragraph spine, the clock, the people; the title; the montage; Chapter 1 the club (the gate line, Rafe on the street, the oath built); Chapters 2-4 as the timed script (Morning, The Clock, Inside the Heart); Chapter 5 Our Customers; Chapter 6 The Last Dance (Clyde turns at 00:17; the embrace); Chapter 7 The Oath (the untouched chapel, the priest who can't lie, the watchdog, the cut through the live brace); After (the remnants, the recorder, the war). `Storyboard_v2.md` deleted (git keeps draft 1 and draft 2). What I filled in is listed in QUESTIONS 103. AGENTS, BOARD and STORY point to the one file.
- **Memory:** no status tags in creative documents; one living document.
- **Not done:** no code changed.

## 2026-10-01 · The middle as a play-by-play with dialogue

- **Asked:** the gate as one line on the walk ("you reckon we could honeymoon on Mars someday?"); a real in-game clock; "why does this man have keys to begin with?"; "Vee does die in the blast yeah, I like it"; "Release script? What are u talking about?"; "I need a play by play ... Including dialogue?"
- **Written** (`Storyboard_v2.md`): the middle as a timed script, Day 2 06:02 to Day 3 13:00, waves at 17 past every sixth hour: the morning at home; the Playground (the oath tested; "It runs on your reactor, not your heartbeat"); the garage (Old Tobias's lost hour, a valid signature; Hal); the priest's questions; the street fight at 12:17; Hal leading the 18:17 wave; Clyde slotting the module ("If your eyes change colour, I'm hitting you with the pipe"); the signed update, the quarantine, "no anomaly"; Noor's drones through the roof at 00:17, the floor catch, the oath parrying while Vee is out cold; the chapel untouched; the reactor's outer works ("One cut through the wrong brace on the live ring... the whole town goes"); the icy Playground; the mesh ripple to trace the source; Rafe and the export log; the port, two tickets, Rafe turning at 12:17; "I'm fine."
- **Why Rafe had the key:** Pluto is 4-7 light-hours from Earth, so the maker keeps a regional signing key in a hardware module at the Pluto depot, and cheap implants never check revocation; he looked after it.
- **Agreed:** STORY v5 25-29; LORE 41-42 (Vee dies; nobody escapes Pluto); TIMELINE updated. QUESTIONS 97 answered; 101 (the release script, from draft 1) and 102 (the gate's two purposes) opened.
- **Not done:** no code changed.

## 2026-10-01 · The middle, drafted around anxiety

- **Asked:** the middle should feel anxious ("when am I gonna get hit next ... who's doing all this ... where did it all suddenly go so wrong"); Vee gets the reactor's power by A (she cuts it open); "feel free to draft the whole thing, I genuinely don't know what to do."
- **Drafted** (`Storyboard_v2.md`, "The middle, rebuilt", all PROPOSED): an anxiety engine (sleepers who don't know they're taken; waves on a schedule, a cron job; suspects that get worse each chapter: virus → hacker → the maker → a local seller → the aliens; no help coming: quarantine, "no anomaly"). Ch 2 Morning (the town pretends; the garage; the gate in talk; the priest's shelter; the first scheduled wave led by a reactor security officer); Ch 3 The clock (the schedule; Clyde slots the module; the key is real; the drone owner on the roof; the oath shown working); Ch 4 The Heart (hiding in the reactor's outer works where Vee knows the seams; Clyde teaches her to trace the broadcast; the seller sold the key for two tickets off Pluto; the release script; the icy Playground; Clyde's tells). A table of what it sets up for the ending; a seed: no wave ever hits the chapel.
- **Agreed:** STORY v5 22-24; QUESTIONS 98-99 answered, 100 opened; 97 (Vee's death) still open.
- **Not done:** no code changed.

## 2026-10-01 · Story round 6: Vee's death, the middle scrapped, the reactor

- **Asked:** "maybe Vee doesn't reach earth, maybe she dies in the explosion..."; "I more or less wanna do the whole thing from scratch again, I hate all of it"; "Idk how Vee gets a hold of the reactor's entire power supply."
- **Recorded:** STORY v5 round 6; draft 2's middle marked scrapped; QUESTIONS 97-99. Forsmark (Chernobyl's detection in Sweden) checked as a real precedent for the truth getting out without a witness.
- **Not done:** nothing decided; no code changed.

## 2026-10-01 · Storyboard draft 2 and the timeline

- **Asked:** "The pluto sabotage is buying time. B is shit ... feel free to fix inconsistencies like mm and reactor position in Project_0. Then let's try to rewrite the storyboard again with our newly developed plotlines, as well as a general timeline of all the events from counter stance to Project_0."
- **Project_0's repo fixed** (e31fbf5, pushed): "Caribbean"/"carabiean" → Cambrian (4 places, checked word by word); a mountain-mass black hole is far smaller than a nucleus, not millimetre-scale; Pluto's plant as the exception to plants far from people; personal power. PROJECT0.md updated and logged in §10.
- **`Storyboard_v2.md`** (repo root; draft 1 untouched): every section of draft 1, updated with the agreed decisions, each beat tagged AGREED, PROPOSED or OPEN, and a list of what's still open.
- **`docs/TIMELINE.md`:** from Pluto's settling to Project_0's end, each line sourced (agreed, Project_0, proposed, open).
- **Agreed:** STORY v5 19-21. QUESTIONS 93 and 95 answered; 96 opened.
- **Not done:** no code changed.

## 2026-10-01 · Story round 5: power, and the reactor at the heart of Love Town

- **Asked:** why anyone bought the keys, and why an alien who only watched would justify half a planet ("might as well not have alien on the planet"); then "Yeah oke, I am happy with the split, it makes sense. Put the reactor in the center of LoveTown, like Nibelheim's reactor tragedy, it's their big shining heart of the whole planet. Something that's celebrated and looked up upon. It powers everything."
- **Agreed:** the power split (PROJECT0 §2, logged in §10; STORY v5 17; LORE 39) and the reactor in the centre of Love Town (STORY v5 18; LORE 40).
- **Offered:** a chain for the keys and the alien, modelled on Stuxnet (STORY v5 round 5; QUESTIONS 95). **Raised:** Project_0's rule that plants are built far from people (QUESTIONS 93); the reactor's name (94).
- **Not done:** no code changed.

## 2026-10-01 · Story round 4: the user's taste; the ending's energy; an alien who is there

- **Asked:** the user's favourite stories and why (STORY v5 "What the user loves"); "stop tryna copy Isayama into everything"; the hive isn't relatable; Project_0's contradictions to fix; no aliens on Pluto "doesn't work the ending I have in mind"; real engineering lingo between characters; "we frame it as love moving the corpse but the reality is in fact dead man's switch"; the half-planet "isn't sacred ... but it's a sick concept that I'd like to pull off".
- **Agreed:** STORY v5 13-16, LORE 36-38.
- **Worked out:** the energy (Pluto's binding energy ~5.7 × 10²⁷ J; a suit's fusion fuel ~3 × 10¹⁴ J/kg; a Project_0 plant black hole ~9 × 10²⁷ J); Project_0's Ramblings already make a black-hole plant disaster the war's trigger. Offered: the ending as the plant opened with the stolen keys; the alien as "the witness" or "the buyer"; fixes for Project_0's alien contradictions (QUESTIONS 91-92; PROJECT0 §9 items 8-9).
- **Memory:** the user's story taste; references are standards, not templates.
- **Not done:** nothing decided; no code changed.

## 2026-10-01 · Story round 3: challenge everything

- **Asked:** "I like some concepts, a human selling access keys to the aliens is great and very realistic, also I want to use code analogies so that it all makes sense, public keys, private keys, remote connections, all the lingo and concept must make sense." "The whole love outweighs a planet is not me, don't like it. The reason I like Yoko Taro and Hajime Isayama's writing so much is because it's brutally real, no fantasy or arbitrary concept can just override the cruelty of reality." "Not a fan of them targeting our couple either, they are just any other folk on the town, they shouldn't get special attention." "Is the idea of a hive even good? I want you to challenge everything I have written, maybe aliens aren't a good idea to begin with."
- **Agreed** (STORY v5 Agreed 9-12, LORE 32-35): a human sold the keys; real code analogies; individualism against the collective; brutal realism, not "love outweighs a planet"; the couple isn't targeted.
- **Challenged** (STORY v5 round 3): the hive as an enemy; Project_0's aliens' contradictions; the aliens adding nothing on Pluto that humans don't already do; the half-planet ending's physics; "the last one was intended"; the release script; the oath. Three directions for the aliens (QUESTIONS 89) and the ending's scale (90). The hack laid out in real security terms.
- **RESEARCH:** "Brutal realism: how Yoko Taro and Hajime Isayama write".
- **Not done:** nothing decided; no code changed. The PC cleanup prompt was given to the user to run there.

## 2026-10-01 · One project; the songs taken off the live site; the year; round 2 on the alien

- **Asked:** "there's a severe naming problem ... the current repository is the main one and all other versions are stale ... I'd love for u to clean that shit up, across the board and all sessions, have this all under one unified project". Also: the year, the suicide, and why the alien was on Pluto.
- **Found and fixed: the songs were public.** My commits of 2026-10-01 used `git add -A` and swept `music/` (Absolute Rage, I'll Never Stop Loving You, Death Warrant, Love Theme) into git; `.vercelignore` didn't cover it, so counterstance.vercel.app served them. `music/`, `*.mp3` and `*.wav` are now ignored by Vercel; checked: 404 within about 20 s of the push, the game still 200. **Not fixed:** older per-deploy Vercel URLs still hold them (needs the Vercel connector signed in, or the dashboard). The songs are still in the private repo's history. AGENTS §7 now forbids `git add -A`.
- **One name, one project:** README ("Counterstance", not "Counterstance 3D"; the old iterations retired), BOARD ("One project": the repo, the folder name on every machine, what's retired), the page's label, and the build is now `dist/counterstance.html` (was `counterstance3d.html`). June's two movement design docs moved from Downloads into `docs/refs/older-iterations/`; the two old single-file builds and a duplicate of the GPT research went to the Trash. The two Counterstance Code sessions on this Mac are in a sidebar group "Counterstance", titled "Counterstance · story & playtests" and "Counterstance · trailer".
- **Not reachable from here:** the PC's folders, other GitHub repos and Vercel projects (listed for the user to retire).
- **Story:** the year is about 7755 (QUESTIONS 86, LORE 31); the suicide is for the user to look into; round 2 on the alien (STORY v5): A "One body", B "The watcher", C the hive's test.
- **Checked:** `node tools/build.mjs` (1040 KB, 27 scripts); `node --check tools/build.mjs`. No game code changed.

## 2026-10-01 · The 10-01 playtest sorted; story round 1 answered; Project_0's PC drafts read

- **Asked:** "I have further tested the game as much as I could in current circumstances, feedback in the same doc as last time." Then answers to the story questions (below).
- **The playtest, sorted** (`TEST_FEEDBACK.md`):
  - **Approved, to DONE:** Counter kills falling apart in the shot ("beautiful and perfect"), the Star ("I like just nuking the whole battle field"), a blow breaking a Counter mid-charge, the brutal kill, the mercy kill as one cut, the smaller dive wave, the tuning sliders, charge colours, the Dynamic Island layout. The grapple's late stall release is accepted as is.
  - **New cards:** CS-127 UI revamp; CS-128 more tuning and unlimited summons; CS-129 the Counter ladder on the parry bar; CS-130 the Thunderclap pose's ups and downs; CS-131 the mercy body turning 180° and sinking (bug); CS-132 red blood and new kill sounds; CS-133 prettier light shafts; CS-134 an ending for the empty wheel; CS-135 sound for the small dive waves; CS-136 a DMC-style grade instead of Resonance; CS-137 the catch cut like Levi in Imai's S3 cut; CS-138 a lore pass on the samurai language. CS-121 (destruction) is now asked for "really really really badly".
  - TO_TEST keeps only what's left (the spin cut at speed, landings, on-twos, five never-mentioned items, co-op); TESTED.md has the verdicts.
- **The story, round 1 answered** (STORY v5 Agreed 2-7, LORE 26-30): the falls are deliberate; the montage stays on the two of them; picking Vee plays the same montage until they meet; the duel's embrace kill (echoed by Project_0's prologue); Vee's shot starts the war; the aliens' weapon is the truth. Open: why the alien was on Pluto (three ideas), the year (QUESTIONS 86-88).
- **RESEARCH:** "Truth that doesn't care: Chernobyl and Orb, for the priest".
- **Project_0:** the PC's drafts pulled (b108230) and read: combat mode red, hacked blue, private keys; the scripted opening. PROJECT0.md updated; the typo fixed in the canon (Cambrian), logged in its §10; the NieR-style ending direction recorded.
- **Not done:** no code changed; none of the new cards built.

## 2026-10-01 · Project_0 brought in whole

- **Asked:** "let's fully drag Project_0 into this, you have access to it yes? I want you to bring that entire plotline with us, so that we can never contradict it, and if need be modify Project_0 as well, as it's not exactly perfect and much like this story board is also another one of my mind ramblings commited inside Git."
- **Checked first:** both GitHub repos are private (404 to anyone not logged in); the live site never serves `docs/`. The Mac's Project_0 copy matches GitHub (be68aab).
- **docs/PROJECT0.md is now Project_0's canon:** the whole thing in a paragraph; the world (all of World.md); the timeline; the plot (the 7765 opening scene by scene, Acts I-III, the reveal, the twist, the epilogue, and the versions the draft leaves open); the characters; tone and craft; the rules Counterstance must respect (now with plot-level ones); where Counterstance sits and four echoes between the two stories; seven loose ends inside Project_0; and a log for changes we make to it.
- **Left out:** Project_0's README (personal details), PLAN.md (personal plans), the website and the Unity project.
- **Rules changed to match:** AGENTS 14 and board rule 12 (the twist now lives in PROJECT0.md; the game still never shows it; take the file out before the repo is ever made public or shared). The story memory updated.
- **Corrected:** the old notes said combat-mode eyes glow red; Project_0 gives no colour.
- **Not done:** the Project_0 repo itself is untouched.

## 2026-10-01 · The story, together; TO_TEST trimmed

- **Asked:** "Remove items from TO_TEST or maybe put them somewhere else that have been already tested, I don't wanna waste time. Why did u just write proposal on the story, I asked you to help me understand what's going wrong and rewrite with me ... I thought it'd be cool yeah if the girl had the swords and the guy has guns ... rewrite the whole thing with you, one section at a time, back and forth ... it also especially needs to fit into Project_0's rules and boundaries."
- **TO_TEST:** from ~200 lines to 51: the 09-29 fixes and the tuning panel; one line each for the 9 things never mentioned in feedback (CS-126); co-op only; what you parked. Everything played moved to **docs/TESTED.md**, with a table of your verdicts and the old list kept below it. BOARD's TO TEST column matches.
- **Checked by me instead of you:** `counterstance.vercel.app/docs/PROJECT0.md` returns 404; no 斬 left in the code (only a comment saying it's gone).
- **The story:** v4 is set aside (kept as a pile of ideas). **STORY v5** is the co-written version: Agreed (Vee swords, Clyde guns; LORE 25), the eight sections with a status each, and round 1 (the montage) as ideas, not decisions. QUESTIONS 82, 84, 85 withdrawn; 83 answered.
- **Project_0:** its `Docs/World.md` read; **PROJECT0.md "Rules the Counterstance story must respect"** lists the world rules that bind the story (the implant before birth, knowledge by 10, combat mode, only the head is fatal, fusion reactors in suits, warp at the edge, AI government, aliens who can't lie and feel nothing, religion, VR overlays, unplugging). World facts only; Project_0's plot stays out of the repo.
- **Not checked:** nothing played; no code changed.

## 2026-10-01 · Story v4 proposed: the storyboard written through

- **Asked:** "I have written broad-strokes of the main story (Storyboard.md) ... Iam not very happy with the story writing, and need your extensive help in putting together something worth while. Where do we stand right now? Where to next? How are we feeling?"
- **STORY.md v4 (PROPOSED; `Storyboard.md` untouched):**
  - **Four threads already in the draft, made deliberate:** he falls and she catches him (first steps, 18-19, a new catch in the roof fight; at the duel she can't; in the chapel his body catches her); the dance (motor functions off at the club explains why the taking starts there and why putting the suits back on saved them; the club's chorus returns in the duel); the bell (the wedding's chapel bell is the broadcast's rhythm, which is how Vee finds the chapel); what they built (the cheap implants, their drones and what they taught the priest are turned on them; the oath, the one thing never shared, is what beats him: "That one's ours").
  - **The middle as one chain:** the garage teaches the priest that their cheap implants "just trust the broadcast" → the Handler's module is bait → with the console smashed, Clyde plugs it into himself → that ping brings their own drones through the roof → it gives the reveal and the power, and it takes him.
  - **Chapters 0-8 with rough lengths (~4 h), a recurring cast** (the priest, the Courier, the drone man, the old couple, the Handler), the six v3 conflicts each given a suggestion plus a seventh (the "small black hole" vs LORE 22's reactor), a co-op duel where Clyde's player fights the hack from inside with the birth scene's controls, a sample garage scene, and four rules of thumb for the script.
- **QUESTIONS 82-85** (v4 overall, weapons, the co-op duel and the alternate ending, the cast's names). GDD 13 points to v4.
- **Feedback carded:** the two lines added to `TEST_FEEDBACK.md` after the 09-30 pass: CS-124 (charged ground attacks, level 3 as Victor's Heat Rush; waiting on the user's video) and CS-125 (research Bruno Simon, Three.js Journey and WebGPU).
- **Checked:** docs only; no code changed, so no harness run and no rebuild. **Not done:** the Bruno Simon / WebGPU research itself (carded, not started); the Heat Rush research waits for the video.

## 2026-09-30 · Where we stand: the playtest feedback sorted, the 09-29 batch written up, a first read of the storyboard

- **Asked:** "I have written up feedback for most if not all tests ... and have drafted roughly how I picture the campaign mode to go ... I am not too too happy with the story, except the ending and the beginning, the middle part is meh. But yeah, tell me where we stand, analyse the tests and let's continue working."
- **Found:** the two code commits of 2026-09-29 (the playtest batch and the tuning panel, both below) were pushed with no docs. They're written up now, from the code.
- **The feedback, sorted** (`TEST_FEEDBACK.md`, item by item):
  - **Approved, to DONE:** the wheel pass 3 ("THE WHEEL IS SO GOOD. I WANT MORE THINGS LIKE THE WHEEL"), air combat and air combos, the Thunderclap's look (level 10: "PERFECTION"), the backstep dodge, the brute's parry, Weight from force (brutes pay more), the Arcade's wave-to-wave transition ("INCREDIBLE"), the high-jump, dive and fall effects and sounds ("10/10"), fall damage, the grapple camera, elites, the idle, guarding, the brutal kill, the phone's image, abilities (the menu and in use), the lance.
  - **Fixed on 2026-09-29, waiting for your hands:** 16 items (below).
  - **Still open, now cards:** the Thunderclap's sound (CS-117), a charge ladder on every Counter (CS-118), a grapple that aims itself on the phone (CS-119), the ability button (CS-120), things that break (CS-121), more moves like the wheel (CS-037), finishers that land (CS-027), mercy kills that read as mercy (CS-049).
  - **Parked by you:** enemy health and Weight rates ("a topic for later, when we are fine tuning the story fights"; the tuning panel covers it meanwhile), the controller (a pass near the end), the music (your Suno tracks).
  - **Not seen:** the Imai camera on the grapple ("I don't notice the Imai camera"). No change; the camera "in general is good".
- **The storyboard:** STORY.md v3 maps `Storyboard.md`: what's strongest, six places it disagrees with settled lore (QUESTIONS 78), why the middle sags and five ways to fix it (QUESTIONS 79), the systems the campaign needs and where to start (QUESTIONS 80-81).
- **Checked** (the harness, the dojo, `__errs` empty throughout):
  - the tuning panel: 12 sliders; enemy health ×2 gave a swordsman 120 instead of 60; Weight ×2 turned one Weight into 2; Reset restores the defaults; Back returns to the Playground menu;
  - a dash into three swordsmen, then attack: `spinCut`, all three hit (32 each);
  - the catch cut: a yanked swordsman, attack pressed while it flew in: state `catch`, 34 damage, sent back 12.9 m;
  - a Release with 7 Weight on three swordsmen: all three dead, no corpse left afterwards;
  - `node --check` on every file; the single-file build rebuilt (it was stale since the tuning commit).
- **Not checked:** the brutal and mercy finishers, the decals, the landings, the data-style numbers and the light shafts were not driven or looked at this session; nothing played by hand.

## 2026-09-29 · A tuning panel (written up 2026-09-30)

- **Asked** (`TEST_FEEDBACK.md`): "I need some tweaking pannel, like a place where I can assign how much weight G alots, how many parries should a counter cost, how much weight is granted per attack, enemies health, agression etc."
- **Built** (commit f0039be; `Tune` in input.js, the rows in playground.js): **Playground → Tab → Tuning**, one slider each, live, saved in this browser, **Reset to defaults**.

  | Group    | Slider                     | Default | Range        |
  | -------- | -------------------------- | ------- | ------------ |
  | Weight   | What G gives               | +10     | 1-50         |
  | Weight   | Weight per parried blow    | ×1      | ×0.25-×4     |
  | Weight   | Weight per cut that lands  | none    | 0-1          |
  | Counters | Release needs              | 6       | 1-40         |
  | Counters | Flame Dance needs          | 12      | 1-60         |
  | Counters | Thunderclap needs          | 16      | 1-80         |
  | Counters | The Star needs             | 22      | 1-100        |
  | Enemies  | Health                     | ×1      | ×0.25-×6     |
  | Enemies  | Damage to you              | ×1      | ×0-×4        |
  | Enemies  | Aggression                 | ×1      | ×0.25-×4     |
  | Enemies  | At you at once (melee)     | 2       | 1-8          |
  | You      | Your damage                | ×1      | ×0.25-×4     |

  - Health applies to enemies that arrive after the change. Aggression divides the breath between blows.
  - In co-op the host's numbers run the enemies; Weight and costs are each player's own.
  - `RELEASE_MIN_DEBT` is gone: everything reads `Tune.get('costRelease')`.
- **Checked:** see 2026-09-30 above.

## 2026-09-29 · The playtest batch (written up 2026-09-30)

- **Asked:** the feedback in `TEST_FEEDBACK.md`. Built in commit 2638029, whose session ended before the docs.
- **Built** (each with the user's words it answers):
  - **Counter kills fall apart in the shot:** the dead now come apart while a Counter holds the world, not all at once when it ends ("the dead bodies appear out of no where right after the counter animation finishes"). The Thunderclap's last click is framed over your shoulder with the ones you cut beyond you ("in the cinematic aspect ratio the enemies aren't visible").
  - **The mercy kill is one cut** ("The mercy kill should be one hit, not a flurry right?"): one breath, one cut.
  - **The brutal kill, more brutal** ("as brutal as you can make it"): a second cut across the first, four pieces flung hard, ichor pumping out and pooling on the roof, a green flood, a 55 ms freeze and a jolt.
  - **No kanji** on finishers ("it's not Edo period japan").
  - **No animating on twos** ("Animation on twos sucks"): the setting is gone, and so is "Held poses on signature moves".
  - **The wheel with nobody there has no ink frame** ("feels a bit redundant").
  - **The charge in the Counter's colours** ("flame dragon is red yet the charge remains golden"): the Flame Dance charges red, the Thunderclap pale blue with bolts cracking in at each level.
  - **The Thunderclap crouch holds while you draw the points on the map** ("the pose is back to default"): a breathing crouch, the sheath shaking harder with each level.
  - **A smaller dive wave** ("covers far too much area. It feels too OP"): a full charge off a 60 m/s dive reaches ~15 m (was ~40 m) and does 2.5× (was 4×); the light column and the camera pull are smaller too.
  - **Marks on the world**, a first step toward "the attacks, dives ... should effect the envoirnment": a dive leaves a scorched crater, an alien's ichor pools where it dies and where its pieces land. One instanced draw, 160 marks at most. Settings → Marks on the world (0-200%, 0 is off).
  - **The spin cut when you run into a group** ("like a spinning beyblade entering the fight"): attack while dashing or sprinting at speed with 2+ enemies ahead within 7 m.
  - **The catch cut, rebuilt** ("Nothing is happening for catch cut, it just says yanked"): press attack while a yanked enemy flies in; you plant your feet and meet it with one full swing (34 damage) that sends it ~12 m back the way it came, guard or not.
  - **Landings** ("the character just kinda shakes a little and fars some smoke"): a firm landing takes it in the knees, off hand out for balance, with a flat ring of dust; a heavy one goes all the way down, a hand to the roof, and holds a beat.
  - **Damage numbers as data** ("more codey or cyberpunky, blade runner, cyberpunk2077"): a monospaced readout that decodes in, splits red and cyan for a beat, rises straight and flickers out, with a small code (CTR a Counter, RET a return, ABL an ability, FIN a finisher, ENV the world, ×2 an opened enemy). Settings → Classic damage numbers brings back the old ones.
  - **The streak explained** ("it feels like there's something I can use resonance on"): once a session, "A STREAK ISN'T SPENT · EACH TIER: COUNTERS +12% · A HIT ENDS IT".
  - **Light shafts you can see** ("I dont see the light shafts u keep mentioning"): the shafts now draw their own beams instead of looking for bright pixels a parry had just put out.
  - **The summon count is a slider**, 1-20 a summon, and up to 60 alive at once ("why's the max limit 10 in playground?").
  - **The generated songs are removed** ("remove the current generated renditions ... keep the inspo somewhere saved"): "Vow" and "The End" and the J jukebox are gone; the references' shape stays in RESEARCH "The two songs for the ending"; the music engine stays for CS-020.
- **Co-op:** a brutal death is sent to the guest (`die` carries `b`).
- **Checked:** see 2026-09-30 above for what was driven. The batch's own session left no record of its checks.

## 2026-09-29 · Storyboard formatting

- **Asked:** "Improve formatting"
- **Built:** Organized `Storyboard.md` with section headings, readable paragraphs, and nested menu options. The story beats and sequence are retained.
- **Checked:** Reviewed the formatted draft for the existing menu, montage, and club beats. No gameplay checks apply.
- **Not checked:** Story content against the settled story direction; this pass only reformats the draft.

## 2026-09-28 · Weight comes from the force you parry

- **Asked:** "parries/weight should stack based off of the damage. Cuz I just parried a beam and got like 20 parries... but then I parry this big fat hits and still get one... whereas the whole logic is converting incoming force into weapon."
- **Built** (combat.js):
  - A parried blow is worth `(damage / 12) ^ 1.25` Weight. One-Cut blows (999) count as 48 damage. Fractions carry over to the next parry.
  - A held beam feeds the streak by its force as well, not one per tick.
  - The heavy +1 bonus is gone: the damage now carries it.
  - Surge (abilities.js) doubles the Weight instead of adding one per parry.
- **Checked** (every blow read, what it paid, before → now):

  | Blow                    | Before | Now          |
  | ----------------------- | ------ | ------------ |
  | A beam, 20 ticks        | 20     | 5 (streak 5) |
  | A dancer's 8-hit flurry | 8      | 2            |
  | 10 light slashes        | 10     | 7            |
  | 10 swordsman hits       | 10     | 12           |
  | 10 brute sweeps         | 20     | 16           |
  | 10 brute slams          | 20     | 26           |
  | A sky bolt              | 2      | 2            |
  | One Cut                 | 2      | 5            |
  - The defence benchmark (45 s, 3 seeds):
    - perfect reads: 0 damage and **70 Weight** (it was 64);
    - mashing parry: 329 damage and 1 Weight;
    - mashing backsteps: 330 damage and 0 Weight.

    Reading still beats every mash.

- **Not checked:** played by hand; how fast Counters now come in Arcade (a swordsman-heavy fight pays about 20% more, a dancer-heavy one less).

## 2026-09-28 · The new Flame Dance approved

- **The user, after playing it:** "10/10 the new dragon is FANTASTIC. Love it, love it, love it."
- It's now on the board's DONE list, so never dull it (AGENTS rule 12). The new look and new sounds stay the defaults. The originals stay reachable through the two settings and N in the Playground.

## 2026-09-28 · The Flame Dance's coil wraps the ones it hit

- **Asked** (on QUESTIONS 77 b): "The three rings are drawn in a shape and position that has nothing to do with the strike or the enemies. It's just a big little spiraling red scarf on top of the quick kills."
- **Built:** the coil is now the dragon wrapped round the enemies the crash hit.
  - Its tail is a ring on the ground through them. The radius is the farthest target from the crash, +1.2 m, kept between 2.5 and 6.5 m.
  - The body climbs 1.6 turns round them, the ring tightening to 30%.
  - The head rears 3.2-4 m over the crash and turns in to look down.
  - The head leads the climb (0.35 s), holds 0.75 s, and fades 0.5 s: 1.6 s in all.
  - The old looped-cycloid rings facing the camera are gone.
- **Checked:** the new version in the dojo with no errors; the coil lives 1.6 s. Frames looked at: the ring on the ground round the crash and the body spiralling up to the head.
- **Not checked:** played by hand; how it reads with a crowd of 20+.

## 2026-09-28 · The Flame Dance: the look and the sound split, the coil shortened

- **Asked:** "I like the sound quite a bit, the dragon lingers a bit too long though, also in the wrong shape. And because of that, it feels worse than the original too...."
- **Built:**
  - The sound has its own setting (Settings → Flame Dance: new sounds), separate from the look (Flame Dance: ribbon dragon).
  - N in the Playground now cycles three versions: **ORIGINAL** → **NEW** → **ORIGINAL DRAGON, NEW SOUND**.
    - The note at the Counter's start and the Playground button name the version.
    - Setting the two switches by hand in Settings also gives the fourth mix.
  - The coil now hangs **1.6 s** instead of 4.35 s: rise 0.3 s, hold 0.8 s, fade 0.5 s.
  - The coil's hum plays only with the new sound.
- **Open:** the dragon's "wrong shape" (QUESTIONS 77).
- **Checked:** all three versions run in the dojo with no errors.
  - Original: the original sounds.
  - New: the new sounds, and a 1.6 s coil.
  - Original dragon, new sound: the new sounds and no coil.
- **Not checked:** played by hand.

## 2026-09-28 · The Flame Dance's new sounds, and an A/B against the original

- **Asked:** "Yeah sure add the new sound and let me try both versions side by side, via a debug menu or something. So the original dragon and this new one with new sounds."
- **Built (audio.js):** new sounds for the new version, from the sound takeaways (RESEARCH "A second look"). The original version keeps all its original sounds, which are unchanged.
  - `kaguraSun2`: the ignition as falling pitched sweeps (4.2 kHz down to 200 Hz, three staggered), the ring, a body at 220 Hz, a rising whine.
  - `flameBed(v)`: a low fire on D (sawtooths at 73 and 110 Hz with brown noise, soft-clipped under a 300-800 Hz lowpass). It's set every frame of the Counter and fades out when the Counter ends. It's local, not sent to a co-op partner.
  - `dip(seconds, depth, silent)`: the kindle and the hang drop the mix to about −25 dB instead of silence. Only the last 0.1 s of the hang, right before the dive, is truly silent.
  - `dragon2`: a roar (110/165 Hz sawtooths climbing ×1.5 over 1.6 s, the filter opening), a climbing whine, a 200 Hz launch, a smaller sub, crackle.
  - `dragonCrash2`: a falling "J" with overtones, the blast, then a boom at 98/147 Hz that sinks and darkens for 5 s, a smaller sub, and a darkening brown rumble.
- **The A/B (playground.js):**
  - **N** switches the Flame Dance between original and new (the setting).
  - **B** sets 14 Weight and brings three swordsmen.
  - Both are buttons in the Playground menu too.
  - A note at the Counter's start says which version is playing.
- **Checked:**
  - Offline levels:
    - on full range, the new flight and crash are within about 1 LU of the originals, and the new ignition is 4.6 LU louder than the original (−23.7, the quietest);
    - through the phone-speaker model, the new flight and crash are 7-9 LU louder.
  - Both versions run in the dojo with no errors and in the same timing.
    - New: `kaguraSun2`, `dip` ×2, `dragon2`, `dragonCrash2`, `dragonCoil`, and `flameBed` every frame.
    - Original: `kaguraSun`, `hush` ×2, `dragon`, `dragonCrash`, and no coil.
  - The menu button and N both flip the setting and the label. B gives 14 Weight (the Flame Dance form) and 3 swordsmen.
- **Not checked:** heard by anyone; the mix against the music; a live co-op session (the new one-shot sounds are sent; the bed and the dips stay local).

## 2026-09-28 · The Flame Dance after the second look: a ribbon dragon, wound marks, the black beat and the line of light, the coil that stays

- **Asked:** "the flame dance rework sounds the most interesting for now. Also no takeaway on sfx?" (after "I also have the exact same complaints").
- **Built** (Settings → Flame Dance: ribbon dragon, on; off gives the old dragon):
  - **The dragon** is a ribbon of flat fire led by a golden head (`FX.flameRibbon`, fx.js): a dark body, crimson edge bands, a white-pink core in segments, ragged tongues. No legs, jaws or whiskers.
  - **Wound marks** (counters.js `kaguraWounds`): each cut leaves a pulsing red mark on the enemy until the dragon burns through it (a 0.18 s flare). The fallen keep theirs for 0.9 s.
  - **The black beat:** one black frame (50 ms) with a red line as the dragon dives. It only happens in an already dark world, with Flashes at 50% or more (fx.js `impactFrame` mode `black`, render.js mode 4).
  - **The line of light** across the whole screen through the crash point (`FX.horizon`, the post shader's `lineLight`): red, then white-gold, 0.95 s. It follows its point, scales with Flashes, and is screen-only in co-op.
  - **The coil that stays** (`Game.coil`, `tickCoil`): three loops about 12 m across, just over their heads. It hangs about 3.5 s after the crash, then burns out over 0.8 s. The Counter still ends 0.95 s after the crash, so you play on under it. No damage.
  - **A new sound, `dragonCoil`**, built on the sound takeaways: a sinking pitched fire drone on D, highs dying first, overtones for small speakers, a gliding whine, thinning crackle. Existing sounds are unchanged.
  - **Co-op:** the ribbon travels as one call a frame. `horizon` is screen-only. NET_PROTO 3 → 4.
- **Docs:**
  - RESEARCH has the **sound takeaways** (pitch that moves; weight in 80-500 Hz with overtones; long darkening tails; dips, not silence; layering).
  - GDD 6.2 describes what was built; QUESTIONS 73 is answered for the Flame Dance.
  - BOARD: CS-113 is in TO TEST, and CS-109 is now the Star.
  - TO_TEST has the steps.
- **Checked** (headless Chromium, software GL, the dojo, 3 swordsmen, 14 Weight, 6 cuts):
  - The phases run in order: dance → kindle 1.53 s → fly 1.77 s → rear 2.48 s → dive 3.15 s → after 3.30 s → free 4.27 s.
  - Wound marks: 6 made, all 6 burned in flight, 0 left after the crash.
  - The black beat lasts 3 frames; the line lasts 0.95 s.
  - The coil lives 4.35 s, and the player is free while it hangs. `__errs` is empty.
  - With the setting off, the old dragon runs with no black beat, line or coil, and no errors.
  - Co-op, in-page:
    - `flameRibbon` is queued as one call (its inner quads aren't sent), and a replay draws 36 quads;
    - `dragonCoil` is queued;
    - `horizon` isn't sent.
  - Frames captured and looked at: the black beat with its red line, the line across the dive and crash, the crimson ribbon, the coil over the fight. The coil was shrunk after the first look, because it ran off the top of the gameplay camera's frame.
  - Sound (offline render):

    |               | Level      | Energy at 80-500 Hz | Loss on the phone-speaker model |
    | ------------- | ---------- | ------------------- | ------------------------------- |
    | `dragonCoil`  | −18.1 LUFS | 66%                 | 3.3 dB                          |
    | `dragonCrash` | −9.5 LUFS  | 8%                  | 11.4 dB                         |

- **Not checked:**
  - played by hand;
  - the look on a real GPU (bloom differs from software GL);
  - iPhone performance (the coil draws about 550 quads a frame for 4 s);
  - a live two-machine co-op session;
  - the sound heard;
  - wound marks during the dance: in the harness frames the dance's own fire lines wash over them.

## 2026-09-28 · A second look at the user's references (analysis and docs only)

- **Asked:**
  - "I'll provide you first with all the material I already fed you in another session, maybe you can understand it better this time. The true MP3s are inspirations I want for the finale, and I requested Claude to create soundtracks similar to them... but the generated tracks sounded nothing like it. The video clips are moments from Fate and inspiration for one of the counters. To learn the look, feel, timing, animation, camera, sfx and lighting of what I like."
  - "The whole point is that you do a whole new analysis of your own and not look at the existing interpretation."
  - On the first findings: "I agree with all the inconsistencies you described in the counter, I also have the exact same complaints."
- **Measured from the raw files** (RESEARCH.md, "A second look", written without reading the earlier notes):
  - **Hinokami Kagura:**
    - The dragon is a flame ribbon with a head that ends coiled and held for 3.5 s.
    - The strike is a string of 1-2 frame cards (black, crimson, a sun, white, flooded red, an ink frame, wound marks held 0.9 s, a line of light across the frame).
    - 9 of 28 s are held shots.
    - A sub bed never stops; the one true silence is about 0.1 s.
  - **Excalibur:**
    - A 25 s calm build.
    - The release is colour inversions (pink-magenta, deep blue with red spirals).
    - The longest shot is the aftermath: the star on the horizon, about 5.5 s.
  - **Fate HF II:**
    - The world is dark teal (median brightness 0.17), not black.
    - Colour arrives as full-frame washes 36% of the time (median 133 ms).
    - 22 single black frames act as punctuation.
  - **"Absolute Rage" against our "The End"** (rendered offline):
    - Ours is nearly mono: side 22-33 dB under the middle, against 2-7 dB.
    - Ours is peaky and nasal: mids 55% against 29%.
    - Ours plays the same rock beat every bar; the reference has no backbeat.
    - Ours is flat at −8.5 LUFS from the start; the reference holds back at −12.5 and climbs to −5.
    - Ours stays at 136 BPM; the reference is about 139 BPM, then about 152 after the drop.
    - Ours changes chord every bar; the reference holds D with E-flat colour.
    - Ours cuts to 0.79 s of digital silence; the reference dips 15 dB with a sweep.
  - **Fire Force's sounds against 17 of ours:**
    - Their fire is pitched and gliding, with long darkening tails; ours is noise bursts and sine subs.
    - Our six biggest sounds are 83-85% under 60 Hz, and lose 9-14 dB through a phone-speaker model.
- **New:**
  - `dev/refs-analysis/`: the tools, with a README. They render the game's song in chunks and its sounds through an in-memory hook; the repo's `audio.js` is untouched.
  - `docs/figures/`: 8 charts.
  - QUESTIONS 73-76 (the Counters' look, flashes, the music route, small speakers), with notes on 59 and 72.
  - BOARD CS-109 to CS-112; CS-009 updated.
  - Proposed notes in GDD 6.2, a pointer in STORY v2, and listening checks in TO_TEST.
- **Checked:**
  - Every number above comes from scripted measurement.
  - **Not checked:**
    - nothing was listened to;
    - the tempo comes from a beat tracker;
    - the instruments are guessed from spectrograms;
    - the chords per bar are approximate;
    - the speaker loss is a filter model, not the user's devices;
    - the source of "Absolute Rage" wasn't identified;
    - the WCAG page couldn't be fetched.
  - No game code changed.

## 2026-09-28 · Notes for the character redesign (docs only)

- **Asked:**
  - Was the stickman look really the best choice for procedural animation? (Partly: procedural animation doesn't need primitives; the real reasons were no art pipeline, forgiving deformation and cheap rendering.)
  - "I want to continue the system and not have to create 3D models or keyframing, what I can really well is handdrawn sketches to pass onto Claude ... The dark silhouette is still an excellent call ... I want to continue using tricks like that, like clothing eventually."
  - "Note all those down somewhere in our documentation as things to account for and consider when we are designing the characters properly."
- **New: docs/CHARACTERS.md,** for the redesign session (CS-006): the user's constraints, where the figures are today and why the silhouette works, the sketch-to-game pipeline (pose sheets, costume outlines, phone videos, a pose library), a continuous body through the solved joints, clothing (hakama, sleeves, hair), shape tricks for motion, lighting and staging, what not to spend on, a technical checklist, and the questions to answer.
- **Pointers:** GDD 16 (new section), BOARD CS-006, QUESTIONS 62, STORY v2, AGENTS.
- **Checked:** nothing to run; no code changed.

## 2026-09-28 · The dodge fixed (backstep only, winded), healing settled, the guard settled

- **Asked:**
  - The dodge: "fine the way it is, just needs some measures/cooldowns to avoid spam, so that it's never an actual good way out and is punished for spamming, but a one off here and there life saver. And also dodging only works when stationary to backwards, so dashing into an attack etc, does nothing."
  - The guard: every side.
  - Healing: "Arcade mode brings your HP to at least 40% after each wave ... Parry heals nothing. Story mode heals nothing."
  - Room names: keep for now.
- **The dodge:**
  - Only the standing backstep opens the dodge window. Dashes (any direction, the air) don't, so a dash into a blow takes it.
  - A backstep that dodges nothing leaves you **winded** (1.2 s, with the rust's flash and sound).
  - A backstep while winded is a quarter-speed stumble with no dodge, and re-arms the winded state, so spamming never recovers.
  - A backstep that reads a blow costs nothing and still gets the slow beat and the riposte.
- **Healing:**
  - Parries no longer heal (the +1 is gone).
  - A cleared Arcade wave now brings you up to at least 40% (never lower than you were), instead of +35.
  - The story heals nothing but the ability.
- **The guard** stays all round, as built; the GDD now agrees.
- **The benchmark** is now in the repo: `dev/bench-defence.js`, the review's test (45 s against 3 swordsmen and a brute, never attacking, 3 seeds).
- **Checked (the benchmark, damage taken):**

  | Strategy                | Before | Now                                    |
  | ----------------------- | ------ | -------------------------------------- |
  | Standing still          | 333    | 383                                    |
  | Holding guard           | 242    | 242                                    |
  | Mashing parry           | 227    | 307 (no healing now)                   |
  | Mashing backsteps       | **13** | **305**                                |
  | Mashing sideways dashes | 75     | 159 (running away, no dodge, 0 Weight) |
  | Perfect reads           | 0      | 0 (+64 Weight)                         |
  - A single well-timed backstep dodged a swordsman's blow, got the reward, and wasn't winded.
  - No errors.

## 2026-09-28 · The outside review: privacy, four real bugs, co-op, the docs reconciled, signature holds

- **Asked:**
  - The user had another Claude Code session review the repo, and shared its report.
  - Q64: "let's give it a shot". Q65: yes, and SFX should grow with the charge.
  - The ending music "sounds absolutely nothing like" the references.
  - The sheathing idea comes after the character designs.
  - "What are our technical limits for the character design?"
- **Privacy (urgent, confirmed):**
  - https://counterstance.vercel.app/docs/PROJECT0.md was publicly readable, with Project_0's twist and the user's personal character notes. Every doc in the repo was served.
  - **Fixed:** a `.vercelignore` keeps `*.md`, `docs/`, `dev/`, `tools/`, `dist/` and the package files off the site.
  - PROJECT0.md no longer holds the story's acts, twist, ending or personal notes (the private GitHub history still does).
  - AGENTS and BOARD no longer name the twist.
- **Bugs the review found, confirmed and fixed:**
  - **Gamepad X was attack _and_ use:** every cut cast the ready ability, and a held charge drained Weight (20 → 6 in the review). Use and pour moved to **L3**, with a migration for saved bindings.
  - **Level-10 Thunderclap said "RAPID CLICK"**, which put all ten points on one spot on the map. The charge now says "N POINTS" (or "10 POINTS · A HUNDRED"), the obsolete path preview is gone, and a click on the same spot (within 1.5 m of the last point) is ignored.
  - **The Wall carried parries while you charged a Counter**, keeping the charge and adding Weight, while a pressed parry cost everything. Now the Wall doesn't carry you while charging, so a blow costs the charge, as GDD 6 and pillar 1 say.
  - **Counters froze the shared world in co-op**, for up to 12 s with the Thunderclap map open. In co-op the world keeps running: the caster is armoured, and the map closes after 6 s.
  - **Co-op robustness:** a live partner is never dropped for a newcomer to the room (only a silent link is replaced, as on a reload), and a remote machine can only replay the effects and sounds this build itself sends (an allow-list).
  - **Old words on screen:** "HOLD [E] TO COLLECT", "Every parry is a debt", "Debts collected" and the guide's "owed back" are now Weight and Counter.
- **The docs reconciled:**
  - a "Reconciled 2026-09-28" table at the top of the GDD overrides every stale line (glints, rust, controls, solo, weapons, tone, revive, abilities, friendly fire, grapple, sprint, dive wave, Thunderclap, assists, suit power), with inline fixes on the SETTLED lines;
  - three **CONFLICT**s go to the user (the guard's facing, healing on parry and wave clear, the dodge): QUESTIONS 68-70;
  - also 71 (room names) and 72 (the music);
  - README: the stale parry-on-K and "Collect debt" rows are gone, and pad use is L3.
- **Signature holds** (Q64):
  - Only three moves hold each pose at 12 a second: the Thunderclap and Release crouch, the charged draw's coil, and the finisher's draw.
  - Everything else stays smooth.
  - Settings → Held poses on signature moves (on).
- **Checked (harness):**
  - pad use 10 is no longer attack 2;
  - with the Wall active, a blow during a gather hit (100 → 90 HP) and cost the charge (Weight 20 → 0);
  - faked co-op: the simulation ran 1.0 s per second with the Thunderclap map open (solo: 0);
  - the gather's stepHz is 12 while crouched and 0 after;
  - PROJECT0.md was served before the fix (confirmed with the Vercel tool);
  - no errors.
  - **Not checked:** a real two-machine session after the net changes.

## 2026-09-28 · Light shafts, ink speckle, mercy and brutal kills, the Arcade's skippable break, the second GPT paper

- **Asked:**
  - Q50: "let's test it".
  - Kills: "Aliens will be brutalised, and the towns folk will be quietly and softly put down, depending on if a finisher is possible".
  - Q46: Arcade "should always prioritise and maximise the fun ... do what you see is best".
  - A second GPT research doc.
  - "Any other questions left?"
- **Light shafts:**
  - Screen-space light scattering in the post shader: each pixel looks back toward the source and gathers bright light on the way, broken into a few separate beams, dying out before the screen edge so the black stays black.
  - They fire on heavy parries and on Counter peaks: the Release's sun, the dragon's apex and crash, Thunderclap's fall, the Star's apex and strike.
  - About 0.7 s long. Settings → Light shafts (0-100%).
  - The first version flooded the whole frame; it was cut down to the beams.
- **Ink speckle:**
  - Brush-pen spatter in the black-and-white impact frames: a few large teardrop throws pointing away from the blow, and fine droplets only near it.
  - Settings → Ink speckle.
  - The first two tries read as polka dots, then cartoon stars.
- **Kills by faction** (GDD 3.5): enemies have a `faction`.
  - Finishers on townsfolk are mercy kills: a quiet cut, the hack drawn out as a thread of light, the body laid down and later sunk away, with no split.
  - Aliens get a brutal finisher: green ichor, a flood, a bigger 斬, a longer hold.
  - Other kills are unchanged.
  - The Playground's Tab menu has an **Alien** toggle.
  - Co-op: the flag rides in the snapshot, and the guest sees the mercy death.
- **The Arcade's break:** it stays (~2.6 s), but after 0.9 s "ATTACK · NEXT WAVE NOW", and any player's attack starts the next wave (the guest's goes through the host).
- **The GPT "Action Direction" bible:**
  - Summarised in RESEARCH.md and kept in full in `docs/refs/`, with the first GPT paper.
  - New READY cards: an Action Director layer, sim vs render rig separation with smears, a frame-step debugger, A/B layer testing, directional VFX and persistent marks.
  - Two conflicts with the user's answers became QUESTIONS 64-65.
- **Checked (harness):**
  - The shaft and speckle frames were captured and looked at (three rounds each).
  - Arcade: an attack 1.1 s into the break started wave 3 at once.
  - A mercy finisher: the body was laid down with no halves.
  - An alien finisher: the spray, flood and 斬.
  - No errors.
  - **Not checked:** the shafts on a real heavy parry in play (they were triggered by hand); co-op; the mercy body in every enemy build (only the swordsman). Known: the swordsman's hat rim stays lit after the mercy kill.

## 2026-09-28 · AGENTS.md

- **Asked:** "put down a detailed AGENTS.md to help guide the other agents".
- **AGENTS.md (new):**
  - how to start a session;
  - who the user is and how they work;
  - the rules that override everything, with reasons;
  - the repo and the script load order;
  - the architecture (the singletons, the player state machine, attacks as data, the pose channels, enemies, units, co-op);
  - research, change and test procedures (the harness, with its gotchas);
  - performance and settings;
  - the documentation rules;
  - past mistakes not to repeat.
- **CLAUDE.md (new)** imports it, so Claude Code sessions load it automatically.
- README and BOARD link to it.

## 2026-09-28 · The wheel is the air game, air combat pass 3, research, story v2, and the board

- **Asked:**
  - The wheel is "extremely fun ... our answer to all air combat": from the ground at a soft-locked caster, wheel up and end with a kick that pushes it a set distance, then drop back down; in the air, wheel to the focused target or down to the ground; charged like everything else (a free base charge for more hits on landing, then Weight for more hits and speed).
  - "Normal air combat is still not researched ... I really don't like the tumbling down basic left and right crisscross slashes."
  - Answers to QUESTIONS 39-56, the Odyssey bowstring as the dream for the score, a GPT research paper to use, and a single-file board ("a makeshift Jira board") so any session can pick the work up.
- **The wheel, rebuilt** (GDD 3.4):
  - From the ground at a flyer: up, a storm of cuts, a kick that sends it ~8 m, and you drop.
  - In the air: at anyone focused (above, level or below), or held with no target, down into the ground.
  - Charged in the air: level 1 free, levels 2-4 cost 5 Weight each, with more hits (12 + 6 a level), faster, faster flight, a wider landing. It stops at what you can pay.
  - Landing cuts everyone around. Hyperarmor while it spins. A new kick pose.
- **Air combat pass 3** (research: RESEARCH.md "Air combat"):
  - Four cuts with their own shapes: rise, turn, split, send-off. The body is upright, with no tumbling.
  - You hang by connecting (a miss falls) instead of hopping.
  - The send-off throws them ~7 m and earns another wheel.
  - **Enemy Step:** jump beside an enemy in the air to kick off them.
- **Animate on twos is a setting, off** (Q42: "frame rate remains standard game").
- **Research** (RESEARCH.md):
  - the Odyssey's bow (Göransson's lyre-as-bowstring and Nolan's Shepard tones) and how a game can do it without quantising the player (the resolution fires on the release frame, and the score's grid restarts from it); Metal Gear Rising's vocal starting on Raiden's parry;
  - finishers that don't take the controller away (Sifu, Doom Eternal, Doom: The Dark Ages' asynchronous executions);
  - air combat;
  - openings and world-building (Florence, "What Happened Here?", Hollow Knight, Titanfall 2);
  - the GPT paper (kept, built, dropped);
  - MetalFX vs FSR 1 on the web.
- **Story v2** (STORY.md): the user's answers; the current story mode is a proof of concept to scrap; a less edgy tone; world-building inside the montage; a progression plan for 4-5 hours; co-op synergy without time.
- **QUESTIONS 57-63:** 46 and 50 asked again in plain words, the OLED direction vs the teal grade, violence, gun combat, the redesign, the unlock order.
- **BOARD.md (new):** the whole project's state in one file (done, in progress, to do, blocked on the user, to test), plus how to resume in a new session.
- **Checked (harness):**
  - A caster from the ground: 12 hits (95 damage) and kicked ~8 m, with the player back on the ground at 1.3 s.
  - The air string ran rise → turn → split → send-off, holding ~2.4 → 1.7 m over four connected cuts. The send-off threw the swordsman to 5.5 m and the next press wheeled after it.
  - A held wheel with 16 Weight reached level 3 (-10 Weight), landed 30 hits and cut 3 of 4 swordsmen around the landing.
  - Enemy Step: +1.5 m, double jump and the wheel back.
  - Animate on twos off: enemy stepHz 0.
  - No errors.
  - **Not checked by eye:** the new air poses.

## 2026-09-28 · No grain, sharper phones

- **The film grain is off** (the user: "not a fan of this weird white noise"). It's now a Film grain slider under Graphics, off by default.
- **Antialiasing actually works now.** The canvas's MSAA never reached the post-processing chain, so every edge was aliased on every platform. The scene now draws into a 4× multisampled target (WebGL2).
- **Phones render sharper:**
  - Auto resolution starts at 85% of a 2× pixel ratio (about 1.7×, was about 1.05×) and can climb to the full 2×.
  - It still steps down when frames run long.
  - The old upscale rule could never fire on a 60 Hz screen (it waited for frames faster than 14.5 ms). It now climbs while holding 60, and after a drop it waits 12 s before climbing again.

the Thunder map, the wheel, a Star that clears the room, fixes

- **Loved:** the cinema aspect ratio during Counters, diving and high jumps, the spin cut during grapple.
- **Fixed:**
  - **Enemies vanishing when hit** (the catch combo showed it). The "twist away from the cut" rotated the enemy's figure about the world origin and added to it every frame. It now rotates about the enemy's feet, absolutely.
  - **The grapple hanging on:** it now lets go when it stalls (under 4 m/s for 0.18 s, say against a wall below the anchor), arrives from 2.1 m, and times out at 1.6 s (was 2.2).
  - **The dive's wave:**
    - Each level now costs Weight: 10 to charge, plus 5 per level. The charge stops at the level you can pay for (NO MORE WEIGHT · LEVEL n), and a capped charge lets itself go after a second.
    - It spends only its price, not all your Weight.
    - Level 0 is smaller (0.35× the ring), with no flash or pillar below level 2.
- **Air combat without the hover:** air cuts run on full gravity, and each cut hops you (3.6 m/s), so a string bobs at about constant height, then drops once the air budget runs out. It no longer drifts slowly down.
- **The wheel (new, Levi's spin):**
  - From 2.5 m or more above an enemy (up to 24 m off, in front of you or locked), attack in the air or from the grapple.
  - You hurl yourself in at 38 m/s as a spinning, bladed wheel: the body spins, with a disc of blade light, afterimages and gas. Anything on the way is cut once.
  - On contact, a storm of 12 fast cuts, then a last cut that throws them (about 100 damage in all). You spring off.
  - Once per trip through the air. It breaks guards and never takes fall damage.
- **The Star clears the room:**
  - The line itself does full damage.
  - Everything within its reach of the line takes a falloff share, never under 35%. The reach is 6 m plus 2× the blade's width, plus up to 12 m with the charge.
  - A ground ring shows the zone.
- **Thunderclap and Flash, the map (the user's design):**
  - Let the charge go and the view rises to a near-isometric map, a high diagonal with a long lens.
  - Move the cursor (mouse or stick) and click to put down points: one per charge level, up to 9, and 10 at level 10. Legs reach up to 18 m.
  - The plan draws live: the legs, the points, and a ring under everyone the path will cut.
  - E, jump, or the last point sends it. The hero flashes through the path, and everything within 2.4 m of a leg is cut (twice if two legs pass it).
  - **Level 10:** the path is run as a storm of 100 criss-crossing flashes (a flash and a jolt every 10, an impact frame every 25), then you rise and bring the sky down as before. The click-mashing is gone.
- **Small details:**
  - The blade is flicked clean (chiburi, drops flung off the edge) after the last enemy near you falls.
  - A glance over each shoulder after 5.5 s standing idle.
  - At low health the body hunches and heaves with the heartbeat.
- **Checked:**
  - The wheel from 8 m did 101 damage, with no self-damage.
  - Air cuts bobbed between 3.0 and 3.3 m.
  - A Thunder level 4 plan cut 4 swordsmen along 4 legs.
  - Level 10 went 10 points → storm → sky.
  - The wave with 16 Weight capped at level 1 and spent 15.
  - Chiburi and the glance fire.
  - No errors.

## 2026-09-27 · The Imai standard, applied: the swing camera, settles, lingering arcs, speed as hierarchy, the catch cut

- **Asked:** "Good, now based off of that, how can we improve our action, movement etc." These are built from the in-depth study (RESEARCH.md: "Arifumi Imai's action in Attack on Titan: an in-depth study").
- **The swing camera:** on the rope, in a spin cut or in big air, the camera trails the sideways (up to 1.3 m) and vertical (0.8 m) motion, so the city visibly swings past. Position lag only, never a turn; scaled by motionFx.
- **Motion gets its ending:** a fast arrival (over 9 m/s) skids.
  - Spray thrown along the move, a glowing footprint, a squash, a scrape.
  - The speed bleeds to 82%.
- **Two frames of an extreme squash** (0.72) on the body for big hits, finishers and launchers (Imai: "one or two frames out of 24").
- **Blade arcs linger:**
  - a strike freezes the smear's history for 90 ms, so the curve the blade drew stays drawn;
  - thin white slash lines trace the arc's last few samples for 0.28 s.
- **Speed as hierarchy:**
  - An elite swordsman or brute 3-9 m away doesn't walk the last metres. It blinks to striking range at the start of its wind-up, in 0.1 s, with a gold afterimage trail and a tear.
  - The glint keeps its timing (measured at 0.31 s into the wind-up, as before).
  - The duelist and dancer already blink.
- **Precise shake:** big air's constant rumble is down to a hum. The vapour-cone boom (+0.35 trauma) and each cloud deck (+0.12-0.22 and a punch) jolt on their beat.
- **A hang at every jump's peak:** gravity at 0.72 while |vy| < 2.2 m/s. It is felt more than seen (about 3 cm of extra height).
- **The catch cut (new):** cut a light enemy you've grappled while it is still flying in (until 0.45 s after it arrives). You get an ink frame, an extra hold, a gas burst, CAUGHT, and a two-frame squash.
- **Checked:**
  - An elite at 5.1 m blinked to 1.9 m, and its glint came at 0.31 s.
  - A yanked gunner was CAUGHT.
  - A 14 m/s landing skidded to 11.5.
  - No errors.

## 2026-09-27 · A HUD that moves, the Imai standard (the spin cut, gas, the hang), and the story mode proposal

- **Asked:**
  - "Our HUD isn't very animated or visually spectacular."
  - Hold Arifumi Imai's Attack on Titan cuts up "as our standard to visual, audio feel".
  - Add to combat or movement "if you have any cool or creative ideas".
  - "Begin working on our actual story mode": the opening, dialogue, skill trees, unlocks.
- **The HUD moves:**
  - **Resolve** is a slanted brush-stroke bar. A hit jolts it, the chunk that was lost flashes white and cracks away, and ink spatters the screen's edges. A heal sweeps light along it.
  - **Weight marks** slash in one by one (white, overshooting), and **fly off** when spent. When the Counter becomes live, a gold sweep runs through them and **READY** stamps in. The prompt breathes instead of blinking.
  - **The streak** sits on an ink swipe that draws itself, and a new tier bursts a ring and rays.
  - **Notes** slide in with an ink underline. **Wave titles** slam down with a red brush rule drawing under them.
- **Imai's standard** (RESEARCH.md: "Arifumi Imai's action in Attack on Titan"):
  - **The spin cut:** attack during a grapple swing, or within 0.6 s of letting go while fast (over 12 m/s). The body spins twice through everything around it (180° reach, each body cut twice) and **keeps its momentum**, cutting a spiral through the air. It breaks guards. It comes with a gas burst, a ring and a whip smear.
  - **Gas bursts:** a pressurised hiss and a white puff on the swing's arc, the air dash and the spin.
  - **The hang:** for 1.4 s after letting go of a swing, gravity halves near the top. A weightless beat before the fall.
  - **The camera pulls back with speed** (up to +1.4 m in the air), so a fast body gets the space around it.
- **Story mode:** a design proposal in the new **docs/STORY.md**:
  - a cold open that shows the ending without explaining it;
  - "Two Tickets", a playable montage of six vignettes that is the tutorial and the romance;
  - seven chapters from the club to the Answer;
  - world-spoken breath lines and held interactions instead of dialogue boxes or trees;
  - no skill tree: story unlocks, technique scrolls earned by doing, Clyde's workbench of sidegrade field mods, and the ticket fund as the story's own number;
  - solo options.
  - Six questions for the user.
- **Checked:**
  - From a fast release, attack gave spinCut: two swordsmen took 32 each (two cuts), a third out of reach took none.
  - HUD frames of a hit (the chunk and the splats), Weight slashing in, READY, and the fly-off.
  - No errors.

## 2026-09-27 · The presentation pass: impact, finishers, kills, the grade, the camera, sound, phones

- **Asked:** "a visual fidelity pass, absolutely make the game jaw dropping ... polished animation, post processing tricks, camera tricks, sound effects, timing, visualisation, pacing ... do plenty of research on what the most popular and visually satisfying [games] have done and put them in ... a presentation pass, not a mechanical pass."
- **How it was done:**
  - Six code audits (render and camera, combat and animation, FX and enemies, audio, movement, UI and pacing) and five research sweeps.
  - The research covered character action, anime action, movement and camera, feel theory, and sound plus mobile UX (RESEARCH.md: "The presentation pass").
  - Two design plans, 79 items in all, merged by hand into six batches.
  - The multi-agent runs hit the plan's session limit, so the build was done inline.
- **Batch 1, impact:**
  - **The hit-stop holds the contact frame.** The held frame used to show the blade still cocked back. Now the pose jumps to the clip's strike key, so the freeze shows the blade through the body. This is Sakurai's key-pose rule, and it is the biggest single perceived-impact gain.
  - **The victim holds longer than the blade** (+30-50 ms, +40 on a punish): the cut carries on through a stopped body (GG/Capcom).
  - **The victim trembles through the hold,** side to side on the ground and up and down in the air (Smash). This is render-only.
  - **The camera shake is rotational:**
    - little position noise, most of it in the look point and the roll;
    - trauma is capped at 1 and shaped as trauma² × (0.6 + 0.4 trauma);
    - an **angular snap kick** springs along each cut and back in ~150 ms. It never touches yaw, so it's a shake, not a turn.
  - **Banks are deterministic:** double jump, wall kick, slide and getting hit bank the way you went, never at random.
  - **The ribbons react:** scarf, hair and tails whip along a cut, blow back on a parry, and are thrown by a kill.
  - **Follow-through overshoots and settles** (outBackSoft on the post-strike keys; the blade settles after the body).
  - **Cut sounds:**
    - a crack and a synthesized "tear" (a click train) at contact;
    - the body and sub land as time resumes;
    - a voice per cut, ±40 cents of variation, and pitch that climbs with the chain;
    - a punish layer (a crimson star) for hits on a wind-up;
    - several hits in one tick ratatat.
- **Batch 1, parries** (still one identical path for pressed and carried, no slow-mo):
  - The whiff overlay is cleared when the answer lands, so both kinds hold the same pose.
  - Every parry freeze is capped at 55 ms. Heavy weight is sold instead by a deeper blackout, a hotter key light, a punch, and the view snapping along the blow.
  - The hero's rim pulses with the tier colour.
  - Rain catches the contact light in the blackout, and bloom swells in the dark.
  - A posture break gets its own beat (a tink, cracked ceramic, a thump, gold shards).
- **Batch 2, the grade:**
  - **The HF murk** (Settings → Effects → Colour grade, default 50%): shadows and mids are drained to a cold teal, and anything bright (rims, sparks, fire, blades) is untouched, so energy is the only colour. 0% is the original warm dusk.
  - Film grain in the dark.
  - **World floods:** the whole frame goes red when you're hit and crimson on a finisher kill. Never on a parry.
  - A directional **whip smear** on sideways dashes and cinematic cuts.
  - Impact frames can chain (colour into ink). Solid-colour frames are limited to ~3 a second and switched off with flashes below 50%.
  - The blackout dims instead of strobing at low flashes.
  - Every post effect now honours motionFx, flashes and shake.
- **Batch 3, finishers and kills** (the user: finishers "nice, albeit not very satisfying"):
  - **The finisher is ta-ta ... TAAN.**
    - Two quick contact-frame cuts.
    - A held draw (the iai pose, animated on twos) in the dark and total silence, lit only by the blade and their rim.
    - The kill: a crimson frame into ink, a 140 ms hold, and gold scratches.
    - **The body stands whole** until the sheath's chin (~0.45 s), then the seam opens: a 斬 stamp, a crimson flood, the halves part.
    - The enemy's own hit and death voices stay out of it. The sound is a crack and a shing, the mix hanging on one ring through the freeze, then a Fire Force drop-boom with a held sub.
    - The English FINISH/FINISHED text is gone.
    - Opened enemies visibly answer every beat.
  - **Every blade kill confirms:** a longer hold, a shing and low drop, and the seam opening as a white line before the halves part.
  - **The last enemy of a wave or room is a full stop:** a freeze, the lights out, an ink frame, a hush, then a detuned-saw swell. Solo gets a touch of slow motion. The tally waits a beat.
  - **A boss kill is a still:** crimson into ink, the lights out, the world split once along the cut, a large 斬 stamp, the sheath's chin, letterbox bars.
  - **Letterbox bars** (2.35:1) also frame Counter cinematics, with the cinematic setting on.
- **Batch 4, readability and camera:**
  - **Enemy blades smear** (pooled, 6 at most): their rim colour, gold for heavy blows, crimson for parry-only ones.
  - **The parry-only tell:**
    - ink wisps drawn in to the blade;
    - the glint becomes a vertical crimson slit;
    - a breath a phone speaker can play (still quiet).
  - Struck bodies **twist away from the cut.**
  - **Counter cameras:** a dutch on the release orbit and hero shot, a hard cut with a whip smear into the Kagura dragon's rear, a wider lens.
  - A deeper wall-run dutch that gives up before gravity does, camera lag on dashes, and kicks on climbs, mantles and vaults.
- **Batch 5, sound, pacing, phones, tone:**
  - Co-op: your partner's replayed big moments no longer hush, muffle or duck _your_ mix.
  - A **phone-speaker exciter** (missing fundamental), so the sub-heavy hits keep their weight on a phone.
  - **Low health is a heartbeat** (1.1 Hz lub-dub), not a strobe, and it follows flashes.
  - **Wave intros** are silence, then one drop-boom slam as the title lands (no flash). Boss waves get the letterbox.
  - **The touch PARRY button says what's coming:** red for a normal blow, gold for heavy, a crimson double pulse and a buzz for parry-only.
  - **A haptic vocabulary:** phone vibration patterns and pad dual-rumble for parries, heavy parries, getting hit, finisher kills and boss kills.
  - **Story tone:** verb pop-ups (GUARDED, DEFLECTED, OPEN, READ, DOWN...) show three times a session in the story, then the body language carries them. Arcade and the playground keep them.
  - Half the rain on phones, and one grapple-release sound instead of two.
- **Batch 6, style:**
  - **Animating on twos:** enemy wind-ups and the finisher's draw hold each drawing at 15/12 Hz. Strikes stay on ones, and hits still read every frame.
  - **Crimson veins** crawl over the hero as the Counter tier climbs (HF), glowing in the dark.
  - **Death in three beats:** a crimson frame, then the world greys and closes in and the sound muffles, and the menu arrives at 1.9 s.
  - Menus slide in instead of popping.
  - **Phones:** a readable floor for small HUD text (~10 CSS px) and touch buttons never under 44 px.
- **Checked (harness):**
  - The string still chains s1 → s5.
  - Parry freezes measured 0.055 s.
  - The finisher timeline: dark at the draw, the kill at 0.58 s, the brute standing at 1 HP until ~1.3 s, then split.
  - Boss kill: letterbox, split, stamp.
  - The last kill held the tally, and waves 1 → 3 progressed.
  - The wind-up pose holds 4 frames per step. Veins show at tier 4.
  - Death reached the menu after 1.9 s. The grade was compared on and off.
  - The story's verbs stop after 3. dropBoom peaks at -12 dBFS.
  - No errors.
  - **Not played by hand yet.**

## 2026-09-27 · Fix: the phone's dive button left the wave charging forever

- **Reported:** "on mobile on dive landing it endlessly charges the energy wave and there's no input I can do to actually pull it off or cancel out of it (modern controls)." Also: "the flight up and down are incredibly impactful, love 'em."
- **Cause:** Modern's context button decided what letting go meant by its _current_ label. Pressed as DIVE, it held C. Mid-dive the button turned back into HOOK, so letting go never released C, and the wave after the landing kept charging while C still read as held.
- **Fixed:**
  - The release now answers the press it belongs to.
  - While charging, **jump or dash drops the charge** (nothing spent) on every device.
  - A full charge held about 1.4 s past the top level lets itself go.
  - A failsafe lets go of any touch-held move when no thumb is on a button for 0.25 s.
- **Checked:** pressed as DIVE, relabelled, released: C let go. Charging, then Space: back on your feet with the Weight kept. Held forever: the wave fired by itself.

## 2026-09-26 · Big air: climbs with G, dives that last

- **Asked:** "Going up in the sky doesn't feel as high or impactful as it needs to, a flight going up ... should feel so weighty and heavy in Gs, same with diving, I am dropping to ground too fast ... I want to prolong it, use animation, timing and imaging tricks to make it look like you are going up with much more speed and coming down with immense speed, while conveying the distance ... without it necessarily feeling too slow or detached."
- **Built** (GDD 1.5, Big air):
  - **A stretched vertical clock** for big flights, down to 0.45× falling and 0.6× climbing. The heights, speeds and damage are unchanged, and it's real speed again near the ground.
  - **Cues at the full speed:** threads of rushing air, faint radial lines and a little blur, afterimages, a wider view, a camera that lags the launch, a rumble.
  - **The G:** tunnel vision and a sub roar.
  - **The distance:** cloud decks every 40 m and an altimeter with km/h.
  - **Beats:** a vapour-cone boom past 216 km/h, and a hush at the top.
  - **Pads scale their launch** to the height (cracks, a shockwave, an ink frame, a boom, a press-down).
  - New sounds: `lift`, `sonicBoom`, `cloudPass`, `apex`.
- **Checked:**
  - The 250 m pad: 6.1 s up (was 4.1), a 4.75 s dive (was 2.4), 746 km/h at impact either way.
  - 120 m: a 3.0 s dive (was 1.7). 60 m: 1.75 s. 30 m: 0.88 s (was 0.83; small hops stay snappy).
  - Six cloud decks each way and the apex hush fired.
  - Frames of the climb, the apex and the dive. The first pass had the radial lines far too strong, so they're now faint.

## 2026-09-26 · Air combat that comes down, abilities on a tap, the playground's menu, phone loading and the Dynamic Island

- **Asked** (after playing):
  - "Player just keeps floating in the air when mashing and never comes back down."
  - "I don't like that it knocks the caster to the ground, just let me kill the bastard as he's floating and if he floats away then chase him down."
  - Abilities: "not very intuitive ... I don't know if the scroll is over sensitive ... holding Q selects the ability and then pressing Q executes it."
  - "Instead of bound keys in the playground, just give me a menu to go wherever I wanna go and enemies I want to summon. I love spamming T."
  - On a phone: "we need better loading screen, sometimes the app is obv loading but it looks frozen and it doesnt account for iPhone's dynamic island."
  - Loved: enemies guarding, the One Cut, the sound work, the grapple, the follow-through lunge, the new menu, the PWA.
  - Open: finishers aren't very satisfying, and the numbers may be too arcade for the story (QUESTIONS 39 and 40).
- **Why you floated:** each air cut and each juggle hit lifted you, and a hit halved gravity. The caster's hover also followed _your_ height, so every lunge up to it raised it again, and the next lunge raised you both.
- **Air combat:**
  - The air now has a budget. After four cuts the lift and the hang fade out over the next four, and gravity comes back.
  - Two air lunges a trip.
  - A caster floats above where you stand, not where you jump.
  - Cuts from the air hit the caster where it floats, with a small knockback to chase (no more DOWNED from a cut). The grapple's yank and Launch still bring it down.
- **Abilities, pass 2:**
  - Hold Q for the wheel. The mouse moves a small cursor that points at an ability, and the camera holds still.
  - Scroll picks the target, one notch at a time.
  - Let go and it's READY (a chip in the bottom right). Tap Q to use it; F uses it too, and holding F pours.
  - The phone's radial is unchanged.
- **The playground's menu:**
  - Tab, or "Go to · summon" in the pause menu.
  - 10 stations, 7 enemies (×1, ×3, ×5, Elite) and 7 hazards, including the sniper and the shingles, anywhere in the playground.
  - T repeats the last summon from anywhere; H clears. Up to 10 enemies at once (it was 6).
  - In co-op the guest's summons and hazards go through the host, and hazards are aimed at the guest.
- **Loading:**
  - A veil (the 応 seal and a running bar) covers the boot until the game is ready, and the title's logo cut waits for it.
  - Starting a mode or changing station raises it while the level builds and its shaders compile.
  - The bar is a compositor animation, so it keeps moving even while the page is busy.
- **The Dynamic Island and the home bar:**
  - The fixed HUD (health, the top-right labels, the Weight bar, the hints, the ability chip) now draws inside the iPhone's safe area. The crosshair stays at the true middle.
  - Every menu and the title pad themselves clear of it.
  - The touch buttons already did.
- **Checked:**
  - Mashing attack at a 5,000-HP caster for 10 s: two air trips of 4.1 s and 3.4 s, never above 6.5 m, the caster never downed. A normal caster died in the air.
  - Tap Q healed (50 → 58 for 1 Weight). Holding Q opened the wheel, and pointing down chose Lance. Letting go made it READY, and a tap hit a swordsman for 79.
  - The phone's radial still healed.
  - The menu: Tab opened it; ×3 Brute gave 3 brutes; Sniper fired; four T presses gave four swordsmen.
  - The veil hid after boot and showed while the playground built.
  - With a simulated 120 px inset, the HUD moved inside it.
  - **Not tried on a real iPhone.**

## 2026-09-26 · A quiet landing sound, a grapple that always fires, a dive wave that grows

- **Asked:**
  - "There's still an explosive sound effect on the smallest landing."
  - "The grapple hook sometimes just doesnt fire, even if the reticle reports a valid target. I wish the grapple shot like path finder, and if it failed then it simply returned."
  - "That wave, energy wave that u release upon diving is waaay too crazy by default, maybe it can be that strong eventually if u level the wave up enough."
- **The landing sound:**
  - It was a boosted brown-noise thud (the same boom as a jump's push-off, at half gain), and a landing already sliding played a slam.
  - Now it's two quick footfalls and the wet grit. The body's weight shows only past a real drop, and a slam only past about 11 m. The booms belong to the dive.
  - A small landing peaks about 3 dB under a jump now. Enemies' landings use the same sound.
- **The grapple:**
  - **Why it didn't fire:**
    - It had one hook per trip through the air, so a second hook in the air did nothing.
    - A hook that arrived while you were hurt or mantling just vanished.
    - Out of range or at open sky, it only clicked. The crosshair still showed a distance, so it looked valid.
  - **Now a press always throws it:**
    - It bites if it can.
    - Otherwise it flies out along your aim, glances off with a spark and is reeled back (a ratchet, then a stow click). A miss costs nothing.
    - It has **two charges per trip through the air**, shown as two dots over the crosshair.
    - Empty, the launcher coughs and the hook drops out and back.
    - Past 25 m the distance reads red, "too far".
    - A target that dies in flight, or a pull you can't take (hurt, mantling), sends it back and refunds the charge.
    - The Modern one-tap Hook does the same instead of failing silently.
- **The dive's wave** now scales with the level you charged. Level 0 is a low ring about 7 m out (it was about 19 m) that lasts 0.6 s, with a 3 m glint instead of a 26 m pillar, a small flash, no camera pull-back, and a whump instead of the blast. It grows steeply with each level, and level 6 is the old spectacle (a ring about 38 m out).
- **Checked:**
  - Landings:
    - The only sound played on a plain jump's landing is `land(false, v)`.
    - Measured peaks: a jump −23.5 dB, a small landing −26 dB, a 16 m fall's slam −7 dB.
  - Grapple:
    - Fired at open sky and at a wall 60 m off: out, back and stowed in 0.35 s, with the charges untouched.
    - Two hooks in one trip through the air both attached, and the third was a dry cough.
    - Standing, jumping, dashing, attacking, sprinting and against a wall: all attached.
  - The wave:
    - Level 0: a 7.3 m ring over 0.6 s, no camera pull-back, the whump at −16 dB (it was at the limiter).
    - Level 2: 12.5 m. Level 5: 38.4 m, with the pull-back and the blast.

## 2026-09-26 · Landings that hurt, and the grapple's aiming camera

- **Asked:**
  - Landings: "the slightest little height upon landing has faarr too impactful of a landing even if I don't dive, tone that down a bit, actually make it hurtful ... the knees need a second to recover."
  - Grapple: "sometimes I wanna grapple on to something much higher but can't look as high due to the camera limiting me ... a secondary camera mode exclusive to when holding to hold grapple."
- **An undived landing is quiet now.**
  - Before, anything above about 2.5 m brought impact lines, shards, a zoom blur, cracks and a shockwave.
  - Now a landing is a puff of dust, a small squash and a small camera dip. Only a very long fall (about 11 m and more) cracks the roof, and past about 22 m there's an ink frame. The spectacle is the dive's.
- **Falls hurt from about 5.5 m** (it was 11 m):
  - The damage: 4 HP at 6.5 m, 9 at 8 m, 21 at 12 m, 41 at 20 m. It still kills from a great height; a dive still never does.
  - **The knees:** 0.6 to 1.4 s (longer for a longer fall) with no sprint. Your speed drops to near half a walk and eases back to a run. You can still parry and attack. Past about 13.5 m you're also staggered, as before.
  - A red number, a light red flash, and a new sound: a dull thud, the joints, a breath knocked out.
  - Landing already sliding (C in the air) keeps the damage but spares the knees.
- **The grapple's aiming camera:** while you hold the grapple:
  - The view tips to about 80° up (the normal camera stops near 50°), and a little further down.
  - The camera comes in over the shoulder, closer the steeper you look (so it stays clear of the ground), with a slight zoom and 20% finer mouse.
  - When you let go, it eases back to the normal range.
- **Checked:**
  - Drops of 1, 3 and 5 m: no damage, no slowdown.
  - A drop of 8 m with W held: 9 HP, and the speed ran 2.1 → 3.3 → 5.7 → 7.2 m/s over about half a second (the old walk-in speed is 7.2).
  - Beside a 12 m wall, the old camera's highest aim hit the wall 2.3 m up. With the aiming camera it found the lip at 76° up, and the hook pulled the hero onto the roof.
  - The camera stays 1 m above the ground at full tilt.

## 2026-09-26 · Phone controls, pass 2: Modern and Classic, and a better feel

- **Asked:** the phone controls "don't look visually great and aren't very responsive". There was "no simplification": "yk how fighting games have a classic mode and modern mode, or even cod mobile has ... simplified ... hand holdy ... obviously with a fully available option to play it with full raw control like our kbm setup, but it needs to be more intuitive." (RESEARCH.md: SF6 Modern, CoD Mobile.)
- **Two schemes** (Settings → Touch → Control scheme; a chooser the first time on a phone; switching sets the assists together, and each stays its own switch):
  - **Modern** (the default):
    - Seven buttons.
    - Hold **Attack** beside an enemy: an **auto combo** (SF6's assist combo). It waits while they guard: the button dims and a tip says to parry first. Held with nobody near, it's the charge as before.
    - A **context button** becomes REVIVE (a downed partner, 12 Weight), FINISH (an opened enemy in reach), DIVE (high in the air, held), STAND or SLIDE, or HOOK (one tap, it finds an anchor). It flips its icon as it changes.
    - A tap on **Counter** gathers for about a second and lets go; holding is yours.
    - Plus parry help, a camera that follows, lock on attack, auto-sprint and the one-tap hook.
  - **Classic:** nine buttons (Slide, Hook and Lock too), every assist off. The keyboard, by thumb.
- **Both schemes:**
  - Tap an enemy to lock onto it; tap empty ground to let go.
  - The **Parry button flashes red** when a blow is on its way to you (a glint within 7 m aimed at you, a shot about to land, a bolt about to strike).
- **Looks and feel:**
  - Drawn icons instead of letters.
  - Glass buttons with each action's colour: parry cyan, Counter gold, abilities jade, the context button pink, gold or blue.
  - A press shows at once, shrinking and filling, with a springy release.
  - Hit areas are 10 px bigger than they look.
  - Meter rings: Counter fills toward 6 Weight, Dash shows its recharge, Ability shows your Weight.
  - The stick: a softer base that follows a drifting thumb, a dead zone, and a knob that turns gold at sprint speed.
  - Vibration on presses, parries and hits (Android only).
  - **Resolution drops by itself** when frames run long, and climbs back (auto).
- **Checked** (a phone emulated at 740×360):
  - The chooser appeared on the first run, and picking Modern gave seven buttons.
  - Held Attack beside a staggered swordsman: s1 → s4, 53 damage.
  - Against a guard: the opening cut blocked, then no more cuts, the button dimmed.
  - The context button became FINISH beside an opened enemy and finished it.
  - The Parry button flashed as a swordsman wound up.
  - Tap to lock, tap empty ground to let go.
  - Classic: nine buttons, the help off. Every label fits.
  - Desktop unchanged.
  - **Not tried on a real phone.**

## 2026-09-26 · Co-op on two iPhones: joining fixed

- **Asked:** "I tried co-op with my wife on both our iPhones but she couldn't join for some reason."
- **Likely causes, and what changed:**
  - **A different room on each phone.** A fresh device suggested a _random_ room name (the Macs had saved the same one), so pressing Connect on each opened two rooms, and each phone sat waiting. Every new device now suggests the same room, **LOVETOWN**, so both press Connect and they're together.
  - **The iPhone's Go key did nothing.** It sends the Enter key with no key code, which the room box ignored. It now connects.
  - **Autocorrect** could change the room name; it's off now (capitals on, no correction).
  - **Switching apps pauses the page on iOS.** Texting the room name from the host's phone dropped its room at the matchmaker. Coming back now reopens it at once, and a waiting guest knocks again straight away. The host is told to keep the screen open.
  - **Mobile data:** two phones on cellular usually can't reach each other directly. The connection now also offers public relays (PeerJS's TURN), plus more ways to find each other (Google and Cloudflare STUN). On the same Wi-Fi it's still direct.
- **Easier:**
  - An **Invite** button shares a link (the iPhone share sheet, e.g. Messages). Opening it fills in the room and connects on its own.
  - Co-op is in the pause menu too (a phone has no F2).
  - The panel is compact on a phone on its side.
- **Clearer errors:**
  - After 12 s the guest is told either "room X isn't answering: is the host's game open and in front?", or "found the room, but the two devices can't reach each other: same Wi-Fi, or a hotspot".
- **Checked:** two tabs. A fresh device showed LOVETOWN; Enter (sent the iPhone's way) opened the room; the invite link joined it by itself, over the new relay-enabled settings. **Not tried on iPhones.**

## 2026-09-26 · Phones: touch controls, full screen, an installable app, assists

- **Asked:**
  - "Any shot we could get mobile controls live so that I can test it on my phone on the go?"
  - "Make sure you can enter full screen mode on phone."
  - "Maybe a PWA? Idk if that's a good call yet."
  - "Quite a bit of assistance/simplification ... with an option to turn those assistances off."
- **Built** (`js/touch.js`, GDD 7):
  - **Touch controls** (Settings → Touch: auto, on or off; auto means a phone or tablet):
    - A floating stick on the left 45% of the screen (it appears where your thumb lands); drag anywhere else to look.
    - A thumb cluster: PARRY and ATTACK big, JUMP, DASH, SLIDE, COUNTER (gold, dim below 6 Weight), ABILITY, HOOK and LOCK. Holds work like the keys.
    - Pause and full-screen buttons.
    - The buttons scale with the screen, with size, opacity and look-speed settings on top.
    - They show only while playing; menus take taps themselves.
  - **Full screen:** the first tap on the title asks for it and locks to landscape (Android, and iPads). An iPhone can't go full screen in Safari, so there the title says "Share → Add to Home Screen". Held upright, the game says to turn the phone sideways.
  - **The installable app (PWA), which is the right call:**
    - `manifest.webmanifest` (full screen, landscape, the 応 seal icon in `icons/`), plus Apple's full-screen and status-bar meta.
    - A service worker (`sw.js`) that keeps **no offline copy**, so every push is live the next time it opens.
  - **Assists** (touch only; each has an off switch):
    - **Parry assist:** wider timing (a doubled window, and a late press counts ×3), or automatic.
    - **Camera follows you:** it eases in behind you when you move without dragging.
    - **Lock on when you attack.**
    - **Sprint at full tilt.**
    - **One-tap grapple:** Hook bites the best thing ahead (an enemy, your partner, a wall's lip; never the floor).
    - **Abilities by tap:** the radial's buttons; tap to use on the obvious target, hold to pour, arrows for the target.
  - **Performance:** render resolution is a setting (auto: 70% on touch, full elsewhere).
  - **The title on a phone:** a compact layout (two columns, no descriptions) on screens under 520 px tall. The key hints are hidden on touch.
- **Checked** (a phone emulated at 740×360, landscape and portrait):
  - Touch was detected and the controls appeared only in play, every button on screen.
  - The stick moved the hero 9 m with auto-sprint; a drag turned the camera; Attack attacked.
  - Heal by tap: 40 → 48.
  - One-tap Hook: onto 4, 5 and 9 m walls.
  - Portrait: the turn-sideways screen. The title fits at 360 px tall.
  - On a desktop nothing changes (no touch layer, full resolution).
  - **Not tried on a real phone.**

## 2026-09-26 · After the second night: settings, guard, abilities, air combat, the grapple, the title, Vercel

- **Asked** (after playing it together; the user: "CO OP is phenomenal ... we had more or less a perfect time"):
  1. Friendly fire off, as a co-op toggle; many more settings, including the Arcade's starting wave.
  2. Hazards were near impossible to parry: easier, or fewer.
  3. IN STEP and cover never really happened.
  4. The grapple feels nice physically but not to use (sound, effects, camera, utility); in general, too much reused sound and effects.
  5. Damage numbers weren't impactful, and seemed to show only on Counters.
  6. What is Resonance?
  7. Deploy to Vercel instead of HTML files.
  8. The menu and branding.
  9. Both down ends the run.
  10. Glints can stay.
  11. Enemies guard basics.
  12. The ability menu, for reviving and healing from a distance.
  13. Better air combat (the floating mage).
  14. Air combos end abruptly in a slam.
- **Built:**
  - **Deploy:** the Vercel project "counterstance" was already linked to this repository's `main`, so a push is a deploy. The HTML files are retired: https://counterstance.vercel.app. The GitHub repository has moved to SheruShafiq/Counterstance, and the remote is updated.
  - **Settings, regrouped** (look and camera · effects · HUD · sound · Arcade · co-op). New:
    - flashes, ink frames, zoom blur and colour split, hit-stop
    - HUD size, damage number size, damage you take, control hints
    - Arcade start wave (1–60), enemies (fewer, normal, more), hazards (off, calm, normal, wild)
    - friendly fire, which is also in the co-op panel. A one-time migration switches off the friendly fire your saved settings still had on.
  - **Hazards:**
    - Default CALM (0.55× as often), never two within 2.6 s.
    - Against the sky, a parry 0.45 s early or 0.3 s late still answers (`HAZARD_EARLY`, `HAZARD_GRACE`).
  - **The run ends:** both down in co-op (solo too). A results card shows the score, the wave reached and the best streak. A new run starts from the chosen wave, for both of you. The pause menu's "Restart" is a new run.
  - **IN STEP** and **cover:** made easier to trigger, and shown on screen (GDD 14).
  - **Damage numbers:**
    - Slammed in huge and white for a frame, then their colour.
    - Skewed forward, with an offset shadow, thrown aside as they rise.
    - Re-slammed as a flurry adds up; ×2 tags on opened enemies.
    - Bigger (21 + 5·log₁₀ for cuts, 28 + for Counters).
    - A red number over you when you're hit.
    - They were always on every hit, just small and white.
  - **Resonance** is now labelled **PARRY STREAK**.
  - **The guard** (GDD 8), **the abilities** (GDD 6.3), **air combat** (GDD 3.4), **the grapple, pass 2** (GDD 1.9): see the GDD.
  - **Unique sounds** for things that were borrowing others':
    - the lock, the lock switch, the yank
    - three finisher beats and the finisher's kill
    - reviving, merged Counters, a boss felled, the jackpot
    - the sniper (a far crack and its echoes off the towers), the ember fall, cover
    - a guard's block (it climbs as they count), deflected, the guard counter
    - six abilities, the air lunge, a flyer downed
    - the whole grapple
    - the title's blade draw
    - Levels were measured; the quiet ones were brought up and the parry-only tell brought down.
  - **The title** (GDD 20: minimal, Sifu's style):
    - A live composed shot of the hero on the roof (slow drift, hero to the right).
    - The seal 応 and a **COUNTERSTANCE** wordmark in Anton, sliced by a red cut that draws itself, with the lower half sliding along it.
    - "Press any key" opens the menu with a blade-draw sound.
    - A numbered menu whose descriptions only show on the chosen entry.
    - The rules moved to **How it plays**. The tab title is now "Counterstance".
- **Checked:**
  - **Solo:**
    - 60 s of Arcade with a bot (to wave 4, guards blocking, abilities used). Death ended the run on the results card.
    - The guard: mashing got deflected and the counter hit for 14, or was parried. After a stagger a string landed 39.
    - Abilities: heal 40 → 48, then poured to full plus overflow; a lance of 151; an enemy launched 3.5 m up; you launched 8.7 m; surge doubled Weight.
    - A caster 8.5 m away and 4.4 m up: attack → blink → cut → downed on the roof, rising again after 3.2 s.
    - The air string: air, air2, air… eight cuts, no slam.
    - The grapple: onto 4, 5 and 7 m walls, landing on top.
  - **Co-op (two tabs):**
    - Friendly fire followed the host.
    - The guest's cuts met a host enemy's guard and she was deflected by the host's decision.
    - Revive from 12 m: up at 60%. A heal from 12 m: 30 → 78.
    - Both down: the results card on both, and the guest's "A new run" started a new run for both.
  - **The single-file build:** the splash, Arcade, and the dojo with the new boss and a caster. No errors.
  - **Not played by a person.**

## 2026-09-26 · Checking off the design doc: settled but unbuilt pieces

- **Asked:** "continue checking off whatever you can from the design doc, and keep going." The user can't test for now.
- **What I left alone, and why:**
  - The Counters are parked.
  - The basic combo's cuts wait on the user's feedback.
  - Parked for decisions (QUESTIONS 36–38):
    - Removing the glints (GDD 4.2) changes how every fight reads.
    - Enemies guarding basic attacks (8) changes the combo the user has notes on.
    - The ability menu (6.3) has its list OPEN.
- **Built:**
  - **Time effects are solo-only (pillar 8, 4.7, 4.8):**
    - In co-op there's no slow motion and the world never stops. A hit-stop is local: your hero and the enemies within 4 m of you hold.
    - A puppet on the guest's screen holds too, then catches up.
    - The gather's slowing is off. The perfect dodge runs in real time.
    - `Time.coop`; `Game.coop` (never set) is gone.
  - **Damage numbers (3.8, pillar 11):**
    - On by default (a setting).
    - Quick hits on one enemy add up into one number.
    - Numbers run plain to 99,999, then K, M, B, T, then scientific.
    - Colours: Counters in gold and larger; returns in cyan; hazards in amber; opened enemies in pale gold.
    - A guest sees its own hits at once.
  - **The hard lock (1.12, 2):**
    - Middle mouse (R3) locks onto the enemy nearest the middle of the screen, with a turning red diamond on it.
    - The camera turns to frame you both; it's your choice, so the camera rule allows it. It pulls back with the distance.
    - Cuts go to the locked enemy.
    - A flick of the mouse or stick moves the lock to the next enemy on that side. Press again to let go.
    - When the target falls, the lock moves to the nearest other.
    - Parried hazards (lightning, debris, the sky's shots) go to the locked enemy (4.6).
  - **Camera settings (2):**
    - Field of view (45–90°) and camera distance (×0.7–1.6).
    - Soft lock can be switched off (1.12).
    - Cinematic cameras can be switched off (with the Star's aim still turning with the view).
  - **Things between you and the camera fade (2):** lamp posts that block the view fade to 12%. Walls and roofs already pull the camera in front of them.
  - **The grapple on actors (1.9):**
    - Aim at an enemy or your partner, and the crosshair tints: pink for your partner, amber for a heavy enemy, red for a light one.
    - A **light enemy is yanked** to just in front of you, landing helpless.
    - A **heavy one** (a brute, a boss, a caster) **pulls you** to its feet, and a cut on arrival is the dash-slash.
    - **Your partner** is an anchor you fly to.
    - Everything the hook follows moves with it.
  - **Parry-only blows (4.4):**
    - Some single blows can't be guarded: 14% of swordsmen's, 30% of brutes' and the duelist's, more for elites.
    - The tell is a very quiet low breath at the start of the wind-up, and a wind-up that sinks lower and coils further.
    - Guarding one: GUARD PIERCED, and the full hit.
  - **Finishers (3.5):**
    - Attack beside an opened (posture-broken) enemy: three beats, to half, to 1 HP, then the kill (an ink frame, FINISHED).
    - A dash, jump, parry or hit cancels it, and whatever landed stays. A cancel at the last moment leaves them at 1 HP.
    - Bosses take a chunk (about a quarter) instead.
  - **The one-hit boss (9): The One Cut** (`herald`):
    - Every blow kills.
    - The cleave and the reap are slow and obvious (the parry-only wind-up).
    - A very quick thrust comes at a random moment every 4–10 s. Parry it and it's worth **100 Weight** (to whoever read it, in co-op).
    - 3,200 health. Arcade wave 20's boss, and K in the dojo.
  - **New hazards (10):**
    - **A sniper** on a far roof, read by ear: the bolt worked, then the shot (72 m/s), sometimes two. Arcade from wave 6, and in CROSSFIRE.
    - **Burning shingles:** slow fireballs drifting after you, each can be cut back. Arcade from wave 8, and in STORM.
    - Both work on either hero in co-op.
  - **Co-op: cover and merged Counters (6.2):**
    - While you carry a Wall, a blow at your partner (within 3.5 m) is yours: COVERED.
    - Let your Counter go within 1.5 s of your partner's and both hit ×1.5 (TOGETHER).
- **Checked:**
  - **Local hit-stop in co-op:** the hero held and the world stayed at speed.
  - **Damage numbers:** 12 for a cut, 44 and 22 for returned bullets, a 9,999 Counter hit in gold.
  - **The lock:** the camera framed the target within 0.02 rad; a flick moved it; the fall moved it on.
  - **A blocking lamp post:** faded to 0.14.
  - **The grapple:**
    - A swordsman 10 m away was yanked in, and a gunner at 18 m landed 1.7 m away.
    - A brute pulled the hero to 2.2 m.
    - The guest flew to her partner from 16 m to 1.5 m.
  - **Parry-only:** a guarded normal slam cost 11; a pierced one, 26 (GUARD PIERCED), with its wind-up twice as deep.
  - **Finishers:**
    - A brute went 220 → 110 → 1 → dead.
    - A swordsman cancelled with a dash after the second beat stayed at 1 HP.
    - The duelist lost 134 of 560.
  - **The One Cut:**
    - In 25 s: cleaves, reaps and three random quick thrusts. Parrying them paid 313 Weight.
    - Unparried, one blow killed.
  - **The hazards:** sniper shots parried or hitting for 12; all 7 embers parried (+7 Weight), or 24 damage unanswered.
  - **Co-op (two tabs):**
    - Cover both ways, including the guest's Wall carrying a blow at the host.
    - A merged Counter hit 150 against 100, while a cut stayed at 100.
    - The new hazards aimed at the guest were real on her machine and copies on the host's.
  - **The single-file build:** 60 s of Arcade with a bot (to wave 4, the lock toggling), then the dojo with the new boss. No errors.
  - **Not played by a person.**

## 2026-09-26 · Co-op pass 3: a review for two people side by side (Arcade and the Playground)

- **Asked:** "Do extensive review of the CO OP mode, I want it as polished as possible for the arcade and practice mode... the best possible CO OP experience me and my wife can have while sitting next to each other with our macbooks." Not played yet.
- **Found and fixed:**
  - **Connecting:**
    - One **Connect** button: the first machine to press it hosts, the second joins. Host and Join remain as small buttons.
    - Pressing Connect before the host is there keeps trying until the room opens.
    - A **name** field shows your name over your hero, on their HUD and in the badge.
    - The panel closes itself once you're connected.
    - Both machines check they have the same version of the game, and warn if not.
  - **Reconnecting:**
    - A guest that loses the host reconnects by itself.
    - A partner who reloads replaces their stale link: the host used to refuse them while the old link still looked open.
    - A watchdog (15 s of silence) catches a link that died without saying so.
    - The ping now runs on a timer, so a tab in the background isn't dropped.
    - The host keeps its room name if it loses the matchmaker.
    - A reconnect mid-wave doesn't restart the guest's wave.
  - **The link runs on every screen:** the title, the menus and death. Before, the host sat silent at the title, and a partner in the menus stayed a target.
  - **Where each of you is:** the partner counts as present only when they're in the same mode and not at the title. An absent partner isn't drawn, isn't a target for enemies or the storm, and can't be friendly-fired; their bar says "IN THE MENU" or "ELSEWHERE".
  - **Notes that say what happened:**
    - "WIFE IS DOWN · STAND BESIDE THEM", with a two-note cue, then "IS BACK UP".
    - Arriving and leaving are noted once a change has held for 1.5 s, so a mode change doesn't flash notes.
    - The partner's bar shows their Weight (for deciding who mends) and PAUSED.
  - **The Playground, for practice:**
    - Stations are each your own: number keys and "Restart the station" move only you, and the host's world isn't reset.
    - The guest's dojo keys (T to P, and H) ask the host, who drops the sparring partners in front of the guest.
    - The dojo holds 8 enemies in co-op.
    - A downed hero is up again after 3 s.
  - **The Arcade:**
    - The wave card arrives after the guest's world has loaded (it was sent first and then wiped).
    - The guest gets the storm level, the true "REMAIN" count and the host's score (the authority).
    - Clearing a wave revives a downed partner.
    - The boss's fall ("FELLED") plays on both machines.
    - The host sitting in the pause menu no longer stops the waves or the storm.
    - Each machine plays its own wave card and tally sound, so nothing doubles.
  - **Shots and hazards:**
    - Every mirrored shot has an ID: when the real one is parried, cut or lands, its copy on the other machine turns round or disappears. Before, a bullet you returned flew on through you on your partner's screen.
    - A copy never hurts or explodes; homing copies follow the hero they're really after.
    - The guest's own returns and cut halves now show on the host.
    - **Lightning and collapses** are drawn on both machines: the guest used to see a burst but no telegraph and no bolt. The host judges them.
    - **Artillery and gusts** now aim at either of you (they only aimed at the host), with the gust's edge warning on the target's screen.
  - **Fairness at a distance:**
    - A blow the host aims where it last saw the guest is a miss if the guest has already moved more than 2.6 m clear on their own screen.
    - You can't be touched mid-Counter, and enemies prefer the other hero while you're in one.
    - A friendly cut is a miss if you're more than 4.5 m away on your own screen.
  - **Friendly fire is kinder:** a partner's cut costs health and a shove, but no streak, no Weight and no UNTOUCHED (it used to halve your Weight). It happens only when both of you have it on.
  - **Sound for two laptops:**
    - Your partner's own moves play through a quieter bus. A new setting, "Partner's sounds", defaults to 60% and fades further with distance: side by side, you hear their laptop too.
    - The world's sounds (enemies, the storm) stay at full.
    - A partner's hits shake your camera only when you're close.
  - **Together:**
    - **IN STEP:** parry within 0.45 s of each other and you each gain a Weight, with a pink thread between you and a two-bell chime. In the Arcade it's worth 80 × the multiplier.
    - A one-time tip explains mending and reviving.
    - The HUD's control lines include the mend.
    - The pause menu says what a restart does in co-op.
  - **The night is one player for now:** it's greyed out on the title while connected, and says so.
  - **A load-order bug caught in testing:** the new station function first sat in `playground.js`, which loads before `game.js`. In the single-file build that would have stopped the whole game from starting. It's in `game.js` now.
- **Change:**
  - `js/net.js`: largely rewritten.
  - `js/hazards.js`: shot IDs and copies, hazards aimed at either hero, lightning and collapse drawn on both.
  - `js/arcade.js`: `card0`, `bossDown`, the revive on clear, the wave card sent after the mode.
  - `js/game.js`: `toStation`, the link on every screen, `live` while the host is paused, the guest's `remaining`.
  - `js/playground.js`: dojo requests.
  - `js/player.js`: friendly fire.
  - `js/audio.js`: `partner`, `partnerDown`, `inStep`.
  - `js/menu.js`: title and pause in co-op.
  - `js/hud.js`: the mend line.
  - `index.html`: the Partner's sounds setting.
  - `tools/build.mjs`: exposes `Net`, `Partner`, `Arcade`, `CoopUI` and `Dojo` for testing.
- **Checked:**
  - **Two tabs linked through a room, on the dev files and again on the single-file build**, by clicking Co-op, typing the room and pressing Enter.
  - **Arcade:**
    - Guest followed with the wave card and stepped aside. Enemies split between the heroes.
    - Wave 1 cleared with the same score on both. Wave 2 carded on the guest.
    - Down and revived (1.6 s, 50 HP). Both down: wave 3 restarted for both.
    - Mending the partner: 40 → 72 for 4 Weight.
  - **Everything aimed at the guest:** a bolt, a shell, debris, wind shards and a slab were all real on the guest and copies on the host, parried on the guest, and every copy cleared.
  - **A returned bullet:** hit the gunner on the host for 12.
  - **Friendly fire:** 100 → 94 for the victim.
  - **IN STEP:** +1 Weight and +100, once.
  - **Playground:**
    - The guest went to the dojo alone, and her T and U put a swordsman and a gunner in front of her, both after her.
    - Her "Restart the station" and her number keys moved only her.
  - **Reconnecting:** the host went silent for 19 s, the guest reconnected by itself, the host swapped the link, and the guest stayed at her station.
  - **The partner's sounds:** at 30% they measure 7 dB quieter, and the level is back after.
  - **Not tested:** two real Macs.

## 2026-09-26 · Co-op pass 2: rooms, sync, deaths, mending and overflow, friendly fire, a rebuilt Arcade, quieter rain

- **Asked** (after playing it that night on two MacBooks):
  - "Insanely stable" and "loads of fun", but sometimes shockingly out of sync, one freeze that never recovered, too much friction connecting, the UI blind to co-op, deaths confusing, and enemies hurting the guest unseen.
  - Then: friendly fire, always knowing where each other are, a proper heal and revive system with overflow, seeing each other's health, and a more extravagant Arcade.
  - The constant rain noise is too loud: a way to turn it off.
  - "Make as good of a co-op pass as you can."
- **Change** (GDD 14.0 and 14.A):
  - `js/net.js`: rooms through PeerJS, sequence numbers, backpressure, the spark cap, guest requests, down and revive (`onDown`, `revive`, `coopDeath`), the HUD (`drawHUD`), and new messages (`pts`, `wave`, `clr`, `hurt`, `heal`, `mendRev`, `ff`, `req`).
  - `js/arcade.js` (new).
  - `js/player.js`: `over`, `gainOver`, `gainHp`, `updateMend`, `mendTarget`, overflow in `takeHit`, friendly fire in `hitScan`.
  - `js/game.js`: the loop can't die; pausing and dying in co-op; hazards pick either hero.
  - `js/enemies.js`: elites, frenzy, and a reset that clears the puppets.
  - `js/hazards.js`: debris aimed at a hero, lightning finding the partner.
  - `js/combat.js`: a friendly parry pays no Weight.
  - `js/audio.js`: `setAmbience`, `mendTick`, and the rain setting.
  - Controls: Q / LB mend.
  - Settings: "Rain and wind" (default 30%) and "Friendly fire (co-op)".
- **Checked** (two tabs, linked through a room):
  - Co-op death and revive: the host stood beside the downed guest, who was up in 1.6 s with 50 HP.
  - Arcade solo to wave 6 and the boss.
  - Mending: 60 HP to full, then into overflow.
  - Co-op Arcade: wave card on the guest, a shared kill (score on both), the guest mending the host from 50 to 82 for 4 Weight, the guest's cut hitting the host for 6.
  - No errors. Not yet played on two real machines.

## 2026-09-25 · Co-op, a first test: two machines, peer to peer

- **Asked:** co-op to play tonight on two MacBooks: "local peer to peer would be the best and simplest approach right?", with the same hero on screen twice. Then, when I said enemies would only chase the host and effects wouldn't cross: "Why?? Can't the enemies just target the closest possible target? And why won't the effects translate??" They were cuts for time, not limits, so both are in.
- **Change** (GDD 14.0):
  - **`js/net.js`** (new): the WebRTC link with a hand-pasted, compressed handshake (F2, or a title-screen button).
    - `Partner`: the partner's hero, as a puppet.
    - Mode following, and host-owned enemies mirrored to the guest (hits forwarded, deaths mirrored).
    - Nearest-hero targeting: `nearestHero`, then the blow sent to the guest (`strikeRemote`, `onStrike`, `onStrikeResult`).
    - Projectiles, beams and waves mirrored, each real only where aimed (`ghost`).
    - FX, sound and camera-shake capture and replay.
  - **`js/enemies.js`:** the AI's `Player` becomes `this.P` (its current target). New pieces: `strikeTo`, the puppet mode (`remote`), and `netId`. The guest's own spawns are blocked.
  - **`js/hazards.js`:** mirroring hooks, and ghost copies that never touch anyone.
  - **`js/game.js`:** the net frame; the partner drawn; render-time FX never sent; the guest's hazards and wave-clear logic off.
- **Checked:** two tabs linked by real codes: connection, mode following, mirrored enemies, a forwarded hit, the swing at the guest resolved on the guest, the mirrored bullet, the Star's effects arriving (numbers in GDD 14.0). One fix came out of it: the world's ambient embers were being sent, so the world's own update now stays local. No errors. Not yet played on two real machines.

## 2026-09-25 · Combo pass 2: launchers, the juggle, the charge loop

- **Asked:** the user parked the Counters ("good enough ... Good job!"), and wants to "play around" with launchers and the charged attack loop.
- **Change** (`js/player.js`, `js/anims.js`, `js/enemies.js`, `js/audio.js`, GDD 3.2):
  - **Launchers:** a new `riseCut` clip, and two attacks on it: `riseCut` (holding mid-string) and `launcher` (charge level 2).
  - **The follow:** `followT`/`followTarget`, then `startFollow`/`stateFollow`.
  - **The drag-slam:** `juggleT`, then `startDragSlam`/`stateDragSlam`.
  - **The beam and blink:** `fireBeam`/`updateBeams`/`drawBeams`, then `startBlink`/`stateBlink` with the finisher. There's a new sound, `bladeBeam`.
  - **Enemies:** launched enemies stay in hitstun until they land.
- **Checked:**
  - Every path, traced state by state, against a 400 HP swordsman. Frames of the rising-cut launch, the follow with an air cut, the drag-down, the slam, the beam, and blink into launch.
  - No errors. Sound unheard.

## 2026-09-25 · Combo pass 1: a five-cut string, the air string, the dash-slash, the sprint lunge

- **Asked:** start the basic attack combos with the proposed first pass. No reference clips: "use your creative liberties based off of my taste that you have learned."
- **Change** (`js/player.js`, `js/anims.js`, `js/audio.js`, GDD 3.1):
  - **The ground string** grows from 3 cuts to 5: Draw, Return, and new clips `thrust`, `wheel` and `fallCut` (the finisher).
  - **The air string:** `air`, a new `airSlash2`, and the plummet (the old unused `plunge` clip, now with its own state `statePlummet`).
  - **New moves:** `dashCut` and `sprintLunge` carry their speed.
  - **Routing:** `nextStringKey` decides the next cut; a buffered press chains at each cut's cancel point.
  - **Hit feel:** `onHitEnemy` follows the tip's motion (`cutDir`), with per-cut hit-stop (`stop`), a frame lean, squash, and a chain count. There's an ink frame on the finisher and the plummet only. Airborne hits juggle. `groundSlam` handles the ground impacts.
  - **Sounds:** `cut(i)` gives five distinct swings; `groundSlam` is the slam.
- **Checked:**
  - Against a frozen brute: s1 through s5 all connect, for 12, 12, 15, 14 and 30 damage, with 5 chain hits.
  - The air string runs air, air2, plummet, and lands.
  - Dash-slash and sprint lunge connect (16 and 18).
  - A close frame of each cut. The dash and lunge afterimages first piled into a white crowd, so they were thinned.
  - Levels: a swing peaks at −23 dB; the slam peaked at −0.5 dB and was trimmed.
  - No errors. Sound unheard.
- **Next (proposed):** the launcher and juggles (charged level 2), holding mid-combo versus from the start, and the timed follow-ups (3.2b).

## 2026-09-25 · The level-10 flurry, the dive wave costs Weight

- **Asked:**
  - Level 10 of Thunderclap "feels like dragon dance again". Instead, strike every enemy ten times by rapid clicking, or it fails; warn the player at 10.
  - The dive's charged wave is "waaay too visually impactful for requiring essentially nothing": only chargeable with 10 Weight, spending all of it.
  - The user liked the dragon ("much much better") and the poses.
- **Change:**
  - **The flurry** (GDD 6.2): `THUNDER_MASH_GAP` 0.34 s. Each click fires two flashes. The closing ring on the ground is the timer. The damage is held until the end (`thunderOwed`). BROKEN if too slow. There's a light flash variant (thin lines that pile into a web) and a new sound, `flashTick`.
  - **The dive wave** (GDD 1.6): `DIVE_WAVE_COST` 10. It spends everything held, with a small size bonus per Weight past 10.
- **Checked:**
  - Flurry at one click per 0.14 s: 50 flashes, everyone alive at the rise and dead after the drop, 5.4 s. At one click per 0.5 s: broken after 2 clicks, with only those hits landing.
  - Dive with 4 Weight: plain pull-out, Weight kept. With 14: charge, dig, pull, Weight 0.
  - A frame of the web. No errors.

## 2026-09-25 · Counter pass: stances, Thunderclap reworked, the dragon's ending

- **Asked:**
  - The charge poses (all but the Star) still need work.
  - Thunderclap copied the clips too closely, down to the moon shot: "it was just supposed to be a point of reference".
  - Level 10 lacked control, as the Star's first version did.
  - It's too fast to tell what happened: "we want the action to remain clear, even if it isn't literally fast we need to give the player incredible speed perception."
  - The dragon redraw is good, but the Flame Dance doesn't have a satisfying conclusion.
  - After this: enough Counters, movement is fine for now, start on basic attack combos.
- **Change** (GDD 6.2):
  - **Stances** (`js/anims.js`), judged from clean side and three-quarter renders with particles cleared. The first crouch collapsed onto the ground; now it's a poised lunge, both hands on the hilt. The Flame Dance is a coiled low stance with the blade behind.
  - **A scabbard** (`js/rig.js`): shown when `ent.sheathed`.
  - **Thunderclap** (`js/counters.js`):
    - Instant flashes with a readable hold at every corner (`thunderFlash`), and a side shot of the whole path (`thunderShot`).
    - The moon shot is gone.
    - Level 10 is played: flashes by click, then rise, aim a ring, click to drop.
    - A backhand pose, `ZEN_DRAWN_L`.
  - **The Flame Dance's ending:** the rear-up breath, the dive and the crash (`kaguraCrash`, `Sound.dragonCrash`), then the sheath click.
- **Checked:**
  - Thunderclap at 18 Weight: 3 strikes, the phases in order, 2 s. Frames of each corner hold and of the lull.
  - Level 10: 4 clicked flashes, then rise, aim with the stick, drop; all 5 enemies down, 3.9 s. Frames of a flash and the aim view.
  - Flame Dance: dance, kindle, fly, rear, dive, after; all 5 down, 4.6 s. Frames of the rear-up, the crash colour frame and the fire pillar.
  - No errors. Sound unheard.

## 2026-09-25 · Thunderclap and Flash, a stance for every Counter, a real dragon

- **Asked:**
  - "The actual mechanic of clicking yourself is so fun", but "the final dragon drawing is still lackluster".
  - Every Counter's charge pose should be its own. Tier one should hold Zenitsu's pose before Thunderclap and Flash (two stills attached).
  - A Thunderclap and Flash Counter. One target by default, one more strike for every spare parry (six-fold like Zenitsu), and at max charge (about 10 levels) a god-like variant that strikes everyone, then goes up into the air and drops with lightning. "Maybe this should be tier 3, not tier 2." Two Zenitsu clips attached.
- **Change:**
  - **Thunderclap and Flash** (`js/counters.js`, GDD 6.2) at **16 Weight**, between the Flame Dance and the Star.
    - One strike plus one per spare Weight, so 21 is six-fold, right before the Star.
    - `THUNDER_GOD_LEVEL = 10`.
    - `thunderPlan` picks the targets: whoever you face first, then the nearest each time.
    - `startThunder` and `updateThunder` run: glint, flash, lull, land, sheath (and rise, hang, fall for the god variant).
    - New sounds: `thunderHum`, `thunderclap`, `thunderRoll`, `sheathClick`.
    - The gather draws the path, stars and "×n" (or GOD), with lightning out of the ground.
  - **Stances** (`js/anims.js`): `ZEN` (Release), `ZEN_DEEP` (Thunderclap), `KASUMI` (Flame Dance), plus `ZEN_DRAWN` and `zenSheath`. `procGatherStance` adds breathing and a tremble. There's a breath of steam for the Zenitsu stances.
  - **The dragon** (`drawDragon`):
    - a crimson body with a bright outline, scales, a hot spine line, and flames off the back;
    - two pairs of clawed legs;
    - a head with open jaws, teeth, eyes, swept horns, trailing whiskers, and a mane;
    - a ripple down the body.
    - During its flight the camera runs beside the head.
- **Checked:**
  - Stances from the side and front, with particles cleared. The first crouch was hunched, so it went lower and longer.
  - Thunderclap at 16, 18 and 21 Weight gave 1, 3 and 5 strikes (5 enemies), each about 1.8 s. The god variant at level 10 hit all 5 (2.8 s).
  - Frames of every phase. The first flash washed the screen white and the lights-out hid the moon; both were fixed.
  - Dragon frames at 30%, 55% and 80% of its flight, before and after the camera change.
  - No errors. Sound unheard.

## 2026-09-25 · The Flame Dance, played: you make every cut

- **Asked:** "The flame dance or dragon dance, whatever it's called, also needs a lot of work, it's not nearly as satisfying as one would want." Offered three drivers, the user chose "you make every cut". On returned shots: "bullets do damage, blades don't" (which is how it already worked).
- **Why it fell flat:**
  - The hero teleported between enemies every 0.12 s (no travel to follow).
  - The cuts didn't touch anyone (all damage waited for the end).
  - The dragon was a still drawing of fire lines.
  - Automatic camera orbits and two dark silences took about a second.
- **Change** (`js/counters.js`, GDD 6.2): `kaguraDance`, `kaguraCut`, `kaguraHit`, `kaguraKindle` and `kaguraDragon` replace the old sequence.
  - A cut per attack press: a visible dash through the target, afterimages, a hanging ribbon of fire, and a real hit.
  - A kindle beat (the ribbon igniting tail to head).
  - A dragon that flies the danced path (`spineAt` walks it) and burns what it touches.
  - A side glide for the dragon shot, and the camera's blend home. `Cam.fovX` now also serves the Flame Dance.
- **Checked:**
  - 15 Weight, 5 dojo enemies, a press every 0.3 s. At 45% per cut every cut killed (even the brute), leaving the dragon nothing, so cuts went to 30%.
  - Frames of the cuts (colour frames on kills), the dragon at 14%, 45% and 80% of its flight (seen side-on, snaking across the arena), and the camera home.
  - With no presses at all, it gives up after 2.5 s and still sends the dragon (3.9 s total).
  - No errors. Sound unheard.

## 2026-09-25 · Original ending music, no damage from parries, a new bullet parry

- **Asked:**
  - The user has no rights to the two ending songs: "remake something similar". Suits run on fusion micro-reactors (a correction). Letting go of the finale hold overloads the reactor and kills the survivor. Timings come later.
  - "Why are enemies taking damage while I'm auto parrying them?"
  - They don't like the bullet-parry sound.
  - They loved the varied parry animations and the ground cracks under a charged jump.
- **Change:**
  - **`js/music.js`** (new): a synthesised orchestra, a sequencer and an offline renderer. The instruments are piano, strings, a staccato ostinato, choir, brass, a distorted power-chord chug, bass, bell, kick, snare, hat, taiko, timpani, crash, a braam, a riser, a heartbeat and a drone. Two original songs are written to the references' shape (RESEARCH): **Vow** (4:47) and **The End** (2:55).
    - In the playground, J cycles off, Vow, The End.
    - `Sound.ctx` and `Sound.musicIn()` are exposed for it.
  - **Parries do no damage** (GDD 6.1b). The attacker's recoil chip, the beam owner's chip and the tier-3+ damaging burst and tier-5 crescent are gone (the burst's ring stays as a flourish). Parries still stagger and break posture.
  - **The bullet parry, rebuilt:** a short, bright steel ring, a hard crack, sparks, a small punch, and the round tearing away as a falling noise whizz. The two thin sine whistles are gone. The "returned" sound (`reflect`) is now a torn-air fwip, not a sine "pew".
  - LORE 22 and 24 corrected; QUESTIONS 27, 32 and 33 answered.
- **Checked:**
  - **Music:** rendered offline in 20 s chunks, then checked.
    - The first render had no dynamics (−9 dB throughout), a "silence" that wasn't (held notes and reverb rang through it), clipping, and half its energy below 120 Hz. That's why the songs gained a volume shape, hard cuts on the bus, a lighter low end and headroom.
    - Now: Vow runs −25 → −18 → −10 → −25 (the breath) → −10 → −9 dB RMS. The End runs −11 → −16 (the thinning) → −9, with true silence (−120 dB) from 1:59.1 to 2:00.0.
    - The MP3s sent to the user peak at −4.4 dB.
  - **Parries:** 14 s of auto-parried barrages from a dancer, a ronin and a brute (43 parries, up to tier 4) left all three at full health. A gunner still died of its own knocked-back rounds (open question above).
  - `ricochet` peaks at −13 dB, next to the light parry's −6 dB. No errors. The music is unheard by me.

## 2026-09-25 · The Star: a bigger end and steering

- **Asked:** the user loves the Star ("absolutely in love"). Two wishes:
  - At max charge the tip's impact is so far away they can barely tell what happened.
  - They want to change direction while charging, or they could miss.
- **Change:**
  - **The far end** (`starBlast`) is now a nuke. It's sized by its distance from the camera (radius at least 20% of that distance), and it sits high enough to clear the walls and roofs in between:
    - over-bright colours that burn through the fog;
    - a climbing fireball, a four-pointed star, three sky rings and two ground rings;
    - a column of light, debris, and smoke.
  - A new `starBlast` sound: a boom delayed by distance (up to 0.35 s), with a low roll and a tail.
  - After the strike, the side shot drifts its aim down the line so the far end is in frame.
  - **Steering:** during the Star's charge the mouse turns the aim, and the side shot orbits with it. A/D are faster (1.8 rad/s). The camera's yaw follows the aim, so it glides home behind wherever you aimed.
- **Checked:**
  - A 4.8 s charge (213 m). The tip was on screen at x 0.41. Blast frames at 0.05, 0.25, 0.45 and 0.8 s: the first version was hidden behind the dojo's outer wall, which is why it was raised.
  - Steering: 0.5 s of mouse gave 34°, 0.5 s of A gave 52°, and the camera came home aligned with the aim.
  - `starBlast` at full volume peaks at −0.3 dB, RMS −9.7 dB. No errors. Sound unheard.

## 2026-09-25 · The finale, settled (docs only)

- **From the user:**
  - Every suit is permanently powered by a mini black hole.
  - The wife survives canonically, though either is fine.
  - The finale is semi-scripted: the alien's barrage is auto-parried while "I'll never stop loving you" plays to its end, then a hard prompt to Counter. The player holds it for the length of "Absolute Rage" through the cutscene, then the grand Counter. The survivor walks into nothingness, and the credits roll over snap cuts of the ship, the flight to Earth, the arrival and the warning.
- **Logged:** LORE 22–24, RESEARCH (the songs as used), QUESTIONS (28 answered; 32–33 new; 27, the songs' rights, still open). Nothing built.

## 2026-09-25 · The Star, played, not watched

- **Asked:** the user tested the Star and it didn't work. It was jumpy (camera cuts), the pose didn't match the charge, and the attack ran out of their control. "The whole game's philosophy is that all actions are player driven." They wanted the blade to lengthen and grow like Saber's while charging, and to fire in front the moment the charge is let go. They wanted the arms and blade raised like Saber, and a ginormous blade of light striking down the whole field in front. No long, pointless silences: silence only works paired with visuals that sell the anticipation.
- **Change** (`js/counters.js`, `js/player.js`, `js/anims.js`, `js/render.js`, `js/audio.js`; GDD 6.2):
  - **The old sequence is gone:** command, kindling, pillar, gathering, name, beam, star shot, quiet (about 9 s of cuts).
  - **The hold is the Counter:**
    - A new raised pose, `STAR_RAISE` (via `procGatherStar`). It leans back and sinks as the blade grows.
    - A blade of light (`starBlade`: halo, tapering body, core, energy racing up) grows continuously with the hold (`starShape(t)`).
    - The reach is shown on the ground, and A/D steer the aim.
  - **The camera:** a side composition (`starCine`) that glides in and pulls back as the blade grows. A new blend-out means leaving any composed shot now glides back to the player camera instead of snapping (this helps the other Counters too). Also new: `Cam.fovX` and `Cam.lift`.
  - **The release** (`starSwing` clip, about 1 s): a 0.14 s breath at the top (silence with the blade blazing), the swing with a hanging arc, then the strike. The strike brings a colour frame, a travelling eruption down the line, hits as the front passes, a strobe, the star glint at the tip, and a burning scar.
  - **The sound:** `starHum` is now three layers: the chord (climbing), light rushing in (pink noise through a band that rises from 300 Hz to 2.9 kHz), and a heartbeat throb that quickens from 1.1 to 3.7 Hz. There's a new `starSwing`.
- **Checked:**
  - Frames of the hold (0.1–4.5 s) and the release (0.05–0.7 s), cropped on the pose.
  - The first build blew the frame out with glow and read as one vertical column from behind the shoulder. That's why the halo was cut and the camera moved to the side.
  - Runs: a tap is 11 m, 2.5 s is 75 m, 5 s is 213 m. Each release takes about 1.05 s. 4 of 5 dojo enemies were hit on a 2.5 s hold (the fifth stood 11 m off the line).
  - Abandoning a gather returns the camera. No errors.
  - Levels: `starSwing` peaks at −3 dB, `starBeam(1.8)` at −0.2 dB. The full `starHum` was −9.5 dB RMS and was cut by about 3 dB. Sound unheard.
- **Also logged:** the user's final Counter and its two songs (LORE.md, RESEARCH.md, QUESTIONS.md).

## 2026-09-25 · The Counter ladder, the user's way

- **Asked:** it was confusing which Counter happens. The user's design: the Weight picks it (6 Release, 12 Flame Dance, 22 the Star), and charging makes it bigger. For the Release, damage and range with a growing dome and a brightening blade. For the Flame Dance, more cuts and targets at any distance. For the Star, a front-facing nuke whose length, size and loudness grow with the charge.
- **Change:**
  - `counterForm` depends on Weight only, and `RELEASE_MIN_DEBT` goes from 3 to 6.
  - The name shows at gather start.
  - The Release gets a dome indicator at its exact reach.
  - The Flame Dance targets the nearest `2 + level` enemies at any distance, does `4 + 2×level` cuts, and marks its targets during the gather.
  - The Star fires straight ahead (it no longer aims at the enemies' centroid), is `50 + 25×level` m long and `2 + 0.6×level` m wide, and `starBeam(vol)` scales its length and loudness. Its footprint is drawn during the gather.
- **Noted:** the user loved the charged sprint's rain turning horizontal and glistening around the hero. It's an accident of the world-space wind streaks; keep it.
- **Checked** (5 enemies in the dojo):
  - 8 Weight: Release at levels 1 and 4, reach 13.8 m and 20 m.
  - 15 Weight: Flame Dance, 6 cuts on 3 targets at level 1 and 12 cuts on 5 targets at level 4.
  - 25 Weight: the Star, 75 m by 2.6 m at level 1 (volume 0.58) and 175 m by 5 m at level 5 (volume 1.10).
  - Gather frames for all three. No errors.

## 2026-09-25 · The dive's wave, made to read

- **Asked:** the user loves the dive, but wanted the camera to pull back for the energy wave and the wave to be more prominent: "I can't tell what I just did after max charging."
- **Change:**
  - **At release:** a hitch that scales with the charge, a flash, a column of light off the blade, and a "WAVE · LEVEL n" readout in the playground.
  - **The wave:** now a travelling wall of light (five stacked glowing rings) that sweeps outward steadily over 1–2 s, with the ground bursting up in shards, dust and sparks along its front. It hits enemies when it reaches them, not all at once.
  - **Camera:** it pulls back (at least 7.5 m + 1.3 m per level) and widens (+8° + 2° per level) for about 2 s.
- **Checked:** at level 6, the camera went from 9.1 to 12.4 m and the FOV from 70° to 82°. Frames at 0.12, 0.35, 0.6 and 0.9 s (ink, then the column, the wall and the cracks). After the first frames the expansion was slowed so the wall stays readable near the hero.

## 2026-09-25 · Combat pass 1: the deflect by class, the dojo, three Counters, the dive's aftermath

- **Asked:**
  - Start combat with the parry.
  - Vary the parry animations, with alternatives for big attacks and for gunshots and beams, each with its own sound and effects, built on everything studied. Style over realism, but weight, momentum and force.
  - Build all three Counters: the existing Release, Hinokami and Excalibur.
  - Mid-pass, the user asked for the dive's second wave to be sold properly: a slow, stylish exit, and a second charge on C.
  - The user loves the sound of falling from a huge height (a 2 km jump).
- **The deflect** (`js/deflect.js`, GDD 6.1b):
  - `Combat.answer` classifies each blow (light, medium, heavy, bullet, shell, beam, bolt, wave) and routes the look and sound through `Deflect.fx`. Pressed and carried are still identical.
  - 15 new poses: rise, cross, hang, bind, cut, roof, ground, flick, cleave, bolt, wave, and the beam hold.
  - New sounds: `parryMedium`, `parryHeavy` (a silence cut, then the clang, a low bell, a slam), `ricochet`, `cleave`, `beamGrind` (a flanged loop), `beamTick`, `zap`, `cleaveGround`.
  - A new **colour impact frame** mode: the world one flat colour, figures in ink, white lines.
  - Held beams split around the blade, push you back, and stay dark. Caught lightning leaves veins crawling over the body.
- **The dojo** (playground station 0):
  - Call sparring partners with T, Y, U, I, O, P; clear with H.
  - A readout above the hero shows each parry's class and timing ("+42 ms" after the press, a negative value if the press came late in the grace window, or CARRIED).
  - Arena tutorial prompts are kept out of the playground.
- **The Counters** (`js/counters.js`, GDD 6.2): the ladder, as above.
  - Release is unchanged.
  - Flame Dance: breath, sun, dance, silence, dragon.
  - The Star: command, kindling, pillar, gathering, name, beam and strobe, star on the horizon, quiet.
  - New sounds for both: `starChord`, `starHum`, `kaguraSun`, `kaguraSlash`, `kaguraBed`, `dragon`, `starCommand`, `starIgnite`, `starPillar`, `starWhistle`, `starBeam` (two flanges crossing, like the clip's lattice), `starShimmer`.
  - Counter sequences run their particles at full speed (`fxRate`); the Release keeps its quarter speed.
- **The dive's aftermath** (GDD 1.6):
  - A buried-blade pose (`HERO_BURIED`).
  - Hold C to charge the wave through 6 levels, with the growl, streaming energy, glow and cracks; release to dig deeper and erupt.
  - Otherwise, a slow pull-out (`swordPull`, 1 s). It's cancellable after a beat.
- **Checked:**
  - All eight deflect classes fire without errors, with frames of each.
  - Dive runs: charged to level 4 (buried → charge 2.6 s → dig with ink → pull 1 s → free), and plain (buried 0.7 s → pull 1 s → free), with frame sheets.
  - The three Counters in the dojo against a swordsman, brute, gunner and sometimes a second swordsman:
    - Release at level 2 took three of four down and left the brute at 4 HP.
    - Flame Dance at level 3 (2.3 s total) killed all.
    - The Star at level 6 (8.9 s total) killed all.
    - Frames of every phase.
  - Fixes after review: the star cross made bigger and brighter (three layers plus a halo), the name shot lit from the blade, the breath camera moved clear of a lantern.
  - No errors. Sound unheard.

## 2026-09-25 · No ink on wall kicks

- **Asked:** why is there an impact frame when you jump off a wall mid-run? Nothing weighty happens there.
- **Change:** chained wall kicks lose the ink frame, but keep their wall cracks, impact lines and camera kick.
- **The rule, now in GDD 1.0:** ink frames are reserved for weight (dives, hard landings, fall damage, tier jumps, the rush break).

## 2026-09-25 · The rush's feet: double cadence, smear arcs

- **Asked:** the charged sprint no longer sold its speed, because the feet moved at a human pace. The user pointed back to how fast Iansan's feet were compared with her normal run. (They also loved the slight camera wobble on footsteps, which comes from the camera following the hips' bob, and the new sounds on the charged run and the superhero landing.)
- **Measured:** her charged run in the user's clip at 20 fps completes a stride every 4–5 frames, about 9–10 steps/s, roughly double a sprint. Her feet leave swirling smear arcs.
- **Change:**
  - The rush row of `GAITS` now has short, snappy contacts (`A` 0.30, `duty` 0.17). The cadence is capped at 14.6 steps/s.
  - Each foot draws a 0.07 s smear arc as it whips round (`rushTrail`).
  - The footfall ring and footprint land on every other step, so the doubled cadence doesn't bury the screen.
  - This goes against the movement bible's "don't raise the cadence" rule. The user's reference wins.
- **Checked:** run 4.2 steps/s at 7.2 m/s; sprint 4.7 at 10.5; rush 9.3 at 15.9; burst 12.2 at 21.9. The feet stay locked, and a 60 fps side-on sheet shows the legs moving visibly each frame, with the arcs.

## 2026-09-25 · Sound profile round 2, more ink, more cracks, a fun camera

**Asked:**

- The dash sound was ill-timed or ill-sounding.
- The jump and dive sounds were too alike.
- The "jet" was disliked.
- Where are the loud deathly sound, the explosions and the speed sounds from the compilation?
- More ink impact frames, lasting longer.
- More particles, and more effects like the ground cracks.
- The camera fun everywhere.

The user loved the footsteps, the squash and stretch, the camera, the ink frames and the cracks.

**Studied:** the compilation's opening (a deathly 60 Hz harmonic drone), an explosion (a held, fluttering sub) and a speed pass (comb-filtered noise). See RESEARCH.md, round 2.

**Sound:**

- **New tools:** `flange` (comb-filter speed), `explode` (a held, fluttering sub under closing highs) and `diveDrone` (the deathly growl, a loop that follows fall speed).
- **The jet** is rebuilt on `flange`; there are no more saws.
- **The dash:** a snap on the frame of the press, a flanged tear falling from 1.4 kHz to 380 Hz, and a thump (−17 dB).
- **The jump:** it lost its whoosh (it was too close to the dive's): a thud, grit and a thump.
- **The dive:**
  - the start is a crack diving into the growl;
  - the growl runs the whole fall;
  - the swell is now followed by a silence cut scheduled _before_ the predicted impact;
  - the impact adds an explosion.
- **Explosions** under the rush break, tier-3+ jumps, landings over 28 m/s and the dive's second wave.

**Visual:**

- **Ink frames** are longer (0.08–0.24 s) and on many more moments (GDD 1.0).
- **Ground cracks** from 16 m/s landings and from fall damage, plus dust and shockwaves.
- **Wall cracks** on wall kicks, hotter with the chain.
- **Glowing footprints** in the rush.
- **Gold cracks and lifting grit** while a charged jump winds.
- **Scorch lines** under dashes and wall-runs.
- **Embers** on tier-3+ jumps and dives.

**Camera:**

- a held roll (away from the wall on wall-runs, into a slide's steer, into a grapple swing);
- a slide drop and FOV;
- a wall-run FOV;
- a double-jump twist;
- a grapple kick toward the anchor;
- a mantle dip.

**Checked:**

- Frames of the wall-run roll (about 0.12 rad), a wall kick, a winding tier-2 jump, its ink frame, a landing, and a 30 m dive. No errors.
- Levels (peak dB): dash −17, dive start −20, a hard landing at 35 m/s −0.7 (RMS −16), explosion −0.8 (RMS −14), rush break −0.4 (RMS −12).
- Unheard by me: the ear test is the user's.

## 2026-09-25 · Juice pass: squash, blur, impact lines, and Fire Force sound

- **Asked:** more particles, more and heavier sound (the user sent a Fire Force effects compilation as audio), and the anime and game tricks: squash and stretch, camera tricks, post-processing.
- **Studied:** the compilation, as spectrograms (RESEARCH.md). Its signatures:
  - a constant sub bed;
  - drop-booms (a tone falling from 3 kHz to 40 Hz);
  - near-silence cuts before slams;
  - a rising harmonic jet roar;
  - crackle;
  - multi-second rumble tails.
- **Built:**
  - **The sound toolkit** (`chirp`, `tail`, `crackle`, `jet`, `swell`, `slam`), and every movement action rebuilt on it:
    - footsteps: a thump that grows with pace, plus a splash;
    - the jump: a push-off thud and the air rushing up;
    - the double jump: a fwump of air kicked down;
    - the dash: `dashTear`, the air torn open with a burst of jet;
    - the slide: `slideStart`, then `slideScrape`, a loop that follows speed with sparks crackling;
    - the wall kick: a crack and a drop;
    - hard landings: a slam sized by speed;
    - the rush break and tier jumps: a silence cut, a slam, a rising jet;
    - the dive: a swell timed to end exactly on impact (predicted from height and speed), then the drop-boom, the crackle and a long tail.
  - **Squash and stretch:** a spring on the rig scale (`Player.squash`, `sqFx`).
  - **Zoom blur:** a post pass (`FX.zoomBlur`).
  - **Impact lines:** `FX.impactLines`.
  - **Glowing ground cracks:** `Player.groundCracks`, refactored out of the dive.
  - **Rain crowns:** a splash on every footfall and landing.
  - **A hot scrape line** under the slide.
  - **Per move:**
    - camera lean into sideways dashes;
    - torn-air streaks on dashes;
    - a ghost and downward lines on the double jump;
    - impact lines on wall kicks;
    - wall-run footfall grit and sparks;
    - an ink impact frame on tier-5 jumps and dives over 45 m/s.
- **Checked:**
  - Frames were captured of the double jump, dash, tier-5 launch, hard landing, dive and slide. No errors with audio forced on.
  - Levels were measured offline (peak dB):
    - dive at 100 m/s −0.4, rush break −0.8, tier-5 jump −0.4;
    - hard landing −6;
    - dash −14, slide start −15;
    - double jump −18, wall kick −19;
    - jump about −22 after a boost (it measured −28 before the boost);
    - steps −34.
  - Sound is still unheard: balance by ear is the user's call.

## 2026-09-25 · The charged jump moves to Space

- **Asked:** "make the input charged space bar, not charged C".
- **Change:** on the ground, the jump leaves on the _release_ of Space.
  - A tap is a full-height jump.
  - Held, it charges (free to full, then 3 Weight a tier).
  - A sprint or rush keeps running while it charges; only a slow charge crouches.
  - Coyote, air, wall, slide and dash jumps still leave on the press, and a jump at a ledge still vaults at once.
  - C is back to slide and dive only.
- **Trade-off:** ground jumps now wait for the release, so a tap's length of delay.

## 2026-09-25 · Feedback pass: charge cap, the rush holds, charged jump, gaits, walls

**Asked** (the user, after playing):

- cap the sprint charge at 5;
- the screen speed lines are distracting and move with the camera;
- the walk and sprint animations are awkward;
- a chargeable jump at 3 Weight a tier;
- the charged sprint's feel fades after a couple of seconds;
- no wall-running on the slide ramps;
- the double jump needs more height.

Also: animation should be stylised samurai work, with Demon Slayer as the reference. The user loved the effects, the sounds (a unique one per action), the wall-run and its carried speed, and the double jump.

**Changes:**

- **Charge cap:** five Weight at most (+6 m/s). A gold ring and a tick mark it full.
- **Speed lines:**
  - The screen-space lines no longer run during the rush or the dive, only as a 0.2 s blink at the break.
  - Instead, wind streaks are held in the world ahead of and around you, and you run past them. The dive already had its own.
- **The rush holds:** once broken through, `broke` keeps the rush on until the momentum breaks.
  - The burst bleeds at 1.5 m/s² instead of 6.
  - The camera holds at 8.4 m or more, and the FOV keeps its wide floor instead of following the speed back down.
- **Charged jump:** hold C on the ground (standing or mid-slide), then Space. It's free up to full, then 3 Weight a tier, up to 5 tiers. It has a crouch pose, a closing ring, and a sound and effects for each tier (GDD 1.4).
- **Double jump:** `DJUMP` 9.6 → 12.
- **Walls:** the sides of slopes now count as walls, so you can wall-run and climb on them (`World.moveBody` returns a pseudo-box with the slope's height at the contact point).
- **Gaits** (anims.js):
  - A new locomotion model from walk to rush. The cadence comes from the stance, so planted feet don't skate.
  - Runs have flight phases, knee drive and heel kick.
  - A stylised carry at each speed. The walk is slowed to 1.8 m/s.

**Checked:**

- Burned 5, bonus +6, burst 25 m/s.
- Rush timeline: over 7 s the speed bled 25 → 16.5 while the camera held at about 9 m and the FOV at about 77°.
- Double jump: peak 3.95 m, up from 3.1.
- Charged jump: 1.63 / 2.98 / 4.25 / 7.47 / 11.59 m (plain, free full, tiers 1 / 3 / 5), costing 0 / 0 / 3 / 9 / 15.
- A wall-run triggered on the side of the steep slope.
- Side-on frame sheets of the walk, run, sprint and rush.
- No errors.

**Open:** sheathing and back-carry are in QUESTIONS.md. Demon Slayer reference clips are awaited.

## 2026-09-25 · The charged sprint breaks the barrier (from the user's Iansan clips)

The user sent three clips of Iansan's charged sprint. I pulled them into frame sheets with ffmpeg and studied the breakthrough frame by frame (RESEARCH.md). Built to match (GDD 1.3, "How the charged sprint feels"):

- **Charge** (`RUSH_CHARGE` 0.45 → 0.9 s, "a second long charge"):
  - crackle and small bolts across the body, and the rim light building;
  - a rising hum (`Sound.rushHum`);
  - a lower, leaning run;
  - the camera drawing in by up to 0.7 m, with 5° less FOV.
- **Break** (`Player.breakBarrier`):
  - a hitch of 0.03–0.07 s;
  - a flash that leaves the hero visible, a barrier ring around the body, a ground ring;
  - shards thrown up and back, and lightning;
  - chroma, full speed lines, a refraction shockwave;
  - a sonic crack with a tearing whoosh and a low drop (`Sound.rushBreak`);
  - the camera thrown back by up to 1.5 m, with an FOV punch.
- **Rush:**
  - the camera holds 1.6 m further back and 0.75 m lower;
  - FOV +6°, plus up to +10° more with invested Weight;
  - bounding strides (`procRush`: longer steps, knees high, both feet leave the ground);
  - heel lightning, a puff and ring on every push-off, speed lines toward the vanishing point;
  - a gold rim light once Weight is invested.
- **Fixed:** once Weight was burning, the rush flag pulled the camera back during the charge. The pull-back now waits for the release.
- **Checked:**
  - Camera distance: 4.9 m sprinting, 4.4 m at full charge, 7.3 m at the break, 8.4 m while rushing.
  - FOV: 60°, 56°, 65° and 73°.
  - Frames were captured of the charge, the break and a side-on stride sheet. The first version's break flash whited out the screen, so it was toned down until the hero reads through it.
  - No errors with audio forced on.
  - Sound is untested by ear.

## 2026-09-25 · Movement pass: the playground, then the sprint and slide the user asked for

**The playground** (`js/playground.js`; title menu, then Playground). Nine stations, one per part of GDD chapter 1: the Square, the Runway (100 m with posts every 10 m), Slide Hill (11° and 22° slopes off a 12 m platform, and a bar to slide under), the Alley (two 9 m walls 5.5 m apart, then panels to chain), the Climb (walls 2-9 m), the Hurdles (0.6-2.4 m), the Garden (pillars and a 28 m gantry to swing from), the Drops (pads that throw you 10-250 m up) and the Gaps (platforms 4 m up, gaps 4-14 m). Keys 1-9 jump between stations, G gives +10 Weight, and F3 shows a movement readout. No enemies; death puts you back at the station.

**Movement** is now its own file (`js/movement.js`, constants in `MV`): walk, run, the latched sprint and the charged sprint, jump and double jump, dash and backstep, the Apex slide, the Titanfall wall-run and kicks, the Apex climb, the vault and mantle, Pathfinder's grapple, the dive and the scaling superhero landing, and fall damage. Slopes (`World.ramp`), rays (`World.raycast`, for the grapple) and launch pads were added to the world. The camera sits closer (4.2 m) and pulls back with speed, falls and the grapple, and zooms in (3.1 m) to aim.

**The sprint, as the user described it:**

- A tap of Shift while moving latches the sprint; nothing needs holding.
- Holding Shift while sprinting charges; letting go bursts. A tap while sprinting is still the dash.
- Held past full, the charge burns Weight and raises the sprint itself.
- The raise is lost when the momentum is: a stop, a wall, slowing below 80%, a climb, an attack, a parry, a hit. The standing charge is gone.

**The slide, as Apex's** (researched: see RESEARCH.md):

- No timer: it lasts as long as its speed.
- Tap C to slide and tap again to stand; nothing is held.
- Entering adds +5.25 m/s, capped at 14, once every 2 s.
- Friction is proportional to speed. Steering is slight and costs speed.
- A tap in the air stays armed until landing, and sliding off an edge lands sliding.
- The fall is no longer converted into slide speed (Apex doesn't); the dive's landing is where a fall pays out.

**Fixed along the way:**

- The grapple didn't lift you off the ground: ground snapping pinned you. The grapple is now excluded from snapping, and the hook gives a small lift when it bites.
- The playground HUD showed arena leftovers (WAVE 1, "hold E to collect", arena hints). The station prompt now waits for the banner to clear, and the hints are stacked clear of the Weight tally.

**Checked** (scripted runs with the fake clock, and captured frames):

- **Ground:** run 7.2 m/s; jump apex 1.6 m; double jump 3.1 m.
- **Jump distances** (running / sprinting):
  - jump: 4.7 / 9.4 m
  - jump + air dash: 9.1 / 13.7 m
  - double jump: 7.9 / 15.8 m
  - all three: 12.5 / 20.2 m

  The 4-14 m gaps grade from a running jump up to the full kit.

- **Sprint:** a tap latches it at 10.5 m/s with Shift released. A full charge bursts to 19 and settles back to 10.5. Five Weight gives +6.0: a 25 m/s burst that holds at 16.5 through jumps, dashes and slide-hops. A diagonal scrape into a wall at 21 m/s spends the bonus. Stopping ends the sprint.
- **Slide:**
  - From a sprint: enters at 13.8 m/s and lasts 1.6 s (11.6 m) with nothing held, with or without the stick.
  - A second slide within 2 s gets no boost, and a tap mid-slide stands you up.
  - A tap 1.15 s before landing lands sliding at 14 m/s; two taps disarm it.
  - The steep hill peaks at 22.9 m/s.
- **Walls and the climb:**
  - Three chained wall-runs built speed (kicks at 14.4, 16.1 and 17.6 m/s) and mantled onto the 9 m wall.
  - The climb clears walls up to 7 m; 9 m fails.
- **Hurdles:** a sprint auto-vaults 0.6-1.2 m and mantles the taller ones.
- **Falls:**
  - A 10 m fall is free, 30 m hurts, and 60 m or more kills.
  - Dives never kill; the biggest leaves 1 HP.
- **Grapple:** it lifts off, swings to 30-38 m under the gantry, and flings you past the anchor at 20-29 m/s.
- No console errors.

**Not built yet:**

- the hard lock and the interact key;
- the flying-leap animation for jumps out of the charged sprint (it uses a placeholder leap pose);
- sprint animations that differ with the raised speed.

## 2026-09-25 · Catch-up: another model's pass (commit bf22746)

Recorded after the fact, from the diff. Not re-verified in play.

- **Story mode, "Night One: The Burning Ward"** (`js/level.js`): a linear line of rooftops. Six rooms whose gates (wards) stay shut until the room is clear: The First Question, Lead, Weight, A Hundred Cuts, Fire and Light, and a boss duel with **Kagerō, the sword that waits** (a new `duelist` enemy). Hazard zones between rooms, checkpoints per room, and a fall off the roof costs 15 HP and returns you to the last safe footing.
- **Menus** (`js/menu.js`): title, pause, death, victory and options screens, fully navigable by mouse, keyboard or pad, with key rebinding. The title offers Continue, Night One, Arcade, Controls and Settings.
- **Movement:** sprint (hold dash), a backstep, a slide that keeps and builds momentum (with slide-jump and a rising slide-cut), vault and mantle, wall-run (it triggers on touching a tall wall at speed), a superhero landing from high falls, and a slide on landing that turns the fall into speed.
- **Perfect dodge:** every dash opens a 0.16 s dodge window. A blow read inside it slows and greys the world, and an attack inside that beat is a riposte. This brings back Ashina's dodge reward, which VISION.md had proposed dropping. It's now an open design question.

## 2026-09-25 · Feedback waiting for implementation

Held until the design baseline in `docs/GDD.md` is agreed:

- **Camera:** closer by default; pull back for fast or cinematic moments (sprint, slide, dashes, the Release).
- **Title screen:** far too much text. Make it minimal, like Sifu's main menu.
- **Deflects:** the animations need more variety, and a heavier parry must _look_ heavier.
- **Wall-run:** make it player-driven like Titanfall; right now it feels automated.
- **Slide:** has little purpose yet; levels need slopes.

## 2026-09-24 · The chain

- **Asked:** can two independent attacks at very short intervals be covered by one read?
- **Change:** after any parry, a blow that arrives within 0.3 s of game time (`CHAIN_GRACE` in `js/combat.js`) is answered too, as the same parry, and extends the chain. The exception is the middle of a barrage that wasn't read from the front, so fluking cut five of twelve still buys nothing.
- **Checked:** a second attacker at 0.1, 0.2 and 0.28 s after a parry is answered; at 0.35 and 0.5 s it needs its own press. The guard is back immediately after a success, so that press is always possible. In 25 s on wave 2: idle took 9 hits and died, mashing took 4–5 hits, reading took 0. Mashing now takes fewer hits than the 7–8 it took before the chain, but it still loses clearly. Waves 1–8 cleared by the scripted player with no errors.

## 2026-09-24 · One parry, lights out

- **Asked:** carried parries still looked and sounded different from pressed ones ("it should just be another parry, right after the other", Rengoku vs Akaza). Also: all light goes away on a parry except a glint at the contact, with welding sparks falling to the ground.
- **Changes:**
  - One code path (`Combat.answer`) for every parry: the same sound, effects, 45 ms freeze (100 ms heavy) and deflect animation. The body snaps to each blow; forehand and backhand alternate when blows come quickly.
  - The Wall stays up while any answered blow keeps coming.
  - Removed the Wall's separate look and feel: cyan tint, half-speed music, the "time-stop" swell, ghosts, the post-process grade.
  - Lights out (`FX.blackout`, `Lit` in `js/render.js`): every world light and glow scales to about 3.5%. A parry while it's already dark keeps it dark.
  - The glint (`FX.clash`) and welding sparks (`FX.weld`): the sparks bounce, split and cool, and their heat moves the contact light down with them.
  - The parry sound is rebuilt on Ashina's eight-partial steel ring, level-matched to the old parry. The world ducks, each new clang cuts off the previous ring, and the sparks tick as they land.
- **Fixed:**
  - Screen flash, chromatic shift, the key light and the shockwave only faded during hit-stops (`FX.realTick` now runs every frame).
  - Enemies walking straight into a building never hopped it (the check now uses steering intent, not velocity).
  - A crash when parrying the dancer's blink strike, which has no hit list.
- **Checked:**
  - Frame sequences of a single parry, a heavy parry and the dancer's 12-cut barrage (1 read, 11 carried, dark throughout).
  - Waves 1–8 cleared twice with no errors, under 1 ms of CPU per frame.
  - The Release still plays through a blackout.
  - The bundle boots and plays.

## 2026-09-23 · 3D remake

The first 3D build: a remake of the 2D game on Three.js. See README.md.
