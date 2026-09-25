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
- `OVERVIEW.md`: the game walked from launch to credits.
- `RESEARCH.md`: notes on the references.
- `LORE.md`: the story, world and characters, in progress.
- `PROJECT0.md`: notes on the Project_0 universe that Counterstance lives in.
- `CHANGELOG.md`: every implementation pass.
- `VISION.md`: historical.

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

14. Co-op
15. Solo: the AI partner

**Part IV: presentation**

16. Art direction
17. Animation
18. Effects
19. Audio and music
20. HUD, UI and menus

**Part V: around the game**

21. Difficulty and options
22. Platforms and tech
23. Glossary

---

## 0. Pillars and global rules · SETTLED

1. **Timing is everything.** Anything that can hurt or hinder you can be parried, and at no point in the game are you unable to parry. **Parrying while charging anything is allowed, but it wastes everything you poured into that charge:** the resources spent to start it and the charge built up. That's the price of greed. (SETTLED 2026-09-25)
2. **One read, many answers.** The chain and the Wall carry you through blows that come too fast to answer one by one.
3. **Never satisfied.** The player never feels they got as far as they could: "what if I'd held out a little longer: would that counter, attack, sprint or landing be even crazier?" Anything that grows with commitment has **no ceiling**, and its effects, sound, damage and camera scale with it procedurally.
4. **The animation is the game.** Hitboxes never read the art.
5. **Learn it the hard way.** There are no glints or telegraph markers. You read enemies from their bodies and their sounds.
6. **Maximum player control.** The camera is always yours. Every automatic assist (cinematic cameras, soft lock) can be switched off.
7. **One difficulty.** Plus an optional one-hit-death setting. There are no difficulty levels, no assist mode and no New Game+.
8. **Time effects are solo-only.** Slow motion, freezes and time-stops all exist in solo. In co-op they're switched off and replaced by co-op alternatives (see 18.2).
9. **Together.** Two heroes, always both present. In solo, the other hero is an AI you can take control of.
10. **Everything can be charged.** Attacks, sprints, Counters (there will be several), abilities: holding makes it bigger, with no ceiling.
11. **Numbers are impact.** Damage numbers are on by default, and they're allowed to become absurd (a big enough Counter can deal 1.2e13).

**Rule:** momentum is sacred, direction is a contract. You never lose earned speed by switching moves, and a committed move owns its direction until it ends.

---

## 1. Movement

### 1.0 What movement is · SETTLED
- **A weighty toy.** Walk, run, dash, jump and double jump feel like NieR: Automata: they blend, cancel into each other, and keep momentum, with weight.
- **Apex's flow:** Pathfinder's grapple and the slide.
- **Titanfall's wall-run,** where chaining walls builds speed.
- **Traversal is gameplay in its own right.** Whole sections where the only danger is a bad manoeuvre or the environment (which can itself be parried).
- The **full kit is NOT available from the start.** Movement unlocks over the game (chapter 12).

### 1.1 Walk · SETTLED
A light stick tilt walks; the keyboard has a walk key. It blends into the run.

### 1.2 Run · SETTLED
The default gait. Responsive with weight: a skid when stopping and a pivot when reversing, both cancellable. The speed is tuned in play (around 6.5–7 m/s).

