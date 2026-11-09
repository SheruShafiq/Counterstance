# Counterstance: game design document

The game from the ground up. The 3D build proved the concept; this document decides the game. We write it in conversation, and nothing is built until its chapter is agreed.

Every decision is marked:

- **SETTLED**: agreed with the user.
- **PROPOSED**: my recommendation, waiting for a yes or no.
- **OPEN**: needs a decision.
- **CONFLICT**: two answers disagree and need resolving.
- **LORE**: waits for the separate story session.

**Companion files:**
- `QUESTIONS.md`: every open question, including the parked lore ones.
- `RESEARCH.md`: notes on the references.
- `LORE.md`: the story, world and characters, in progress.
- `PROJECT0.md`: the Project_0 canon (world, plot, characters) that Counterstance lives in and must never contradict.
- Every implementation pass: the git log (`git log`; the old changelog and VISION.md are in `docs/archive/`).

Last full update: 2026-09-25 (the answers to the 131 questions).

---

## Contents

**Part I: the player**
0. Pillars and global rules
1. Movement
2. Camera
3. Offence
4. Defence
5. Health, death and retry
6. The Counter and abilities
7. Controls

**Part II: the world**

8. Enemies
9. Bosses
10. Hazards and the environment
11. Levels and structure
12. Progression
13. Story and world (LORE)

**Part III: together**

14. Co-op (the solo AI partner: 0's pillar 9, 3.7b §5, BOARD CS-033)

**Part IV: presentation**

16. Art direction (16.3 things that break, 16.4 the dead stay, 16.5 experimental embodied combat)
17. Sound (effects close it)

Not sections here (planned once, never written; corrected 2026-10-16): animation is `docs/guide/animation.md`; the HUD and menus are BOARD CS-202;
platforms and tech are `docs/guide/architecture.md`; difficulty is pillar 7; music is `docs/guide/music.md`.

---

## Reconciled 2026-09-28: where this document had drifted

An outside review (another Claude Code session, 2026-09-28) found places where this document contradicts itself, the code, or the user's later answers. This table is the current truth, and **it overrides any older line below.** QUESTIONS 68-70 were closed in the sweep of 2026-10-13 (`docs/archive/QUESTIONS_to_2026-10-13.md`); the code's behaviour stands.

| Topic | Current truth | Supersedes |
|---|---|---|
| Glints | **They stay** (QUESTIONS 36: "it's whatever"); the in-game guide teaches them | Pillar 5, 4.2 ("no glints") |
| Missing a parry | A press that catches nothing rusts the guard for 380 ms; a catch gives it back at once | 4.1 "Nothing ever locks it out" |
| Measured defence (dev/bench-defence.js, 45 s vs 3 swordsmen and a brute, 3 seeds, 2026-09-28) | Standing still 383 damage · holding guard 242 · mashing parry 307 · **mashing backsteps 305** (was 13) · mashing sideways dashes 159 (running away, no dodge, no Weight) · perfect reads **0** (+64 Weight) | |
| Parrying while charging a Counter | Costs the charge and **all** Weight, whether you press parry or a blow reaches you. The Wall **doesn't** carry you while you're charging (fixed 2026-09-28; before, a carried parry kept the charge and added Weight) | — |
| Counters in co-op | They **never freeze the shared world.** The caster is armoured (can be hurt, can't be interrupted), and the Thunderclap map closes after 6 s (12 in solo). Fixed 2026-09-28 | — |
| The guard | **Every side** (the user, 2026-09-28: "that's the vision") | 4.3 "front only" |
| Healing | **A parry heals only through the streak:** tier 1's perk Second Wind mends 2 per parry while the streak lasts (§6.1, `STREAK_PERKS` in combat.js, since 2026-10-05). **The story heals nothing** (only the heal ability, with Weight). **Arcade:** a cleared wave brings you up to **at least 40%** (never down, never past what you had). The user, 2026-09-28 | 5, and the code's old +1 per parry and +35 per wave |
| The dodge | **Only the standing backstep dodges**; a dash in any direction (or in the air) has no dodge in it, so dashing into a blow takes it. A backstep that dodges nothing leaves you **winded** for 1.2 s: another backstep then is a quarter-speed stumble with no dodge, and re-arms the winded state. A backstep that reads a blow costs nothing and keeps the reward (the slow beat and the riposte). The user, 2026-09-28: "a one off here and there life saver", never "an actual good way out" | 4.7 "every dash opens the dodge window" |
| Controls | **E** Counter (hold), **Q** abilities (hold to choose, tap to use), **F** use and pour, **arrow keys** turn the camera. There is no hero switching. Gamepad: X attack, Y Counter, LB abilities, **L3 use and pour** (moved off X on 2026-09-28: it made every cut cast the ready ability) | 7's keyboard table (Q Counter, E abilities, arrows switch heroes) |
| Solo | Your partner is on **autopilot**, always present; **V swaps** you between the two (CS-033; the user, 2026-10-02: "on V you just swap the character like FF7 remake series"; not built) | Pillar 9, CS-033 (STORY v2's "no switching" was superseded 2026-10-02) |
| Weapons | Vee: one sword. Clyde: ranged (gun combat still to design) | 3.7 "one sword per hero" |
| Tone | Much less edgy than before (STORY v2) | LORE 8 "Yoko Taro all the way" |
| Revive | Any of: the Revive ability (12 Weight, from 40 m), standing beside a downed partner (about 1.6 s), getting up alone after 15 s, and a cleared Arcade wave (co-op passes 2-3, at the user's request) | 6.3 "only the revive ability" |
| Abilities | Spend Weight (no separate gauge) | 6.3 "a gauge per player" |
| Friendly fire | Off by default; the host's setting decides for both | 3.9 and 14's three versions |
| In Step and cover | 0.9 s, within 4.5 m | 14's 0.45 s / 3.5 m |
| The grapple | Two charges per trip through the air; touching the ground or a wall gives them back | 1.9 "one charge" |
| The charged sprint | About 0.9 s to full | 1.3 "about half a second" |
| The dive wave | Costs 10 Weight, plus 5 per level; spends only that; the charge stops at what you can pay. Smaller again 2026-09-29 ("It feels too OP"): a full charge off a 60 m/s dive reaches ~15 m (was ~40 m) and does 2.5× (was 4×) | 1.6 "spends all your Weight" |
| Thunderclap at level 10 | The map: 10 points, run as a hundred flashes, then the sky (the click flurry is gone) | 6.2's flurry lines |
| Assists | No assist *mode* and no difficulty levels. The phone's touch schemes carry optional assists (the climb by walking into walls, a switch; the full-tilt sprint), and no parry help since CS-119 | Pillar 7 read strictly |
| Suit power | A fusion micro-reactor (LORE 22) | QUESTIONS 28's "mini black hole" |

## 0. Pillars and global rules · SETTLED

1. **Timing is everything.** Anything that can hurt or hinder you can be parried, and at no point in the game are you unable to parry. **Parrying while charging anything is allowed, but it wastes everything you poured into that charge:** the resources spent to start it and the charge built up. That's the price of greed. (SETTLED 2026-09-25)
2. **One read, many answers.** The chain and the Wall carry you through blows that come too fast to answer one by one.
3. **Never satisfied.** The player never feels they got as far as they could: "what if I'd held out a little longer: would that counter, attack, sprint or landing be even crazier?" Anything that grows with commitment has **no ceiling**, and its effects, sound, damage and camera scale with it procedurally.
4. **The animation is the game.** Hitboxes never read the art.
5. **Learn it the hard way.** You read enemies from their bodies and their sounds. (The glints stayed after all: QUESTIONS 36, and the table above.)
6. **Maximum player control.** The camera is always yours. Every automatic assist (cinematic cameras, soft lock) can be switched off.
7. **One difficulty.** Plus an optional one-hit-death setting. There are no difficulty levels, no assist mode and no New Game+. (The phone's touch assists are optional controls, not a mode: see the table above.) The arcade scales to who is in the fight and how it is going, never by a choice (CS-227, HQ's pick 2026-10-28, the user's "dynamic difficulty"): more players bring more enemies and tougher big ones, and a director paces the waves (a lull after the room nearly falls, a surge when it is cruising). The scaling changes how many and how often, never how a blow reads, how fast it comes or how much it hurts: what you learned against one enemy holds against twenty. No setting, no rubber band on skill.
8. **Time effects are solo-only.** Slow motion, freezes and time-stops all exist in solo. In co-op they're switched off and replaced by co-op alternatives (14).
9. **Together.** Two heroes, always both present. In solo, the other hero is on autopilot and **V swaps** you between them (the user, 2026-10-02, CS-033, **not built yet**: solo plays one hero today; STORY v2's "no switching" of 2026-09-28 is superseded).
10. **Everything can be charged.** Attacks, sprints, Counters (there will be several), abilities: holding makes it bigger, with no ceiling.
11. **Numbers are impact.** Damage numbers are on by default, and they're allowed to become absurd (a big enough Counter can deal 1.2e13).

**Rule:** momentum is sacred, direction is a contract. You never lose earned speed by switching moves, and a committed move owns its direction until it ends.

---

## 1. Movement

**Vee's current pose direction (2026-11-01, FB-1189; CS-207/238):** the user asked to "redo all her poses make her movement look cool and fun" after approving the refined models. Her live movement now shares a relaxed asymmetric stance, a low forward line as speed rises, staggered jump legs with an open balancing hand, diagonal slide/dive shapes and a supported landing. A stop plants the arriving feet, then takes a small settling step; movement, jump, attack or parry interrupts it immediately. The 13 core combat clips use distinct loads, strikes and follow-throughs. Speed, cadence, damage, hit windows and cancel timings are unchanged. This request supersedes the older first-sprint restoration; the older dated descriptions below remain the history. Evidence: `dev/refs/animation/2026-10-31-vee-settle/README.md`.

### 1.0 What movement is · SETTLED
- **A weighty toy.** Walk, run, dash, jump and double jump feel like NieR: Automata: they blend, cancel into each other, and keep momentum, with weight.
- **Apex's flow:** Pathfinder's grapple and the slide.
- **Titanfall's wall-run,** where chaining walls builds speed.
- **Traversal is gameplay in its own right.** Whole sections where the only danger is a bad manoeuvre or the environment (which can itself be parried).
- **Movement is all yours from the start** (2026-11-01, the user: "Why do I not have access to all movement abilities in the longstreet... the whole point of long streets is to have a good long exploration of movement abilities"; "Yes, all movement"). The combat kit unlocks over the game (chapter 12).

### 1.1 Walk · SETTLED
A light stick tilt walks; the keyboard has a walk key. It blends into the run.
- **Animation direction** (the user, 2026-09-25): **extremely stylised samurai and katana work, cool rather than realistic, with Demon Slayer as the primary reference.** The user offered clips; stills and clips of walking, running and charging with a drawn blade are wanted.
- **The gaits** (`procRun`, `GAITS` in anims.js): one model from walk to rush, and the feet never skate. A planted foot only reaches about ±0.35 m under the hip, so speed comes from cadence and flight: a walk always has a foot down; a run, a sprint and the rush spend more and more of each stride airborne, with knee drive and heel kick.
  - **Walk (1.8 m/s):** upright, the blade lowered at the side with the tip forward and down (walking into the fight).
  - **Run:** one hand, the blade trailing low behind, the free arm pumping.
  - **Sprint:** a charge in *waki-gamae*: both hands at the right hip, the blade flat behind, a deep lean.
  - **The rush:** the same charge, at about double the sprint's cadence (9–10 steps/s, rising with speed, measured off Iansan). The feet whip round in smear arcs.
- **Clyde's own moves** (2026-10-07, CS-207, an option: Try options → Clyde → Moves; `js/moves.js`, RESEARCH "Clyde's basics"). The gaits above were posed for Vee and her sword; Clyde gets his own, heavier: fewer, longer steps (135 a minute walking, 192 running), planted feet that roll into a push-off, the hips over the feet, the pelvis turning and tilting with the legs, the chest countering. He always faces his aim, so his legs turn toward where he goes (a backpedal past ~110°), and standing he turns with the camera on planted feet that step back under him. His jump pushes, gathers and reaches for the roof; his landing gives by how hard it was; his slide is low, one leg folded under. The gun is carried one of three ways (one hand, low ready, port arms: the user picks), its weight on springs. Faster than a run (blasted along the roof) his strides become long bounds, never a faster scurry.

### 1.2 Run · SETTLED
The default gait. Responsive with weight: a skid when stopping and a pivot when reversing, both cancellable. The speed is tuned in play (around 6.5–7 m/s).

### 1.3 Sprint and the charged sprint · SETTLED
- **Sprint (latched):** moving on the ground, **tap Shift**: a dash, and the hero keeps sprinting without holding anything. It works anywhere, including fights. Attacking out of a sprint is a lunge. Parry plants your feet (not in Vee's rush: below). (The user, 2026-09-25, replacing "hold dash after a dash".)
- **The charged sprint** (modelled on Iansan's Thunderbolt Rush in Genshin Impact, see RESEARCH.md): **while sprinting, press and hold Shift.** The hero keeps running and coils (about 0.9 s to full). **Let go:** a burst of speed sized by the charge, which bleeds back down to the sprint. A quick tap while sprinting is still the dash, so the dodge is never lost.
- **Burning parries for speed:** held past the full charge, the coil burns stored Weight one at a time, and **each one raises the sprint itself** (+1.2 m/s each; the burst rides on top). **No ceiling since 2026-10-05** (was five, 2026-09-25): every fifth burn a gold ring and a tick. It's greed again: how much will you burn?
- **Once through the barrier, the rush holds** as long as the momentum does: the burst bleeds away slowly (1.5 m/s² instead of 6), and the far, low, wide camera stays put instead of following the speed back down.
- **The raise lasts exactly as long as the momentum.** Stop, let go of the stick, hit a wall, get slowed below 80% of the raised speed, climb, attack, get hit: the invested Weight is spent (a falling note says so). **A parry keeps Vee's rush** (HQ's decision, 2026-10-26, the question CS-239 carried: "a hit that lands breaks her rush, a parry keeps it"; impact over simulation, rule 7; "just another parry"): she parries on the run and the raised speed holds, because the world came at her and she did not stop. A blow that lands on her still breaks it. An attack press still ends it, landed or not: she chose to stop and cut, and a whiff that kept the rush would need the lunge to blend back into it, a new look on the move the user's eye is sharpest on (HQ, 2026-10-26; js/hits.js RUSH; the check "rush and a hit"). Jumps, wall-runs, grapples, vaults and slide-hops carry it. Riding a slide out to a stop loses it.
- Standing still, Shift is a step back (the dodge); in the air, the air dash.
- **How the charged sprint feels** (from the user's Iansan clips, see RESEARCH.md): the hero must seem to *break through a barrier*.
  - **The charge:** about 0.9 s to full. Crackle climbs the body and the rim light builds. A hum rises and tightens. The hero sinks into a lower, leaning run. The camera draws in and narrows, so the break can throw it out.
  - **The break:** a short hitch (a hit-stop, not slow motion). A bright flash that leaves the hero visible, a ring around the body, lightning off it, and ground shards thrown up and back. Then chromatic split, speed lines toward the vanishing point, a refraction shockwave, and a sonic crack with a tearing whoosh and a low drop. Everything scales with the charge.
  - **The rush:** the camera snaps back and then holds far, low and wide (the FOV grows with the Weight invested). Bounding strides with the knees high, lightning trailing the heels, a puff and ring at every push-off, and the world streaming toward one point. Invested Weight turns the glow gold.
- The camera pulls back as you sprint.

### 1.0 Juice: how every move is sold · SETTLED as a principle
The user: "a lot of our feel is sold by perceived speed, impact and weight rather than the actual implementation", and they want tons of diverse effects and sounds, a unique sound for every action. Every move gets a layered response from this kit:
- **Squash and stretch** (`Player.squash`, a spring on the rig's scale): jumps stretch, landings squash by impact, dashes crouch, kicks stretch.
- **Camera:** dips on landings, leans into sideways dashes, kicks on wall kicks, punches its zoom, snaps back on breaks.
- **Post:** a zoom blur toward the impact (`FX.zoomBlur`), chroma, flash, shockwave refraction, and ink impact frames for the very biggest (a big tiered jump, a dive or landing over 25 m/s; js/movement.js).
- **Anime marks:** impact lines (`FX.impactLines`) and glowing ground cracks (`Player.groundCracks`).
- **Particles:** dust, shards, sparks, ghosts, torn-air streaks, rain splashes on every footfall, and a hot scrape line under a slide.
- **Sound, Fire Force style** (RESEARCH.md):
  - the drop-boom;
  - the silence cut *before* big hits (the dive's is scheduled ahead from the predicted landing);
  - comb-filtered speed whooshes;
  - explosions whose sub holds and flutters;
  - the deathly 60 Hz growl under a dive;
  - fire crackle;
  - long rumble tails.

  Levels are tiered: small moves at about −17 to −34 dB peak, explosions and the biggest moments at the limiter with a held RMS of about −12 to −16 dB.
- **The ink frame** is a favourite (the user: "MORE PLEASE, and last a bit longer"). It lasts 0.08–0.24 s, scaling with the moment. It fires on:
  - dives over 25 m/s;
  - landings over 24 m/s;
  - fall damage (red);
  - charged jumps from tier 2;
  - rush breaks over 70% charge.

  Not on wall kicks: they're flow, not impact (the user, 2026-09-25). Ink is for weight.
- **Cracks** are a favourite too (the user: "BEAUTIFUL"). They appear:
  - on the ground for hard landings, dives and fall damage;
  - spreading while a charged jump winds up, a ring wider per tier;
  - in walls on wall kicks, hotter as the chain grows;
  - as glowing footprints in the rush.

  Scorch lines are drawn under dashes, slides and wall-runs.
- **The camera is fun everywhere** (never turning on its own; only roll, FOV, distance, height and kicks):
  - it rolls away from the wall on wall-runs (Titanfall);
  - leans into a slide's steer and a grapple swing;
  - drops low and widens on slides;
  - twists with the double jump's flip;
  - kicks toward the grapple's bite;
  - dips on mantles and landings;
  - leans into sideways dashes.

### 1.4 Jump and double jump · SETTLED
NieR-style: a variable-height jump, then a flip double jump, keeping horizontal momentum. The double jump is the stronger of the two (12 m/s against 10; about 2.3 m more height).
- **The charged jump** (the user, 2026-09-25: "a lot more expensive, three parry stacks for each tier"; on **Space**, not C, by the user's call): on the ground, **a jump leaves when you let go of Space**. A tap is a full jump. Held, the hero winds up (crouching when slow; a sprint or rush keeps running while it winds). A free charge (0.6 s) adds a little. Past full, every 0.4 s burns **3 Weight for a tier**, with no ceiling (since 2026-10-05, 6.1). The cost: ground jumps wait for the release (a tap's length). Jumps just off an edge (coyote), in the air, off walls and out of slides and dashes still leave on the press, and a jump at a ledge is still an instant vault. Measured: 1.6 m plain, 3.0 m fully charged, then 4.3, 7.5 and 11.6 m at tiers 1, 3 and 5. Being interrupted (hit, attacking, dashing, leaving the ground) wastes the charge and its Weight. Tiers get a gold ring, a clunk and a rising bell; the launch gets dust, then shards, a shockwave and a detonation as the tiers climb. **One double jump and one air dash**, both reset by touching *any* surface (ground, wall, ledge, grapple point).

### 1.5 Falling · SETTLED
- **No cap on fall speed.** A long fall keeps getting faster.
- Wind noise rises with speed, and nothing happens visually until you **dive**.
- The reference is Tanjiro's fall onto the demon in Demon Slayer: the wind gets louder and louder, then his surroundings and feet ignite from the speed.
- **Big air** (2026-09-26, the user: "going up in the sky doesn't feel as high or impactful as it needs to ... should feel so weighty and heavy in Gs, same with diving, I am dropping to ground too fast ... prolong it, use animation, timing and imaging tricks"):
  - **A stretched clock:** a big flight's vertical (higher than about 8 m and faster than about 14 m/s) runs slower than its speed: down to 0.45× falling and 0.6× climbing, fully so past about 50 m.
    - The speed itself (the damage, the heat, the wave, the km/h) is the real one, and the height reached is unchanged.
    - Near the ground the clock is back to real, so the last metres rush up and the landing hits as hard as before.
    - Measured, from the 250 m pad: 6.1 s up (was 4.1), a 4.75 s dive (was 2.4), 746 km/h at impact as before. A 120 m dive takes 3.0 s (was 1.7); 30 m is almost unchanged (0.88 s).
  - **Everything that reads as speed runs at the full speed:**
    - fine threads of air rushing past at your true speed;
    - faint radial lines out of where you're headed, and a little zoom blur;
    - afterimages strung along the line, and the body drawn out;
    - a wider view, and a camera that lags a launch so you tear away from it (about a metre at most, never losing you);
    - a constant rumble.
  - **The G on a hard climb:** tunnel vision (the vignette closes and the edges grey) and a sub pressing down with a roar climbing under it.
  - **The distance, counted:**
    - a cloud deck every 40 m, punched through with a burst of mist, a ring and a whoosh;
    - an altimeter tape on the right edge with the height scrolling past and the km/h.
  - **The barrier:** past 216 km/h, a vapour cone snaps round you with a whip-crack boom, once each way.
  - **The top:** the world goes quiet for a breath (muffled, one high note of air), weightless, then the fall.
  - **The pads:** a big one leaves like a shell out of a gun. You're pressed flat, the roof cracks, and there's a shockwave, an ink frame and a boom, all scaled to the height.

- **Parry the ground** (CS-157, 2026-10-01; the user: "why can't I parry fall damage??"). A landing that would hurt (past 21 m/s) is a blow from below, and the one parry answers it (rule 1): the same code path, look, sound and freeze, weighted by the fall (light under 10 damage, medium to 30, heavy past it; a heavy one plays the ground-parry pose). A press **up to 0.45 s before landing** (as early as a sky hazard) or within the usual grace after it takes **no damage and no knee lock**; the roof cracks under you and "GROUNDED" shows. The Wall carries it too. It gives **no Weight** (nothing to farm by jumping off roofs), and it can't be dodged. Unanswered, the fall is exactly as before. (`Combat.ground`, `fallHurt`, `onGroundParry`.)

### 1.6 The dive and the superhero landing · SETTLED
- **The dive:** in the air, press the landing button. The pose changes from falling to a landing pose, sword held point-down, ready to bury in the ground. The dive speeds you up further.
- **The effects only start once you dive:** the wind roars, the air around you and your feet ignite, streaks form. Everything grows with speed.
- **Impact:** the sword goes into the ground. A shockwave, cracks in the ground, then a second energy wave from the sword. Radius, damage, knockback, effects, sound, camera and freeze all **scale with the speed at impact, with no ceiling**.
- **Height has many sources:** grapple up, parry lightning to go higher, double jump, a known Counter that launches you, the charged-attack launcher, explosions. They stack.
- **It isn't free:** a superhero landing damages *you* by a percentage of your health that grows with the impact, capped so it can leave you at 1 HP but never kills you.
- **Without the dive,** you just fall, and a fall from high enough **can kill you**. A dive never kills: the strongest dive leaves you at 1 HP. SETTLED
  - **An undived landing is quiet** (2026-09-26, the user: small drops felt "far too impactful"): a puff of dust and a small dip. The cracks, blur and ink belong to the dive; only a very long fall marks the roof.
  - **From about 5.5 m to about 26 m the knees give: no damage** (2026-10-05, the user: "fall damage is bad ... for a certain height, the character just falls and stumbles, its not high enough to trigger a dive, but also not small enough to land without breaking momentum, the only work around being slide, if they slide then they retain momentum otherwise hardstop and half second-second long recovery with animation to go with it to sell the impact on the poor knees"):
    - A hard stop and a stumble: the knees buckle, the free hand slaps the roof, the blade arm flung back (`A.stumbleLand`). 0.5 s at 5.5 m to 1 s at 26 m.
    - **Landing into a slide** (tap C just before the roof) rolls out of it with the momentum. The only way round it.
  - **Past about 26 m (45 m/s) it hurts:** about 16 HP at 35 m, more the higher; it can still kill. The parry answers it (Parry the ground, above).
  - **An attack that drives you into the roof never hurts the knees** (level 3's chase, the drag slam).
  - History (superseded 2026-10-05): falls past 5.5 m hurt (4 HP at 6.5 m, 41 at 20 m), slowed you for 0.6-1.4 s and staggered past 13.5 m.
- **After the dive** (2026-09-25, the user): a dive is a hard stop, so nothing about getting up is hurried.
  - The hero kneels with the blade buried point-first.
  - **Hold C** (still held from the dive, or pressed again) to charge the second wave. The deathly growl rises, energy streams into the blade, it glows brighter, and each of 6 levels cracks the ground wider.
  - **Let go:** the blade is dug in deeper, and the wave erupts as big as the charge (ink from level 3).
  - **It grows with the level** (2026-09-26, the user: "waaay too crazy by default, maybe it can be that strong eventually if u level the wave up enough"):
    - **Level 0:** a low glowing ring about 7 m out, a 3 m glint off the blade, a small flash, a heavy whump. No camera pull-back.
    - **The middle levels** grow the ring, the pillar, the flash, the camera pull-back and the sound, rising steeply.
    - **Level 6** (and Weight past 10) is the full spectacle as before: a wall of light about 40 m out, a pillar, the camera pulled back to watch it, and the blast.
  - **Either way,** a slow, stylish pull-out follows: the head lifts, the blade drags up out of the ground in sparks, a flick, stance. Jump, run or dash can still cut it short after a moment.
- **The second wave costs** (the user, 2026-09-25: "waaay too visually impactful for requiring essentially nothing"): it can only be charged with **10+ Weight** (`DIVE_WAVE_COST`), and letting it go **spends all the Weight you hold**. Each Weight past 10 adds a little size. Without enough, holding C shows "WAVE · 10 WEIGHT" and the blade is simply pulled out.
- **Hold C in the air to dive.** **Tap C in the air** and you land already sliding, as in Apex (toggle crouch): it stays armed however long the fall is; tap again to disarm. Sliding off an edge keeps it armed too.

### 1.7 Dash · SETTLED
The NieR dash: short, fast, in any direction, one in the air, cancelling ordinary actions. Its defensive role is in chapter 4.

### 1.8 Slide · SETTLED
- **Exactly Apex's slide** (the user, 2026-09-25; numbers from apexmovement.tech in RESEARCH.md). **Tap C** above about 4 m/s: you slide, and you *keep* sliding with nothing held, until the slide runs out of speed (about 3.2 m/s). There's no timer. Tap C again to stand up; jump for a slide-jump that keeps the speed.
- **Slide boost:** entering adds 5.25 m/s but the boost can't take you past 14 m/s, and it only comes once every two seconds. Faster than that, you just keep what you had.
- **Friction** grows with speed, Source-style, so a fast slide sheds quickly and then tails off (from a sprint: about 1.6 s and 11-12 m on the flat). Downhill gravity feeds it (the steep hill in the playground reaches about 23 m/s). **Steering** is very slight and costs speed; pushing against the slide costs a lot.
- Its main job is the *feeling* of momentum. Levels are built with slopes.
- Sliding gets you under some head-height attacks, but it isn't a defence system.
- **Kept more generous than Apex, on purpose** (the user, 2026-10-09: "later if the sliding feels too much then we'll come back to it"): our landing slides get the boost (Apex's don't) and a tap stands you up at any speed (Apex keeps a slide above ~12 m/s going). The two dials if it ever feels too strong (docs/VEE_MOTION.md §6).

### 1.9 Grapple · SETTLED (from the Pathfinder research, see RESEARCH.md)
**Vee's ODM gear (CS-186's B, 2026-10-28) is gone:** built beside this grapple, the user picked the grapple on 2026-10-29: "her pathfinder grapple hook was so much better in function. I think we can revert that too" (FB-1161). Clyde's is the meathook (3.7d).
- **Aim:** hold the grapple button and a crosshair dot appears; you aim like a shooter. In range, the dot turns blue.
  - **A press always throws it** (2026-09-26, the user: "if it failed then it simply returned"):
    - If there's something to bite, it bites.
    - Otherwise (open sky, too far, a target that dies in flight, or you're hurt or mantling when it lands) it flies out along your aim, glances off with a spark, and is reeled back with a ratchet sound. A miss costs no charge.
  - **Charges:** two hooks per trip through the air. Touching the ground or a wall gives them back. Two dots over the crosshair show what's left.
  - **Out of charges,** the launcher coughs and the hook drops a few metres out and back, so you know why.
  - The crosshair's distance turns red with "too far" past 25 m.
  - **The aiming camera** (2026-09-26, the user: "sometimes I wanna grapple on to something much higher but can't look as high"):
    - While you hold to aim, the view can tip to about 80° up (the normal camera stops near 50°).
    - The camera comes in close over the shoulder, closer still the steeper you look, and zooms in slightly (−7° of view). The mouse is 20% finer.
    - When you let go, the range closes back smoothly.
- **Physics:** a rope with real swing. Aim at the target and you're pulled straight in. Aim to the side and you swing. The rope lets go once you swing past 90°, and you keep all your momentum.
- **Jump timing:** jump just as the hook lands and you get extra momentum and an arc instead of a flat pull.
- **The slingshot:** hook the ground just ahead, jump and look up, and you're launched forward, faster than a sprint.
- **Range:** about 21–25 m, tuned in play.
- **Recharge:** two charges per trip through the air, given back by touching any surface (as built; the one-charge line is superseded).
- **Targets:** an enemy pulls you to them (a heavy enemy pulls *you*), and you can grapple to your partner.
  - **Pass 2** (2026-09-26; the user: the physics "feel nice" but the sound, effects, camera and utility were "nowhere near Pathfinder"; RESEARCH.md):
    - **Speed:** the hook is faster (170 m/s) and the pull harder (56), and you steer the swing harder.
    - **Ledges:** hook a wall within 3.5 m of its top and the bite takes the lip. You're hauled up and popped over onto the roof (checked on 4, 5 and 7 m walls).
    - **Sound:** a pneumatic launch with the cable paying out; a bite with a twang of tension; a winch that winds up with your speed while you ride it; a snap and a rush when it lets go; a dry double clack when it can't reach.
    - **Effects:** the cable has a wave running down it in flight and trembles taut under load, and the hook bites stone in dust and chips. At speed there are afterimages and tearing air, and a ring and lines where it lets go.
    - **Camera:** it pulls back and widens with the speed, punches in on the bite, and kicks out on the release.
  - **As built** (2026-09-26): the crosshair tints for actors (pink for your partner, amber for heavy, red for light).
    - A light enemy is yanked to 1.6 m in front of you and lands helpless.
    - A brute, a boss or a caster pulls you to its feet, and a cut on arrival is the dash-slash.
    - Your partner is a moving anchor.

### 1.10 Wall-run and climbing · SETTLED
- **Wall-run:** Titanfall-style, player-driven. You steer into a wall while airborne. You keep your speed and sink slowly, and chaining walls builds speed. There's no running straight up.
- **Climbing:** walls up to a certain height can be climbed, Apex-style (a short vertical climb before you pull up), but you don't run up them.
- Touching a wall resets the double jump and air dash.

### 1.11 Vault · SETTLED
Automatic while sprinting. Otherwise, the jump button vaults.

### 1.12 Targeting · SETTLED
- **Soft lock:** only for aiming combos. The camera stays free, and it can be switched off in settings.
- **Hard lock:** on its own key, the standard action-RPG lock-on that frames you and the target.
- **As built** (2026-09-26):
  - Middle mouse (R3) takes the enemy nearest the middle of the screen, with a turning red diamond on it.
  - The camera turns to frame you both and pulls back with the distance, and cuts go to the target.
  - A flick of the mouse or stick moves the lock sideways. Press again to let go.
  - When the target falls, the lock moves to the nearest other.
  - Soft lock can be switched off in the settings.
- **Abilities and Counters** pick their target in the menu (chapter 6).

---


### 1.13 The cycle · PROPOSED (HQ, 2026-10-29, FB-1144; CS-030's 00:50 flight; js/cycle.js)

A two-seat cycle for the flight across the quarantined town (Storyboard "[Day 3 · 00:50] The flight"; STORY.md: "Vee's terrible driving
on the cycle", "the cycle chase"). **Co-op first:** the driver (Vee) steers with move, throttles forward, brakes back and boosts on
dash; the rider (Clyde) shoots with his own attacks at whatever his camera faces. The driver's machine owns the bike and sends it in
the state snapshot; each machine poses its own hero on it. Solo, the stand-in takes the other seat; at the bars it drives badly on
purpose (a quarter second late, half again too far on each turn), never into a crash of its own. **Rule 5:** the bike carries the
camera (its position, a little roll with the lean, a wider view on a boost); nobody's yaw is turned. **Handling:** arcade, 30 m/s
held, 36 with the boost (CAP 36, the ODM gear's limit), a lean into the turns, a little slide out of a hard one; walls and barricades
to steer round (a hit past 15 m/s is a crash), ramps to fly off. **A crash throws both off:** up, back on with one press of use, never
a game over. The swap (V) is off while riding. **The route** is legs through the town as it stands (home, the chapel square, the
quarantine line and its checkpoint, to the works' gate), with its own barricades and ramps placed on them. Effects ride Settings →
Motion; the sounds are its own, in code (the engine held, the boost, a landing, a bump, a crash).


**In the story (2026-10-31, FB-1163; Cycle.flight, route 'story'):** walking down from the roof into their room calls Rooftop.onward()
(roof.js, FB-1170), which calls Cycle.flight(): about a minute's ride (HQ's GO on the story lane's plan, 2026-10-31), three legs. The
Long Streets ridden backward (a leg's own way: rev, exit to start), from the club's end at 00:52, barricades staggered about every 80 m
in its 13 m clear lane and one ramp; the Chapel Square at 00:56, the bike easing off past the lit chapel (the driver's throttle capped at
60% for 3.5 s and coasting above that: never a camera turn, rule 5); the Lower Ring at 00:58, barricaded across, then Rooftop.toWorks()
at its end: the works at 01:40 (chapter4.js). The places are entered as explored (their own day's scenes stay out), with no townsfolk,
no town lines and no walk-through exits while the flight rides (00:50 is curfew; a leg ends on the cycle's line); the heading reads
Chapter 3, the objective "To the works.", the HUD the story's. The beats sit on the road, not the clock: the talk at 30% and 70% of the
street, the drone every 7 s between it and quiet just before it; the taken at the kerbs; the camera put behind the bike at each leg's
arrival (a cut, as Campaign's own arrival). Solo the stand-in rides with you (the roof's, handed over; one brought for a solo Clyde); in
co-op the host runs it and a guest's call asks the host.
### The Imai standard (2026-09-27)
- Arifumi Imai's Attack on Titan action is the reference for flow: the camera travels with the body, every burst of speed has a hiss and a puff, and there's a hang before every fall (RESEARCH.md).
- **The spin cut:**
  - Attack during a grapple swing, or within 0.6 s of letting go at over 12 m/s.
  - Two turns, 180° reach, each body cut twice, momentum kept, guard-breaking.
- **Gas bursts** on the swing's arc, the air dash and the spin.
- **A weightless beat** after letting go of a swing: half gravity near the top for 1.4 s.
- **A speed dolly:** the camera pulls back up to 1.4 m as you go fast.
- **The HUD moves with the fight:**
  - the resolve bar jolts and cracks when hit, with ink at the edges;
  - Weight marks slash in and fly off when spent, and READY stamps on;
  - tier bursts;
  - notes and titles draw themselves in.
- **Applied (the in-depth study):**
  - a swing camera that trails the motion;
  - fast arrivals that skid and settle;
  - 2-frame extreme squash on big hits;
  - blade arcs that linger;
  - elites blink in at the start of the wind-up (the glint's timing unchanged);
  - shake only on the beats;
  - a hang at every jump's peak;
  - the catch cut on a yanked enemy.
- **Story mode:** see STORY.md.

### The presentation grammar (2026-09-27, the presentation pass)
- **The hit-stop** holds the contact frame (the clip's strike key). The victim holds 30-50 ms longer than the blade and trembles through it (render-only).
- **Parries** stay one identical path, capped at 55 ms, and never slow-mo. Weight is sold by the dark, the key light, the sound and an angular snap of the view.
- **The camera shakes by rotation,** kicks angularly along blows (a spring back to zero, never a turn), and banks the way you went. Counter shots may dutch and hard-cut behind a whip smear.
- **Kills have tiers:**
  - a blade kill confirms (a longer hold, the seam opening);
  - the last of a wave or room is a full stop;
  - the finisher is ta-ta ... TAAN with the body standing until the sheath's chin;
  - a boss is a still with letterbox bars (the 斬 stamp went 2026-09-29).
- **The grade:** the HF teal murk (a setting), floods for hurt, kills and Counters, never parries. Grain is a slider, off by default (film grain over the image is rejected, BOARD §6); crimson veins by tier.
- **Tone:** in the story, verbs speak three times and then the body language carries them. Arcade keeps its shouts.
- **Phones:** the parry button colours the threat, a haptic vocabulary, a bass exciter, a text floor and 44 px buttons.

## 2. Camera · SETTLED

- **Default:** close, like Elden Ring.
- **Pull-back:** the camera pulls back or closes in with what you're doing: sprint, the charged sprint, big falls and dives, Counters, big abilities.
- **Never turns on its own.** The camera is always in the player's hands.
- **Cinematic cameras** for flashy moments (Counters, big abilities) can be switched off in settings.
- **In tight rooms,** walls between you and the camera fade. (As built: walls and roofs pull the camera in front of them; lamp posts in the way fade to 12%.)
- **Drone shots through walls:** the biggest abilities and Counters get a see-through-walls shot, watching the character blend through the whole room.
- **Off-screen threat arrows:** kept.
- **Hard lock:** frames you and the target. Since 2026-11-09 from the side, the duel view (the user: "ignore all existing notions", FB-1254): alone with it the camera sits 77° round from behind, as the films draw a duel, about 42° with one more within 11 m and 15° in a crowd; a direction held through the swing keeps its meaning until it is let go; Settings → Camera → Duel view puts it back behind you (`dev/refs/animation/2026-11-09-duel-view/`).
- **Options:** Last of Us-level configurability (FOV, shake, motion blur, distances, cinematic toggles). Every effect can be turned down, and also turned *up* to crazy. (Built so far: FOV, camera distance, shake, soft lock, cinematic cameras, damage numbers, rain, partner's sounds.)

---

## 3. Offence

### 3.1 The basic combo · SETTLED (details PROPOSED in play)
Inspired by Cloud in FF7 Rebirth (see RESEARCH.md): the same button does different things depending on context.
- **A plain press** chains the basic string.
- **Attacking right after a dash** is a **dash-slash**. SETTLED
- **Holding attack mid-combo** gives a different result from **holding it from the start**.
- **With a soft or hard lock,** a basic attack lunges to the target (Cloud's gap-closer).
- **As built, pass 1** (2026-09-25; no clips this time, so it's built from the user's taste: stylised Demon Slayer sword work, readable speed, a weighty conclusion, a unique sound per action, ink only on weighty moments):

  | Cut | Shape | Hit | Sound |
  |---|---|---|---|
  | **1 Draw** | Horizontal, right to left | 12, a 0.045 s hit-stop | A falling tear |
  | **2 Return** | A rising backhand, left-low to right-high | 12, 0.05 s | A rising tear |
  | **3 Thrust** | Chambered at the hip, then the full extension, the other arm flung back. Long and narrow (3.5 m, 24°): it pierces a line | 15, 0.06 s | A hiss and a snap |
  | **4 Wheel** | Wound up, the arm flung out, the whole body turns once. Hits all round | 14, 0.05 s | A whirl (a comb sweep) |
  | **5 Fall** (finisher) | A crouch, a hop with the blade raised back over the head, then down into the ground ahead | 30, 0.1 s, launches a little. **The ink frame**, a zoom blur, the ground cracks and dust (`groundSlam`) | A heavy drop, then the slam (a cut of silence, a drop-boom, grit) |

  - **Every hit reads along the blade's real motion:** the cut mark (white, with a red line under it), the spray, the camera's kick and a slight lean of the frame all follow the direction the tip was travelling. The hero squashes on each swing and each hit. From the fourth hit of a chain, the count shows over the enemy (gold from 8).
  - **The air string:** two cuts (a horizontal, then a rising backhand), each lifting the hero a little so the string can finish in the air. Then the **plummet**: a hitch at the top, straight down cutting whatever is under you, and the ground pops everyone within 3.2 m up (an ink frame). Air hits on an airborne enemy hold both of you up: a juggle.
  - **Out of a dash** (during it, or within 0.18 s after): the **dash-slash**. The dash carries on through them (16, afterimages).
  - **Out of a sprint:** the **sprint lunge**, a flying thrust at the sprint's speed or 15 m/s, whichever is more. It pierces (18, afterimages, dust).
  - **Out of a slide:** the slide cut, as before (it launches).

### 3.2 The charged attack · SETTLED
Hold attack to charge. Each level is a different move:
- **Level 1: the pass-through slash** (it exists now, needs polish).
- **Levels 1 and 2 are a pair (2026-10-05, CS-218; the user: "Lvl 2, needs to be utility, 3 is plenty cool ... maybe someway 2 compliments 1?", then "on charge let go at lvl 2 basic attack, she does a quick spray of light or something? Whoever gets hit gets tagged, then if you lvl 1 basic she chains across them at lightning fast speed. Otherwise lvl 1 basic remains the simple dash attack it is currently"). SETTLED:**
  - **Level 2, the spray:** a flick of the blade throws a fan of light ahead (14 m, ±65°, and anyone within 3 m in front): 4 damage, a 0.12 s stop, and a mark for 8 s (a small pale diamond over them). **4 marks free**, the nearest first; past that each mark costs **2 Weight** (gold diamonds), as many as the fan found and you can pay for (the user: "let's let the user charge it further using parries"); a new spray replaces the old marks (the user: "there should be a limit on how many people can be tagged"; tune: Playground → "Free marks per spray").
  - **Level 1 with marks out, the chain:** through each marked enemy in turn, nearest next, 0.05 s a leg (up to 6, within 30 m), untouchable on the way; as with the plain draw-cut they find out at the end, all at once (39 each). With no marks, level 1 is the pass-through cut as before.
  - The launcher is no longer on the charge; it stays on the hold mid-string (the rising cut).
- *Before 2026-10-05:* **Level 2: a heavy strike that launches the enemy into the air.** Hold attack again and you leap after them into a **juggle state**. Press the landing button to come down on the enemies below, or to drag the launched enemy down with you (a dive-slam, see 1.6).
- **Level 3: a beam fired from the blade.** (Superseded: level 3 is the chase since 2026-10-05, 3.2a; the beam fires only when nobody is in reach.)
- **The beam's follow-up:** if the beam hits, another attack input takes you behind the enemy so fast it's almost a teleport (but it isn't one). If the beam left them low enough, you get a quick finisher; otherwise you launch them into the air. (Superseded by 3.2a.)
- **Beyond:** no ceiling is the rule; later levels are OPEN.
- **As built** (2026-09-25; the user: "I can't play around much without launchers and charge attack loop working in"):
  - **Holding attack:** held from the first cut, it's the charge (0.3 s, then levels at 0.25, 0.65 and 1.15 s). Held on a later cut of the string (0.2 s), it's the **rising cut**: a quick launcher (14 damage, launch 15), no charge needed.
  - **Level 1:** the pass-through cut, as before.
  - **Level 2:** the **heavy launcher** (30 damage, launch 16.5, an ink frame).
  - **Level 3:** the **beam**, a gold crescent off the blade (48 m/s, about 24 m, 45 damage, it pierces). If it finds someone, **BLINK** shows over them. A press within 0.9 s puts you behind them in 0.08 s (not a teleport, nearly). Under 35% health: a finisher, one cut, and they find out after (an ink frame). Otherwise: the heavy launcher.
  - **Follow:** any launcher that lands opens a 0.7 s window (**FOLLOW** shows over them). A press takes you up after them in 0.16 s with afterimages, and the first air cut comes with you.
  - **The juggle:** launched enemies stay helpless until they land. Air cuts on them hold both of you up, and each air cut lifts you a little.
  - **The drag-slam:** in a juggle (1.2–1.4 s after an air hit or a follow), **C** grabs whoever is up there with you and drives them into the ground (DOWN). A slam (an ink frame): 40 to them and a bounce, 15 and a pop-up to anyone within 3.8 m. Without anyone to grab, it's still a plummet-slam.
  - Measured: two cuts, a hold (rising cut, the enemy 3.8 m up), follow, two air cuts, drag-slam: 106 damage. Charge 2: launcher, follow. Charge 3: beam, blink, launcher (4 m up); on a low-health enemy, blink and finisher.

### 3.2a Level 3: the Victor rework (2026-10-01), then the chase · SETTLED 2026-10-05 (the chase, CS-212: "Pretty much perfect"); the 2026-10-01 bullets are history

**2026-10-05: level 3 is the chase** (CS-212; the user: "my hope was a wide cut to launch the enemy off into distance, than tp behind them to launch them in the air, then tp infront above them ... and overhead slashing them back into the ground"; picked: "Pretty much perfect"). What follows below is the in-place version it replaced (history).
- **The wide cut:** the held low draw, then a cut that sends them (and whoever stands within ~3 m of them) flying ~7 m across the screen, a trail behind them.
- **Each continuation is a timed press** (Trinity Strike, FF7 Rebirth: "half a second prompt on screen ... if you fail the timing then yeah, no further continuation"): a ring closes on the target for 0.5 s; press inside it; mashing early doesn't count. The setting "press each blink" is gone.
- **The rising cut:** she blinks to where they fly; they go up (the group with them, drawn in); a pillar of light; a build-up sound runs from here to the slam.
- **The overhead:** she blinks in front of them and above, the blade raised and held up. **Keep holding attack to charge it** (up to ~1 s, light pulled into the blade, its own build-up); let go, or not holding at all, and she comes down (a quarter-second hang). The enemies drop meanwhile ("don't make the enemies body wait in the air floating").
- **The slam** where she lands, the target driven into the roof 1.5 m in front of her: an uncharged one leaves the white steel afterimage; a charged one a shaft of light down its path, 1.6× the damage, a wider reach (7.5 m), a longer freeze (150 ms against 110). The red crescent on the floor is gone.
- **Sound:** a rush of air on every blink, the build-up, a howl down the plunge. **Hit-stops:** 75 ms, 65 ms, 110 ms (150 charged): rule 2's cap is the parry's.
- **No fall damage** from her own drop. The camera pulls back to 8 m during it (distance only).

The user: "For level 3 I want a teleporting combo like this" (Victor's Heat Smash, Tekken 8; RESEARCH "Victor's Heat Smash"). It changes the SETTLED level 3 above ("not a teleport, nearly"), at the user's request.

- **Let go at level 3 with an enemy in reach (about 8 m):** a blink-in low slash that launches them (a steel-white ghost left where you were).
- **Blink above them,** cut them down into the ground; a rising cut knocks them back up.
- **Blink again;** land; **the overhead:** both hands up, a held beat, then the slam: an amber eruption from the ground, debris, the one ink frame of the move.
- **If the first cut is guarded,** skip straight to the blink and overhead (Victor's rule): it breaks the guard.
- **Nobody in reach:** the existing beam fires instead, so it isn't lost.
- (History, 2026-10-01; no such setting exists now) **How it's driven is a setting** (the user, 2026-10-01: "lets make that a setting, you can either choose to have each action be a click or for it to do it automatically"): **Automatic** (the whole chain plays out once you let go, like the wheel) or **Press each** (each blink needs a well-timed press; miss it and the chain ends there). Phones default to Automatic.
- **Rules kept:** no camera cuts and no yaw (composed offsets that glide back at most); no slow motion; parries within 55 ms (whether the cap covers kills is QUESTIONS 139); in co-op the world never stops. New sounds may reuse and combine existing ones.
- **Level 2** is still open (CS-124); Victor's kit is a source of ideas.
- **As built, second pass** (2026-10-01, CS-155; the user: "it's locking character into a position, so my final smash can't damage everyone in the area if they happen to be nearby. It's not as free flowing as the rest of the game", and FB-020: "isn't nearly as visually impactful, cool or fun as victors... level 3 shouldnt be blocked, it should break enemies gaurd"):
  - **Free flowing:** each blink goes where the stick points (the best-aligned enemy within 10 m), else stays on the one you're on, else the nearest; if they fall, the chain moves on. The last blink goes 2.5 m toward the stick if it's held. **The overhead walks** while it's held (5 m/s, the stick turns the blade's aim). **A dash or a jump leaves the combo at any beat** (the parry already works throughout).
  - **Area:** every cut cleaves whoever stands beside the target (3.2 m, a 150° fan, 70% damage). **The slam takes everyone within 6 m** of the blade at full damage (36, pushed outward), and 12 out to 9 m. The reach is drawn on the roof as it lands.
  - **Nothing guards it:** every hit carries `breakGuard`; an enemy that can guard has its guard shattered (OPEN, so the rest lands double). On the target that's 18 + 14 + 14 + 36 = 82, doubled to 164 when its guard breaks.
  - **Victor's beats, each with its own clip** (from the user's clip, `dev/refs/victor`; RESEARCH "Victor's clip, tracked"): `elimLow` (the low draw, held 0.27 s, then a white-hot cut across and up), `elimDown` (one hand, a head-first cartwheel cut down), `elimRise` (one hand, low left to high right, the knee driven up), `elimOver` (the knee raised high, both hands overhead, tracked; held; the slam into a deep lunge).
  - **Its look:** thick crescents hang where the blade went (`FX.crescent`: red with a white-hot edge, the launching cut white); cyan holographic afterimages with glitch lines at every blink; a red crescent standing on the slam's line with sparks streaming off it for 0.5 s; slabs of roof thrown out to the edge of the reach.
  - **Its sound:** four new sounds from the new kit (RESEARCH "Punchy sound, not cartoon sound"): the blink (a tear cut dead, a pop, a cyan fizz), the cut (a snap, the katana's short ring, a tear, the body, everyone beside), the raise (the blade singing, the air pulling in), the slam (stone, slabs raining back, fire, the buildings answering).
  - **The last hit lands on them** (CS-163, 2026-10-02; the user: "the enemy character on the last hit for some reason is on top of my sword rather than infront of it"): the last blink stops 1.5 m + half their width short (the blade's tip comes down 1.5 m out), and anyone still up from the rising cut is driven back to the roof (−16 m/s) as the overhead begins; the slam is centred on the tip. Before, they hung 2-3 m up over the raised sword, or stood over the buried blade.
  - Unchanged: reach 9 m in front or the nearest within 6 m to start; the overhead held 0.5 s; freezes 30-55 ms; the slam is the one ink frame; nobody in reach fires the beam; the Automatic / Press each setting.
- History (superseded): the first build (2026-10-01) locked you to one target, borrowed the string's cuts (`iaiRelease`, `fallCut`, `riseCut`), stopped at a guard ("GUARDED", straight to the overhead) and gave the slam's neighbours 15 within 3.8 m.

### 3.2b Just-time continuations · SETTLED (details OPEN)
After an attack lands, pressing the right input at exactly the right moment chains into another attack. It's a timing read on offence, the same skill as the parry. This echoes Ashina's "Flash Counter" idea (a chain of up to six just-timed chases). Which attacks chain, into what, and how the timing is shown are OPEN.

### 3.3 A heavy-attack button? · SETTLED: no
The charged attack *is* the heavy attack (pillar 10), and every face button and bumper is already taken. Revisit only if a spare input turns up.

### 3.4 Air combat · SETTLED (pass 3, 2026-09-28)
**Pass 3 as built** (the user, 2026-09-28: the wheel is "extremely fun ... our answer to all air combat"; "I really don't like the tumbling down basic left and right crisscross slashes"). Research: RESEARCH.md "Air combat" (DMC, Bayonetta, KH2, AoT 2, NieR, Spider-Man).

- **The wheel is the gap-closer** (Levi's spin; explicitly not a copy of any scene):
  - **From the ground:** attack with a **flyer** as your target (up to 16 m, at least 1.3 m up) and you wheel up to it.
  - **In the air:** attack at whoever you're focused on:
    - someone up there with you, 3-22 m away (closer than 3 m is the air string's);
    - or someone at least 2.5 m below you, up to 24 m away.
    - With no target, **hold attack** (0.25 s) and the wheel goes down into the ground in front of you.
      - **Its ending on nothing** (CS-156, 2026-10-01; FB-021: "should be more like stone particles flyin about"): one hard beat as the blades bite the stone, a spark fountain and the ring (kept), and now **stone chips thrown out along the spin** (pale lit wedges that tumble, bounce and settle, with grit streaks, a few hot) and **cut lines** scored in the roof. The dark scorch and the dust puffs that read as "a pile" are gone. Each bite on the way down also throws a few chips.
  - **The flight:** 38 m/s, spinning, with afterimages. Anything on the way is cut once.
  - **On contact, a storm of cuts:** 12 hits 0.04 s apart, then a last one.
    - **Up there, the last blow is a kick:** it sends them ~8 m off, and you drop straight back down (-14 m/s).
    - **On the ground, it lands:** every hit also cuts everyone within 2.6 m (+0.8 m a level), and the last hit launches them. Then you spring up and away.
  - **Charged:** a hold in the air winds it. The body curls and turns over faster with each level, in a slow hang (-2.5 m/s, then gravity after 1.6 s).
    - Level 1 at 0.3 s is free.
    - Past it, each level costs **5 Weight**, paid as it's reached (level 2 at 0.65 s, 3 at 1.0 s, 4 at 1.35 s, then one every 0.35 s, no ceiling since 2026-10-05). Each level is 6 more hits, faster (0.035 → 0.02 s apart), 8 m/s more speed, and a wider landing.
    - It stops at what you can pay ("NO MORE WEIGHT · LEVEL n") and lets itself go a second later. A tap throws a level-0 wheel at once.
  - **Hyperarmor while it spins:** a blow still hurts, but can't stop the wheel. The charge *can* be interrupted.
  - **Once per trip through the air.** The air string's send-off and an Enemy Step earn it back.
  - **Later:** the wheel could inspire a Counter (the user).
- **The air string: four cuts with their own shapes,** body upright and legs tucked (no tumbling):
  1. **the rising cut:** low left to high right;
  2. **the turn:** chambered at the hip, then the whole body round once, flat (hits all round);
  3. **the split:** both hands over the head, then straight down (heavier);
  4. **the send-off:** point first. They fly ~7 m, you flip back, and it **earns another wheel** to go after them.
  - Then it starts over. The natural rhythm: wheel in → four cuts → send-off → wheel after them → kick → drop.
- **You hang by connecting:** a cut that lands holds you nearly still (gravity ×0.12, fading with the air budget), and a miss falls at full gravity. No hop per cut, no hover. The juggled enemy is kept up as before.
- **The air budget** stays: after four cuts the hang fades over the next four, then you come down with them. The ground resets it.
- **Enemy Step** (DMC, Bayonetta): jump beside an enemy in the air (within ~3 m) and you kick off them.
  - You get +9.5 m/s up, a fresh double jump, three cuts of the air budget back, and the wheel back.
  - They're stunned for a beat and pushed down a little.
  - Not the same enemy twice within 0.5 s. It's how a skilled player stays up.
- **Kept from earlier passes:**
  - C is the plummet and drags the juggled enemy down. **Fixed 2026-10-09:** it drives down at 30 m/s, and since the knees' stumble (2026-10-05) every plummet ended in it, so its ground pop never ran; it lands as itself again (the check `plummetLands`). In Vee's motion pass (docs/VEE_MOTION.md §11) it pins the juggled enemy to the roof.
  - The launcher's follow-up ("after whoever went up") keeps priority over the wheel.
  - The air lunge (two a trip) is the fallback when the wheel is spent.
  - A caster is cut where it floats and floats above where you stand.
  - The grapple's yank and Launch bring a flyer down.
- **Later:** a mechanic that gives near-infinite abilities for a short time, for extended air play.

**History (superseded):**
- 2026-09-26: air and air2 alternated forever, lifting you on the first four cuts.
- 2026-09-28 (morning): a 3.6 m/s hop per cut, and the first wheel (from above only, 12 hits and a throw, spring off).

### 3.5 Finishers · SETTLED
- **By faction** (2026-09-28, the user; STORY v2): every enemy has a `faction`, either `hacked` (townsfolk, the default) or `alien`.
  - **A finisher on a townsperson is a mercy kill.** **One breath, one cut** (2026-09-29: "The mercy kill should be one hit, not a flurry right?"; before, the two quick cuts and the held draw). On the kill there's no colour frame and no crash: the plain cut, a hush. Then the hack leaves them (a thread of light drawn up out of them, motes rising, the rim going dark), the knees go, and the body is laid down to its side and **stays** (GDD 16.4; it used to squash flat and vanish after 4.6 s). No split, no 斬, no crimson.
  - **A finisher on an alien is brutal** (made harder 2026-09-29: "as brutal as you can make it"). A longer colour frame (their green) into a longer ink frame, a second cut across the first, **four pieces** flung hard, ichor pumping out and pooling on the roof (marks on the world), a green flood, a 55 ms freeze and a jolt. **No kanji** (2026-09-29: "it's not Edo period japan"; the 斬 is gone everywhere).
  - **Every other kill is unchanged,** Counters and the Star included ("no mercy if they get hit by the star").
  - In the Playground, the Tab menu's **Alien** toggle (beside Elite) summons aliens.
- **2026-10-01:** the mercy body falls to its side (it tipped back toward you and sank through the roof: "turned 180 degrees, clipped through the ground and disappeared"), rests on the roof, and goes as rising motes after ~5 s; its hat and accessories dim with it. Blood is red, the aliens' too ("keep the blood red not green"). New sounds for both kills (`mercyCut`, `mercyRelease`, `mercyFall`, `brutalTear`).
- **Blood, and the hacked (HQ's decision, 2026-10-26, FB-1063):** the hacked stay spared gore. The taken are the townspeople, the neighbours, the customers of Chapter 5; sparing them gore is what keeps the killing a tragedy instead of a sport, and FB-852's examination ("the absolute carnage ... should be default for all kills") is the user's to finish. So the blood (the impact system's stain kind, Impact.blood) falls where the brutal kill puts it and where the story calls it (the club's body on the counter and its flickers); a hacked body's halves bleed nowhere by default.
- Opened enemies can be finished with a contextual finisher.
- Finishers **never lock you in:** you can cancel out at any moment, which leaves the enemy alive at 1 HP if you cancelled at the last second.
- You can be hit during a finisher.
- **As built** (2026-09-26):
  - Attack beside an opened enemy: three beats (to half, to 1 HP, the kill).
  - A dash, jump, parry or hit cancels it, and what landed stays.
  - Bosses take about a quarter of their health instead.

### 3.6 Environment · SETTLED
Knock enemies into walls and off roofs. There are **no invisible walls**, and no throwable objects, but Clyde's props are the exception: since 2026-10-07 he lifts one and throws it (3.7d, CS-222); kept, and to grow later (2026-10-15, FB-809; BOARD §7, CS-236).
- **Marks on the world** (2026-09-29, the first step toward "the attacks, dives all the mechanics, should effect the envoirnment"): dive craters and alien ichor lie on the roofs a while (`Decals`, fx.js; Settings → Effects → Marks on the world). Breakable things are CS-121.

### 3.7 Weapons · SETTLED
One sword for Vee (a buster sword was a wish, but it doesn't fit deflection). Clyde is ranged (LORE 17, STORY v2): the shotgun build, 3.7d (approved 2026-10-09).

### 3.7a Clyde's gun · SUPERSEDED by 3.7d (the gun kit removed 2026-10-09); history
The user: "a modular weapon that can become anything. So a heavy pistol by default that becomes like a powerful shotgun on counter lvl 1, an ultra powerful sniper on counter lvl 2, akimbo machine guns at 3, and laser canon or sum lvl4"; ammo: a magazine with a timed reload; range: "Any range"; the parry: "His forearm". Research: RESEARCH "Clyde's modular gun", "John Wick's gun-fu". Code: js/clyde.js (`Gun`, `GUN`, `GUN_FORMS`).
- **Playing him:** the title's `hero` row (2026-10-12; it was Settings → "Play as Clyde"), or **V** in the Playground. He keeps Vee's movement, parry, Counters' Weight ladder and abilities; the gun replaces the blade (a cold steel rim tells them apart until the redesign, CS-006).
- **The heavy pistol:**
  - **Tap:** a shot at what you're locked on, else the enemy most in front, else straight ahead. Hitscan, any range, 15 damage, 0.17 s between shots.
  - The body squares to the aim (the camera never turns), and the arm kicks as an upper-body overlay, so you shoot while you run, slide or wall-run.
  - A tracer, a muzzle flash, brass, sparks and chips where it hits the world, a mark on the wall.
  - **Close in (under ~2 m), the same press is gun-fu:** a pistol-whip, a shot, a kick that sends them, a shot.
  - **Hold** (0.45 s, a ring closes): a **breaker round**, 46 damage. It goes through two enemies and through a guard.
  - A raised guard takes half of a plain round and wears down (2026-10-02: it used to stop it, and a standing swordsman is always guarding).
  - **His hold** (2026-10-02, after the user's "so buggy"): every frame his arms carry the gun (low ready; aimed and pitched at the target after a shot; the kick on top; each form its own carry; a reload that brings the gun up, drops the off hand for the magazine, seats it and racks the slide). It hands over to whips, kicks, parries and hits. A press is kept 0.25 s until the gun can answer it.
- **Twelve rounds; reload on R** (D-pad down; grapple moved to X, 2026-10-02), automatic when you fire empty. The bar runs; **press again in the gold** (42-60% of the way) and it's done at once with a breaker chambered (a gold pip). A press outside the gold jams it (+0.55 s).
- **The Counters transform the gun** (the same Weight thresholds as Vee's):
  - The transformation is itself a blow, a ring of force round him (Bloodborne).
  - **You play it; nothing is a cutscene.**
  - It lasts a while or a number of shots, then folds back with a full magazine.
  - Each form's damage budget is Vee's Counter at that Weight.

  | Form | When | What you do with it |
  |---|---|---|
  | **The Scatter** (shotgun) | Release (level 1) | 8 blasts: 9 pellets, a wide cone, throws them and breaks props and walls; a pump between |
  | **The Long Shot** (sniper) | Flame Dance (2) | 5 rounds: each goes through everyone in its line and cuts the walls behind them; a bolt between |
  | **Twin Storm** (akimbo) | Thunderclap (3) | 6.5 s: hold to hose, both hands alternating, 18 rounds a second |
  | **The Sun Gun** (laser cannon) | The Star (4) | 3 beams: hold to charge (up to 1.4 s), let go. A 70 m beam cuts through everything, leaves craters along its line, shoves you back |
- **His parry:** the one parry (rule 1), caught on his **left forearm** (high, mid, low), the gun drawn back to the hip.
- **Co-op:** each player picks; the partner's gun (and its form) shows ('hero', 'gform', `NET_PROTO` 9); shots' effects replicate like every effect.
- **Its sound:** each shot its own synthesized voice: the pistol's crack, the breaker's deeper bark and torn air, the shotgun's boom and pump, the sniper's crack and the city answering, the twin guns' chatter, the cannon's charge and roar. Every reload stage, the whip, the kick and the transformation have their own too.
- **Lore:** "any range" is kept consistent with the fields (LORE 5): every round Clyde makes is a field-breaker.
- **Open:** Clyde's own look (the redesign, CS-006); his charge level 3; co-op combos (Vee's launchers feeding his shots, his breakers cracking guards for her); ammo inside the forms.

### 3.7b Clyde, gun-first · SUPERSEDED by 3.7d (2026-10-09); history

**The user's answers (2026-10-03), which change the proposal below:**
- **Aim:** "No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock. Constant crosshairs. A very shooter as shooter." The crosshair is always there, every shot goes exactly where it points, there's no lock, no soft lock and no aim assist on a mouse. First person is on the middle mouse button for him (Vee's lock-on: he has none).
- **The ladder:** "gun's level should follow the streak, and however much weight you loose on hit, it drops u by that much." It climbs one rung per parry; a hit takes off as many rungs as the Weight it costs (half of what you hold, rounded up).
- **Co-op:** "you stick to who u chose" (V does nothing there).
- **Movement:** "Vee is high jump dive girly, Clyde is essentially Spiderman." The grapple becomes his: he swings, Spider-Man's way, momentum kept. Vee gets a launch (the grapple's key) that throws her very high for the dives. Her spin cut moves off the grapple: "when she's charged sprinting into enemies or just dashing into enemies in general, with the hold attack letting her do continous spins, speeding up based off of how many parries she got" (CS-186).
- **His Counters, from Overwatch** (the user: "Shion! ... I love her ultimate! ... And reaper oh my god!"; RESEARCH "Overwatch for Clyde"), on the Weight ladder like Vee's:
  - **the Spree** (Shion's Satsuriku Spree): three spinning dashes, each one aimed where the crosshair points, both guns firing through the spin;
  - **the Dome** (the user's idea, Reaper's Death Blossom): he circles the fight at speed, emptying both guns in every direction, about 5 seconds, steered and fired by you;
  - **the Sun Gun** at the top, as it is (Q127's default).

**As built (2026-10-03, CS-178 part 2; CHANGELOG has the numbers):**
- **The ladder:** pistol 0-9, shotgun from 10, sniper from 30, **the Sun Gun from 50** (the user's choice, 2026-10-03: the top of the ladder, a click a quick beam, a hold the full one, smaller than the Counter's). A rung per parry; a hit takes off the Weight it costs (all of it when the hit breaks a charge). Each form better through its band, its own magazine and reload, the gold reload in all. Tuning sliders; N in the Playground: +10 rungs.
- **His Counters:** the Spree (Weight 6-15: three beats of dash, spin and stance, then a pillar), the Dome (16-21: round the rim of a dome of light, steered and fired by you, the camera framing the fight on your yaw), and at 22+ the full Sun Gun **until Gigaflare replaces it** (CS-188).
- **His charge:** the coming Counter's gun out and braced, light pouring into the barrels in its colours; no sword stance.
- **Next (the user, 2026-10-03, CS-188):** "all the ranged weapons are just his arms, upgrading and modifying as we go": a rig he built over his forearm (answered: "A rig he built") becomes each form; Gigaflare ("a bunch of canons build around both of his arms") becomes his biggest Counter. The user: "Iam not too too happy with Clyde's counters" (QUESTIONS 129).

**The proposal as written (2026-10-02), kept where the answers don't change it:**
What the user asked: "Why can't I aim the gun? I want both TPP and FPP options"; "The animations across the board need to be redone for a gun first character"; "We might also need to rethink the counter system for a gun"; then, answering: "parry has to be a consistent key"; "as the parry count goes up the gun automatically upgrades ... 10 parries gives u a shotgun, the 10 to 20 the shotgun keeps improving, better firerate, more dmaage and then at 30 it auto upgrades to next level... and then we need counters on top of it, like a big, cinematic really sick attack. Like the character goes around in a dome circle really fast and shoots from all directions for like 5 seconds"; "redo counter charge animation, cuz it doesnt make any sense for the gun to be charged like that"; "both players need to be on field at at all times, and then on V you just swap the character like FF7 remake series". Kept as they are: the Sun Gun ("IT'S LOVELY!") and the reload in the gold ("I also like the ability to reload quickly"). Research: RESEARCH "Clyde, gun-first".

**1. Aim, camera and keys**
- **The parry stays on right mouse for both heroes** (the user: "parry has to be a consistent key").
- **Clyde is always aiming,** so he needs no aim button. In third person the camera sits over his right shoulder, a little closer than Vee's, with a small crosshair in the middle of the screen, and every shot goes where the crosshair is. A gentle pull helps: an enemy just off the crosshair still takes the shot (tunable; stronger on a pad or a phone). The lock-on (middle mouse) still works, and the crosshair rides the locked enemy.
- **His legs go where you push, his chest faces the crosshair:** he strafes, backpedals and runs sideways while shooting (an 8-way blend). Sprinting lowers the gun and faces the run.
- **First person whenever you like:** a view switch (proposed key **T**, rebindable), with his hands and the gun in view. The same controls, the same crosshair. The camera never turns by itself (rule 5).

**2. The gun grows with your parries (the user's idea)**
- The gun changes form by itself as your **streak** grows (the parries since you were last hit, already on the HUD):

  | Streak | The gun | Inside its band |
  |---|---|---|
  | 0-9 | the heavy pistol | as now |
  | 10 | **the shotgun** | each parry to 29: faster pumps, more damage |
  | 30 | **the sniper** | each parry to 49: a faster bolt, more damage |
  | 50+ | **the twin guns** (akimbo) | a faster stream, more damage |

- Each change is a quick beat of the gun unfolding (its own sound), never a stop. The numbers are sliders.
- **Being hit drops the gun one form** (a cost, not a reset).
- The reload in the gold stays as it is.

**3. His Counters, big and played (spend Weight, E, as Vee's)**
- **The Dome** (working name, the user's idea): he springs up and circles the fight at speed on a dome of light for about 5 seconds, firing down from every side. The stick steers the orbit and attack fires; a shot finds the enemy nearest the crosshair. Played, never watched (rule 6). The precedents: Bayonetta's Bullet Climax fires in every direction while you turn the stick and press; Dante's Rain Storm spins and fires downward, and you press to keep it going; Equilibrium's gun kata covers every angle.
- **The Sun Gun:** kept exactly as it is (its charge, its beam, its sound), as his biggest Counter at the top of the Weight ladder.
- Room for one or two more between them, to propose once these two are agreed.
- **The charge, redone for a gun:** he plants his feet and braces the gun with his off hand. Its frame opens along its glow lines, and light from the air around him pours into the barrel, in the colour of the Counter that's coming. No sword stance.

**4. His own animation set** (proposed as pose sheets before any of it goes in; no reference clips this time)
- **Ready:** close-range Center Axis Relock (John Wick's real technique: the gun canted and close to the chest), the arms extending as the target gets farther.
- **Moving:** walk and run strafing with the chest on the aim; sprint with the gun low; jumps and falls aiming; slides aiming low; wall-runs aiming across; one-handed shots on the grapple.
- **Reloads:** the normal one and the gold one.
- **Gun-fu,** closer to John Wick's grappling: the whip, the kick, a point-blank shot, a grab that turns them into a shield or a throw, and gun kata's knock-aside.
- **Defence:** the parry on the forearm (kept), a heavy parry as a two-forearm brace or a shoulder check (not Vee's sword brace), and a read dodge answered by a point-blank breaker.
- **Specials:** the superhero landing on one knee with the gun out, a gun spin and holster flourish where Vee flicks her blade, an execution shot as his finisher, and hurt and death.
- **The leftovers this replaces** (the audit, 2026-10-02): heavy parries, the landing, the fight's-end flick, the riposte and the charge still use Vee's sword moves when you play him.

**5. Both heroes on the field, V swaps (CS-184)**
- **Solo:** both are always in the fight. You play one and the other fights on its own, modestly, like FF7 Remake's allies (basic attacks and blocks, and their gauges fill more slowly than the one you're playing, so swapping pays). **V swaps at once**; the camera glides to the other without turning. **Built 2026-10-28 (CS-033):** V (pad: View) puts you in the other hero where it stands and the partner in yours, at once; each hero keeps its own health, streak and gun; the camera keeps its yaw (rule 5); only solo with the partner in the page (`bot.js`); in real co-op V does nothing; localhost first.
- **The partner you're not playing:** Vee cuts at whoever's near her and Clyde shoots whoever's on you. Both parry on their own, can be knocked down, and come back up when you stand beside them (the revive co-op already has).
- **Weight is one pool for the pair** (both their parries feed it). Each keeps their own streak (Clyde's gun follows his). **Built 2026-10-28:** the host's Weight is the pool; the partner's gains land at half ("their gauges fill more slowly ... so swapping pays"), every spend is shared. The partner fights modestly as it already did (basic cuts, its parries, no charges, Counters or abilities).
- **Co-op:** each player plays one of them; V does nothing there (or trades, if you'd like that).
- Later, combos between them: Vee's launchers lift enemies for Clyde's shots, and a swap in mid-air carries the combo on.

**Build order once agreed:** both on the field and the swap (heroes as instances, CS-051) → his aim, camera and first person → the gun's ladder → his animation set (sheets first) → the Dome → the charge.

### 3.7c Clyde, from scratch · BRAINSTORM, built as 3.7d (2026-10-07, CS-222); history

Supersedes 3.7a and 3.7b once agreed; until then what's built stays playable. The order (the user): "brainstorm the mechanics in chat first then build, then animate".

**The user's (2026-10-07):** "I want him to have a big focus on sliding, I think that could be his thing ... I want to make the most enjoyable gun man ever"; "his movement is gun powered, uses shotgun to launch himself forward and upward, can also use that in air to propell himself forward, but that directly contradicts with the idea of him upgrading guns"; "He needs to be fast, he needs to be heavy, and he needs to be extremely fun to move around with, and if possible some hand to hand melee combat too"; "I want slick sliding shooting, I want the player to feel so cool shooting, and i want some of the guns to feel like, that shouldnt be possible, why's that gun doing so much collateral". **Kept:** the gold reload; the Sun Gun's idea and its sound, "but we can make it much crazier". **Out:** the tech man as gameplay (BOARD §6). **Fixed by the rules:** the one parry (rule 1), no slow motion (2, 4), the camera never turns by itself (5), player driven (6), co-op first (11), phones (10).

**On the table (proposed in chat, 2026-10-07; not agreed):**
- **Five rules:** speed is power (his shots hit harder the faster he goes); recoil is movement; parries load his shells; the slide is home (full aim while sliding, his fastest way about); collateral is the reward.
- **Two hands, two jobs** (the contradiction): **the Kicker**, constant, his movement and his point-blank (blast-jumps, air-blasts, slide boosts, the blast punch), its shells loaded by parries; **the Gun**, climbing with the streak.
- **Movement:** the approved Apex slide, plus a Kicker blast behind him re-boosting it (Sojourn, Vanquish's knee slide); the drift, steering a slide with a burst on release, bigger the longer the drift (Mario Kart's mini-turbo); blast-jumps, air-blasts and a slam (Ultrakill); slide-hops (Titanfall 2); heavy as momentum, a skid to stop, never input lag.
- **Hand-to-hand:** the slide-kick that launches; the blast punch (Ultrakill's Knuckleblaster); gun-kata at close range chained to the next body; grab, shield, throw; a point-blank execution.
- **Shooting that feels cool:** no-look shots (where he aims against where he slides picks the pose); the gold reload flips a live casing to shoot into ricochets (Ultrakill's coin); overpenetration through bodies, walls and cars.
- **The ladder as impossible guns:** the hand cannon (a held breaker drills the street), the rail (a glowing tunnel through buildings), the storm (a one-hand rotary whose recoil slides him), the Sun Gun crazier: swept to cut buildings, ridden to fly, parries stacked into its charge with no ceiling, the city's lights drained block by block to charge it.

**Asked:** the Kicker in his left hand or built into his left forearm; the ladder as forms or one gun growing; the Spider-Man swing (3.7b) kept or replaced by recoil; which ideas land.

**Round 2 (the user, 2026-10-07):** "not a fan... maybe making the slide a main focus isn't that great of an idea... And alot of his cool is very reliant on having cool animations... But we also can't make him exclusively first person to save our ass". The first pitch is set aside. Why it missed: a list of other games' mechanics rather than a fantasy (Vee came from moments the user loved), and "slick sliding" pulls against "heavy". **A principle proposed:** his guns are the actors and his body the stage: a few strong, heavy poses, the cool from what each shot does to the world (light, sound, impact, destruction: what's proven here), not intricate choreography. **First person** when aiming (third for his big moves and for the partner, as Overwatch does), offered as a choice for the shooting's sake, not a cover. **Three fantasies offered:** A, the wrecking ball (goes through walls and floors rather than round them, lands in craters, impossible guns, fast in bursts, heavy always, fists up close; Mauga, Doomfist, the Juggernaut, Bleach's Starrk, Hellsing's Jackal, Evangelion's Operation Yashima for the Sun Gun); B, the brawler with a shotgun (Doom, Ultrakill, Gungrave); C, the stylish gunslinger (John Woo, Dante, Revy, Shion: the most animation-dependent). Recommended: A. **Asked:** the user's three coolest gun moments from anything.

**Round 3, the direction (the user, 2026-10-07): "he is the weapon".** "I love a mix of A and B, wrecking ball of a guy, whos' punches and kicks can shoot things, a punch lands and on contact shotgun fire, coming straight out of his knuckles ... his feet can shoot too, hence the mobility, he can use all his limbs in one direction to increase the punch to dash/slide/jump faster, charge them for a bigger shot, excel his kick speed with thrusters in his arms and legs ... he doesnt need a weapon, he is the weapon and the thrusters and launchers enable such a ridiculously heavy and strong body to move unnaturally fast speed, and we need to convey that using sound, fx and weighty animations."
- **Why it holds (the reply):** a fantasy with a hook; Project_0's own intent ("Sifu hand-to-hand plus John Wick gun-fu", the "Ironman" class, suits with thrusters); the user's own CS-188 ("all the ranged weapons are just his arms"); it ends the movement-against-upgrades knot (the limbs are both); the approved design already hides it (the launchers and thrusters under the forearm and shin wraps, the blasts a kinetic field out of the bare, approved hands); the flame bursts are the game's own look; brawling is short strong key poses, the speed carried by thrust, flame and sound rather than frames.
- **Proposed with it:** the rocket punch (hold to charge, every thruster fires, fist first through whatever's behind them; Doomfist); the full burn (all limbs one way: the fastest thing in the game, ending in a crater); the stomp-jump, air-burns and a heel-blast slam; the parry's riposte a point-zero knuckle blast; shells in each limb, a parry loading one at once, the gold reload a fists-together rack; the Sun Gun from both fists together (its idea and sound kept, crazier: drains the city's lights, sweeps, rides); a barrage of blast punches as a Counter (Jotaro, Luffy's Gatling).
- **Worries put:** without range he's a second melee hero beside Vee (keep air punches that throw blasts at mid range, the charged ones further, the beam furthest); a brawler needs Vee's targeting (soft target, lock-on), not 10-03's "no lock, constant crosshair"; the thrusters' sound must stay off the rejected harsh jet (a deep burn and a whump); every limb every way is many moves: a core of six first.
- **His parry, by limb (the user, the same day: "he wouldn't even need a weapon to parry with ... parrying away light hits with hands, stronger with his arms and even stronger with legs and knees"):** still the one parry (rule 1: one press, sound, look and freeze; "texture comes from the blow's weight"): a light blow slapped aside with the open hand (a boxer's parry), a mid one taken on the forearm (his parry so far), the heaviest checked with the shin or a raised knee (Muay Thai's check); the height of the blow picks the pose within each. The approved varied parry animations, made his.
- **Asked:** his targeting; his range; then the first build a small greybox (one punch, one kick, one burn) for the user to judge before the rest.

**Round 4 (the user, 2026-10-07):** range is fine ("not everything is point blank, but the fact that it can be is what makes it so cool"); targeting: "I want the traditional smooth, flawless FPS feel... but also need a Sifu style brawler to work in there... And Iam not sure what that looks like"; the thrusters "a deeb burn, fuck the hiss ... big powerful to drive such a beast of a human being around at super sonic speeds"; not every limb must shoot; "more ideas more approaches".
- **Targeting, three approaches:** **A**, the crosshair is the fist (Halo, Destiny, Doomfist): everything goes where you look; close in, a punch snaps the last stretch to the enemy nearest the crosshair, and the thrusters stretch that snap into a lunge of 10 m and more. **B**, look with the mouse, punch with the keys (Sifu, Arkham): shots to the crosshair, fists to whoever you push toward: look at one, kick another. **C**, distance decides (Warframe): free aim at range; in a brawl the fists take Sifu's targeting. Proposed: A as the base, with B's one trick (the keys pick the next body in a combo); settled by feel, the first test switching between all three.
- **The burn:** an ignition whump, a low roar with a crackle on top (so it survives a phone's speaker, CS-112), a cough at cutoff; at top speed a **sonic boom**: a vapour cone round him, a crack, a shockwave that knocks down whoever is near his path and blows out the windows along it.
- **More ideas:** momentum is damage (a punch hits as hard as he's moving); bodies are projectiles (whoever he hits flies into the others and through walls, the debris hurting those behind); the rocket uppercut (blast one up, burn up after, carry on in the air, slam down into a crater); the thruster suplex (grab, rocket up, piledrive into the street); the missile dropkick (both heels firing); stepping off heads (a heel blast off one enemy to the next); **the Fastball Special** in co-op (he throws Vee, sword out, through a crowd; X-Men's Colossus and Wolverine); **his design paying off:** the core on his back is his reactor (Project_0: suits run on fusion micro-reactors), the circuit carries its power to his limbs, both brightening as he burns.
- **His engine, three approaches:** **shells** (each limb holds a few; a parry loads one; the gold reload a fists-together rack); **heat** (one reactor: burning and blasting heat it, the core and circuit show it, the gold reload becomes a gold vent that cools him at once and throws a burst round him, a parry cools him); **momentum** (no meter: his power is his speed). Proposed: heat, which uses his approved design as its gauge and keeps the gold timing.

**Round 5 (the user, 2026-10-07):** "I think C is the way, the aiming strategy adjusts according to scenario"; momentum as damage loved ("also something I really wanna work on with Vee, her high speed attacks are sad": CS-224); bodies as projectiles loved; "we need to figure that aiming part first. Let's build a prototype to test aiming strategies to see how it works and which one actually is fun to play".
- **The prototype (built the same day, `js/fists.js`, Try options → Clyde → Kit → fists (prototype); off by default):** a press with someone picked: the thrusters carry him (26 m/s, up to 11 m, flame from his elbows and calves, the burn's sound) and the punch lands: the cross, the jab, then a heel-blast kick, each firing out of the knuckles (the heel) at point zero, on through into whoever's within 7 m behind; damage times 1 + speed / 12 m/s (momentum); the body thrown at 12 m/s plus half his speed, knocking down whoever it meets (one more along) and breaking walls above 11 m/s. With no one picked: the air punch's blast, seven pellets at the crosshair out to 22 m. His parry as it was; no Counters yet (E says so).
- **The three aimings (Fists: aiming; Z in play; a diamond marks who the next punch goes to; brackets instead of a cross mean the fists have it):** **A** the crosshair: whoever it's on (out of reach: a blast at them), else the nearest within 9° of it, or anyone a step away in front; keys never steer. **B** the keys: whoever you push toward (the soft lock's rule), out to 8 m; pushing nothing, the one you face (the near ones win over one far ahead). **C** distance decides (the default): A until someone's within 4.5 m; then, until no one's within 6.5 m, pushing toward one of the ones close by punches that one, pushing nothing punches where you look.
- **Asked:** which feels right; what any of them gets wrong.

**Round 6 (the user, 2026-10-07, having played it):** "this doesnt feel great at all, I always had this problem to be honest... hand to hand combat never feels great in action RPGs, never felt great in Naraka or Warframe. We gotta fully commit to Sifu, which is kinda impossible because we don't have the kinda animation expertise". **Why it didn't (the reply):** a fist has no reach and no trail (the engine flatters blades: arcs, smears, light); a punch's feel lives in full-body animation and the victim's reaction, our two weakest; a shooter's camera mixed with melee is what spoils Warframe and Naraka. Sifu's is bought with a Pak Mei master's choreography, 160+ motion-captured moves and moves shaped by the place (RESEARCH.md). **Proposed instead:** Clyde ranged first, as the canon set it (one ranged hero, one melee hero), the fantasy kept (his forearms the guns, thrusters driving a heavy body, impossible collateral, the Sun Gun crazier; Vanquish, Max Payne 3, Returnal); melee only where physics sells it (a shoulder charge through walls, a stomp, a kick that sends them flying); and enemies that sell every hit (thrown, twisted, knocked down and tumbling, splatted on walls, by the blow's weight and the attacker's speed), for both heroes, the next build if agreed (CS-224, with Vee's "sad" high-speed attacks). **Asked:** ranged first; the hit reactions next; what in Sifu the user loves most.

### 3.7d Clyde, the heavy, then all shotgun · APPROVED, he is this (2026-10-09: "Clyde's new shotgun build is fully approved"; the gun kit of 3.7a-b removed, CS-222)

Round 7 of 3.7c's brainstorm, written out as one design. A build started on "lets rebuild him" was stopped before any code (the user: "Wow wow why you already coding?? We were still discussing"); then, on this design: "Doom's loop in third person sounds awesome, as long as our animations deliver", "Isn't F already taken? I like the idea of a dedicated melee button though for sure", "lets get building". **Built the same day** (`js/heavy.js`, `js/bodies.js`): Try options → Clyde → Kit → the heavy (new), off by default (rule 15) at first; the Kit row went on 2026-10-09, so the heavy is his build now; melee on **Z** (its own action, rebindable; F uses the ready ability and is story mode's interact). The numbers below are the first pass's, to tune by feel.

**Asked (the user, 2026-10-07):** "ranged first was the original idea so let's stick to it"; "lets rebuild him with the new set of ideas you just suggested see how that feels"; Sifu: "how incredibly smoothly the combat flows, how awesome the envoirnment reacts ... pick a bottle up and chuck it at an enemy or kick a table into their knees to stagger them ... and the finishers are ven cooler"; "a marraige between Modern Warfare 2019's gun play and feel, with Sifu's hand to hand combat mixed in and Apex's + Sojourns movement while having Hulks build"; "if CLyde just could be esssentially DOom eternal, I'd be happy too"; "use your endless intelligence to help figure out the best possible gameplay we can make for our guy here".

**The idea:** Doom Eternal's loop, played in third person: a heavy gunner driven by thrusters, fuelled by the impact of whatever he hits. Each of the user's games gives the one thing it's best at, taken where its feel comes from what we do well (sound, light, physics, destruction) and left where it comes from what we do worst (choreographed animation; round 6):

| From | What Clyde takes | Why it carries here |
|---|---|---|
| Doom Eternal | the loop ("The solution to all the problems is to be aggressive", Hugo Martin: what you need is taken from the enemies); the dash; the glory kill | systems, not animation |
| Modern Warfare 2019 | the shot: each gun's own voice, "a nice thump to the chest", big rounds throwing bodies further, doors torn | sound, light, physics |
| Apex and Sojourn | momentum: the approved slide, a thruster boost in it (Vanquish's rocket knee slide), a launch out of it, sliding into someone knocks them up (Sojourn since 2026-06-30) | the movement we have |
| Sifu | the room and the finishers: things thrown, props kicked, walls, edges; short finishers by place | physics |
| Hulk (Ultimate Destruction) | the weight: anything lifted and thrown, the world giving way | destruction |
| Max Payne 3 (Euphoria) | the victim: a body moved by the force that hit it | procedural |

**Where they fight, and the call:** MW's careful aiming against Doom's and Apex's pace: MW's feel in each shot, Doom's pace (no aiming-down-sights slowdown, ever). Sifu's hand-to-hand: no combos (round 6); one kick, one lift, one finisher, and the room does the rest. Hulk's build: the body stays as approved (rule 12); the weight shows in what he does. The first-person games: third person over the shoulder (co-op, the body seen), first person on the middle mouse as before; Vanquish is the third-person precedent. **Two settled rules change for him, to confirm:** 3.6's "no throwable objects" (Sifu's bottle) and 5's "no healing" (Doom's glory kill). Neither is behind a switch now: the Kit row went 2026-10-09, and the finisher with its heal went 2026-10-07 (FB-326). The user has not confirmed the throw ("moot for now", FB-711, BOARD §7).

**The loop:** thrust in → shoot, kick, throw → finish → the impact refuels the thrusters → thrust to the next. Standing still starves him.

**The first playable's kit (history: replaced the same day by the shotgun below):**
- **The gun (LMB):** as built (the ladder, the gold reload, free aim), heavier: every shot lights the room (a flash of warm light; never inside a parry's dark, rule 3); it throws what it hits by its calibre (a pistol round nudges; a breaker or a sniper round throws; a shotgun blast within about 6 m throws hard); heads take 1.75×; a hit marker and its tick on every hit, red on a kill. Close in it stays a gun (no pistol-whip: F is his body). Kills by force don't cut a body in two (the blade's): the whole body flies, tumbles and stays.
- **The thrust (Shift):** with burn, his dash is a thruster burst (30 m/s for 0.2 s, any direction, on the ground or in the air, as many as the burn allows), flame from his calves and elbows, the deep burn. Anyone in his path takes his shoulder (momentum is damage: 10 × (1 + speed / 12)) and flies; he ploughs on. Without burn, the plain dash; standing still, the backstep (the dodge), as ever.
- **The rocket slide:** C is Apex's slide (approved); **Shift in a slide** boosts it (+9 m/s, up to 24); sliding into someone knocks them into the air; **a jump out of a fast slide** (over 13 m/s) launches him high (Sojourn).
- **Melee (Z), by what's in reach (the HUD says which):** someone in front, or one lying down → **the boot** (the finisher is gone, FB-326), a front kick that throws them into the others, into a wall, off the roof; a prop → **tap: kick it** low along the roof into their knees, **hold: lift it**, then **LMB or F throws it** at the crosshair. Nothing in reach: the boot at the air.
- **The finisher**, removed 2026-10-07 (FB-326: "I don't think we should bother with finishers"; BOARD §6); the design it was (Doom: The Dark Ages' short kind, RESEARCH "Finishers that don't take the controller away"): under half a second, cancelled by a dash, a jump or a parry, chosen by place: a wall behind them → **the slam**, driven into it; else **the hurl**, lifted and thrown where you aim, a body that knocks down whoever it meets. **Pays** 12 health (Doom) and 1.5 burn. By faction (3.5): the hacked are put down without gore, the aliens torn.
- **The burn:** three charges, pips under the crosshair. Spent by the thrust and the slide's boost; refilled by impact (his reactor drinks the shock, as an F1 car's KERS does a braking): a kick 0.5, a ram or a slide hit 0.35 each, a parry 0.5, a kill within 6 m 1, a finisher 1.5; and one every 3.2 s on its own, so he's never stranded.
- **His parry and his Counters:** as built (the one parry on his forearm; the Spree, the Dome, the Sun Gun).

**Bodies that sell every hit** (CS-224, the first part; his kit uses it, Vee's moves are untouched until chosen): a hit with force **throws** the body off its feet, tumbling and limp; it lands, **skids and lies** a beat (downed: finishable) and **gets up**. Thrown into a wall above 6 m/s it **splats** (pinned flat while the wall cracks, damage by speed, then slides down); over 15 m/s it breaks the wall where it gives and goes through. A thrown body is a **projectile**: whoever it meets goes down too, sharing the speed. A fall of more than 7 m kills (off a roof is off a roof; a thrown body isn't kept to its room). Killed by force, the whole body flies and stays (the blade's kills still come apart). Brutes are heavier; bosses don't fly.

**Played (the user, 2026-10-07):** "Oh my god, I love the enemies tumbling SO much! ... ENEMIES SHOULD HAVE BEEN THIS REACTIVE TO EVERYTHING"; "I ADDORE that the shotgun at point blank sends enemies flying"; "I love that they stick to the wall too"; but "Clyde still feels about as fun as he was 24hrs ago" and "Clyde's kit as a whole is still nowhere near fun"; the shotgun "the most fun weapon he has. I don't know what that means". **Read (the reply):** the shotgun is his one tool where a click makes the biggest thing happen (a body thrown into the others or onto a wall), at point blank in the thick of it, forgiving to aim: the fists' "shotgun fire on contact" without the fists. The thrust, the boot, the finisher and the props fed nothing, and he starts on the pistol, ten parries from the shotgun. **Proposed:** the reactions as a whole system first (CS-224: every hit, both heroes, a true ragdoll), then Clyde round the shotgun: he starts with it, the ladder grows it (slugs, explosive shells, the Sun Gun at the top), the thrust gets him to point blank, blasts keep bodies in the air; the rest cut.

**The direction (the user, 2026-10-07):** "screw the weapon ladder, its a shotgun ladder. Make him all shotgun focused, the original idea I had, he boosts himself with shotgun, he jumps high by shooting underneath himself. Heck we can even give him the Doom eternal meat cleaver hook"; the Sun Gun out of the ladder ("I have a really cool idea to use it as one of the bigger counters, remember we still need to make all his counters"). The knot of round 1 (gun-powered movement against changing guns) undone: every rung is a shotgun.

**The shotgun, as built (the same day; Try options → Clyde → Kit → the shotgun (new), the heavy's row).** It replaces the first playable's burn, thrusters and gun ladder; melee, the finisher, the props, the slide and the bodies stay as above. The numbers are a first pass, to tune by feel.
- **The ladder, all shotguns,** on his gun's rungs: **the pump** from the start (8 shells, 9 pellets); **the double barrel** from 10 parries (both barrels in one blast, two shells: the point-blank throw at its biggest); **the drum** from 30 (24 shells; held, 6-pellet blasts 6 to 10 a second); **the howitzer** from 50 (6 shells, a tight 5-pellet slug that bursts 3.6 m round where it lands, throwing everyone in it). The gold reload and its breaker round as ever.
- **The blasts** ("he boosts himself with shotgun, he jumps high by shooting underneath himself"), a shell from the magazine each (the user's pick: "Spend shells from the magzine": moving costs shots, so the gold reload is the rhythm; the last shell starts the reload). **Shift**, moving, fires one behind him and the kick throws him forward (27 m/s for 0.2 s, on the ground or in the air); whoever's behind takes the blast, whoever's ahead his shoulder (momentum is damage). **A jump in the air** fires one under him: up at 13.5 m/s, never cut short by letting go (before the double jump while he has a shell; stepping off an enemy still comes first). **Shift in a slide** fires one behind and the slide takes off (+9 m/s, up to 24; a jump out of it over 13 m/s launches him). With no shell: the plain dash and the double jump; standing, Shift is the backstep, the dodge, as ever.
- **The meathook** (Doom Eternal's, on the Super Shotgun): the grapple (X) at an enemy bites and reels him to them at 34 m/s, firing as he goes, stopping at point blank (a jump hops off); at anything else, the approved grapple.
- **The Sun Gun** leaves the ladder for his Counters: the biggest, on Bahamut Arisen's exit, the Gigaflare (the user: "A while back I showed you Bahamut Arisen from FF7 Rebirth's exit animation, that."; RESEARCH "Gigaflare, and guns that are arms": the charge, the beams raking the floor, the white-out, the gold wave). With his Counters, next; the gun's three stand in until then.
- **Not in it yet:** his own Counters and animations; a touch layout (no melee button).

**Played (the user, 2026-10-07):** "This is incredible, so much fun, especially him having seemingly infinite jumps, dashes and slide boosts thanks to his shotgun back shots (need to do a better job eventually animating it to convey what the idea is though, cuz now it just looks like he's farting), BUT THIS IS GREAT!" (approved). **Asked:** "let's replace his grapple hook for a shotgun meat cleaver just like Doom eternal"; "take away his other movement options, no double jump, no dashes for him, all movement is shotgun based". **Proposed (the reply; RESEARCH "Clyde, all shotgun"):**
- **The meathook, Doom Eternal's:** fired from under the shotgun's barrel on a chain (today's flew from his hand on the grapple's line, so it read as the grapple), at enemies only, and the partner (co-op); he flies to them; the small ones held, the big ones free to hit him on the way; a jump lets go with the speed (Doom's swing past); a short recharge in place of the grapple's two charges; no shell; with nothing in reach, a dry click. The grapple gone for him; Vee's untouched.
- **Every move a blast** (Shotgun Cop Man: "you use your pistol and shotgun instead of jumping or dashing"): his legs stay (the run, the ground jump, the slide, the wall run, the climb, the vault); what leaves the ground or the line goes through the gun: the double jump and the plain dash out; the backstep becomes a blast into whoever's in front, the kick throwing him back (the dodge's window kept); the jump off an enemy, a blast down into them; the wall kick, a blast into the wall.
- **The empty gun, the hidden cost:** "seemingly infinite" leans on a fallback today (empty or reloading, Shift and jump become the plain dash and double jump); without it an empty magazine grounds him (8 shells on the pump, fewer when he shoots, then the reload; in the air, a fall). **Recommended:** a kill puts a shell back in the magazine, a finisher fills it (Shotgun Cop Man: three shells, a kill reloads one, landing the rest; Doom: ammo from the chainsaw); the gold reload stays the beat between kills. Asked.
- **The read** ("it just looks like he's farting"): the gun swung to where each blast goes, the flash from its muzzle (now: behind his hips at hand height, the gun never pointed); the animation proper in CS-207.

**Answered and built (the user, the same day):** "Killing an enemy puts one shell back is great"; "one shell on basic enemy and maybe two shells on bigger, three on bigger etc, that's a good flow, shells should also overflow"; "holding primary fire should let you load in multiple shells, and if shells run out, use weight/parries to further charge, same for jump, same for slide, same for dash. Except it costs lets say 4 or 5 weight per shell"; "standing shift should be a blast point blank forward too, and unlike Vee, no dodge there, and hence also spammable"; "Make the reload a punishment, all spam will be punished by painfully long reload"; "our finishers never look great, I don't think we should bother with finishers". As built (`js/heavy.js`):
- **Every move a blast:** no double jump, no dash, no air dash. Shift, moving or in the air: a blast behind him (as before). Shift standing: point blank in front, and the kick throws him back 2.3 m (no dodge window, no cooldown). A jump in the air: under him; beside an enemy, down into them (the step off an enemy, his way); on a wall, into it and off. Jump held on the ground: the launch. His legs stay: the run, the jump off the ground, the slide, the wall-run, the climb, the vault.
- **The loader:** attack, jump and Shift: a tap fires one shell; held past 0.16 s, another every 0.14 s; let go, one blast of all of them. Each shell adds the same push, so speed goes as the root of the shells (4 shells: twice the speed, 4× the height, 3 m a shell); a shot of 3 or more goes through a guard. The drum's hold stays its full-auto.
- **The economy:** the magazine first; past it, a held blast buys shells with Weight (4 each, Tune: Weight per shell); a tap on an empty gun is a dry click (Weight is never spent by accident). A kill puts shells back: 1, an elite one more, a brute 2, the duelist 4, the One Cut 6, past the magazine's size (in co-op, a kill he had a hand in within 2.5 s). The reload only when empty, by itself, 3.6 s for the pump (×1.1 to 1.3 the others; Tune: Shotgun reload); R reloads whenever he's short of a full magazine (never with the overflow; the user: "if I have even one less shell than base capacity, let me reload"); the gold still finishes it; a kill's shells can be fired during it. (Spending Weight doesn't move his ladder: the ladder follows the streak.)
- **The meathook:** X fires a chain from under the barrel at whoever's nearest the crosshair within 32 m and in sight (an enemy, or the partner; gold brackets mark it): he's reeled in at 34 m/s to point blank; the small ones held on it, a brute or a boss free to swing at him; a jump lets go with the speed, Shift blasts out of it; a 2 s recharge, no shell; nothing in reach, a rattle. No grapple for him (the phone's Hook button too).
- **No finisher** (BOARD §6): Z is the boot, and on one lying down it punts them; props as before.
- **Open:** Vee's own kills (the mercy and the brutal kill) untouched: asked. The numbers by feel (the tuning panel). *(Answered: Vee's brutal kills stay, "fun".)*

**Played, then built (2026-10-07):** "I LOVE THE DRUM SO MUCH" (approved); "Why are my gun upgrades not reflected into my movement?"; "Shotguns don't feel unique enough"; the meathook "nothing special about it"; "a special dive for him"; death FX "as a reward for cool points ... like an ending to a sick combo". As built:
- **The rungs move him:** the pump as above; the double barrel, both barrels in every blast (two shells, one huge kick, √2 the speed); the drum held keeps blasting, 8 a second, a jetpack (24 shells, about 3 s; capped at 42 m/s); the howitzer, every blast an explosion where it leaves the gun (whoever's near thrown, 1.35× the push: a rocket jump). Its shots apart too: the double a wide cone that throws hardest, the drum the hose, the howitzer bursting 4.4 m.
- **The meathook's pay:** the bite puts a shell in the gun; a shot within 0.3 s of arriving is point blank (twice the damage, through a guard, the throw 1.6×).
- **The meteor** (C held in the air; "make him shoot above himself, to further increase his speed, and crater the ground he drops on"): the gun straight up, a blast over him drives him down at 26 m/s; held, another every 0.15 s adds 10; the landing a crater, 2.4 m plus his speed / 12 (up to 9 m), damage by speed, everyone thrown out and up, the clutter and the walls broken.
- **The run and its finale:** each kill within 3.5 s of the last adds points: 1, +1 in the air, +1 for a different move than the last kill's, +1 for the meteor, the hook's point blank, the stomp or a blast of 3 shells, +1 for an overkill (past half its health again). The kill that brings the run to 8 is its finale: the duelist's death on that body (the freeze, the blackout, the red and the white frames, the world split), the magazine filled, and the run over. The HUD shows RUN n / 8 and its time. Settings → Finale kills (off: only its word).

**Left out of this proposal:** his slam (the dive, his way); the Sun Gun crazier; the forearm rig (a look, so options first); his own animations (the user's order: the mechanics, then the animation); co-op beyond not breaking; the phone's buttons; Vee's side of CS-224.

### 3.8 Damage numbers · SETTLED
On by default, optional off. Numbers scale without limit. Big Counters produce absurd numbers on purpose.
- **As built** (2026-09-26):
  - Quick hits on one enemy add up into one number.
  - Numbers run plain to 99,999, then K, M, B, T, then scientific.
  - Counters are gold and larger, returns cyan, hazards amber.
- **Numbers as data** (2026-09-29, the default: "more codey or cyberpunky, blade runner, cyberpunk2077"): a monospaced readout that decodes in left to right, splits red and cyan for a beat, rises straight and flickers out, with a small code (CTR, RET, ABL, FIN, ENV, ×2). (The old style and its setting are gone.)

### 3.9 Friendly fire · SETTLED
In co-op, **basic attacks only** can hit your partner.

---

## 4. Defence

### 4.1 The parry · SETTLED (built)
- 150 ms window plus 70 ms grace.
- A miss rusts the guard; a catch gives it back immediately.
- Works in any direction.
- One parry, pressed or carried.
- The chain (0.3 s) and the Wall.
- Lights out with welding sparks.
- **You can always parry.** Only your own miss locks it, for the rust's 380 ms (see the table above).

### 4.2 Telegraph markers · SUPERSEDED (the glints stay, QUESTIONS 36)
Originally: the glints are removed. You read the enemy's body and its sounds, and the player learns the hard way. Consequences:
- Animation quality and readable wind-ups become the whole telegraph.
- Audio tells matter more.
- Unblockable blows get a very subtle sound cue, and an animation that implies more power than usual. SETTLED

### 4.3 Guard · SETTLED
Hold parry to guard. It covers the front, takes chip damage, and heavy blows break it.

### 4.4 Parry-only blows · SETTLED
Some blows can be parried but never blocked. You learn them from a very subtle sound cue and an animation that implies more power than usual.
- **As built** (2026-09-26):
  - How often a single blow is parry-only: 14% of swordsmen's, 30% of brutes' and the duelist's, plus 12% for elites.
  - The cue is a quiet low breath as the wind-up starts, and a wind-up that sinks and coils further.
  - Guarding one is GUARD PIERCED, and the full blow lands.
- **Its tell on screen (2026-11-05, FB-1229):** a magenta diamond at full size, by default (it was a small crimson slit, a third of the
  light's star and the same red bloom as a light blow in a parry's dark). The genre's grammar (Sekiro's 危, Ghost of Tsushima's glints)
  makes the blow you must parry the loudest tell, so "very subtle" now holds for the sound and the body only. Magenta is the one hue the
  game doesn't use (blue is the taken's eyes, cyan Clyde's). The light blow is a white star, the heavy a gold one (its ring only under
  Clearer tells). Settings → Comfort → Clearer tells brings the old glints back.

### 4.5 Projectiles · SETTLED
Parried projectiles fly back at whoever shot them.

### 4.6 Parried environment · SETTLED
Parrying a hazard counts toward your streak. If you're locked on, the parried thing is **sent at your target**: a parried lightning strike shoots at the enemy.

### 4.7 The perfect dodge · SETTLED
- Keep it.
- **In solo:** slow motion plus a teleport-style effect, then a counterattack window.
- **In co-op:** the same system in real time.

### 4.8 Getting hit · SETTLED
- **Solo:** the time effects stay (a freeze plus slow motion).
- **Co-op:** replaced by the best non-time alternative, which is a *local* hit-stop and heavy feedback. Research notes in RESEARCH.md; what's built is in 14.

---

## 5. Health, death and retry

- **Health:** no healing items and no automatic healing. The healing **ability** spends Weight on yourself (or anyone). As built: a parry mends 2 health once your streak is going (the streak's second wind, 6.1; js/combat.js), and a cleared Arcade wave heals (QUESTIONS 69 closed 2026-10-13 with the code standing).
- **Death costs nothing** beyond the retry. There's no aging and no penalty.
- **Retry at the start of the room** you died in. SETTLED
- **Falling off the level** costs health and returns you to the last firm ground.
- **One-hit death:** an optional setting.

---

## 6. The Counter and abilities

### 6.1 The shared resource · SETTLED in principle, LORE for the names
Parries are the currency. The prototype's words "debt" and "answer" will be replaced once the lore is settled.
- **Kept until spent, no ceilings (SETTLED 2026-10-05).** The user: "Parries will no longer be lost on hit. And we are removing charge caps on things like sprint and jump. Parries stack infinitely until spent. On hit you take damage, that's it." And: "lets say u begin charging star, and you spend 50 out of your 70 parries, and get interrupted, you loose 50 parries, not 70 ... You could have invested 500 parries into worlds highest jump, that's okay, but if you get interrupted before launch, all 500 gone."
  - A hit (or a fall off the city) costs health and ends the streak; the Weight stays.
  - **What you put into a charge is gone if it's interrupted; the rest stays.** Each charge pays as it climbs: the jump (3 a tier), the sprint (1 a burn), the wheel (5 a level past the first), the dive wave (10 to start, 5 a level). A **Counter costs its price, no more** (6 / 12 / 16 / 22 for Release / Flame Dance / Thunderclap / Star; the user: "counter doesnt spend all parries, only however many it costs. Counter charging further doesnt cost parries, that's just you taking the risk to get hit traded in for more damage/impact/range"): your Weight picks the form, the price is taken at release, the charge's length makes it bigger (damage, reach; the Thunderclap's extra bolts now come from the charge, not from spare Weight); interrupted, the price is gone and the rest stays.
  - **The streak rewards you, and a hit ends it** (the user: "Streaks should defietely reward you"; "be creative man, add more shit, that the player might enjoy and wanna hound after"; "streaks ending is the whole point, you dont loose the weight you have built up, but you still have a streak to defend!"). Every tier: +10% Weight per parry, +5% damage (Counters +12%), no ceiling. And a perk per tier, kept while the streak lasts (`STREAK_PERKS`, combat.js): 1 EMBER **Second Wind** (a parry mends 2), 2 TIDE **Quickened** (the draw-cut, jump, sprint coil and Counter charge a quarter faster), 3 GALE **Fleet** (a second air dash, 10% faster on foot), 4 THUNDER **Static** (a cut arcs to the nearest other enemy, 4 + 2 a tier), 5 ECLIPSE **Generous** (two more free marks, Counters a quarter cheaper), 6 HEAVEN **Halo** (one hit forgiven, earned again each tier from 6), 7 VOID **Void** (a parry staggers everyone within 4.5 m: posture, never health), 8 on **Beyond** (Counters start a level charged per tier past 7). The HUD shows what you have and what the next tier gives.
  - **No ceilings** on the jump's tiers, the sprint's burns, the wheel's levels (past level 4, one every 0.35 s) or the dive wave's (past 6, one a second). Height, speed, hits and damage grow without limit; reach, camera and particles grow ever slower past the old caps (`softLv`); the sounds stop rising in pitch at the old ceilings and a **strain** grows instead (the user: "more bassy, hefty gnarly sounds, like the body struggling to keep up"; then "as full as" the dive; "Sprint charge should sound different than jump charge"): `Sound.strainHold`, a held bed built like the dive's drone, from two levels under the ceiling out of silence, its own body per move (the jump: ground and knees; the sprint: an engine-like chug, gas, metal; the wheel: a whirring vortex; the wave: deeper stone), and `Sound.strain` on each level, picked at random from that move's own set. Seen too (`strainFX`, Settings → Strain effects): the jump in flame (embers, white-hot pops, red cracks down the legs, heat), the sprint's rig arcing in blue with steam, the wheel throwing white streaks, the wave lifting dust and embers.
  - Measured: 300 Weight in a jump, tier 97, 1.2 km up, down at 303 m/s, landed.
- **Weight is the force you convert (SETTLED 2026-09-28).** The user: "I just parried a beam and got like 20 parries... but then I parry this big fat hits and still get one... whereas the whole logic is converting incoming force into weapon."
  - A parried blow is worth `(damage / 12) ^ 1.25` Weight (`weightOf`, combat.js). One-Cut blows (999) count as 48 damage. Fractions carry over to the next parry.
  - What each blow is worth:

    | Blow | Damage | Weight |
    |---|---|---|
    | A beam tick | 4 | 0.25 |
    | A dancer's flurry hit | 5 | 0.33 |
    | A light slash | 10 | 0.8 |
    | A swordsman | 14 | 1.2 |
    | A brute's sweep | 18 | 1.7 |
    | A heavy | 22 | 2.1 |
    | A sky bolt | 24 | 2.4 |
    | A brute's slam | 26 | 2.6 |
    | One Cut | 999, counted as 48 | 5.7 |

  - The streak still counts parried blows, except a held beam, which counts by its force too (20 ticks: 5, not 20).
  - Surge doubles the Weight. A partner's blade still pays nothing.
  - *History:* every parry paid 1 Weight, heavy blows 2.
- **How to show a count that feels infinite** (PROPOSED, see 20.1). It has to be clear how many you have, and also clear that there's no maximum.

### 6.1b The deflect: one parry, answered in the right hand · BUILT (2026-09-25)
Pressed or carried, a parry is still one parry (one resolution, pressed identical to carried). What it *looks and sounds like* depends on what was parried (`js/deflect.js`). The rules come from the studies:
- the defender barely moves and the attacker pays;
- every layer (camera, sparks, dust) agrees on the blow's direction;
- heavy things get silence before the clang and a colour impact frame.

| Class | Pose | Effects | Sound |
|---|---|---|---|
| **Light** (sword) | Flicks by height: forehand and backhand, high and low, a rising flick, a backhand cross, a calm tip-down guard. Chains alternate through them | Lights-out, welding sparks | The steel ring |
| **Medium** | A two-handed bind that knocks the other blade aside, or a low cut-off. A small slide back | Scorch lines under the feet, impact lines | Ring, thud, a short drop |
| **Heavy** | Braced and driven back; a roof that lets it slide off overhead; or guiding it into the ground beside you (picked by height) | A **red colour impact frame**, ground cracks, a dust crescent, zoom blur | A silence cut, then the clang, a low bell, a slam |
| **Bullet** | Only the wrist flicks | A tangent spark fan, a tracer, the lights only blink | A ricochet ping and a zing away |
| **Fireball or shell** | One cut through it | A cut line, fire | A shing, then it bursts behind you |
| **Beam** | Braced, blade upright, pushed back through it | The beam **splits in two around the blade**, sparks spray, it stays dark while held; a flick when it ends | A grinding flanged roar |
| **Lightning** | Blade raised to take it | A **pale-blue colour frame**; the bolt crawls down the blade and body (the Fate veins), grounds out in cracks; veins keep crawling for a second | Thunder and buzz |
| **Ground wave** | Driven down into the ground | Cracks and shards | A drop and a crack |

- **A parry never costs the attacker health** (the user, 2026-09-25: "why are enemies taking damage while I'm auto parrying them?"). It costs them posture (staggers, posture breaks) and gives you Weight. Damage comes from attacks, Counters and returned projectiles. Removed, all prototype carry-overs that were never designed: the recoil chip (`3 + 3×tier` per parry), the beam owner's chip, and the streak "perks" (from tier 3 every parry burst outward for `8 + 3×tier` damage; from tier 5 it also threw a crescent at the attacker). The burst's ring stays as a flourish. Knocked-back bullets and fireballs still hit whoever they reach, by the user's call (below).

### 6.2 The Counter · SETTLED
- Its own button. Hold to charge, **with no limit on how long**.
- **Minimum 6** stored parries to use it. Every Counter's cost (6, 12, 16, 22) is now a slider in the Playground's **Tuning** panel (2026-09-29, `Tune`, input.js), along with Weight rates, enemy health, damage and aggression.
- **The charge wears the Counter's colours** (2026-09-29: "flame dragon is red yet the charge remains golden"): red for the Flame Dance, pale blue with bolts for the Thunderclap, gold for Release and the Star.
- **Tiers:** the tier sets what the Counter *is*. A tier-1 Counter hits only the enemy in front of you; the prototype's Release is roughly tier 5–9. The user has many animation ideas for the forms.
- **Tier names and the ladder:** LORE.
- **A hit while charging:** you lose what went into the charge and your streak; the rest of your Weight stays (the 2026-10-05 rule above).
- **Once released,** the Counter can take damage but can't be interrupted.
- **Co-op:** Counters merge. There are also co-op-only tiers that can only be reached together.
  - **As built** (2026-09-26): let Counters go within 1.5 s of each other and both hit ×1.5 (TOGETHER). The co-op-only tiers are still to design.
- **There will be several Counters, and every one can be charged.** SETTLED. How they relate to the tiers and stored parries is detailed when we design the Counter list.
- **The ladder, as built** (2026-09-25, `js/counters.js`; the names are working titles for LORE). **The Weight you hold picks the form, and how long you gather makes it bigger.** This is the user's design; the first build wrongly tied the form to gather time. The form's name shows the moment you start gathering.

  | Counter | Weight | What charging does | What the gather shows |
  |---|---|---|---|
  | **Release** | 6+ | Reach from about 14 m to about 20 m and more; damage grows | Zenitsu's crouch (the user's pick): folded low over the front knee, the hand on the hilt at the left hip, a breath of steam. A dome of gold rings at the exact reach; the blade brighter with every level |
  | **Flame Dance** (the Hinokami approach) | 12+ | Cuts `4 + 2×level` and targets `2 + level`, nearest first **at any distance** (6 cuts on 3 targets at level 1, 12 on 5 at level 4) | A pulsing crimson ring under every enemy it will hit; the blade on fire |
  | **Thunderclap and Flash** (Zenitsu; added 2026-09-25) | 16+ | One strike, **plus one per spare Weight** (16 → 1, 21 → six-fold; 22 is the Star). Damage grows with the charge. **Charge to level 10: the god-like variant** (everyone, then into the sky and down with the lightning) | The same crouch, lower still, the guard glinting a hair out; lightning answering out of the ground around the hero, more with every level; the path ahead drawn on the ground with a star at every corner and "×n" (or GOD). It runs the map (below) |
  | **The Star** (Saber's Excalibur, played) | 22+ | The blade of light grows for as long as you hold: out of the steel to 12 m in a quarter second, then `12 + 24u + 5u²` m (u = seconds after that), up to 260 m; width 1.2 → 7 m; louder | The hero raises the blade overhead and it *is* the indicator: it grows in front of you. Its reach lies on the ground ahead, with a marker where the tip will land |

  - **Flame Dance, played: you make every cut** (rebuilt 2026-09-25; the user chose this over an automatic dance):
    - Let go of E: a sun flash, and the world holds still in the dark with the blade burning.
    - **Every attack press is one cut.** The hero visibly dashes to the next marked enemy and through it, 0.07–0.2 s by distance, with afterimages and the blade drawing a ribbon of fire that hangs in the air. The stick picks which enemy; with no stick, it's the least-cut nearest. The hit is real and lands now: 30% of the Counter's damage (one cut fells a ronin, a brute takes two), a hit-stop (0.055 s, 0.1 s on a kill), a spray of fire, an arc of fire through them, and a cut count. A red colour frame on the first cut and on every kill only.
    - **It ends when** the cuts run out, everyone marked is down, or you stop pressing (0.9 s; 2.5 s before the first cut).
    - **The dragon:** the ribbon catches from tail to head in a 0.2 s breath of silence (the glow crossing it is what to watch). Then a living dragon (a head with jaws and horns, and a body that tapers into a whip) flies the path you danced, burning everything within 2.6 m of its head for the full Counter damage. It leaves the path on fire, then rears up and bursts. The camera glides out to the side of the whole path for it (no cuts) and glides home after.
- **Thunderclap's body, one height** (CS-158, 2026-10-01; FB-004: "randomly up and then back down again without a clear transition or intent"): the crouch, the deep crouch and the drawn cut (fore- and backhand) are matched to the user's clip (28.5 s, 60.5 s; RESEARCH "Zenitsu's crouch, re-measured") and are **one low family**: the crouch near flat (74-78°), head lowest, hips above it, a long stance; the drawn cut still folded (56-58°, was 34-38°), so a flash no longer stands him up 40 cm and drops him again. All four reach (the lint: 0 cm). Unchanged: the map, the flashes and their timing, the sheath's shake.
- **Thunderclap and Flash, the map** (2026-09-28, the user's design; it replaces the "goes where you look" path below):
  - Let the charge go and the camera rises to a near-isometric map.
  - Put down points: one per level, up to 9, and 10 at level 10. Each leg is at most 18 m.
  - The hero flashes through them, and everything within 2.4 m of a leg is cut.
  - **Level 10:** skips the map and runs the flurry below (as built, js/counters.js `r.god`).
- **Thunderclap and Flash, as played** (reworked 2026-09-25). The user: the Zenitsu clips are "a point of reference", not a script (the moon shot went). "Too fast to tell what just happened": the action must stay clear while the speed is *perceived*. And level 10 must be player-driven, like the Star.
  - Let go: a 0.17 s near-silence while a glint grows where the blade leaves the scabbard, then a short white beat.
  - **Speed you can read:**
    - Every flash is instant: one frame, an afterimage left where the hero was, the dust erupting a beat after.
    - The hero then **holds 0.14–0.2 s at the corner** in the drawn cut (alternating fore- and backhand), the enemy just struck flashing.
    - A side shot glides out to keep the whole path in frame.
    - The lines of light (a star at each corner) and the lightning on the floor stay.
  - A 0.3 s lull where they haven't noticed; the cuts land 0.05 s apart with a roar; the blade goes home with a click and a gold star. About 2 s for three strikes.
  - **Level 10, the flurry** (the user, 2026-09-25: the click-per-flash version "feels like dragon dance again"):
    - Reaching level 10 while gathering flashes **RAPID CLICK**.
    - Let go and **every enemy is struck ten times**, driven by your clicks: each click fires two flashes, 0.035 s apart. They criss-cross through whoever still owes strikes and pile up into a web of light, with a count on each.
    - A ring on the ground closes in (red when close) as the gap since your last click grows. **Over 0.34 s between clicks** (1.2 s before the first) **and it breaks**: BROKEN, a stumble, and only what you landed counts.
    - The flashes' damage (14% of the Counter's each) is held until the end, when it lands all at once: they haven't noticed yet.
    - Finish them all and you rise 24 m, steer a 9 m ring on the ground with the stick, and click to bring the sky down there (bolts on everyone inside, the held damage, the landing). It never waits more than 3 s.
    - Measured: 5 enemies, a click every 0.14 s: 50 flashes, 25 clicks, 5.4 s in all.
- **The scabbard:** the katana has a saya (dark lacquer, a gold end cap), shown while sheathed: the iai stances, and after the sheath click.
- **Every Counter gathers in its own stance** (the user: "I don't know why we are reusing the same one"; first pass "still need work"):
  - **Release:** Zenitsu's lunge, torso level over a bent front knee, rear leg long and straight, both hands at the hilt at the left hip, the scabbard angled up behind.
  - **Thunderclap:** the same, deeper.
  - **Flame Dance:** coiled low and turned away, the burning blade held low behind with its tip back, one big sweep loaded.
  - **The Star:** Saber's raise.
- **The Flame Dance's ending** (the user: the dragon "isn't a very satisfying conclusion considering how satisfying the clicks before that are ... tier one and Star have such a satisfying ending"):
  - After flying your path, the dragon rears up over the enemies and hangs a breath: silence, the head blazing.
  - Then it dives and crashes into the middle of them (the living ones within 10 m of where you ended up, else on you: CS-169, 2026-10-02; it used to fall back to the Counter's starting point when your cuts had already killed everyone): a pillar of fire, a red colour frame, shock rings, cracks, smoke and embers, and a drop-boom with a held sub (`dragonCrash`). Everyone within `7 + 0.25×Weight` m takes the full Counter damage and is launched.
  - Then the sheath click.
- **The Flame Dance after the second look · SETTLED, approved 2026-09-28** ("10/10 the new dragon is FANTASTIC").
  - Why: measured against the Kagura clip (RESEARCH.md, "A second look"). The user agreed with the complaints ("I also have the exact same complaints"), then: "the flame dance rework sounds the most interesting for now".
  - The ribbon is the only dragon (the older creature dragon went 2026-10-03).
  - **The dragon is a ribbon of flat fire led by a golden head** (`FX.flameRibbon`): a dark body (the smoke inside), a crimson band at each edge, a white-pink core in segments, ragged tongues off the edges. No legs, jaws, teeth, horns, whiskers or scales.
  - **Wound marks:** every cut leaves a glowing red mark on the enemy, pulsing, until the dragon burns through it (a flare, 0.18 s). The fallen keep theirs for 0.9 s.
  - **The black beat:** as the dragon dives, one black frame (50 ms, 3 frames at 60 fps) with a red line across it.
    - It only happens in a world that's already dark (the hang's lights-out), and with Flashes at 50% or more.
    - It never counts as a flash of its own: the colour-frame cap is unchanged (QUESTIONS 74).
  - **The line of light across the whole screen**, through the crash point:
    - red on the black beat, then white-gold, 0.95 s in all, fading over its last 40%;
    - it follows its point as the camera moves;
    - it's scaled by Flashes (never below 40%);
    - screen-only: a co-op partner doesn't get it, like the other flashes.
  - **The coil that stays** (the clip's last shot):
    - after the crash, the dragon wraps round the ones it hit: its tail a ring on the ground through them (the farthest target +1.2 m, kept to 2.5-6.5 m), the body climbing 1.6 turns, the head rearing 3.2-4 m over the crash and looking down. The head leads the climb. (Was: three loops facing the camera over the fight, which the user called "a big little spiraling red scarf on top of the quick kills".)
    - it hangs in the world for 0.8 s, then burns out over 0.5 s (1.6 s in all, with the rise; it was 4.35 s until the user: "the dragon lingers a bit too long");
    - the Counter still ends 0.95 s after the crash, so you play on under it;
    - it deals no damage.
  - **Its sound, `dragonCoil` (new):** built on the second look's sound notes. A pitched fire drone on D that sinks, its highs dying first, with overtones a phone can play, a gliding whine and thinning crackle.
  - **New sounds for the new version** (the user, 2026-09-28: "Yeah sure add the new sound and let me try both versions side by side"). The original version keeps every original sound. The new one uses:
    - `kaguraSun2`: falling pitched sweeps, the ring, a rising whine;
    - `flameBed`: a low fire on D under the whole Counter;
    - `dip` instead of `hush`: the breaths drop the mix about 25 dB instead of cutting it, and only the last 0.1 s before the dive is truly silent;
    - `dragon2`: a roar and whine that climb as it flies;
    - `dragonCrash2`: a falling "J" with overtones, then a 60-300 Hz boom that sinks and darkens for 5 s.
  - (History: look and sound were separate settings, QUESTIONS 77; both settings are gone, the ribbon and the new sound are the Flame Dance.)
  - (History) **The A/B in the Playground** (gone: N is now Clyde's +10 parries):
    - N switches between the original (the creature dragon and its sounds) and the new version (ribbon, new sounds);
    - B sets 14 Weight and brings three swordsmen;
    - both are buttons in the Playground menu too (Tab);
    - a note at the Counter's start says which version is playing.
  - **Co-op:** the ribbon and coil travel as one small call a frame (a handful of points); the partner draws them locally. NET_PROTO 4.
  - *History:* the creature dragon (clawed legs, jaws, horns, whiskers, mane; redrawn 2026-09-25) was removed 2026-10-03.
- **Returned shots do damage; blades don't** (the user, 2026-09-25). Bullets and fireballs knocked back by a parry are the enemy's own attack coming back, and they hurt whoever they reach. A parried blade never costs the attacker health.
  - **The Star, played, not watched** (rebuilt 2026-09-25 after the user's test: "all actions are player driven"):
    - **Hold:** a red command frame, the hero faces where the camera looks and raises the blade overhead in both hands, feet planted wide (Saber's stance). At 0.35 s the light catches and shoots out of the steel; from then on it grows, widens and brightens for as long as you hold. Motes rise off the ground and stream into it, light races up it, every level cracks the ground under the hero. **You steer it while it charges:** the mouse turns the aim (the side shot swings round with it) and so do A/D, at about 100° a second. The camera comes home behind wherever you aimed.
    - **Camera:** one slow glide out to the side (no cuts), pulling back as the blade grows, so the tower of light and the field it will land on are both in frame.
    - **Let go:** it fires at once. One breath at the top (0.14 s: the sound drops out while the blade blazes and the world goes black: a silence paired with something to look at), then the swing (0.16 s, an arc that hangs), and the blade of light lands along the whole field ahead. The ground erupts down its length as a travelling front (pillars, spray, dust thrown sideways, cracks), enemies are hit as the front reaches them, a strobe, and **a nuke goes up where the tip came down**. It's sized by its distance from the camera, so a 200 m Star still reads, and it rises high enough to clear the walls and roofs in between: a climbing fireball, a four-pointed star, shock rings in the sky and on the ground, a column, and debris and smoke. Its boom arrives late, the way distance does. The shot drifts down the line to take it in. The line keeps burning after you have control back (about a second, start to finish). The camera glides home.
    - **Numbers:** a tap (0.5 s) is 11 m; 2.5 s is 75 m by 3.4 m; 5 s is 213 m. Hit width is `0.7 × width + 1.5` m either side of the line.
- **Enemies sense a charge:** two extra attackers get a token while you gather, so a long gather for the Star is a real risk.
- **The top tier** (formerly "God Slayer"; name open, LORE.md): its look and sound reference is the user's Excalibur clip (RESEARCH.md). The shape is:
  1. a command;
  2. ignition;
  3. a pillar of light;
  4. a slow *gathering* (motes rising to the blade, a singing chord, the vacuum first);
  5. the name;
  6. a whiteout and inverted-colour beam with a flanged roar and a strobe;
  7. **an extreme wide shot of a four-pointed star cross with expanding rings on the horizon**;
  8. silence.

  The power comes from duration and scale, not one peak.
- **Approved, 2026-09-28:** "There's something about the star's giant beam, lighting and chargeup that I love so much." Any rework keeps all three as they are.
- **The second look at the Excalibur clip (2026-09-28) · PROPOSED.**
  - The longest, calmest shot is the aftermath: the star on the horizon for about 5.5 s, its flare a line across the whole frame, turning into gun-sight rings.
  - The release runs through colour inversions (pink-magenta, then a deep blue night with red spirals), not white alone.
  - The clip's sound fades over 3 s rather than cutting to silence.
  - The Star as built ends about 1 s after the release. Options: QUESTIONS 73 (f, g).

### 6.3 Abilities · SETTLED in shape, list OPEN
- **As built** (2026-09-26, `js/abilities.js`):
  - **Pass 2** (2026-09-26, the user: "not very intuitive ... holding Q selects the ability and then pressing Q executes it"):
    - **Hold Q** (LB) past a tap (0.22 s) for a real-time radial: no slow motion, and you can still move and parry. The camera holds still.
    - **Point with the mouse:** a cursor in the wheel, about 50 px to the rim, picks the ability it points at (or use the d-pad up/down).
    - **Scroll** picks the target, one notch at a time (a trackpad's flood of tiny scrolls no longer races; d-pad left/right on a pad).
    - **Let go of Q:** that ability is READY. A chip in the bottom right shows it.
    - **Tap Q:** the ready ability, now, at its base cost, on the target you scrolled to (if still in reach) or the obvious one.
    - **F** uses it too, and **holding F pours in more Weight**, one every 0.15 s; the effect grows with no ceiling. In the open wheel a click works like F.
    - On a phone the Ability button opens the radial at once, as before.
  - Anyone in reach can be a target, including an enemy you heal by mistake.
  - A parry or a hit while pouring wastes it (pillar 1).
  - **Heal** (1+): 8 HP a Weight, from 25 m; past full it's gold overflow.
  - **Revive** (12): a downed partner, from 40 m.
  - **Shield** (3): a flash to your partner's side, between them and the nearest threat, able to cover them.
  - **Lance** (3+): a spear of light through a line, 25 + 18 a Weight.
  - **Launch** (2+): yourself (higher with more), an enemy (a juggle, with the follow open), or a flyer (knocked down).
  - **Surge** (10): 12 s of double Weight from parries.
  - Standing beside a downed partner still revives them. The old Q mend is gone; Heal replaces it.
- Abilities spend Weight (no separate gauge, as built). Abilities differ per hero.
- **Abilities scale with investment:** most let you put in as many parries as you like, and the effect grows with it.
- **Any ability can target anyone:** yourself, your partner, or an enemy. Players are allowed to make mistakes, like healing an enemy.
- **Known abilities so far:**
  - **Heal:** costs 1 parry minimum; more parries make a bigger heal. Targets anyone.
  - **Shield your partner:** an ultra-fast dash to your partner. You still have to press parry yourself, or you've just arrived to die with them.
  - **Ranged beam:** scales with parries invested.
  - **Launcher:** launches *you* upward, higher with more parries. It feeds the superhero landing.
  - **Utility supers:** for example, double parry value for a set time.
  - **Synergy abilities:** big moves with your partner, including joint Counters.
- **Investing:** the longer you hold an ability, the more parries go into it, shown by a charging-up animation. SETTLED
- **Revive:** the revive ability (12 Weight, from 40 m), or standing beside them, or they get up alone after 15 s, or a cleared Arcade wave (the ability-only rule was superseded in co-op pass 2, 14.0).
- The total number of abilities will emerge as we go.

---

## 7. Controls

- **Gamepad:** PROPOSED (the user trusts my mapping): A jump · X attack · Y Counter · B slide / dive (land) · RB parry and guard · RT dash and sprint · LB abilities (hold) · LT grapple (hold to aim) · R3 hard lock · light stick tilt walks. Fully remappable.
- **Keyboard and mouse** (SETTLED, the user's layout):

  | Key | Action |
  |---|---|
  | WASD | Move |
  | Space | Jump and double jump |
  | Shift | Tap: dash and latch the sprint. Sprinting: tap to dash, hold to charge. Standing: step back |
  | C | Slide; tap again to stand. In the air: tap to land sliding, hold to dive |
  | Space | Jump; on the ground it leaves on the release, and holding charges it (3 Weight a tier) |
  | X | Grapple (hold to aim, release to fire; R is reload) |
  | Middle mouse | Hard lock |
  | Left Alt | Toggle walk and jog |
  | Esc | Pause |
  | Left click | Attack |
  | Right click | Parry and guard |
  | E | Counter (hold to charge) |
  | Q | Abilities: hold to choose, tap to use |
  | Mouse scroll | Choose an ability, then choose a target |
  | F | Interact. In the menu: tap to use now, hold to charge |
  | Arrow keys | Turn the camera |
  | V | Solo with the partner: swap to the other hero (CS-033) |

  Every mouse input also gets a secondary keyboard binding.
  - **Choosing a target** is FF7 Remake's model: pick an ability, and you get a list of the targets it can currently reach (yourself, your partner, enemies). Scroll to choose. **Tap F** to use it at once, or **hold F** to charge it. While the menu is open, F never interacts with the world.
- **Controllers:** all (Xbox, PlayStation, Switch Pro, generic).
- **Touch, as built** (2026-09-26, `js/touch.js`; the user wants to test on a phone on the go):
  - A floating stick on the left, drag to look, and a thumb cluster for the actions.
  - Full screen on the first tap; on an iPhone, via Add to Home Screen (the PWA).
  - History (superseded 2026-10-13 by CS-119, FB-708: "Ditch both Classic and Modern. You are failing at both"): the assists, each switchable: parry timing (wider, or automatic), a camera that follows, lock on attack, auto-sprint, one-tap grapple, tap-to-use abilities. Now (Settings → Touch): the climb by walking into walls, switchable; the full-tilt sprint, with no switch.
  - The assists only apply to touch play.
  - **Pass 2, two schemes** (2026-09-26; after SF6's Modern and CoD Mobile's Simple, RESEARCH.md; superseded 2026-10-13 by CS-119, FB-708: ACTION (Genshin Impact) for Vee and SHOOTER (PUBG, Fortnite) for Clyde, see RESEARCH.md "Phone controls" and the header of js/touch.js):
    - **Modern** (superseded 2026-10-13, CS-119): seven buttons, an auto combo on held Attack that waits while they guard, a context button (revive, finish, dive, slide, hook), and a tap on Counter that gathers for you.
    - **Classic** (superseded 2026-10-13, CS-119): nine buttons and no help.
    - Both: tap an enemy to lock on, and a parry button that flashes when a blow is coming.
- **Hold or toggle** for sprint, guard, lock and aim: all configurable.

---

## 8. Enemies
- **Their bodies (2026-10-07, CS-191): "Enemies will be like our player characters"**: the cast as shadows in clothes on the heroes' build (16.1), their own gaits; told apart at a glance. Not built.
- **The guard, as built** (2026-09-26): ronin, dancers, the duelist and brutes guard their front (±75°) against basic cuts while they aren't busy (idle, on the ground).
  - A blocked cut sparks, ends your lunge, and wears their posture a little, but a guard alone never opens them.
  - **Three blocked in 1.3 s: DEFLECTED.** You're shoved back, and they counter at once with a fast cut. You can parry it: you're never locked out.
  - **Ways in:** parry them (a stagger lets a whole string land); hit from the side or behind (in co-op, whoever they aren't facing); cut them while they're attacking; or use a guard breaker: the charged launcher, the plummet from above, or the slide cut from below.

- **Keep** ronin, gunner, brute, dancer and caster, with tweaks to come.
- **New types, elites, and whether they're human or supernatural:** LORE / later.
- **Enemies per room:** found in testing.
- **No cap on how many attack at once.** Whatever is coming, parry it.
- **The guard** (SETTLED): enemies block basic attacks, and mashing gets you deflected and countered. Parries crack their posture. Opened enemies fall fast. A small posture bar is shown.


### 8.1 Bodies that sell every hit · APPROVED, always on (2026-10-07, CS-224)
- **Approved, 2026-10-07** (played with Clyde's heavy, GDD 3.7d): "I love the enemies tumbling SO much! Why did we not have this before! ENEMIES SHOULD HAVE BEEN THIS REACTIVE TO EVERYTHING"; the shotgun at point blank throwing them; "I love that they stick to the wall too". A hit's throw takes a body off its feet (flung, tumbling), it lands, skids, lies a beat (finishable) and gets up; into a wall over 6 m/s it's pinned (the splat), over 15 through where the wall gives; a thrown body knocks over whoever it meets; a fall over 7 m kills; killed by force, the whole body stays. `js/bodies.js`.
- **Reactive everything** (the user, the same day: "Ideally if possible for it to be procedural, idk if you did ragdolls ... we need enemies to be more reactive"; "Reactive enemies, reactive environment, EVERYWHERE!"), always on since it was picked 2026-10-07 (no Try row):
  - **The ragdoll, removed** (played 2026-10-07: "The ragdoll is ragdolling a bit too much, it doesnt look as clean as it did before and getting back up animation for enemies is even worse...."): fifteen points with the limbs swinging read as mush beside the one piece's clean tumble; the body stays one piece (BOARD §6).
  - **The get-up, for every thrown body (on or off):** a spring back to the feet, a small hop (4.2 m/s) with the body turned upright in it, tucked, landing crouched, standing at 0.45 s (the pose: tuck, crouch, stance). Before: a plank hinged up off the roof in 0.5 s.
  - **Every hit rocks a standing body where it lands:** the head snaps back, the chest rocks, a knee gives (springs on the joints, settling in about a quarter of a second).
  - **Every hero's heavy hits throw:** Vee's of power 2 and up (the charged cuts, Counters, the dive's wave), launchers straight up and staying near, Clyde's rounds a shove each (a shotgun's nine add up). Not level 3's beats, the grapple's pull or a finisher's timing. Her blade's kills still come apart, flung by the blow.
  - **The clutter** (approved 2026-10-07: "Props reacting is nice, it's funny, I like it alot."): a prop hit and surviving is shoved, tumbles and slides, takes the legs of whoever it meets, and settles where it stops; thrown or kicked by Clyde it breaks where it lands.
  - **Not yet:** the co-op partner sees the bodies move but not turn; lanterns, railings, stairs.
---

## 9. Bosses

- **How many:** found in testing. If one isn't hard enough, add a second.
- **Phases:** yes, sometimes as many as five, each with a short intro scene.
- **The one-hit boss:** very obvious attacks, plus **one very quick, randomly timed attack**. Parrying it gives **100 parries' worth** to the gauge. It has a lot of health: two or three tier-10 Counters before it goes down.
  - **As built** (2026-09-26): **The One Cut** (`herald`), every blow lethal.
    - A cleave and a wide reap, both slow, with the parry-only wind-up.
    - A 0.26 s thrust at a random moment every 4–10 s, worth 100 Weight when parried.
    - 3,200 health. Arcade wave 20, and K in the dojo.
- **The barrage boss** (the Akaza fight): yes.
- **Kagerō:** LORE.
- **Phase bosses, as built** (2026-10-28, FB-1076; HQ's brief: "a phase-boss system, js/boss.js, on any enemy kind"): a boss is an enemy of its kind with a definition attached (`Boss.define(id, def)`, spawned with `bossId`): phases entered at a share of its health, each with its moves (the kind's own kit by name, plus a **charge** from far, ended hard by a wall, and a **grab** that only the one parry answers, rule 1, or a break-out: every press loosens it), its speed and its breath between blows; a **tell** before each move (Hal's: a servo winding up, its pitch the move's); a phase change staggers it a beat, with its own sound and flash; a **hook** per phase for the story (`Boss.on(id, phase, fn)`, run on both machines). The host runs it; its grab at the guest holds the guest on the guest's machine. Settings → Effects → **Boss tells** (the tell's ring, the phase's flash). The arcade's brute boss sits on its row with its own pick, its fight unchanged. **Hal** (Day 2, 18:17): the brute's kit, four phases (at 100, 75, 50, 25%), faster and harder each, the charge from the second, the grab from the third; the story configures him and his phase 3 hook (the console).

---

## 10. Hazards and the environment · SETTLED
- Hazards are level-dependent: lightning, debris, artillery, gusts, collapses, and more. **Be as creative as possible here.**
- Every hazard can be parried; see 4.6.
- **Added 2026-09-26:**
  - **A sniper**, read by ear only: a bolt worked on the side it's coming from, then a 72 m/s round, sometimes two.
  - **Burning shingles:** slow fireballs drifting after you.

---

## 11. Levels and structure

### Campaign implementation · FIRST PLAYABLE (2026-10-02, CS-177)

`Storyboard.md` is the current source, with decisions in STORY v5. `js/campaign.js` defines `TOMBAUGH` and `Campaign`; `js/town.js` owns `TownArt` and `TownStructure`, separate from the legacy `Level` rooftop prototype. The title's New campaign now enters chapel square; Explore Tombaugh selects ten preliminary playable districts: square, long streets, club, home/garage, scrapyard, lower ring, outer works, honeymoon strip, port, quarantine line. Each has its own geometry, ground route, optional vertical routes, signage and entrance/exit. One district loads at a time. The Heart is visible from the outdoor districts. **Rebuilt 2026-10-03 (CS-185), after the user rejected the darkness and non-destructible blockout:** hollow modular architecture with shared panel health/collision, support collapse, breakable floors/roofs/glazing, stairs, terrace/roof routes, pressure vessels and broader local illumination. See `ENVIRONMENTS.md`. The fixed foundation lies 6 m below the paving; this is finite panel destruction, not unlimited terrain excavation. History (superseded): CS-177 used permanent boxes and a few loose crates.

- **Opening skeleton:** square → long streets (five storyboard dialogue lines) → club (8 taken, then 6 security archetypes) → home. The bar's explicit wait interaction advances colony time to 00:17; the final dance and its timed outbreak are not implemented. No automatic camera yaw changes during play. No movement/combat unlock restrictions implemented in this layout pass.
- **Co-op:** host owns waves and checkpoints; both living players must meet at the exit. Guests can request travel and retries. 12 + 10 enemies, max 8 alive; solo max 6. Position/combat replication uses the established channels; reliable events carry locations, clock and objectives. Protocol 11 adds host-owned architectural damage and reconnect snapshots. Solo AI companion remains CS-033; solo currently plays the selected hero alone.
- **Save:** `tombaugh_campaign_v1`, validated version/location/stage/clock. Saves area entrance, outbreak, reinforcements, escape and home. Retry restores the checkpoint and its encounter. Exploring other areas does not save over it. No old `night1_cp` conversion.
- **Controls:** F (the existing Use binding), pad Use, or a visible touch button near exits/the bar. Title/pause → Explore Tombaugh. The title's `hero` row selects the hero. Later locations contain no scripted story events yet.
- **Clock:** real elapsed seconds, solo pause respected, host synchronized every 0.5 s; world clock textures update once per minute. The chapter's large time jumps will accompany its future scenes. The first pass does not schedule the later six-hour waves.
- **History:** the Burning Ward is retired from player-facing menus; its old data/method remain for dev regression checks. The older design bullets below remain requirements for the finished campaign, not a description of this skeleton. In particular progression, 30-minute chapters, secrets, chapter records, tutorials and the AI partner are unfinished.


- A linear story in distinct levels, following Sifu's level philosophy. **SETTLED**
- **Level count and locations:** LORE. A club-like level is settled. Night One is retired (BOARD §6).
- **Length:** about 30 minutes per level.
- **Inside a level:** shortcuts, small branches, and **secret rooms with bonuses or powers**.
- **A set piece in every level.**
- **Chapter select** with per-level records, modelled on Doom Eternal (see RESEARCH.md).
- **Arcade mode** stays.
- **No difficulty modes and no New Game+.**
- **Tutorials:** a **separate tutorial mode**. Nothing is taught mid-game (the prototype's in-game prompts will go).

---

## 12. Progression · OPEN (needs its own session)

- **Not everything is available from the start.** The "insane" systems unlock over the game; the movement kit is the start's since 2026-11-01 (the slide, the grapple, the charged jump, big air, the dive and its wave: their story beats stay as staged moments, never locks).
- **Unlocking** needs a currency or system of some kind. Collectibles will probably play a part, and so will the secret rooms.
- **Stats:** the user loves stats; how they'd work is open.
- **No gear. No cosmetics.**
- **Unlock gating, as built** (2026-10-28, CS-032; HQ's brief of 2026-10-27, on STORY.md's "A proposed order (to react to)", which the user agreed to on 2026-09-28): one table the story reads (`js/unlocks.js`), a row per ability in the story's order. The start: walk, sprint (its rush, the wall run, the climb, the vault), the dash (HQ's call: the club's tutorial teaches it, and it shares sprint's key), the jump, the basic string (Clyde: his gun-fu, the boot, the reload), the parry and the Wall, the level-1 charge, a tier-1 Counter. The Q wheel grows through the story (HQ, 2026-10-28, FB-1077): heal and revive at the club's reunion, where they are taught; shield at Day 2's 18:17 street; launch in Chapter 3; lance in Chapter 4; surge in Chapter 5. Then the club's police wave: the Flame Dance; Chapter 2: the slide, the grapple (Clyde: the meathook); Chapter 3: charge level 2 (Clyde: the slug), the follow-up, the wheel; Chapter 4: the charged jump, big air, the dive (Clyde: the meteor), its wave; Chapter 5: Thunderclap and Flash, charge level 3 (Clyde: the breach and the cannon), the blink; Chapter 6: the Star (Clyde: the Sun Gun and the Gigaflare); Chapter 7: the finale's Counter. A locked press does nothing, with no message; a Counter gathers the highest form given. The story grants each (`Unlocks.grant(id, onFirst)`: the host's, saved with the campaign, sent to the guest; onFirst stages its first use). The campaign only; the arcade, the Playground and exploring have everything; localhost first.

---

## 12a. Cutscenes · TEST (2026-10-01)
The user: "I also want to test making cutscenes, for example the prologue of the game, I am very curious how that'd come out." `js/cutscene.js`: a cutscene is a list of shots on one clock (each sets the camera: a glide, or a hard cut) plus an update that poses the game's own figures (`CsActor`: the same channels as the hero), lights, sounds and text; its own game state (`cutscene`), no HUD, skip with Esc or a tap. The first one, `CS_BIRTH` (Playground menu → Cutscene test): the birth from the storyboard, ~27 s (the room, the hatch, the father lifting the baby, then the baby's first sight: grey, upside down, shaking, the implant's boot text). A test of the pipeline with stick figures, not the final look. AGENTS rule 6 (everything player-driven) still governs gameplay; story scenes are the open question (QUESTIONS 113).

## 13. Story and world · LORE

The lore session is running in `LORE.md`: its constraints, the starting pitches, and the questions. The name **Counterstance** is settled.

- **The campaign** (2026-10-02): `Storyboard.md` is the one living storyboard; decisions are in STORY v5 and LORE. STORY v4 is superseded. The first playable locations and opening skeleton are described in §11 (CS-177).

---

## 14. Co-op
- **After the second night's play** (2026-09-26; the user: "CO OP is phenomenal, all connection issues are resolved"):
  - **Friendly fire:** off by default; the host decides.
  - **IN STEP:** the window is now 0.9 s, and a pink ring on you says your partner just parried: "PARRY FOR IN STEP".
  - **Cover:** now works by guarding, an open parry, a Wall or Shield within 4.5 m, and a pink arc under your partner says "COVERING".
  - **The run ends when you're both down.**
  - **Revive and heal from afar:** the abilities.
  - **Hazards:** calmer (Settings → Hazards, default CALM, one at a time), and far easier to parry: 0.45 s early or 0.3 s late still counts.

### 14.A Arcade, rebuilt for co-op (2026-09-26) · `js/arcade.js`
**PROPOSED (2026-10-07, CS-227), the design to beat:** "The arcade needs to be much bigger experience, upto 6 co op people can join and everyone can use both Clyde and Vee and switch in realtime, absolute mental chaose fun, dynamic difficulty, crazy fun terrain and constantly moving scenarios to be able to destroy new and bigger environment." A PITCH first; what it changes is on the card (the link is built for two, `Partner` is singular, pillar 7, the enemy count). Everything below is the ten-wave cycle as built.
The user: "the arcade mode needs to be more extravagant, cuz that's kinda the only mode worth playing in CO OP."
- **Every wave has a name and a twist**, in a ten-wave cycle (after wave 10, some twists come at random):
  - **Swarm:** many quick swordsmen.
  - **Crossfire:** gunners and casters.
  - **Elites:** gold-rimmed enemies with more health, posture and score.
  - **Storm:** lightning every 2.6 s, debris, gusts, collapses.
  - **Frenzy:** enemies barely pause between attacks, and more come at once.
  - **Blackout:** the lights stay out; read the glints.
- **Every fifth wave is a boss**: the Duelist, the Dancer, the Wall (a brute), in turn, tougher each time round.
  - **The entrance:** lightning where it lands, its name, a red colour frame, the lights out.
  - **A health bar** across the top.
  - A little company.
- **Wave cards:** the name large, the twist and a line on what it means above, a ring across the whole roof, a taiko hit.
- **Score, shared in co-op:**
  - Kills (by toughness, elites ×3, a boss 1,500), parries, and wave bonuses.
  - Everything is multiplied by the parry streak (+0.25 a tier, +0.25 together).
  - The best score is kept.
- **The tally** after each wave: kills, parries, time. **Untouched** (nobody hit) and **Swift** pay extra.
- **Rewards:** everyone heals 35, and untouched pays 30 overflow.
- **Scaling for two:** about 1.55× the enemies, 1.25× their health, more attack tokens, spawns in front of either hero.
- **Measured:** waves 1–5 solo, each named and twisted, the tallies paying out, score 13,882 by wave 6. The wave-5 Duelist entered at 793 HP, scale 1.4, with its bar. In co-op the guest followed into Arcade, got the wave card, and killed a puppet (the score rose on both).

### 14.0 The first test, as built (2026-09-25) · `js/net.js`
The user: "two MacBooks ... me and my wife want to play it together tonight ... local peer to peer". For the test: "the same player character on screen twice". Then: "can't the enemies just target the closest possible target? and why won't the effects translate?" So they do.
- **The link** (superseded by pass 2's rooms below; the manual codes remain as "No internet? Manual codes"): WebRTC data channels, peer to peer, no server. The handshake is by hand: **Host** makes a code (about 770 characters), the partner pastes it and makes a reply, and the host pastes that back. On the same Wi-Fi the machines then talk directly; a public STUN server helps otherwise. It's in **F2**, or **Co-op** on the title screen. A badge shows the role and ping.
- **Both heroes:** each machine runs its own hero. The partner's is drawn from 30 snapshots a second (position, the full rig pose, sheathed, blade glow, state), smoothed. It has a crimson scarf and a pink marker over the head.
- **The host owns the world:** the guest follows the host's mode and station. The host's enemies are the only enemies, mirrored on the guest as puppets 20 times a second (poses, HP, telegraphs, broken). The guest's hits go to the host, who applies them. Deaths come across as the body splitting. The guest's own hazards and wave logic are off.
- **Enemies go for the nearer hero** (re-chosen every 0.4 s, never mid-attack).
  - A melee blow at the guest is sent to the guest and judged there, so the parry is judged on the machine of the one parrying. The answer comes back: the enemy staggers, or the guest takes the hit.
  - Shots, beams and shockwaves are made on both machines, and each is real only on the machine of the hero it's aimed at. A parried shot still flies back and hits.
- **Effects and sounds travel:** every world-space FX call and every sound either machine makes is sent to the other each frame and replayed there, so each sees the other's Counters. They stay personal: the screen flash, ink frames, lights-out, zoom blur, looping hums and footsteps, and the world's own ambience. A partner's camera shake arrives at 35%. Partner sounds past 60 m are dropped (a replayed sound has no falloff).
- **Measured** (two browser tabs, linked by real codes):
  - The guest followed the host into the dojo and saw both enemies.
  - The guest's cuts took the host's swordsman from 60 to 7 HP, and it switched to the guest as the nearer hero.
  - Its swing at the guest was judged on the guest (14 damage) and "Hit" came back.
  - A gunner's bullet at the guest was a copy on the host and real on the guest.
  - The guest's whole Star arrived on the host as 4,340 effect calls, about 100 KB/s at peak.
- **After the first night's play** (2026-09-26; the user: "insanely stable, more or less seamless", but "shockingly out of sync sometimes", one freeze that needed a reconnect, "too much friction in connecting", death "very confused", enemies hitting the guest that the guest couldn't see, and "the constant rain noise is too loud"). Pass 2:
  - **Rooms, not codes:** both type the same short room name (one is suggested and remembered). The host presses Host, the partner presses Join or Enter. A free public matchmaker (PeerJS, loaded on demand) introduces the machines, then they talk directly. The manual codes remain under "No internet? Manual codes".
  - **Out of sync:** the likely cause was the effects stream queueing ahead of positions during big moves. Now state and effects are dropped, not queued, when the link is backed up (over 16 KB and 64 KB). Snapshots carry sequence numbers, so a late, stale one is never applied over a newer one. Sparks are capped at 60 a frame.
  - **The freeze:** the game loop asks for its next frame first and catches any error in a frame, so one bad frame can never stop the game again.
  - **Invisible enemies:** a reset on the guest (a death, a station change) removed its puppets from the scene but kept them in the map, so the host's enemies went on attacking an unseen guest. Now resets clear the map and a missing puppet is remade. The guest's own station changes go to the host as a request, so the two worlds can't split.
  - **Down, not out:** a co-op death leaves you down where you fell, with no restart and no death menu. Your partner stands beside you for 1.6 s and you're up with half your resolve. Alone, you're up beside them after 15 s. Both down: the host restarts the wave or station for both. A death no longer slows the shared world, and pausing no longer stops it (your hero just waits).
  - **Mend** (gone: Heal replaced it, 6.3; hold **Q**, or LB): every 0.2 s, 1 Weight becomes 8 health. It goes to you, or to your partner if they're within 4 m and worse off. Beside a downed partner it revives them in about half a second. It plants your feet.
  - **Overflow:** health mended past full becomes a gold layer, up to another full bar. It takes hits first and fades 1.5 a second. An untouched wave pays 30 of it to both.
  - **Friendly fire** (a setting, off by default; the host decides): basic attacks catch your partner at half damage. They can parry it, but a friendly parry is worth no Weight, so there's nothing to farm.
  - **Seeing each other:** your partner's bar (with overflow) under yours. Over them, always, through walls: a pink diamond, their health and overflow, and the distance once past 14 m. Off screen, an arrow at the edge with the distance. Down, a pulsing marker and the revive ring filling.
  - **Hazards find either of you:** lightning and debris pick either hero. A strike near the partner is judged on their machine, and debris over them is real there.
  - **Rain and wind:** a new settings slider, default 30% of before; all the way down is off.
- **Pass 3, a review for two people side by side** (2026-09-26; the user: "as polished as possible for the arcade and practice mode"; CHANGELOG has the full list):
  - **One Connect button:** the first to press it hosts. A name field. It keeps trying until the room opens, and closes once connected.
  - **Reconnecting on its own:** a lost guest rejoins, a reloaded partner replaces the stale link, and a 15 s watchdog catches a silent one. A version check warns about mismatched files.
  - **Present or not:** a partner is "here" only in the same mode and not at the title. Absent partners are hidden, untargeted and immune to friendly fire.
  - **The Playground is personal:** stations and restarts move only you. The guest's dojo calls go through the host, and a downed hero is up after 3 s.
- **The Playground's menu** (2026-09-26, the user: "instead of bound keys in the playground, just give me a menu to go wherever I wanna go and enemies I want to summon. I love spamming T"):
  - **Tab** (or "Go to · summon" in the pause menu, which is how a phone gets there) opens three columns: every station, every enemy, every hazard.
  - The enemies are the swordsman, brute, gunner, caster, dancer, Kagerō and The One Cut. The hazards are the sniper, burning shingles, lightning, falling debris, artillery, wind shards and a roof collapse.
  - ×1, ×3 or ×5 at a time, and Elite.
  - Anywhere, not just the dojo: they arrive in front of you, inside the walls. Up to 10 at once.
  - **T repeats the last summon**, from anywhere; H clears. The dojo's old letter keys still work.
  - **Shots have IDs:** a copy follows its real shot (turned round or gone). Lightning and collapses are drawn on both machines, and artillery and gusts aim at either hero.
  - **Fairness:** a blow that reaches the guest after they've moved clear on their own screen is a miss, and nobody can be hit mid-Counter.
  - **Kind friendly fire:** health and a shove only (no streak, Weight or UNTOUCHED lost). It happens only when both have it on.
  - **Two laptops' sound:** the partner's moves go through their own quieter bus (a setting, "Partner's sounds", 60%) that fades with distance.
  - **IN STEP:** two parries within 0.9 s pay a Weight each (and Arcade points).
  - **Waves:** a cleared wave revives the fallen, and the boss's fall shows on both machines.
- **Not yet:** each player's own screen effects stay theirs; the night (story) is one player only, and greyed out while connected.
- **After pass 3** (2026-09-26, from the design doc):
  - **Time effects are solo-only:** in co-op a hit-stop holds only your hero and the enemies within 4 m, and slow motion and the gather's slowing are off.
  - **Cover:** your Wall carries blows aimed at a partner within 4.5 m.
  - **Merged Counters:** see 6.2.
  - **The grapple** can take you to your partner.

---

## 16. Art direction

### 16.1 Characters (2026-10-04, CS-006, CS-189) · APPROVED: both designs final 2026-10-07 (BOARD §5)
The user chose **shadow shapes** (2026-10-03, QUESTIONS 135), then: "Okay, make the best possible call you can on the clothes, I am on board with the shadowy figures, make them look as good as you can in that form and as expressive as possible with their movements, and distinctive atributes that are lore friendly and very obviously separate the two."
- **The look:** the ink figure's law on continuous bodies in the shapes of their clothes (`js/dress.js`, `makeShadow`): near-black, a crisp rim from the moon and the fires, a faint edge on the far side so a shape closes; colour only in the light (the rim takes the colour it lands on, the dark keeps 2% of it, a flash lights its side in their colours). No faces, no outlines. (The capsule figures and the Ink silhouettes setting went with the options cleanup of 2026-10-07: the heroes are always dressed.)
- **The clothes:** fitted at the frame, loose at the ends (hems, cuffs, trouser legs, the hood, hair, trailing ends). Vee light and quick, Clyde heavy and bouncy.
- **Apart at a glance:** Vee: slim, the white scarf and the long ponytail streaming high, wide trousers flowing, a cutter's goggles on her head. Clyde: wide, the hood and spikes, the teal wraps' ends trailing low, a field-rig bracer on his left forearm with a small screen. The scarf, the wraps and the rig's screen turn gold with the Weight.
- **The heroes, designed from the story (2026-10-06, CS-208; agreed in chat after a back-and-forth; QUESTIONS 150). SETTLED direction:**
  - **The base:** full black, latex-like bodysuits, sleek and attractive bodies (Clyde on the athletic build, C). The suits are their tops ("their tops are technically covered, just not with a typical cloth").
  - **Light lives only in the suits:** the reactor core low on the back (the lumbar spine: the load near the centre of mass, the thrust through it, shielded by the body; the rig's gas already bursts from hip height), and **razor-thin streaks** running from it like power cables up the spine and out along the limbs, sparingly. Two shades of white (one per hero); never red or blue (combat mode and the hack). The core brightens with the Weight; the lights go out with every parry, with the world.
  - **Over the suits, full black:** Vee: her flowing wide trousers (they "REALLY sell the animation"), a high ponytail, longer and fuller, and a razor-thin ribbon round her neck with one thin 68 cm tail (shape approved, FB-1032, 2026-10-24; 1.76 cm root width, 1.6 mm thick). On localhost, its cloth is the suit’s black with a travelling rose-to-white thread and sparse stars; constant rose emission glows from inside it, with a soft Bloom halo, independent of speed. Settings → The look → Ribbon glow scales the emission from 0–150% (100% default; FB-1032); Lines on the heroes scales the pattern, Motion effects at 0 stills the thread. No goggles ("they have ultra advance eyes, why do they need goggles!?"). Clyde: big baggy trousers, wrapped high up the calf over his shoes (only Gogeta's high leg wraps, nothing else from him), his hands wrapped with stray ribbon ends.
  - **Order:** the bare suited bodies first, made properly (the four quick body options looked "god awful"), shown before anything goes on; then the lights; then the clothes.
  - **The clothes, built (2026-10-06, night, CS-220; the user: "lets put some clothes and accessories on them"):** the bodies were done first, so the clothes came before the lights (they decide where the lights can show). Vee: floor-length wide trousers ("Floor-length wide"), fitted from the waist over the seat and free below, swaying with the stride and trailing at a run, calm otherwise ("they don't flow like crazy"); the waistband at her waist, dipping a little behind; her ribbon. Clyde: baggy trousers gathered into wraps from the ankle to under the knee; his forearms wrapped to the wrist, his hands bare. Vee's hips and seat toned down on the body itself ("tone her hip down by like at least 35%"). **Vee is final** (the same night: "This is it, this is our final design"). Clyde's trousers became techwear cargo joggers after his balloons (the user's eight references: roomy seat and thigh, tapering into the wraps, bellows pockets, hanging webbing straps; Try options to pick: cargo, plain, none). Then (built the same night): the core on the small of the back just above the waistband (a ring, a disc, a point), razor-thin data lines drawn into the suit "here and there across the body for a stylish look" (hers few and off the middle, his in pairs), both brightening with the Weight and out with every parry; Clyde's console on his left forearm, held by the wraps, its screen filling with the Weight; Vee's katana (CS-180). Settings → Characters → Cloth that moves. **Clyde settled (the same night):** the cargo cut without its pockets, two straps a leg ("his straps on pants are great but maybe one too many, don't bother with pockets"); his wraps knotted over each ankle bone and on the outside of each wrist ("at the bottom end ... next to his ankles", "something similar on his arms"); his lines a circuit's traces, straight with 45° bends and pads, down the neck into the chest and up the spine from the core, the light running from the core ("not like shaky rounded lines, like tech patterns"; seen: "ITS SO GOOD!"); Vee keeps her flowing streaks (his are the tech man's). His console: the deck (of deck, bracer and holo), 11 cm long, its screen a live panel of light ("a little bigger and more obvious to see"). **Both designs final, 2026-10-07** ("That would be it for our design pass I think").
  - **Now (2026-10-06): the bodies, and nothing else.** The user: "none of my old requests really matter until we get the bodies right, and we'll come up with something new as we go, forget every existing feature or choice, we have a sharp goal right now, which is to get the bodies right, nothing else matters." The suits are the default look; the clothes above (and the old outfits, kept in code) wait. **Clyde's suit body is approved** ("it looks INCREDIBLE compared to everything so far"). Vee: reshaped after image 20 (RESEARCH "The heroes from Alien X"), on heels and longer legs by default ("Heels are fully optional"), both switchable in Try options. Her hair (2026-10-06, evening): the ponytail by default ("the one that looks the most normal... I need something cooler for her"), with a blade tail, a sharp bob and a side sweep to try.
- **Clyde's body, redone (2026-10-05, CS-208; the user: "faar too muscular torso? Bizzarely small and rounded face... everything about him so oblong. I hate it").** Measured: a chest 52 cm across on shoulders 0.79 m wide in silhouette (Vee's 0.77, with her arms out), a 0.6 m torso, about 8.6 heads tall (stylised heroes are ~7-8), the jaw barely drawn in; his clothes sized for that frame whatever the body (sleeves puffed to 0.092, jogger thighs 0.16). Four bodies to try (pause → Try options → "Clyde's body"; `CLYDE_BODIES`, dress.js): A as he was; B lean (0.59 m, 6.9 heads); C athletic (0.66 m, a clear V, 6.8 heads); D sturdy (0.61 m, thick through the middle, 6.6 heads). B-D: a bigger head with a longer, firmer lower face; the sleeves and joggers follow the body. (History: the suit body was approved 2026-10-06.)
- **Heroes' refined bodies (CS-208, live, 2026-10-31):** the user's creative-liberty brief (FB-1178) prioritises cool, sleek, stylish proportions and coherent volume, with the sheets as the target. Refined is the default; Previous remains the existing comparison. Clyde's continuous chest-to-neck slope and Vee's two continuous chest volumes now reach ordinary play. Shoulder junctions have a broader smooth transition; each outfit is one joined cloth surface through the seat and thighs, with shared normals and Clyde's strap mounts bound to its triangles. The original cloth motion supplies the loose legs. Closed sock-foot ends remove the toe/heel notches; the shared cast grid and original cast body template stay stable. Eight-view clay beside source/detail panels before beauty, real-input motion, 2 m A/B and 0.7 m complete heads: `dev/refs/bodies/2026-10-30-polish/`.
- **Emotion is body language** (QUESTIONS 136; `manner`, anims.js): breath that follows effort, the head on the threat and into a turn, the lean into turns and starts, the chest past a stop, a posture per hero (Clyde runs tall); Clyde reads his rig when idle. The films’ white eyes are built in (CS-190, picked 2026-10-24): expressive almonds of fixed physical size, brightness carrying distance; brief streaks/glints only on serious beats. The eyes dim to 35% through a parry’s dark; no Eyes Try row or red alternative.
- **History (superseded):**
- **Reconsidered (2026-10-03, after the second pass):** "Clyde, especially his face and hair look god awful... I don't think expressions are working at all... both their animations continue to look much worse now that they are much more humanoid... forget how I told you to make them look... We need to figure out our approach first." Research, the diagnosis, the options and a mockup of four looks are in CHARACTERS §0; the direction waits on QUESTIONS 135-136. OPEN.
- **Second pass (2026-10-03):** the user on the first: "that looks horror ... the animation flaws are more obvious than every ... you made the call yourself to make them fully dark ... Still do that". So the heroes live in the dark again (a night cel: coloured shadow, a dim key riding with the camera, the moon, the rim tinted by the material; faces lit evenly; ink outlines), their cloth moves (Vee's trousers flow and flare, her shirt pulls and billows, Clyde's hem and hood sway), Clyde's hair is spikes and his hood a roll and a fall, and each hero was reviewed from every side in every kind of move. CHANGELOG has it all.
- **The user (2026-10-03): "they need to be skin colored, not pitch black"**, with outfits chosen with their wife (this replaces the ink silhouette below for the heroes; enemies keep it). As built: continuous bodies lofted through the solved joints (`js/dress.js`), cel-shaded skin and cloth with the rim on top, the outfits (Vee: the cream cropped shirt over a camisole, black wide-leg trousers, glossy heeled ankle boots; Clyde: the navy hooded henley, black cargo joggers, wrapped shins over grey shoes, the wraps' ends trailing), Vee busty with exaggerated hips, Clyde very wide ("like David after Episode 6"), stickman faces that change with play. Settings → Characters: "Ink silhouettes" (the old look) and "Faces". CHANGELOG has the details.
- **History (superseded for the heroes):**
- **Then (2026-09-28, superseded for the heroes):** rim-lit ink silhouettes with no faces, built from primitives placed on the procedurally solved joints. The dark silhouette "makes the animations look WAY better than they are" (the user, 2026-09-28).
- **The redesign** (BOARD CS-006) keeps the silhouette and the procedural animation. The user doesn't model or keyframe; they draw sketches, and the LLM builds everything in code.
- **Everything to account for is in [CHARACTERS.md](CHARACTERS.md):** the sketch-to-game pipeline, a continuous body through the joints, clothing as the main "looks better than it is" trick, motion and lighting tricks, the technical checklist (afterimages, the kill split, co-op, phones, settings) and the questions for the design session.


### 16.2 Motion blur: bodies and blades, never the world · REMOVED (2026-10-06; was SETTLED 2026-10-02, CS-164)
**Removed 2026-10-06:** "Whatever that blur implementation is, it's terrible remove it" (after its copies stood off the slim suits as translucent blocks whenever the camera moved, and its ghost blade read as "two swords"). No blur of bodies or blades now; the sword's own trails are a separate effect and stay. What it was, for history:

The user: "I hate world motion blur, but character blur or object blur like on the gun or sword is great!"
- **What blurs:** any limb or blade that moved fast **relative to the camera** since the last frame gets a few in-between copies between where it was and where it is, fading toward the old end (`MotionBlur`, fx.js). Bodies are dark copies with a faint rim streak; blades are dense steel streaks (up to 18), so a swing reads as one smear.
- **What never blurs:** the world, and anything the camera follows (your body while running). A blink (more than 2.5 m in a frame) doesn't either: the ghosts own those.
- **On contact:** during a hit-stop, the smear from the frame of contact stays frozen on screen (the anime way).
- **Bodies** (2026-10-02, CS-166; the user: "Body can blur too, as long as the world around me doesn't blur", FF7 Rebirth): the copies of a limb are shaded like the body (ink black with a rim where the surface turns away) and pushed 24 cm back from the camera, so the body hides them wherever they overlap and the smear shows only outside its outline. Settings → Effects → "Body blur" (0-150%), separate from the blade's.
- **Setting:** Settings → Effects → "Character and blade blur" (0-100%, and the motion-effects scale).

### 16.3 Things that break, and the roof answering · BUILT (2026-10-02, CS-121, CS-168)

**2026-10-04, CS-192:** surface-owned weapon scars (240 pooled marks, 15-minute life, existing decals setting), continuous Star trenches and Thunderclap sweeps, cached material impact sounds, parryable collapse slabs with secondary damage. `Destruct.damage` accepts point/line/sweep/cone shapes and routes host-owned damage to panels and props. Tombaugh's service bed remains fixed at -6 m. Destruction effects is a 0–150% presentation scale. Explore's Tab/touch menu supplies four fight presets, hazards, Weight presets, +10 parries, health, hero switching, practice invulnerability and rebuild. Modular facade spans allow wall-running across intact seams; parallel glass movement is safe. Co-op protocol 12 includes shaped requests, scars, slab identity and height-aware summons; reconnect snapshots include geometry, not cosmetic scars. CS-181's graded crater depth and remaining hero integration are still open.


**Campaign extension, 2026-10-03 (CS-185):** `TownStructure` is the physical kit for Tombaugh. Small cuts/shots damage panels; heavier impacts carve areas, cut lines and crack paving. Support dependencies collapse attached floors and fittings. Shattered glazing can be crossed at speed, pressure hardware throws parryable fragments, and broken lamps lose their reflected light. The two environment lighting settings control readability and surface illumination. Existing destruction/rubble settings apply. Co-op damage is resolved on the host; retry restores geometry and collision. The older rooftop system below remains for Arcade/Playground. Campaign paving is the place's ground and never opens (HQ, 2026-10-29, after the playthrough: Clyde's blasts opened the club's floor, he fell to the service bed at -6 m and every Clyde run stalled; "the ground a place stands on never breaks through, whatever breaks on it"): blows hurt, mark and chip it; raised decks still give way; anything below a place's floor is back on the nearest standing ground at once.

The user: "physics based chaos"; "every little player's move leaves a visible impact on the environment"; "I really like the stones flying away on the failed wheel, we need more environment FX like that."
- **Props on the roofs** (`Breakables`, js/breakables.js): crates (wood), clay pots, metal vents, tile stacks, stone pillars. They're placed the same way every time (seeded): around each Playground station, around the arena, beside the story's lanterns. They have collision.
- **What breaks them:**
  - a cut breaks what it crosses (and chips it first if it's tougher: a crate takes 2, a pillar 4);
  - a body flung faster than 6 m/s breaks what it hits;
  - an area breaks everything around it: slams, the plummet, the drag slam, the dive, level 3's slam, the dragon's crash, the god's landing, explosions.
- **Breaking:**
  - each material its own way: wood splinters, pots shatter and spill soil, metal sparks and rings, tiles clack off, stone cracks into slabs;
  - its own synthesized sound;
  - the pieces are physical (tumble, bounce, settle) and **stay** as rubble (Settings → "Rubble that stays", 500);
  - the prop's collision goes with it.
- **Co-op:** a break is sent ('brk', `NET_PROTO` 7), so both screens break the same prop.
- **The roof answering** (`FX.chips`): stone chips thrown where a move meets the world: hard landings, wall kicks (off the wall's face), a dash pushing off, a slide's heel, a heavy parry's skid, a body slammed into the roof.
- **Settings:** "Things that break" (on), "Rubble that stays", and "Marks on the world" (scales the chips).
- **Walls, blocks, platforms and pillars break for real** (2026-10-02, the user: "what I actually meant was being able to break walls, floor and roofs, large counters leaving enormous marks or craters"):
  - **The first heavy blow** (force ≥ 2.5) splits the structure into a grid of solid blocks of about 1.25 m (up to 420), each with its own collision, drawn as one instanced mesh in the structure's own material.
  - **Every blow** knocks out the blocks within its reach as rubble, two pieces each, blown outward.
  - **Then whatever nothing holds up comes down.** A block stands if it's on the roof (or on something solid) or joined to one that is; a plank is held at its ends. A blow at the base of a wall brings the whole wall down; a hole in a platform's middle caves it in.
  - **What does it:**
    - slams: level 3 (r 3.5, force 5), the plummet, the drag slam, the plain slam;
    - the dive (scaling with speed);
    - the dragon's crash (force 9) and the god's landing;
    - the Star: a trench cut along its line, force 10;
    - the Thunderclap's flashes and level 3's beam cut a line through walls;
    - explosions;
    - an enemy thrown into a wall faster than 11 m/s.
  - The Playground's outer walls stay (`perm`).
- **Floors and rooftops take craters** (the towers go down 60 m, so a roof isn't punched through): a dark bowl, a ring of slabs torn up and leaning outward, more thrown far, a scorch that cools and stays, glowing fissures for 40 s, embers. They're enormous for the big Counters: the dragon R ≈ 0.75 × its reach, the god 7 m, the Star a trench of craters down its line and up to 10 m where it ends. Smaller ones come from level 3 (2.6), the drag slam (2.3), the plummet (1.5), a dive faster than 34 m/s, and explosions.
- **A restart puts the world back.** Co-op sends every blow and crater ('dst', 'dsl', 'crt', `NET_PROTO` 8), and both screens carve the same blocks.
- **Next** (CS-121 stays open): roofs you can fall *through* (hollow tops), parapets and railings, the main floor itself.

### 16.4 The dead stay · BUILT (2026-10-02, CS-167)
The user: "did the guy really just squeeze vertically!? ... don't bother... just let the body be there"; the brutal kill "still suffers the same 'Squeezing away into nothing problem'".
- The mercy body lies where it fell, and a kill's pieces lie where they landed. Neither fades or shrinks any more.
- Settings → "Bodies that stay" (12): past that, the one farthest from you is cleared. A settled body costs nothing to update.

### 16.5 Experimental embodied combat (2026-10-15, CS-234; developer options on main)

The user authorized merging this work into main on 2026-10-15 for the machine move. It remains an experiment, developer-only and not a settled change to the live design. Three independent, default-off options: contextual support and force response on a separate visual pose (Grounded/Elastic); directed impact accents with a secondary-sound budget; material-aware cosmetic rubble collisions, force transfer and scrape/roll sounds. Authored combat timing, hero movement, parry rules, approved tumbling and existing sounds remain. The precise implementation, measured evidence and unfinished scope are in `docs/EMBODIED_COMBAT.md`; play instructions in `docs/TO_TEST.md`. Claude owns main and the performance work. Check main’s CS-238 posing tools and CS-239 procedural impact plan before extending this experiment.

### 16.6 The world at night: the lifted night · SETTLED (2026-11-04, FB-1215, FB-1216; CS-029)
The user, after playing the story: "confliction between our black characters and even darker envoirnment... and next to no lighting...
it doesnt work. Our art direction is a mess"; on the style frames: "Why's the floor black to begin with???"; then, picking: "Whilst I do
want a night look, it doesn't mean at all that I want everything to be black. I like how the world looks, but in terms of accessibility
it's terrible. Something similar to what we have. We can't even explain lore wise why everything is black. Doesn't make sense for Plutos".
- **Still night, no longer all black.** The ground is the lightest large surface on screen, about 25-30% value, because the play camera
  looks mostly at it: it is what a black figure is read against. Walls, fronts, props and ceilings sit a notch above black (darker than
  the ground, their own colour kept a little); the practicals, their pools, the wet mirrors, the haze and the fog into the distance as
  before. The figures are untouched: black bodies, white contour (16.1).
- **Each place its own ground at that value** (`TownLook.GROUND`): the club's dance floor (dark glossy panels catching its pink and teal),
  the chapel square's old stone, the port's polished terminal, the roof's tar and gravel, the strip's cracked asphalt, a cool wet slate
  elsewhere; each lighter in the lamps' pools, darker toward walls and drops and into the distance, with a soft shadow under each body.
- **Everyone is a shade** (the user, 2026-11-04, FB-1226: "Why do the townsfolk look like normal while our main characters are sleek
  black shades... Everyone is shades"). People (the heroes, the townsfolk, the enemies) are ink-black bodies with their lines, and read
  by silhouette against the lifted world: the ground 24-30% value on screen (Rec. 709 luma, 0-100%, as `dev/tools/frame-metrics.mjs` and
  `dev/scenarios/style-frames.js` read it; measured live 23-30%), the walls, fronts and props 8-12%, at least 8 points under the ground.
  The heroes' body 6% or under, their contour and suit lines 80% or over, the silhouette's step 40 or more. The readability fix is the
  world lifted behind the shades, never the shades lightened. **REJECTED (2026-11-04): coloured townsfolk** (mid-value bodies in
  district tints). A parry takes everything to black together (townLit, uLit).
- **Rule 3 unchanged:** all of it sits under the world's light (`townLit`), so every parry still blacks the place out.
- One setting, Night lift (`townFloor`, a scale; 0 is the old all-black night), for rule 10. The style frames that led here:
  `dev/refs/look/2026-11-04-style-frames/` (A lit dark, B backlit, C neon colour, D the lifted floor, D+B); the reference: Hornet in 3D
  (RESEARCH.md). Superseded: "pitch black with tiny, very bright amber and flame highlights" for the world (the highlights stay).

## 17. Sound · SETTLED (2026-10-02)

- **The direction for score and big moments: cinematic hybrid trailer scoring** ("epic hybrid", Zimmer-style: Interstellar's organ, Inception's braam). SETTLED 2026-10-07, on the title's score (`dev/ui/title.html`, `Snd`): "The SFX is DAMN NEAR perfect, I actually got chills ... I don't know what this taste or direction of sound is called, but this, this is what I want, always!" The recipe, all synthesized: slow, huge harmony (a pipe-organ periodic wave or detuned brass-like saws) that changes over many seconds; a sub-bass floor on the chord's root, never below ~30 Hz; a long dark hall (9 s, highs dying first, a little pre-delay); **braams** (detuned saws on a low root, its octave and fifth, through a soft shaper, a filter opening in ~0.4 s and closing over seconds, a sub that drops, a brown-noise blast); **a beat of near-silence before every big hit** (contrast is the weight); Shepard tones for builds; low registers, few notes, nothing shrill or long-ringing up high ("too high pitched ... how long it goes"). Mixed for headroom: the bed well below the hits (measured: the hits 4-8 dB over their surroundings, peaks about -3.5 dB, no clipping). **It is the music's direction, not instruments for the effects** (2026-10-09, CS-228: braams and organ layered on the game's sounds were "epically silly instead of just being silly"). What carries over to the effects is the depth: many layers, each changing over time, in a real space, never one clean tone; the effects' own problem is that they are beeps ("poom, pim, pam, bim, bom ... rather than diverse, in depth multi layered sounds", QUESTIONS 153).
- **Rejected and removed 2026-10-13** (CS-228, the user: "Yes our new SFX pass was sad and fail, get rid of it"; js/deep-b.js, js/deep-fight.js and js/deep-bed.js are deleted). Until then the swing, the hit, the landing and an enemy's death were the deep kit's take B (CS-228, 2026-10-09: "After extensive testing I like B the most"; js/deep-b.js on js/deepkit.js, samples computed and rendered once into takes, RESEARCH "Four sound redesigns"). Since 2026-10-10 also the enemy's swing, reaction, block, stagger and tell; steps, jump, air jump, dash, wall kicks, knees, block, refusal, hurt, death, the kill, a body landing and Vee's wheel (js/deep-fight.js, B's way: "rebuild as many sounds as you can in one pass in B style"). The rest moved to it batch by batch until the rejection.
- **Every action has its own sound,** never shared (the user, 2026-10-01: "everything must be unique and impactful"). The game asks for an *action* (`Sound.say('blink')`); the `SFX` registry in audio.js holds `[classic, new]` for each of 67 actions (CS-161); since 2026-10-13 (CS-228) only the actions that kept their own sound (`OWN`: level 3's four, Clyde's gun) play the second.
- **The new set** (rejected and removed 2026-10-13, CS-228) was built on a physically informed kit (RESEARCH "Punchy sound, not cartoon sound"): struck materials (`modal`: katana, stone, slab, body, cable, plate), a dense snap with no pitch, a body you feel with no audible slide (`thump`), saturated mids (`crunch`), debris (`grit`), wide air (`air`), blades through air (`swish`), the rig's gas (`gas`), cloth, foot scuffs, fire (`roar`), and **the rooftops as a space** (`roof`: echoes off nearby walls, a dark tail).
- **Levels:** each new sound was trimmed to its classic version's level + 3 dB (`TRIM`, measured offline), so the mix kept its balance. The set is gone (2026-10-13).
- **Classic sounds:** the setting went with the SFX pass (2026-10-13, CS-228). Classic is the only set, except the actions on audio.js's `OWN` list (level 3's four, Clyde's shotgun and his moves), which kept their own sound.
- **The default is the original set** (2026-10-02, the user: "Can u take away the new sfx except charge basic lvl 3?"): "Classic sounds" was on, migrated once for everyone; level 3's four sounds and Clyde's gun kept theirs. Since 2026-10-13 (CS-228) Classic is the only set.
- **All synthesized in code;** no recorded or third-party sounds (the user, 2026-10-02: "I rely on you for all content generation").
- **The parry's ring (rule 3) is unchanged**; level 3's four sounds (approved: "I love it!") were the new set's reference (the set went 2026-10-13, CS-228).
- **Sounds asked for many times a second are cached** (CS-183, 2026-10-02; the user: "as soon as too many audios play, the game lags and then the audio goes mute"). Twin Storm took 35% of the audio thread, because every sound built its own glue chain. The frequent ones (`HOT`: the gun, the enemy's hit, death, block and swing, steps, glints, chips and breaks) are rendered once in four takes and played as buffers (~5 nodes instead of ~25-40), measured equal to live. Pan, echo, the duck and the muffle stay live. A watchdog restarts a stalled audio clock and rebuilds a master compressor poisoned by a not-a-number sample. Settings → Sound → "Cached sounds" compares. **A new frequent sound goes in `HOT`.**
- **Effects follow the same rule:** the ink frame has four shapes (`burst` the parry's, `cut` along the blade's on-screen angle for heavy cuts, `drop` for plummet and the drag slam, `ring` for finishers and the wheel's last hit), and the ground slam three (`slam`, `column` for the plummet, `crater` for the drag slam), each with its own sound.