### 1.3 Sprint and the charged sprint · SETTLED
- **Sprint:** hold dash after a dash. It works anywhere, including fights. Attacking out of a sprint is a lunge. Parry plants your feet.
- **The rush** (SETTLED, modelled on Iansan's Thunderbolt Rush in Genshin Impact, see RESEARCH.md): **hold Shift**, from a standstill or mid-sprint, and the hero charges a step and launches into a rush. The rush is much faster, jumps are much higher, and the jumps use their own animations (flying leaps off terrain). Keep holding Shift to keep rushing.
- **Burning parries for speed** (SETTLED): holding past the full charge converts stored parries into more launch speed, one at a time, and the count ticks down on screen. It's greed again: how much will you burn to get there faster?
- The camera pulls back as you sprint.

### 1.4 Jump and double jump · SETTLED
NieR-style: a variable-height jump, then a flip double jump, keeping horizontal momentum. **One double jump and one air dash**, both reset by touching *any* surface (ground, wall, ledge, grapple point).

### 1.5 Falling · SETTLED
- **No cap on fall speed.** A long fall keeps getting faster.
- Wind noise rises with speed, and nothing happens visually until you **dive**.
- The reference is Tanjiro's fall onto the demon in Demon Slayer: the wind gets louder and louder, then his surroundings and feet ignite from the speed.

### 1.6 The dive and the superhero landing · SETTLED
- **The dive:** in the air, press the landing button. The pose changes from falling to a landing pose, sword held point-down, ready to bury in the ground. The dive speeds you up further.
- **The effects only start once you dive:** the wind roars, the air around you and your feet ignite, streaks form. Everything grows with speed.
- **Impact:** the sword goes into the ground. A shockwave, cracks in the ground, then a second energy wave from the sword. Radius, damage, knockback, effects, sound, camera and freeze all **scale with the speed at impact, with no ceiling**.
- **Height has many sources:** grapple up, parry lightning to go higher, double jump, a known Counter that launches you, the charged-attack launcher, explosions. They stack.
- **It isn't free:** a superhero landing damages *you* by a percentage of your health that grows with the impact, capped so it can leave you at 1 HP but never kills you.
- **Without the dive,** you just fall, and a fall from high enough **can kill you**. A dive never kills: the strongest dive leaves you at 1 HP. SETTLED
- **Hold C in the air to dive.** **Tap C in the air** to slide the moment you land, as in Apex, turning the fall into speed.

### 1.7 Dash · SETTLED
The NieR dash: short, fast, in any direction, one in the air, cancelling ordinary actions. Its defensive role is in chapter 4.

### 1.8 Slide · SETTLED
- Apex's slide. Its main job is the *feeling* of momentum: speed builds down slopes, and jumping out keeps the speed. Levels are built with slopes.
- Sliding gets you under some head-height attacks, but it isn't a defence system.

### 1.9 Grapple · SETTLED (from the Pathfinder research, see RESEARCH.md)
- **Aim:** hold the grapple button and a crosshair dot appears; you aim like a shooter. In range, the dot turns blue.
- **Physics:** a rope with real swing. Aim at the target and you're pulled straight in. Aim to the side and you swing. The rope lets go once you swing past 90°, and you keep all your momentum.
- **Jump timing:** jump just as the hook lands and you get extra momentum and an arc instead of a flat pull.
- **The slingshot:** hook the ground just ahead, jump and look up, and you're launched forward, faster than a sprint.
- **Range:** about 21–25 m, tuned in play.
- **Recharge:** one charge, reset by touching any surface. SETTLED
- **Targets:** an enemy pulls you to them (a heavy enemy pulls *you*), and you can grapple to your partner.

### 1.10 Wall-run and climbing · SETTLED
- **Wall-run:** Titanfall-style, player-driven. You steer into a wall while airborne. You keep your speed and sink slowly, and chaining walls builds speed. There's no running straight up.
- **Climbing:** walls up to a certain height can be climbed, Apex-style (a short vertical climb before you pull up), but you don't run up them.
- Touching a wall resets the double jump and air dash.

### 1.11 Vault · SETTLED
Automatic while sprinting. Otherwise, the jump button vaults.

### 1.12 Targeting · SETTLED
- **Soft lock:** only for aiming combos. The camera stays free, and it can be switched off in settings.
- **Hard lock:** on its own key, the standard action-RPG lock-on that frames you and the target.
- **Abilities and Counters** pick their target in the menu (chapter 6).

---

## 2. Camera · SETTLED

- **Default:** close, like Elden Ring.
- **Pull-back:** the camera pulls back or closes in with what you're doing: sprint, the charged sprint, big falls and dives, Counters, big abilities.
- **Never turns on its own.** The camera is always in the player's hands.
- **Cinematic cameras** for flashy moments (Counters, big abilities) can be switched off in settings.
- **In tight rooms,** walls between you and the camera fade.
- **Drone shots through walls:** the biggest abilities and Counters get a see-through-walls shot, watching the character blend through the whole room.
- **Off-screen threat arrows:** kept.
- **Hard lock:** frames you and the target.
- **Options:** Last of Us-level configurability (FOV, shake, motion blur, distances, cinematic toggles). Every effect can be turned down, and also turned *up* to crazy.

---

## 3. Offence

### 3.1 The basic combo · SETTLED (details PROPOSED in play)
Inspired by Cloud in FF7 Rebirth (see RESEARCH.md): the same button does different things depending on context.
- **A plain press** chains the basic string.
- **Attacking right after a dash** is a **dash-slash**. SETTLED
- **Holding attack mid-combo** gives a different result from **holding it from the start**.
- **With a soft or hard lock,** a basic attack lunges to the target (Cloud's gap-closer).

### 3.2 The charged attack · SETTLED
Hold attack to charge. Each level is a different move:
- **Level 1: the pass-through slash** (it exists now, needs polish).
- **Level 2: a heavy strike that launches the enemy into the air.** Hold attack again and you leap after them into a **juggle state**. Press the landing button to come down on the enemies below, or to drag the launched enemy down with you (a dive-slam, see 1.6).
- **Level 3: a beam fired from the blade.**
- **The beam's follow-up:** if the beam hits, another attack input takes you behind the enemy so fast it's almost a teleport (but it isn't one). If the beam left them low enough, you get a quick finisher; otherwise you launch them into the air. SETTLED
- **Beyond:** no ceiling is the rule; later levels are OPEN.

### 3.2b Just-time continuations · SETTLED (details OPEN)
After an attack lands, pressing the right input at exactly the right moment chains into another attack. It's a timing read on offence, the same skill as the parry. This echoes Ashina's "Flash Counter" idea (a chain of up to six just-timed chases). Which attacks chain, into what, and how the timing is shown are OPEN.

### 3.3 A heavy-attack button? · SETTLED: no
The charged attack *is* the heavy attack (pillar 10), and every face button and bumper is already taken. Revisit only if a spare input turns up.

### 3.4 Air combat · SETTLED
- Launch, follow up, keep it going. Once the basic air string ends, **abilities** extend it, so you stay up until the ability gauge runs dry.
- **Later:** a mechanic that gives near-infinite abilities for a short time, for extended air play.

### 3.5 Finishers · SETTLED
- Opened enemies can be finished with a contextual finisher.
- Finishers **never lock you in:** you can cancel out at any moment, which leaves the enemy alive at 1 HP if you cancelled at the last second.
- You can be hit during a finisher.

### 3.6 Environment · SETTLED
Knock enemies into walls and off roofs. There are **no invisible walls**, and no throwable objects.

### 3.7 Weapons · SETTLED
One sword per hero. (A buster sword was a wish, but it doesn't fit deflection.)

### 3.8 Damage numbers · SETTLED
On by default, optional off. Numbers scale without limit. Big Counters produce absurd numbers on purpose.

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
- **You can always parry. Nothing ever locks it out.**

### 4.2 No telegraph markers · SETTLED
The glints are removed. You read the enemy's body and its sounds, and the player learns the hard way. Consequences:
- Animation quality and readable wind-ups become the whole telegraph.
- Audio tells matter more.
- Unblockable blows get a very subtle sound cue, and an animation that implies more power than usual. SETTLED

### 4.3 Guard · SETTLED
Hold parry to guard. It covers the front, takes chip damage, and heavy blows break it.

### 4.4 Parry-only blows · SETTLED
Some blows can be parried but never blocked. You learn them from a very subtle sound cue and an animation that implies more power than usual.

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
- **Co-op:** replaced by the best non-time alternative, which is a *local* hit-stop and heavy feedback. Research notes in RESEARCH.md; proposal in 18.2.

---

## 5. Health, death and retry

- **Health:** no healing from parries, no healing items, no automatic healing, and no heal on clearing a room. The only healing is the **heal ability**, which spends parries on yourself (or anyone). SETTLED
- **Death costs nothing** beyond the retry. There's no aging and no penalty.
- **Retry at the start of the room** you died in. SETTLED
- **Falling off the level** costs health and returns you to the last firm ground.
- **One-hit death:** an optional setting.

---

## 6. The Counter and abilities

### 6.1 The shared resource · SETTLED in principle, LORE for the names
Parries are the currency. The prototype's words "debt" and "answer" will be replaced once the lore is settled.
- **How to show a count that feels infinite** (PROPOSED, see 20.1). It has to be clear how many you have, and also clear that there's no maximum.

### 6.2 The Counter · SETTLED
- Its own button. Hold to charge, **with no limit on how long**.
- **Minimum 6** stored parries to use it.
- **Tiers:** the tier sets what the Counter *is*. A tier-1 Counter hits only the enemy in front of you; the prototype's Release is roughly tier 5–9. The user has many animation ideas for the forms.
- **Tier names and the ladder:** LORE.
- **A hit while charging:** you lose the charge, **all** your stored parries and your streak.
- **Once released,** the Counter can take damage but can't be interrupted.
- **Co-op:** Counters merge. There are also co-op-only tiers that can only be reached together.
- **There will be several Counters, and every one can be charged.** SETTLED. How they relate to the tiers and stored parries is detailed when we design the Counter list.

### 6.3 Abilities · SETTLED in shape, list OPEN
- A gauge per player, filled by parries and landed hits (parries at about 2:1). Abilities differ per hero.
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
- **Revive:** your partner, once downed, only gets back up if you use the **revive ability** (around 12 parries). SETTLED
- The total number of abilities will emerge as we go.

---

## 7. Controls

- **Gamepad:** PROPOSED (the user trusts my mapping): A jump · X attack · Y Counter · B slide / dive (land) · RB parry and guard · RT dash and sprint · LB abilities (hold) · LT grapple (hold to aim) · R3 hard lock · light stick tilt walks. Fully remappable.
- **Keyboard and mouse** (SETTLED, the user's layout):

  | Key | Action |
  |---|---|
  | WASD | Move |
  | Space | Jump and double jump |
  | Shift | Dash, sprint and dodge (hold to charge the sprint) |
  | C | Slide. In the air: tap to slide on landing, hold to dive |
  | R | Grapple (hold to aim, release to fire) |
  | Middle mouse | Hard lock |
  | Left Alt | Toggle walk and jog |
  | Esc | Pause |
  | Left click | Attack |
  | Right click | Parry and guard |
  | Q | Counter (hold to charge) |
  | E (hold) | Open the ability menu |
  | Mouse scroll | Choose an ability, then choose a target |
  | F | Interact. In the menu: tap to use now, hold to charge |
  | Arrow keys | Switch between the heroes |

  Every mouse input also gets a secondary keyboard binding.
  - **Choosing a target** is FF7 Remake's model: pick an ability, and you get a list of the targets it can currently reach (yourself, your partner, enemies). Scroll to choose. **Tap F** to use it at once, or **hold F** to charge it. While the menu is open, F never interacts with the world.
- **Controllers:** all (Xbox, PlayStation, Switch Pro, generic).
- **Hold or toggle** for sprint, guard, lock and aim: all configurable.

---

## 8. Enemies

- **Keep** ronin, gunner, brute, dancer and caster, with tweaks to come.
- **New types, elites, and whether they're human or supernatural:** LORE / later.
- **Enemies per room:** found in testing.
- **No cap on how many attack at once.** Whatever is coming, parry it.
- **The guard** (SETTLED): enemies block basic attacks, and mashing gets you deflected and countered. Parries crack their posture. Opened enemies fall fast. A small posture bar is shown.

---

## 9. Bosses

- **How many:** found in testing. If one isn't hard enough, add a second.
- **Phases:** yes, sometimes as many as five, each with a short intro scene.
- **The one-hit boss:** very obvious attacks, plus **one very quick, randomly timed attack**. Parrying it gives **100 parries' worth** to the gauge. It has a lot of health: two or three tier-10 Counters before it goes down.
- **The barrage boss** (the Akaza fight): yes.
- **Kagerō:** LORE.

---

## 10. Hazards and the environment · SETTLED
- Hazards are level-dependent: lightning, debris, artillery, gusts, collapses, and more. **Be as creative as possible here.**
- Every hazard can be parried; see 4.6.

---

## 11. Levels and structure

- A linear story in distinct levels, following Sifu's level philosophy. **SETTLED**
- **Level count and locations:** LORE. A club-like level is settled. Night One's place is undecided.
- **Length:** about 30 minutes per level.
- **Inside a level:** shortcuts, small branches, and **secret rooms with bonuses or powers**.
- **A set piece in every level.**
- **Chapter select** with per-level records, modelled on Doom Eternal (see RESEARCH.md).
- **Arcade mode** stays.
- **No difficulty modes and no New Game+.**
- **Tutorials:** a **separate tutorial mode**. Nothing is taught mid-game (the prototype's in-game prompts will go).

---

## 12. Progression · OPEN (needs its own session)

- **Not everything is available from the start.** The movement kit and the "insane" systems unlock over the game.
- **Unlocking** needs a currency or system of some kind. Collectibles will probably play a part, and so will the secret rooms.
- **Stats:** the user loves stats; how they'd work is open.
- **No gear. No cosmetics.**

---

## 13. Story and world · LORE

The lore session is running in `LORE.md`: its constraints, the starting pitches, and the questions. The name **Counterstance** is settled.

---

## 14. Co-op

- **Two players, online only.** There's no split screen, at least for now. SETTLED
- **Timing:** co-op comes much later, once the single-player basics are done. SETTLED
- **Kept:**
  - cover (parry a blow aimed at your partner);
  - your Wall protects your partner;
  - Counters merge, with co-op-only tiers;
  - relay;
  - **the downed state:** a downed player gets back up only when their partner uses the **revive ability** (around 12 parries). This replaces the earlier "parry from your knees" idea;
  - both down means a retry.
- **No time effects in co-op,** with co-op alternatives (18.2). SETTLED
- **Join and leave** at any time. The players push each other softly.
- **A merged camera** maybe for cinematics.
- **HUD:** a small view of your partner's status.

---

## 15. Solo: the AI partner · SETTLED

- The second hero is **always present**, controlled by an AI.
- **You can take control of either hero at any time,** FF7 Remake-style. Control passes over mid-action, with no tag attack and no cooldown: you pick up exactly where the AI was.
- The AI does **basic attacks and blocks every blow** (it never parries, and never uses abilities or Counters). It can still be knocked down and killed: chip damage, guard breaks and unblockables get through. A downed AI partner needs the revive ability. When the hero you control goes down, control switches to the other hero: both are equally main characters. SETTLED
- **Heroes:** the same moveset, but **one is ranged-focused and one is a close-quarters melee machine.**

---

## 16. Art direction · SETTLED
- **Characters:** the current style: silhouettes with rim light, no faces. Simplicity that looks good.
- **Levels:** Sifu's lighting language, with a palette per level.
- **Player colours and hero designs:** LORE.

## 17. Animation · SETTLED
- **Keep the current workflow:** procedural animation authored as code. No Cascadeur.
- **Pending feedback:** more varied deflects, and heavy parries that look heavy.

## 18. Effects

### 18.1 Principles · SETTLED
- Everything scales procedurally with commitment (pillar 3).
- The strobing lights-out barrage stays as it is.

### 18.2 Co-op alternatives to time effects · PROPOSED (see RESEARCH.md)
- **Local hit-stop:** only the two bodies in the exchange freeze for a few frames. The world and your partner keep running (the Monster Hunter-style approach).
- Punch-in camera, a directional shake, chromatic aberration, speed lines, an audio duck plus a bass hit, and a stronger lights-out. Together these carry the weight a global freeze would.
- **"Slow motion" becomes a visual:** motion trails, afterimages and smeared frames on the slowed character, while the clock runs normally.

## 19. Audio and music · SETTLED
- **All sound effects synthesized. No voice acting.**
- **Music:** made in-house, with remixes or tracks inspired by references the user will provide.
- **Dynamic music:** the club level's music syncs to the fighting.

## 20. HUD, UI and menus
- **HUD:** health, streak, stored parries, ability gauge, target posture, a small partner view, and damage numbers. SETTLED for now.

### 20.1 Showing an endless count · SETTLED
1. **The number itself is the hero:** big numerals that get heavier (weight, size, glow) as they grow. Never a bar, because a bar promises a maximum.
2. **A ring that fills and laps:** one lap for every 6 parries (the Counter minimum). Each full lap leaves a stacked band in a new colour, so the count visibly piles up without a cap. Past about ten bands, the stack compresses into a band marked ×10.
3. **It shows on the body:** the **sword glows** and the aura grows brighter with the count, so you can read it without the HUD.

SETTLED: all three together.
- **Title screen:** minimal, like Sifu's. SETTLED, not built.
- **Pause menu:** resume, restart room, options, quit. SETTLED
- **A separate tutorial mode.** SETTLED

## 21. Difficulty and options · SETTLED
- **One difficulty,** plus the one-hit-death option.
- **No assist mode and no colour-blind options yet.**
- **The strobe stays** as it is.
- **Options for shake and effects,** which can go down to calm or up to crazy.
- A one-line photosensitivity notice at first boot. It isn't a setting. SETTLED

## 22. Platforms and tech
- **Web tech** (Three.js, WebAudio). SETTLED
- **A custom ultra-light wrapper, purpose-built for high-fidelity web games** (controller drivers and input handling done properly, which general-purpose wrappers don't do well), so the game launches like a native app on every platform. SETTLED as a goal; how to build it is later.
- **Stay on JavaScript and the web:** LLM-driven development does its best work there. SETTLED
- **Performance target:** at least **120 fps on hardware like an iPhone 15 Pro**. That's a benchmark, not a platform; the platforms are Mac and Windows. SETTLED
- **Co-op:** much later. Single-player basics first.
- **Steam, achievements, cloud saves, price, release date:** not our concern now.
- **The team:** the user and Claude.

## 23. Glossary
- **The chain:** a blow within 0.3 s of a parry is answered too.
- **The Wall:** answer the front of a barrage and everything after it is answered while it lasts.
- **Lights out:** the world's light cut on every parry.
- **Stored parries:** the currency ("debt" in the prototype; the name is LORE).
- **The Counter:** the tiered, uncapped payoff, charged by holding.
- **Rust:** the short lockout after a missed parry.
