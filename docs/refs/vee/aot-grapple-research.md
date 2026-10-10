# Vee's hook, the Attack on Titan way: research (CS-186, 2026-10-10)

The user, 2026-10-10: "do your research in extreme depth with the aot grapple hook, I have very high hopes for Vee's grapple hook".
2026-10-07: "I do wanna redo Vee's hook too, make it work more like the attack on titan games". The catch cut, Levi's way (CS-137,
merged): "he grapples a guy from a distance, launches himself into the guy and uses his blade with his iconic grip style to cut
through the guy". Vee: a katana, reverse grip in combat, "high jump dive girly", elegant like 2B.

Nothing in the game was changed. This file is research and proposals only.

**How to read the marks:**
- **[V]** verified from a primary source: the game's own code (decompiled or open source), an official manual or site, or a
  developer's own talk (transcript).
- **[S]** secondary: reviews, fan wikis, guides, forum posts, player videos. Probably right; not authoritative.
- **[U]** unverified: my memory of the anime or games, or my inference. Check it before building on it.

---

## 0. The short version

1. **There are three different physics models behind "ODM", and they feel nothing alike:**
   - **Pull** (Koei Tecmo's games, Titanfall, Pathfinder, our grapple today): the line drags you to the anchor; you steer around it.
   - **Pendulum** (Spider-Man, from 2004 to Insomniac): gravity swings you under the anchor on a taut rope. Insomniac hides about
     eight "cheats" inside it so it feels right.
   - **Orbit**, the fan game's secret (Attack on Titan Tribute Game, "AoTTG", 2013, and its successor AoTTG2): with gas held, your
     **speed is never lost, only turned**. Every physics tick, your velocity is rotated to lie almost tangent to the line, and its
     magnitude is kept plus a little. Reel in turns that speed toward the anchor; reel out turns it away. Damage is 10 × your speed
     at contact. I read this directly in the code (§2). It explains why players call AoTTG's hook "insanely smooth": speed is a
     resource you keep and steer, never one you pay again.
2. **Koei Tecmo's games are assisted.** You lock on to a body part, one button fires the anchor at it, the stick circles it, and
   attack reels you in and strikes. Damage depends on distance and acceleration (a minimum run-up), and a boost right before the
   strike adds to it. The official manual says holding the wire button "automatically shoot[s] out the wires again" so you travel
   without aiming. Reviewers loved the feel and hated the camera in tight streets, the resource refills and the repetition (§1).
3. **The anime's ODM (Arifumi Imai) is parkour-real momentum with stylised peaks.** The body hangs from the hips, legs together, and
   a burst of gas sits on every change of direction. Levi's cut is a reverse-grip spin about his own flight line that passes
   *through* the target. Speed is shown by leaving the frame. The scene the user means is in S3 ep. 2 ("Pain", 2018): Levi hooks one
   of Kenny's men, comes in on the line, and cuts the others apart before they can reload (§4).
4. **Two problems with our world** (§7): our arenas are low (the playground's structures are 1.6-5.2 m, lamp posts 3.4 m), and a
   pendulum needs height. The levels are better: towers drop to −60 m with gaps between roofs, which is very good ODM ground. Second,
   our camera may never turn by itself, and Insomniac's swing camera depends on doing exactly that. Roll, FOV, follow distance and
   where the body sits in the frame can do the work instead.
5. **Proposals** (§8), each behind a Try options row beside today's Pathfinder grapple, which stays (approved: "soo good, it's
   beautiful"):
   - **B "Wings"**: AoTTG's orbit model with one line, gas on Space, and attack held to reel in and strike. Highest skill ceiling.
     My first pick to build.
   - **C "Flight"**: Koei's hold-to-travel combined with Insomniac's assisted pendulum. Two lines alternate so speed carries from
     anchor to anchor. Best for the levels and for phones.
   - **D "Hunt"**: Koei's lock-on combat. Anchor to the enemy, circle it with the stick, attack to reel in and strike, then chain to
     the next enemy. One button on touch.
   - **A separate row, "The catch cut: Levi's pass"**: hook an enemy, ride the line in, spin in reverse grip and cut *through*,
     keeping your speed. It works with any of the grapples.

---

## 1. Koei Tecmo / Omega Force: *Attack on Titan* (2016; *Wings of Freedom* in the West), *Attack on Titan 2* (2018), *Final Battle* (2019)

### Controls and the loop
- **Two modes [V]:** in Movement mode, wires "attach to walls or Titans and enable you to move as the wires are reeled back in".
  **Holding the wire button "automatically shoot[s] out the wires again"**, so you keep moving without aiming. Near a Titan, a marker
  appears and you switch to Combat mode. ([Xbox manual, AoT 2016](https://dlassets-ssl.xboxlive.com/public/content/3c60755a-2142-4051-8100-3e88110b0104/GameManual/3509302d-7bca-4f77-be94-685768eb65d9/en-US/index.html))
- **Anchor aim is automatic in travel [S]:** "The game automatically uses the anchor on buildings, trees or whatever for you" ([Steam thread](https://steamcommunity.com/app/449800/discussions/0/350542683189932905/)).
  "Does a fair job of anticipating where the player would want the anchors to latch" ([Kotaku](https://kotaku.com/the-attack-on-titan-game-has-one-job-and-it-does-it-pr-1785824303)).
  AoT2: "you just hit square and the game aims and launches accordingly" ([GamingTrend](https://gamingtrend.com/feature/reviews/dismember-the-titans-attack-on-titan-2-final-battle-review/)).
  A long anchor makes you "swing downwards a bit before you start to retract and gain speed" (Steam thread above).
- **Combat (AoT2, PS4 layout) [S]:** R1 locks on; the right stick picks a part (four limbs or the nape); Square anchors to it;
  the left stick moves you around it; X boosts "towards the anchored spot" for more damage; Triangle strikes, and "you'll need to
  press it before you collide". An object or another Titan in the way and "you will lose your line"; "excessive boosting or rotation
  weakens your hold" ([player.one](https://www.player.one/attack-titan-combat-guide-how-subjugate-titans-ease-553150), [Koei Tecmo wiki](https://koeitecmo.wiki/wiki/Attack_on_Titan)).
  Flicking the right stick up twice always targets the neck ([GameFAQs thread](https://gamefaqs.gamespot.com/boards/217645-attack-on-titan-2/77933077)) [S].
- **The orbit loop [S]:** "fire an anchor into a Titan's targeted body part, orbit that part until you find the right vector of attack,
  then reel yourself in to deliver a blow" ([GameWatcher](https://www.gamewatcher.com/reviews/attack-on-titan-wings-of-freedom-review/12659)).
- **The rules of the strike [V]** (manual):
  - "If you don't try to circle the body part, you approach it automatically after firing the anchor."
  - An attack fails "if you are too far away, or if you have insufficient acceleration"; "you must be at least a certain distance
    from a body part in order to accelerate towards it".
  - "Attacking after a Boost Dash ... will enable you to inflict massive damage."
  - **The anchor meter**: it "depletes as you swing about the body part" and goes blue → yellow → red; empty, the anchor lets go.
    Circling and boost-dashing make it detach sooner.
- **What sets the damage [S/V]:** the character's strength, distance to the target, strike speed and gear strength ([Koei Tecmo wiki](https://koeitecmo.wiki/wiki/Attack_on_Titan)).
  Damage also depends on hitting "a directional sweet spot" ([Nintendo Everything, Final Battle hands-on](https://nintendoeverything.com/aot2-final-battle-producer-demos-new-features-secrets-more-our-hands-on-impressions/)).
  Hitting the wrong part "will barely do any damage, and moving around too much will slow you down, which also does less damage" ([Gamereactor](https://www.gamereactor.eu/attack-on-titan-wings-of-freedom-review/)).
- **Body parts [V]:** each limb and the nape has its own health; a limb is severed after enough hits; severed legs drop the Titan so
  the nape comes in reach. "Locking Titans down and restricting their movements is the key" ([official system page](https://www.koeitecmoamerica.com/attackontitan/system.html)).
- **AoT2 additions [S]** (pre-release coverage, so the final rules may differ):
  - **Hook Drive:** an air jump just before a Titan's blow lands is an evasion; striking out of it is "a powerful finishing blow".
    Players found it inconsistent: "a bonus to take when it happens" ([Steam thread](https://steamcommunity.com/app/601050/discussions/0/1698294337778681059)).
  - **Sneak Attack:** hold target for a scope view, line up, press attack to "charge towards your prey at breakneck speed", then press
    again at the right moment for a huge hit. It works from a Titan's blind spot, with a detection gauge ([GoNintendo](https://gonintendo.com/stories/296168-attack-on-titan-2-another-round-of-characters-info-on-gameplay), [RPG Site](https://www.rpgsite.net/news/6694-learn-about-the-battle-system-in-attack-on-titan-2-in-a-new-trailer)).
  - **Levi's skills (player video) [S]:** the "spinning slash" "is distance related, so make sure to have a decent distance when
    anchored", and boosting midway cancels it. "Wings of Freedom" lets you "successively attack a Titan up to six times" by pressing
    attack again right after each hit, and you can hop Titan to Titan the same way ([YouTube: How to Kill Titans like Levi, AOT 2](https://www.youtube.com/watch?v=caA9qIKb_HQ)).
  - **Final Battle:** "Control Assist" simplifies attacking Titans to one button, "added in response to players who were discouraged
    by the complex control scheme"; guns ("one-handed shooting" while anchored); the Thunder Spear ([official feature page](https://www.koeitecmoamerica.com/attackontitan2/finalbattle/feature.html) [V], [Nintendo Everything](https://nintendoeverything.com/aot2-final-battle-producer-demos-new-features-secrets-more-our-hands-on-impressions/) [S]).
- **Gas and blades [V]:** gas is spent on every anchor and every boost. With no gas, anchors still fire but you "can't propel
  [yourself] or attack effectively". Blades dull with each hit; when they're dull, damage is "drastically reduced". Refills are items
  or supply soldiers (manual; [Koei Tecmo wiki](https://koeitecmo.wiki/wiki/Attack_on_Titan)).
- **Numbers:** almost none are published. Players quote anchor range in the gear stats: "about 90", a top set at 170, against
  about 150 for the sneak attack (units unknown) ([Steam](https://steamcommunity.com/app/601050/discussions/0/1698294337778681059)) [S]. One
  achievement is "1 minute of omni-directional movement without landing" ([Koei Tecmo wiki](https://koeitecmo.wiki/wiki/Attack_on_Titan)) [S].
  That tells you the design wants long unbroken flights.

### What players and reviewers said
- **Praised [S]:**
  - The feel: "fast, fluid, and fun" mid-air combat, with traversal speed compared to "the best 3D Spider-Man games" (GameWatcher).
  - Precision at high speed (Stevivor).
  - Taking down a Titan "without touching the ground" (GameWatcher's top moment).
  - "Fairly good auto-aim" (Gamereactor); "truly exhilarating" long traversal (Nintendo Life).
- **Complained [S]:**
  - The camera in tight spaces: "a complete mess" (Gamereactor); it "often takes too long to correct itself" ([Nintendo Life](https://www.nintendolife.com/reviews/nintendo-switch/attack_on_titan_2)); it gets stuck (GameWatcher).
  - Detaching by moving too much (Gamereactor). The controls feel "very unintuitive at first" with weak tutorials, and "admittedly
    limiting" without assist (Nintendo Everything).
  - Resource refills that take seconds out of the action (GameWatcher, GamingTrend).
  - One attack button, so it gets repetitive (Gamereactor and most reviews).

### What it gives Vee
- A **lock on, anchor, circle, strike** loop that is playable on a pad and a phone.
- **Hold to travel** (the line re-fires by itself at the next anchor).
- **The minimum run-up**: too close and the strike fails, which pushes you to circle out and come back in.
- **Boost before the strike for damage**: a skill beat that is a press, never automatic.
- **The anchor meter**: circling isn't free, so you can't hover forever.
- **Chaining kills** ("Wings of Freedom").

Leave out its resource refills, its slow-motion "Focus Time" (rules 2 and 4), and its camera's auto-correction (rule 5).

---

## 2. Attack on Titan Tribute Game (Feng Lee, 2013) and AoTTG2: the code itself

The original was a free Unity browser game. Its decompiled source lives on in mods (RC Mod and others), and the community successor
AoTTG2 is open source. I read the hook code in both: the RC Mod's `HERO.cs`, `Bullet.cs` and `TriggerColliderWeapon.cs`
([RCMod HERO.cs](https://github.com/rc174945/RCMod/blob/HEAD/Scripts/Human/HERO.cs), [Bullet.cs](https://github.com/rc174945/RCMod/blob/HEAD/Scripts/Human/Bullet.cs), [TriggerColliderWeapon.cs](https://github.com/rc174945/RCMod/blob/HEAD/Scripts/Human/TriggerColliderWeapon.cs)),
and AoTTG2's `Human.cs` ([Aottg2-Unity4](https://github.com/AoTTG-2/Aottg2-Unity4/blob/HEAD/Assembly/Scripts/Characters/Human/Human.cs)). AoTTG2 keeps the same
model almost line for line (`FixedUpdatePivot`). Everything in this section is **[V]** from that code unless marked. Units are Unity
units, roughly metres. The physics tick is assumed to be Unity's default 50 Hz [U].

### Controls [S] ([fan wiki binding list via search](https://attack-on-titan-tributegame.fandom.com/wiki/3D_Maneuvering_Gear))
- Q: left hook. E: right hook. Space: both hooks. Scroll down: reel in. Scroll up: reel out. Shift: gas. WASD: steer (air
  acceleration while gassing). Mouse: aim with a crosshair; left click: attack. A double-tap of a direction is a gas burst dodge ([AoTTG Lobby tutorial](https://aottglobby.blogspot.com/2016/12/maneuvering-tutorial-part-i.html)).
  (In the code, the gas input is named `Jump`.)
- **A hook stays out while its key is held** (`QHold`/`EHold`). Let go and it releases, but never sooner than **0.3 s** after firing.
  Holding a hook also drains gas.

### The hook in flight
- It is fired along the camera ray to whatever is under the crosshair: the ground layer or a Titan's hitbox.
- Speed: `dir × 3` per tick × 50 = **150 u/s**, plus your own velocity projected onto the throw (unless you're moving backwards
  relative to it).
- It lives **0.8 s**, which gives a range of about **120 u**. The crosshair turns "in range" at **≤ 120 u** and shows the distance.
- **Single hooks aim exactly at the crosshair.** Both hooks fan out either side of it, by 5% of the distance (≤ 50 u) or 30%
  (beyond), so a double hook makes a V whose middle is the crosshair point.
- The line in flight is drawn as a wobble; taut, it is 2-6 points with random jitter of `(len^0.3 + speed) × 0.0015`, sagging slightly
  with gravity and trailing your velocity. On release it shrinks in width and vanishes over about 0.5 s.

### On the line: pull, brake, orbit (the heart of it)
Every physics tick, for each hooked line:
1. **Pull:** a constant force toward the anchor. With mass ≈ 0.5 that is about **40 u/s²** whether one hook or two are in (a single
   hook doubles its force to match two).
2. **Brake:** if you're moving away from the anchor (the angle between your velocity and the anchor > 90°), add an acceleration of
   **−2 × velocity**. Without gas, you're reeled in and damped; there is almost no free pendulum.
3. **Orbit, with gas held and moving away from the anchor:** the pull and brake are skipped, and instead
   ```
   newSpeed = |v| + 0.1                       // every tick: about +5 u/s per second [U: assumes 50 Hz]
   dir = RotateTowards(toAnchor, v, 1.539 rad × (1 + reel), ...)   // reel clamped to −0.8..+0.8
   v = normalize(dir) × newSpeed
   ```
   With no reel input, your velocity is set to **88° from the anchor**: almost tangent, so you orbit and very slowly tighten.
   **Reel in fully** (−0.8) and it is **17.6° from the anchor**: you fly almost straight at it **at full speed**. **Reel out** (+0.8)
   gives up to 158°, spiralling out. With both hooks in, the pivot is their midpoint.
   **Speed is never lost; it is only turned.** That is the whole secret of the fan game's feel.
4. **Gravity:** 20 u/s², **halved (10) while a hooked anchor is above you**.
5. **Air steering with gas** (no hook pivoting): acceleration in the stick's direction of about `ACL/10 × 2`, so 15-30 u/s² across the
   characters' stats.

### Damage, and the "Levi" skill
- **Nape damage = 10 × (your velocity − the Titan's velocity), at least 10.** The blade must reach the nape **from within 70° of
  straight behind** (`checkIfBehind`).
- The speedometer option shows damage directly as speed ÷ 100 "K". A 1,000-damage nape cut means a closing speed of 100 u/s.
- **Field of view:** above 10 u/s it eases toward `min(100°, speed + 40°)` (base 50°). Wind streaks appear above 80 u/s.
- **Levi's skill** (`attack5`, cooldown **3.5 s**):
  - Fires a fast right hook (250 u/s, "levi mode", the cable drawn as a spiral) at the crosshair and adds +5 u/s up.
  - Plays a spin attack at 1.85× speed, looping 3 times.
  - At 40% of the animation it gives an **impulse of 13 toward the hook point** plus 2 up, with a forward push of 200 between 40% and
    61%. The blade is live from 35% to 50% of each loop.
  - In other words: **hook the target, launch into it while spinning, and cut on contact**. That is the user's Levi catch, and the
    fan game's designer built it as a skill.

### What players learned [S]
- **Critical reeling:** reel in "the instant the hook strikes an object", and you turn 30-45° and gain speed ([AoTTG Lobby](https://aottglobby.blogspot.com/2016/12/maneuvering-tutorial-part-i.html)).
  The code shows why: reeling rotates speed you already have.
- **Hook the nape, then orbit [S]:** "hook onto it then don't let go, get momentum to spin around the Titan, reeling out a bit, then
  prepare your sword, hold reel in and turn the swing" ([YouTube: AoTTG2 guide for absolute beginners](https://www.youtube.com/watch?v=Ux_QHBp_ZXI)).
  Aim "around the chin up to the nose", move sideways, hook, "hold your attack and reel in the moment you see the nape".
- **Speed versus control [S]:** "the faster I go the more uncontrollable it is until eventually I crash"; "reeling into a nearby object
  you will crash"; reel out first to set up the reel in. "Pre-aiming": keep the crosshair where the target will be (same video).
- The Unity forum's verdict on the feel: "insanely smooth and satisfying" ([Unity Discussions](https://discussions.unity.com/t/attack-on-titan-tribute-game-grapple-mechanic/834546)) [S].

### What it gives Vee
- The **orbit**: speed kept and redirected.
- The **reel as a steering wheel for speed**: in = dive at it, out = widen.
- **Damage from closing speed**, and **from behind**.
- **Hold the key = stay on the line.**
- An **FOV that follows speed**.
- **A Levi skill that is hook + impulse + spin**, with numbers to start from.

---

## 3. Other ODM games, and the swingers to compare against

### 3.1 Roblox: Attack on Titan Revolution (2024-26)
- **Keys [S]:** Q and E fire the left and right grapples at the cursor (scenery or Titans); Space boosts with gas while hooked
  ("boost without a hook is just a hop"); left click attacks; R reloads blades
  ([Droid Gamers](https://www.droidgamers.com/guides/attack-on-titan-revolution-controls-guide/), [AoT Paradis wiki guide](https://attackontitanparadis.wiki/guides/controls/)).
- **Mobile [S]:** two ODMG buttons, one hook each; tap the active one again to unhook. Console: the triggers are the hooks (same guide).
- **"Momentum tech" [S]** ([YouTube](https://www.youtube.com/watch?v=4Yaj92pCLbQ)):
  - Speed is damage, and "if we're ever not holding down the Boost button then we're going to be decelerating".
  - So the expert keeps **both hooks overlapping**: place the next hook before releasing the last, "a good few frames of both hooks
    being placed", and never let go of boost.
  - "Using a flip is going to cancel all of our momentum." Overshooting is the risk.
- **What it gives Vee:** chaining anchor to anchor without losing speed needs an overlap window; a boost that only works on a taut line.

### 3.2 Guedin's fan game (Unreal Engine 4) and the UE5 prototypes
- **Guedin's game [S]:** a free co-op UE4 project with a counterattack: dodge a Titan's blow and you can counter and disable a limb.
  The physics were rewritten for multiplayer. No published ODM detail ([ModDB](https://www.moddb.com/games/guedinaot)).
  (I found no "Guedes" or Kickstarter game; this is probably the one meant.)
- **Caue Rocha Pereira's UE5 prototype [S]:** "physics forces, impulses, and mathematical calculations" to swing, "gain speed, and find
  the optimal angle to strike". It has a slow-motion kill, which we wouldn't use (rule 4) ([80.lv](https://80.lv/articles/attack-on-titan-s-iconic-aerial-combat-recreated-in-unreal-engine-5/)).

### 3.3 Attack on Titan VR: Unbreakable (2023-24), and Windlands
- **Controls [S]:**
  - Pan the reticle over a surface or creature, press grab, and **make a pulling motion** ([CGMagazine preview](https://www.cgmagonline.com/articles/previews/attack-on-titan-vr-unbreakable/)).
  - Both grapples on one point plus the stick held sideways swings you round it (Auganix).
  - Moving the stick mid-flight fires the gas jets to steer; clicking the sticks gives a brief boost; gas refills slowly
    ([Mixed](https://mixed-news.com/en/attack-on-titan-vr-hands-on-meta-quest/)).
  - It works "similar to the grappling hooks from the Windlands series"; you lock on to the neck and retract, with "red indicating
    full strength" ([Road to VR](https://www.roadtovr.com/hands-on-attack-on-titan-vr-early-access/)).
- **Comfort [S]:**
  - The manga-style speed lines around you in flight make it "a really comfortable experience" (Road to VR).
  - Wind lines and camera vibration can be turned off; snap turn only; surprisingly, no vignette ([UploadVR review](https://www.uploadvr.com/attack-on-titan-unbreakable-review/)).
- **Verdict [S]:** the grapple and blade feel is the best part; the campaign is repetitive (UploadVR, Siliconera).
- **Windlands [S]:** reviewers found it sickening without its comfort options, and its sequel smoother. Hard mode lets hooks bite only
  greenery; easy mode bites anything ([Twinfinite](https://twinfinite.net/reviews/windlands-review/)). This is a reminder that what
  you can hook is a difficulty dial.

### 3.4 Marvel's Spider-Man (Insomniac, 2018): the assisted pendulum, from the developer's own talk
Doug Sheahan, "Concrete Jungle Gym: Building Traversal in Marvel's Spider-Man", GDC 2019 ([YouTube](https://www.youtube.com/watch?v=OEaGEaCUq3g), [GDC Vault](https://gdcvault.com/play/1026422/Concrete-Jungle-Gym-Building-Traversal)).
I read the full auto-transcript. All of this is **[V]**:
- **The player picks a direction, the system picks the point.** "We wanted players really just thinking about where they wanted to go
  rather than where they were attaching." The stick sets intent.
  - Raycasts failed: lines are often over 50 m, and even a dense fan of rays left "20 meter gaps at full range". They missed
    flagpoles, trees and, worst, **corners, "often the optimal swing points"**.
  - So buildings are wrapped in box volumes. The stick direction plus an **ideal slope and line length** gives an ideal point. On each
    nearby face they take the closest point and the ray point, blended by how the input lines up with the face normal, then nudge
    it toward the ideal slope "to give the player a more consistent rhythm".
  - **Scoring:** face normal against input, angle to the input, range against the ideal length (falling off either way), slope
    against the ideal, a corner bonus when it helps a turn. It's a weighted sum; highest wins.
  - *(Our world is all boxes already. This approach drops straight in: the faces and edges of `World.boxes`.)*
- **The physics:** a pendulum with gravity and tension, mass 1, **4 iterations per frame (about 120 Hz)**.
- **The rules that make it fluid:**
  - **No slack lines**: "keeping the line taut at all times" prevents the bounce as a slack line snaps tight.
  - **A line never lengthens once shortened** (it is restored only slowly).
  - **On attach, blend the incoming velocity toward the arc's tangent a little each iteration.** If you just let it play, the
    velocity into the centre shortens the line, you lose the dip, and you get "shot up in the air without knowing what happened".
  - **Steering** is a rotation of the velocity, "more control at the trough, less up at the apexes".
- **Speed:**
  - Streaming needed an average under about **30 m/s**.
  - A horizontal terminal velocity comes from your fall speed, but **your incoming speed is never cut**. Only horizontal speed is
    capped.
  - **On the upswing, gravity varies with speed and position on the arc**, so release timing is consistent and "more swings move
    through the full range of release points".
- **The invisible assists ("well, you cheat"):**
  1. **The pivot moves.** The simulation's pivot shifts away from the wall so you swing straight down the street, while the visible
     anchor stays on the wall. It blends back on turns. Without it, players zigzag and can't swing straight.
  2. **The pivot rises.** It is secretly raised above the building's edge, so a line is allowed even near the roof. "Player awareness
     of this was actually almost zero."
  3. **Cone checks ahead** nudge you left or right and damp oversteer near gaps, for a feeling of "just made it".
  4. **The line shortens slowly** to clear a building ahead.
  5. **A swing floor**: the downswing's vertical motion is scaled to keep you above the ground.
- **Letting go:** release (simple, quick follow-up) or jump (higher, faster, acrobatic). Release low for speed, late for height.
  - Their first, metric-driven release (fixed jump heights per release point, done by changing gravity) felt "too heavy"; people
    online said "the swinging looks slow".
  - A **free release** with fixed gravity, where only your line speed matters, gave "an immediate increase in fun factor".
- **Animation:**
  - The arc is split into a downswing and an upswing, driven by the swing's progress.
  - A **kick at the trough** is timed by estimating time-to-trough so it plays at full speed. Time-scaled kicks looked sluggish.
  - Partial animations align the body to the line.
- **Camera** (a reminder that our rule forbids some of it):
  - A velocity-following camera swung around "incessantly", feeding back into camera-relative controls in a "death spiral". They
    moved to a boom the player drags.
  - **Pitch follows the arc**: flattened on the downswing so you see the horizon, exaggerated on the upswing.
  - **The character moves down and up in screen space** through the swing.
  - **Roll** on turns, scaled by line angle and turn speed, with an option to reduce or remove it "due to motion sickness concerns".
  - FOV is driven by speed. Sudden changes go into **follow distance** instead ("you don't want to bounce field of view around too
    much"). **Explosive moves spring the camera back**, then it catches up.
  - **One unified camera model across all moves.** Per-move cinematic framing "muddle[d] the perception of speed".
- **Also [S]:** the game director: it should feel like "swinging, not flying"; smoothing the connections between moves (swing into
  wall-run and off again) made a "huge difference" ([Game Developer](https://www.gamedeveloper.com/design/don-t-mean-a-thing-if-you-ain-t-got-that-swing-in-i-spider-man-i-)).

### 3.5 Spider-Man 2 (Treyarch, 2004) and Energy Hook: Jamie Fristrom's method [V]
From his own tutorial ([Tuts+](https://code.tutsplus.com/swinging-physics-for-player-movement-as-seen-in-spider-man-2-and-energy-hook--gamedev-8782t)):
- **Predict, collide, constrain, then fix the velocity:**
  1. Test position = position + velocity × dt.
  2. Raycast and pull it back to any hit, about 1 unit off the surface.
  3. If it is beyond the tether length, project it back onto the sphere around the anchor.
  4. velocity = (test − position) / dt.

  This gives sliding, not bouncing, along walls and along the rope's sphere.
- An elastic line tightens as you approach (length = current distance); a springy one moves its current length toward a desired one.
- **Ground clearance:** if the anchor is too low, shorten the tether toward a desired length, never in one frame.
- **Wrapping:** raycast along the rope each frame and add a new anchor at any hit. Spider-Man 2 used three distance tiers: too close
  breaks the web, middle wraps it, far passes through.
- **Feel tips:** keep it physical and avoid canned animation that kills momentum; play a flip when you hit a wall so it reads as
  deliberate; push the body off walls at speed; reward clean swings.

### 3.6 Others, briefly
- **Titanfall 2's grapple [S]:**
  - Pulls you along the line. Looking below the anchor swings you down for speed.
  - Jump jets work while hooked, so you can jump over the point and sling forward.
  - **Jumping as it bites** puts you in the air and moving as the pull starts (the "slingshot").
  - The line drops if the anchor leaves your line of sight. You can't shoot while pulled, but can melee.
  - On an enemy, you're both pulled together ([Titanfall wiki](https://titanfall.wiki.gg/wiki/Grapple)).
  - Our grapple's jump-on-bite arc already does this.
- **Apex Legends, Pathfinder [V/S, in RESEARCH.md]:** pull, or swing when aimed to the side; it snaps past 90° and you keep the
  momentum; jump timing gives an arc; ground slingshots. This is today's approved grapple.
- **Sekiro [S]:** contextual points with a marker that turns green in range; no cost; enemies become grapple targets in some boss
  fights; "use the forward momentum of your landing to perform a powerful sword attack" ([Fextralife](https://sekiroshadowsdietwice.wiki.fextralife.com/Grappling+Hook)).
  A clear "can bite" signal, which we already have.
- **Just Cause 3 [S]:** no set grapple points ("attach the gadget to pretty much any surface"), with grapple, parachute and wingsuit
  feeding each other: "an infinite amount of momentum", since slowing down would be less thrilling ([Destructoid / interviews via search](https://destructoid.com/?p=164472)).
- **Bionic Commando (2009) [S]:** an "excellent swing mechanic" the game never fully used (HEXUS), but "frequently clumsy" control
  (Game Informer). The lesson is that a swing bolted onto a shooter doesn't become the game.
- **Aim assist in general [S]:** select by screen distance to the centre of focus within a limited focus area (a Sony patent); use a
  cone with a short dwell and a minimum and maximum length (Meta's grab guidelines). Players of a grapple game expected clicks next
  to a point to snap to it (via search summary). ([Patent Arcade](https://www.patentarcade.com/video-game-patent/US9295912/game-aim-assist), [Meta: grab specs](https://developers.meta.com/vr/design/grab_specs/))

---

## 4. The anime: how ODM moves in Imai's sequences, and Levi's cut

### What's documented
- **The production called "how to visualize the spatial movement during ODM use" "the most important point"** [S, Japanese Wikipedia
  via RESEARCH.md]. 3D backgrounds and camera, hand-drawn bodies. Imai composes the camera himself.
- **The movement is modelled on parkour**: days of parkour videos, bungee jumping to feel a human flying, GoPro footage for the
  first-person sense of speed ([XD interview](https://exp-d.com/interview/18653/)) [V].
- **Speed is rank**: Levi "uses the full width of the screen, sometimes almost leaving the frame", at "a speed the camera can't keep
  up with". Ordinary soldiers stay centred (XD interview) [V].
- **Levi vs Kenny's squad** (S3 ep. 2, "Pain", 2018): Imai storyboarded the chase and key-animated it alone for about a month.
  "Levi constantly sliding towards and away from the viewer"; fast but "not so nimble that it's impossible to follow" ([Sakuga Blog](https://blog.sakugabooru.com/2018/07/30/attack-on-titan-season-3-02-episode-39-production-highlights/)) [V].
- **The moment the user describes** [S, fan wiki via search]: Levi jumps out of a window, "fires a grappling hook at one of the
  soldiers, using him as a shield against a barrage of shots from the two other soldiers", and "before they are able to reload, Levi
  rushes between them, slicing them apart with his blades" ([AoT Wiki: Pain](https://attackontitan.fandom.com/wiki/Pain_(Episode))).
  Imai's line-art book picks out "he leaps out of a tavern and slashes two of Kenny's men at once" ([blog on the line-art book](https://ameblo.jp/dbfmalivahan/entry-12538758270.html)) [S].
- **Levi vs the Beast Titan** (S3 ep. 54, "Hero", 2019) [S]:
  - A hook punches into the Beast's shoulder and Levi erupts from the smoke.
  - He shreds the arm with a spiralling cut, blinds it, takes its ankles, and cuts Zeke out of the nape ([Den of Geek](https://www.denofgeek.com/tv/attack-on-titan-season-3-episode-17-review-hero/), search summaries).
  - The eyes-and-ankles cut is about **6 seconds** and fills **59 pages** of the line-art book (blog above).
- **The gear, as drawn** [S, [Real Sound](https://realsound.jp/book/2021/10/post-881448.html)]:
  - Gas canisters at both sides of the waist; two wire reels at the back of the waist.
  - A handheld grip fires and reels and doubles as the blade hilt.
  - The harness wraps the thighs and runs under the soles. "The user braces with the leg opposite the loaded wire."
  - The writer's point: a one-sided pull at the waist would tumble a real body, and the drawings convince by showing the strapped
    legs holding a posture against it.
  - WIT called the gear "the hardest thing" to animate (via [Otaku News interview](https://www.otakunews.com/Article/2132/an-interview-with-wit-studio-the-company-behind-the-attack-on-titan-anime)) [S].
- **Levi's reverse grip** [S]: he holds his right sword backhanded, edge out, and "uses his weapon to cut in spinning and circular
  motion" ([FandomWire](https://fandomwire.com/despite-being-the-best-in-the-survey-corps-levis-fighting-style-in-attack-on-titan-is-different-than-anyone-else/)).

### Animatable descriptions [U: from my viewing memory of S1-S3; confirm against clips the user picks, `dev/refs/`]
These are the shapes I'd key, in order through one hook.
1. **The throw:** the anchor fires from the **hip launchers**, not the hand. The head and shoulders snap toward the target a frame
   before the line leaves, and the free hand is often thrust toward it like a pointer. (Vee's line comes from her left hand today:
   `J.haL`.)
2. **The bite and the yank:** as the line goes taut, the body is jerked at the waist. **The knees tuck up** (thighs toward the chest),
   the arms fly back, and the head leads. It lasts one or two frames of compression, then the body unfolds along the line.
3. **Riding the line:** the body **hangs from the hips**, legs **together and slightly bent**, feet forward of the hips, toes pointed.
   At speed it lies almost **horizontal**, blades trailing back along the forearms, hair and cloak streaming straight back.
4. **Gas:** every change of direction is a **short white cone of gas** jetting back from the lower back, opaque at the nozzle and
   gone in a fraction of a second, with a hiss. A long boost is a continuous plume that bends behind the curve you fly.
5. **The arc:** the line pivots the body round the anchor. The **outside leg braces** against the turn ("the leg opposite the loaded
   wire"), and the body rolls into the curve like a motorcyclist.
6. **Levi's spin:** the body horizontal and **rotating about its own long axis** (the flight line), arms out, blades reversed so the
   edges face out, turning the body into a **spinning disc or drill** that passes through the target. On the Beast it's a corkscrew
   that travels **along the arm**. Several turns, each a blade arc. It ends with him **already past** the target.
7. **Leaving it:** the release flings the body on, often into a **flip**, then a landing that skids, with one gas puff to brake and
   the cloak settling. Imai gives the ending "just as much care as the landing and movement dying down" (RESEARCH.md).
8. **The camera:** it moves with the body through a turning city. The body **slides toward and away from the lens**. The fast ones
   leave the frame. Shake only on impacts. GoPro-like first-person passes for speed.

### What it gives Vee
- **One gas puff per change of direction** (we have `gasPuff`).
- **The yank's knee tuck** and **the hips-hung, legs-together ride**, which suits 2B elegance and the "high jump" line.
- **The outside leg bracing in arcs.**
- **The reverse-grip spin about the flight line that passes through.**
- **The far-side exit.**
- **A camera that lets her leave the frame** (lag and follow distance, never a turn).

---

## 5. The swing physics in detail: recipes for movement.js

Units are ours (metres, seconds). `MV.GRAV` = 30 m/s², and our grapple already scales it ×0.7 on the line.

### 5.1 The rope: constraint, spring, or pull
- **Hard constraint (rope):** at full length, remove the outward part of the velocity (we do this now: `vr < 0` at `d >= g.L`), or
  project the position back onto the sphere and recompute the velocity (Fristrom). This is the right default: it keeps speed tangent
  and gives a true pendulum.
- **Spring:** `a = k (d − L)` toward the anchor when `d > L`. It bounces, and slack-to-taut snaps feel bad. Insomniac banned slack
  entirely. Use a spring only for the **visual** line (a short settle on the bite), never the simulation.
- **Pull (reel):** a constant acceleration toward the anchor (ours: `GRAPPLE_PULL` 56; AoTTG about 40 u/s²) plus a shortening rope
  (ours: `GRAPPLE_REEL` 14 m/s).
- **Orbit (AoTTG):** set the velocity's direction from the anchor direction rotated toward the velocity, and keep its magnitude.
  Pure redirection; it needs no rope.

### 5.2 Where the speed comes from
- **Gravity on the arc:** dropping from level with the anchor on a rope of length L gives `v = sqrt(2 g L)` at the bottom. With our
  rope gravity (30 × 0.7 = 21) and L = 12 m, that is **22 m/s** in about 1.2 s (a quarter of a period, `T = 2π sqrt(L/g)` ≈ 4.75 s).
  That is twice the sprint (10.5) and close to Insomniac's 30 m/s average.
- **Reeling in conserves angular momentum** about the anchor: shortening from L₀ to L₁ multiplies the tangential speed by L₀/L₁.
  Reeling from 12 m to 6 m through the bottom doubles 22 to 44 m/s. **This is the "slingshot", and real physics gives it for free**
  if reeling shortens a hard constraint and the speed is left alone.
  - The cost: if you only clamp the outward velocity, shortening the rope removes speed instead of adding it. To keep the gain,
    scale the tangential velocity by L_old/L_new when you shorten (or use position projection plus the velocity fix-up, which
    conserves it naturally).
- **The orbit's trickle:** AoTTG's +5 u/s per second with gas held.
- **Boost:** a gas burst along the current velocity. Koei: a strike right after a boost does "massive damage".

### 5.3 Getting into the swing without whiplash
- The incoming velocity is never tangent. **Blend it toward the tangent over the first 0.1-0.2 s** (Insomniac) rather than snapping it
  or letting the line shorten violently.
- **Jump on the bite** (Pathfinder and Titanfall, built) adds an upward arc, so the pull doesn't drag you along the ground.

### 5.4 Letting go
- **Keep every bit of velocity** (Pathfinder, Insomniac's free release, Just Cause). Our `releaseGrapple` does, and sets `jumpCut`
  so the jump button never cuts it short.
- **A release window, not an automatic snap**, for the swing versions: the player chooses low for distance or late for height.
  Pathfinder's automatic snap past 90° stays in version A.
- **Jump to release** gives more height and a flip (Insomniac, and our `grappleHop`); a plain release keeps the follow-up quick.
- **Variable upswing gravity** (Insomniac): a little lighter while fast near the trough, heavier near the apex, so release timing is
  consistent whatever the line length.

### 5.5 Not snagging on geometry
- **Swing floor:** scale the downswing's vertical motion so the feet clear the ground (Insomniac), or shorten the line toward a target
  over about 0.2 s (Fristrom). Never in one frame.
- **Clear what's ahead:** probe along the velocity (a short cone of 3 rays) and shorten the line or nudge sideways when a box top is
  in the way.
- **Wall contact at speed:** slide along it (constraint plus velocity fix-up) and play a flip or kick-off, so a scrape looks
  deliberate (Fristrom). Our wall-run could take it.
- **Line of sight:** drop the line if it passes through a box (Titanfall), or wrap it at a corner (Spider-Man 2's middle tier).
  Dropping is cheaper and clearer for us.

### 5.6 Finding anchors: aim assist
A plan that fits `World.boxes` and a phone budget:
- **Candidates:**
  - (a) enemies and the partner (their centre; or "parts": above, behind, the legs);
  - (b) **box top edges and corners**, from a list precomputed per level (Insomniac: corners are best; our ledge grab already
    prefers lips);
  - (c) the face under the crosshair (one `World.raycast`, as now).
- **Score** each candidate within range:
  - angle from the screen centre: full marks inside 6°, falling to 0 at 20° on desktop and 30° on touch;
  - distance against an ideal of 10-18 m;
  - **height above you** (an anchor above gives a swing; below is only useful for the Pathfinder ground slingshot);
  - a corner or lip bonus;
  - the stick direction (Insomniac: intent);
  - a −30% penalty for anchors behind the velocity.
  - Then one raycast for line of sight on the winner only.
- **Sticky:** a highlighted anchor stays chosen unless another beats it by 25% (hysteresis), so the marker doesn't flicker at speed.
- **Cost:** rescore at about 15 Hz, not 120. Only enemies within range and box edges within 40 m.
- **Show it:** a small ring on the chosen anchor, in the existing colours (blue in range; pink partner; amber heavy; red light). The
  same ring on touch. "Less is more" (memory): one marker, only while it matters.

### 5.7 Desktop and touch
- **Today:**
  - Desktop: hold X to aim, let go to fire.
  - Touch: the HOOK button with `tGrapple` finds its own anchor (`autoGrapple`), or the context button turns into HOOK.
  - Keys in use: Space jump, Shift dash, C slide/plunge, X grapple, E Counter, Mouse0 attack, Mouse2 parry, and the scroll wheel is free
    [check: I found no binding for it].
- **The phone problem:** "hold to stay on the line" (AoTTG, Koei) occupies the right thumb, which also has the camera, attack and
  jump. The options:
  - **tap to fire, tap to let go**, plus automatic release rules;
  - **gas on the left thumb: the stick at full tilt** (we already have "full tilt sprints", `tSprint`);
  - **attack held = reel in** (right thumb), released = the strike.

  Then a phone player never needs a third thumb.
- **Pad:** the triggers as the hooks are standard (Roblox console, AoT VR).

### 5.8 Co-op
- Each player's line is simulated on their own machine, as all movement is now. Nothing shared, so no clock issue (rule 4).
- **The partner as an anchor** is built (a moving anchor; "heavy", so it pulls you). With an orbit model you could **orbit your
  partner**, a tandem move.
- **The partner must see the line.** I found no hook field in `js/net.js` [U: check how the partner's cable is drawn now]. Sending
  the anchor point and the state is about 16 bytes a frame while hooked.
- Give each hero's line its own colour (Vee's cyan `#8ff4ff`, Clyde's amber) so two lines read at once.
- **Don't let aim assist grab the partner** unless the crosshair is on them. Score the partner at −50% otherwise.

---

## 6. What makes ODM feel great: the synthesis

1. **Speed is kept and steered, never re-earned.** AoTTG's orbit keeps the magnitude and turns the direction; Insomniac never cuts
   your incoming speed; Just Cause wants "infinite momentum"; Roblox experts never let go of boost. Every cancel that eats speed (a
   flip, a stall, a canned animation) is the enemy.
2. **The player chooses where to go; the system finds where to attach.** Koei auto-anchors; Insomniac scores points from the stick;
   AoTTG gives the expert a raw crosshair. The best version lets both happen: assist by default, exact when you aim.
3. **The strike is the payoff of the flight.** Damage scales with closing speed (AoTTG: 10 × speed; Koei: distance and acceleration,
   plus a boost bonus), and **an attack is a pass, not a hover** (RESEARCH.md, Air combat). Coming in from behind matters (AoTTG's 70°).
4. **Readable at speed.** Wide FOV with speed, streaks, the body slipping toward and away from the lens; the hero stays legible (Imai:
   "not so nimble that it's impossible to follow"). The camera communicates the arc without turning (screen position, roll, FOV,
   follow distance).
5. **Rhythm:** throw, bite (a jolt), swing (weightless), burst (a puff), strike (an impact frame), exit (keep the speed), settle. Each
   beat gets its own sound (rule 9): fire, bite, reel, gas, release, cut.
6. **A taut line, always.** No slack snaps (Insomniac). The line is drawn straight and trembling under load (we do this).
7. **Invisible help.** Pivots that move or rise, a floor under the swing, nudges near gaps, lines that shorten to clear a roof:
   players don't notice, and the swing does what they meant.
8. **Two lines for flow.** The next line overlaps the last (Roblox), or the hands alternate (Koei), so there's no dead air between
   anchors.

## 7. Pitfalls

1. **Low ceilings.** A pendulum on a 5 m anchor is a hop, not a swing.
   - The playground: structures 1.6-5.2 m, lamp posts 3.4 m, the boundary posts 2.2 m.
   - The levels: roofs over towers to −60 m, which is good.
   - The fixes: prefer anchors above you; Insomniac's **raised pivot** (simulate 2-4 m above the visible lip); **enemies as anchors**
     (Koei's model works without buildings); hooking a tower's face below roof level as you drop into a gap.
   - A level or two with taller structures or flagpoles would give ODM its stage (a question for the user).
2. **The camera rule.** Insomniac's camera follows the velocity or a dragged boom. We can't. What we can do:
   - FOV with speed (built);
   - follow distance on bursts (Insomniac's spring-back);
   - roll on the line (built: `rollBias` ±0.12 on the grapple);
   - **the body's position in the frame** sinking on the downswing and rising on the upswing;
   - Levi leaving the frame: a lag on the follow, not a turn.
   - **Question:** may the camera's *pitch* follow the arc a little? It isn't yaw, but it is the camera moving by itself.
3. **Overlap with Vee's moves.**
   - The wheel is already "our answer to all air combat" (approved). The spin cut already fires out of a grapple at > 12 m/s.
   - A new hook strike must have its own job, or the moves blur. My split: the **wheel** is the charged storm on contact; the **line
     strike** is one decisive pass whose damage is your speed. The spin cut becomes the line strike's animation (one family).
4. **Speed versus control.** AoTTG players crash at their own top speed. Cap horizontal speed on the line (Insomniac: only
   horizontal), around 32-40 m/s; the wheel flies at 38.
5. **Touch thumbs.** Hold-to-stay on the right thumb blocks the camera. Use tap-to-fire with automatic release, gas on full tilt,
   attack-held to reel.
6. **Resource friction.** Koei's refill pauses were hated. If there's gas, refill it on touching any surface (like the charges now),
   and show it only when low ("less is more").
7. **Slow motion.** Koei's Focus Time and the UE5 prototype's slow-motion kills are out (rules 2 and 4). Hit-stop on the strike is
   fine; it's a freeze, not slow motion, and the parry's 55 ms cap is the precedent.
8. **Automatic strikes.** Koei's assisted attack still needs a press. Keep every strike a press (rule 6). The chain (Wings of Freedom)
   is a press per link.
9. **Motion sickness.** Roll is the risky one: put it on its own setting (Insomniac shipped one). Keep the FOV under about +20° over
   base, and smooth it; speed lines help (AoT VR).
10. **Phone budget.** The physics are cheap. Aim-assist raycasts are not: rescore at 15 Hz over a small candidate list.
11. **Repetition.** Every AoT game's reviews say "repetitive". The line has to feed the rest of her kit (the air string, the plunge,
    the dive), not replace it.
12. **Regression.** Pathfinder's grapple is approved. Every version below is a separate path behind a flag; A stays the default
    until the user picks.

---

## 8. Proposals for Vee

Each would be a value of one Try options row, `veeHook` (group: Vee), off by default (rule 15). **A is today's Pathfinder grapple,
untouched.** A second row, `veeCatch`, swaps the catch cut and works under any of them.

### B. "Wings": AoTTG's orbit, one line (my first pick)
**The idea:** the fan game's model. Speed is a thing you keep and aim. The line bites what's under the crosshair (with the §5.6
assist), and **gas held turns your speed into an orbit** around the anchor. **Attack held reels you in**, aiming all that speed at
the anchor; letting go of attack is the cut.

**Controls:**
- **Desktop:**
  - **X press** fires the line straight away (no aiming hold; assisted).
  - **X held** keeps it; let go releases it, never sooner than 0.2 s after firing (AoTTG uses 0.3 s).
  - **Space held** on the line is **gas** (orbit; off the line it's still jump and double jump).
  - **Mouse0 held** on the line reels in (the full −0.8 of AoTTG). **The scroll wheel** gives fine reel (down in, up out).
  - **Mouse0 released** while hooked to an enemy, or near one at speed, is **the line strike**.
  - **Shift** is a gas burst along your velocity (the air dash, now fed by gas).
  - B has no aiming hold: the line fires on the press. The aiming camera (the steep tilt) stays A's.
- **Touch:**
  - **Tap HOOK** fires (assisted); **tap again** lets go.
  - **The stick at full tilt** on the line is **gas**.
  - **Hold ATTACK** reels in; release strikes.
  - The line also lets go by itself when you pass the anchor without gas (A's 90° rule), so a phone player who never taps again is
    never stuck.

**Physics (suggested numbers):**
- Range **35 m** (A: 25), hook speed **170 m/s** (as A: 0.2 s to full range).
- **Without gas:** a true rope (hard constraint, §5.1).
  - Rope gravity ×0.5 while the anchor is above (AoTTG halves it): 15 m/s².
  - A gentle pull toward the anchor of **10 m/s²** (A's is 56: B swings, A hauls).
  - No slack; the line never lengthens.
- **With gas held and moving away from the anchor:** AoTTG's rule.
  `v = rotateToward(toAnchor, v̂, 88° × (1 + reel)) × (|v| + 4 dt)`, reel −0.8..+0.8.
  - Horizontal speed capped at **36 m/s**.
  - Gas **2.5 s** per trip, refilled on any surface. A thin ring on the HUD only when under a third.
- **Reel without gas:** shortens the rope at **12 m/s** with the tangential speed scaled by L_old/L_new (the slingshot, §5.2).
- **The bite:** blend velocity toward the tangent over **0.15 s** (Insomniac). Jump on the bite keeps A's arc (`GRAPPLE_JUMP` 7).
- **Release:** keep everything.
- **Swing floor:** clear the ground by 1 m. Raised pivot +2 m over a lip anchor.
- **The line strike's damage:** `base × clamp(closing speed / 18, 0.6, 2.4)`; × 1.5 from behind (within 70°, AoTTG); a **minimum run-up of 5 m** (Koei: too close fails, you get a normal cut).

**With her moveset:**
- **The catch cut:** B's line strike on an enemy *is* Levi's pass (see `veeCatch` below). A light enemy is no longer yanked when the
  line strike is wanted; X on a light enemy then Mouse0 held is "come to me" or "go to them" by whether you reel.
- **The air string:** an orbit round an enemy is the "air string that orbits" (settled 2026-10-09). Tap attack while orbiting and the
  string's cuts come from the side you're on; the gas orbit gives the positions for free.
- **The plunge:** C on the line above an enemy lets go and plunges, carrying the line's speed into the plummet's damage.
- **The dive:** let go high at the top of an arc, then the dive and superhero landing (`canDive` already allows it from a grapple).
  "High jump dive girly" in one line: charge jump, hook at the apex, swing, release high, dive.
- **The wheel:** stays on attack without a line. It is the storm; B's strike is the pass.
- **The parry:** works on the line, the same parry (rule 1). A parry on the line keeps the line.

**Co-op:** orbit your partner (they're a moving anchor), a **tandem**: two players circling each other through a fight. Lines in
each hero's colour; the partner's line synced over the net.

**Camera:**
- FOV up with speed (built). On the gas orbit, Vee's place in the frame shifts to the outside of the curve.
- Roll into the curve (built, ±0.12; on the motion setting). A punch-in on the bite (built).
- On the strike, a **pull-back spring** (Insomniac's explosive move) as she passes through.
- No yaw.

**Risks:**
- The highest skill floor of the three: a new player may never find the orbit. The touch release rule and the assist help.
- Gas is a new resource. Overlap with the wheel needs the clear split above.
- Speed can outrun readability: cap it at 36 m/s and look at it with `moves.js --arg xray=1`.

### C. "Flight": Koei's hold-to-travel plus Insomniac's assisted pendulum, two lines
**The idea:** traversal you can't fail. **Hold X and fly:** the line fires by itself at the best anchor ahead in your stick direction
(Koei: holding "automatically shoot[s] out the wires again"; Insomniac: you pick where, it picks the point). It is a real pendulum
with Insomniac's invisible help. **The hands alternate:** the next line bites before the last lets go (Roblox's overlap), so the speed
carries.

**Controls:**
- **Desktop:** **X held** = fly (the stick steers; the camera is yours as always). **Let go of X** = release at that point in the arc
  (low for distance, late for height). **Space on the line** = the jump release (higher, a flip; Insomniac's two releases).
  **Tap X at an enemy** = the line strike, as B's. Shift = gas burst.
- **Touch:** **hold HOOK** = fly. This works here because flying needs no camera: the system picks anchors from the stick. Release
  = let go. JUMP on the line = the jump release. ATTACK at speed near an enemy = the line strike.

**Physics (suggested numbers):**
- **Anchors:** scored from the stick plus camera forward. Ideal line length **14 m**, ideal slope **50°** above horizontal, range
  **35 m**. Corners and lips are preferred. Each new line fires at the current one's **trough + 0.1 s**, or when it can't continue.
- **The pendulum:** hard constraint; gravity ×1 on the downswing. **Upswing gravity from 0.7× to 1.2×** by speed and position.
  Horizontal speed capped at **30 m/s** (never cuts the incoming speed).
- **Steering:** a rotation of velocity at up to **90°/s at the trough** and 30°/s at the apex.
- **Assists:** tangent blend on attach (0.15 s); simulated pivot shifted 3 m off the wall toward your heading and raised 2 m over
  lips; a swing floor of 1.2 m; a 3-ray probe ahead that shortens the line to clear roofs. Lines **never slack**.
- **Two lines:** a 0.12 s overlap where both pull (the midpoint is the pivot), then the old one releases with its own sound.

**With her moveset:**
- The levels' gaps become flights (towers to −60 m are ideal).
- **The dive:** release high over a roof, then the dive and its landing: the flight's natural ending.
- **Wall-run:** a swing into a wall becomes a wall-run (Insomniac: "smoothing the connections ... huge difference"), and off it
  again into the next line.
- Combat uses B's line strike (shared code), so C is "B's combat with assisted travel".

**Co-op:** two players flying the same route can follow each other's anchors. The partner can be scored as an anchor when far
behind ("get back to each other", GDD 1.9).

**Camera:**
- Body low in frame at the trough, higher on the upswing.
- Roll from the line angle (built). FOV with speed; follow distance on the jump release.
- No yaw, ever. The heading comes from the stick, so the player turns the camera to look and the system follows the stick, not
  the camera. This is the "death spiral" Insomniac described, avoided.

**Risks:**
- In the low playground there's little to fly from (the pivot raise helps; enemies as anchors in fights).
- Automatic anchors can choose wrong. The marker shows the next one ahead of time, and the stick moves it.
- "Swinging, not flying": it must still feel physical (keep gravity honest on the downswing).
- It is the largest build of the three.

### D. "Hunt": Koei's lock-on combat, one button on touch
**The idea:** AoT2 with Control Assist, made for a phone and for co-op:
1. **Lock on** (the existing lock).
2. **The line bites the enemy** by itself.
3. **The stick circles them.**
4. **Attack reels you in and strikes.** Damage needs a run-up and rises with a burst just before.
5. After a kill, **a press within a beat chains** to the next one in reach (AoT2's "Wings of Freedom", up to six).

**Controls:**
- **Desktop:** with a lock (or the soft target), **X** anchors to them, no aiming. **The stick** circles them (left and right go round,
  forward closes, back widens), keeping height with **Space** (gas up) and **C** (down). **Mouse0** = reel in and strike.
  **Shift** just before = the boost (bigger hit).
- **Touch:** **HOOK** anchors to the target (tap). **The stick** circles. **ATTACK** strikes. That's the whole verb set (the Final
  Battle lesson: one button for the attack sequence).

**Physics (suggested numbers):**
- **The orbit:** radius set on the bite (clamped **5-12 m**), angular speed up to **140°/s**, height ±3 m by the vertical input.
- **An anchor meter** (Koei's blue → yellow → red): **2.5 s** of circling, drained twice as fast by bursts; empty, the line lets go.
- **The strike:** needs **≥ 5 m** of run-up. The reel accelerates to **34 m/s** over the run-up (the wheel flies at 38).
  Damage × 1.6 after a burst within 0.4 s, × 1.5 from behind.
- **The chain:** after a kill, the nearest enemy within **18 m** gets the prompt for **0.6 s**. A press hooks and cuts. Up to 6.

**With her moveset:**
- The air string can follow a strike that doesn't kill: she stays up, the hang-by-connecting rule as now.
- The plunge ends a chain on a grounded enemy. The wheel is still the charged option.
- **AoT2's Hook Drive** maps onto our **perfect dodge** (GDD 4.7): a strike out of a perfect dodge does the finisher-sized hit.

**Co-op:** clear and readable: each player hunts their own lock. It works beside Clyde's shotgun build (his meathook pulls enemies;
Vee circles and cuts).

**Camera:** the hard lock already frames you both. The orbit makes the city turn behind the target, which is the Imai look, earned
without turning the camera (the lock framing is a composed framing, rule 5-compatible as built).

**Risks:**
- It's the least skilful: Koei's own reviews say "repetitive".
- Our enemies are human-sized, so "limbs" mean less. Use **above / behind / the legs** (the legs drop them for the plunge).
- Locking adds a step; on desktop it may feel slower than B.

### `veeCatch`: the catch cut, Levi's pass (a separate row; works under A, B, C or D)
**Today:** hook a light enemy and it is yanked to 1.6 m in front of you. Attack while it flies in and she plants her feet and meets
it with one full swing ("CATCH"; GDD 1.9, `vee.js` `startCatch`).

**Levi's pass:**
1. **The hook bites the enemy, and they're pinned** (staggered, the line taut). A light enemy is no longer pulled to you.
2. **Attack during the bite or the reel commits.** Vee is drawn **along the line** (AoTTG's Levi: an impulse toward the hook point;
   ours: accelerate to **36 m/s** over the distance, minimum **4 m**).
3. **6 m out, the spin starts:** she turns horizontal, **rotating about her flight line**, the blade **reversed along her forearm**,
   edge out. That is **2 turns in about 0.17 s**, one white helix smear.
4. **Contact:** one cut, a 55 ms hit-stop at most and an impact frame (Imai's tells), the enemy's guard ignored as now. She passes
   **through** and **out the far side**, keeping **70% of her speed** for 0.3 s, then gravity.
5. **The settle:** a skid with one gas puff to brake, the blade flicked back to reverse grip, the scarf settling. Or chain into the
   air string, or let the line's momentum carry into the next hook.

- **Damage** scales with closing speed (as B). Under A, the speed comes from the reel itself.
- **The Kenny touch** [idea]: while she rides the line to a gunner, the hooked body is between her and the shots coming from beyond
  it. It blocks them for the 0.2 s of the approach, Levi's human shield, and it falls out of the physics for free if bullets test
  against enemy bodies.
- **Sound** (rule 9): the line's bite with a body's thud (not stone), the reel's rising whine, a whoosh per turn of the spin, the cut
  (a new trim against `catchLand`).
- **Risks:**
  - The yank (a light enemy pulled to your feet) has its uses (pulling a flyer down). Keep it on **X without attack**, and make the
    pass **X then attack**. Both stay.
  - "Passes through" must not fling her off a roof: the swing floor and the same edge rules as the dash.

---

## 9. What I'd build first, and what to ask the user

**Recommendation:**
1. **B "Wings" plus `veeCatch`**, playable in the playground with enemies and in a level with gaps.
2. C's assists (tangent blend, swing floor, raised pivot), which B needs too.
3. D last, as the touch "assist", if B is too hard on a phone.

Look at each with `node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=vee --arg xray=1` (the trails show the arc and any
snag) before the user plays it.

**Questions for the user (plain):**
1. May the camera's **tilt** follow the swing a little (dipping on the way down, rising on the way up)? It never turns left or right
   by itself.
2. **Gas:** a short tank that refills when you touch anything (like the two hooks now), or no gas at all (the orbit just works)?
3. Should Vee's line come from her **hip**, like the anime's gear, or stay in her **left hand** as now?
4. Do you want **taller things to hook** (a tower, a flagpole, a broken spire) in the playground and some levels? ODM needs height to
   swing; today's playground tops out at 5.2 m.

## 10. Sources

**Primary [V]:**
- AoTTG: [RCMod HERO.cs](https://github.com/rc174945/RCMod/blob/HEAD/Scripts/Human/HERO.cs) · [Bullet.cs](https://github.com/rc174945/RCMod/blob/HEAD/Scripts/Human/Bullet.cs) · [TriggerColliderWeapon.cs](https://github.com/rc174945/RCMod/blob/HEAD/Scripts/Human/TriggerColliderWeapon.cs) · [AoTTG2 Human.cs](https://github.com/AoTTG-2/Aottg2-Unity4/blob/HEAD/Assembly/Scripts/Characters/Human/Human.cs)
- Spider-Man: [Doug Sheahan, Concrete Jungle Gym, GDC 2019](https://www.youtube.com/watch?v=OEaGEaCUq3g)
- Spider-Man 2 and Energy Hook: [Jamie Fristrom, swinging physics](https://code.tutsplus.com/swinging-physics-for-player-movement-as-seen-in-spider-man-2-and-energy-hook--gamedev-8782t)
- Koei Tecmo: [AoT (2016) manual](https://dlassets-ssl.xboxlive.com/public/content/3c60755a-2142-4051-8100-3e88110b0104/GameManual/3509302d-7bca-4f77-be94-685768eb65d9/en-US/index.html) · [AoT system page](https://www.koeitecmoamerica.com/attackontitan/system.html) · [AoT2 Final Battle features](https://www.koeitecmoamerica.com/attackontitan2/finalbattle/feature.html)
- Imai: [XD interview](https://exp-d.com/interview/18653/) · [Sakuga Blog, S3 ep. 2](https://blog.sakugabooru.com/2018/07/30/attack-on-titan-season-3-02-episode-39-production-highlights/)

**Secondary [S]:**
- Koei Tecmo games, reviews: [Gamereactor](https://www.gamereactor.eu/attack-on-titan-wings-of-freedom-review/) · [GameWatcher](https://www.gamewatcher.com/reviews/attack-on-titan-wings-of-freedom-review/12659) · [Kotaku](https://kotaku.com/the-attack-on-titan-game-has-one-job-and-it-does-it-pr-1785824303) · [Nintendo Life](https://www.nintendolife.com/reviews/nintendo-switch/attack_on_titan_2) · [GamingTrend](https://gamingtrend.com/feature/reviews/dismember-the-titans-attack-on-titan-2-final-battle-review/) · [Nintendo Everything](https://nintendoeverything.com/aot2-final-battle-producer-demos-new-features-secrets-more-our-hands-on-impressions/)
- Koei Tecmo games, guides and wikis: [player.one guide](https://www.player.one/attack-titan-combat-guide-how-subjugate-titans-ease-553150) · [Koei Tecmo wiki](https://koeitecmo.wiki/wiki/Attack_on_Titan) · [RPG Site](https://www.rpgsite.net/news/6694-learn-about-the-battle-system-in-attack-on-titan-2-in-a-new-trailer) · [GoNintendo](https://gonintendo.com/stories/296168-attack-on-titan-2-another-round-of-characters-info-on-gameplay)
- Koei Tecmo games, players: [Steam AoT2 thread](https://steamcommunity.com/app/601050/discussions/0/1698294337778681059) · [Steam AoT thread](https://steamcommunity.com/app/449800/discussions/0/350542683189932905/) · [GameFAQs targeting](https://gamefaqs.gamespot.com/boards/217645-attack-on-titan-2/77933077) · [YouTube: Levi in AoT2](https://www.youtube.com/watch?v=caA9qIKb_HQ)
- AoTTG players: [AoTTG Lobby tutorial](https://aottglobby.blogspot.com/2016/12/maneuvering-tutorial-part-i.html) · [AoTTG wiki 3DMG](https://attack-on-titan-tributegame.fandom.com/wiki/3D_Maneuvering_Gear) · [YouTube: AoTTG2 beginners](https://www.youtube.com/watch?v=Ux_QHBp_ZXI) · [Unity Discussions](https://discussions.unity.com/t/attack-on-titan-tribute-game-grapple-mechanic/834546)
- Roblox: [Droid Gamers](https://www.droidgamers.com/guides/attack-on-titan-revolution-controls-guide/) · [AoT Paradis wiki](https://attackontitanparadis.wiki/guides/controls/) · [YouTube: momentum tech](https://www.youtube.com/watch?v=4Yaj92pCLbQ)
- Other fan games: [ModDB: Guedin](https://www.moddb.com/games/guedinaot) · [80.lv UE5](https://80.lv/articles/attack-on-titan-s-iconic-aerial-combat-recreated-in-unreal-engine-5/)
- AoT VR: [UploadVR](https://www.uploadvr.com/attack-on-titan-unbreakable-review/) · [Road to VR](https://www.roadtovr.com/hands-on-attack-on-titan-vr-early-access/) · [CGMagazine](https://www.cgmagonline.com/articles/previews/attack-on-titan-vr-unbreakable/) · [Mixed](https://mixed-news.com/en/attack-on-titan-vr-hands-on-meta-quest/) · [Twinfinite: Windlands](https://twinfinite.net/reviews/windlands-review/)
- Spider-Man: [Game Developer](https://www.gamedeveloper.com/design/don-t-mean-a-thing-if-you-ain-t-got-that-swing-in-i-spider-man-i-) · [PlayStation Blog, the tech](https://blog.playstation.com/2018/09/06/insomniac-interview-the-tech-behind-marvels-spider-man/)
- Other swingers and aim assist: [Titanfall wiki](https://titanfall.wiki.gg/wiki/Grapple) · [Sekiro wiki](https://sekiroshadowsdietwice.wiki.fextralife.com/Grappling+Hook) · [Patent Arcade, aim assist](https://www.patentarcade.com/video-game-patent/US9295912/game-aim-assist) · [Meta grab specs](https://developers.meta.com/vr/design/grab_specs/)
- The anime: [AoT Wiki: Pain](https://attackontitan.fandom.com/wiki/Pain_(Episode)) · [Den of Geek: Hero](https://www.denofgeek.com/tv/attack-on-titan-season-3-episode-17-review-hero/) · [Line-art book blog](https://ameblo.jp/dbfmalivahan/entry-12538758270.html) · [Real Sound](https://realsound.jp/book/2021/10/post-881448.html) · [FandomWire: Levi's style](https://fandomwire.com/despite-being-the-best-in-the-survey-corps-levis-fighting-style-in-attack-on-titan-is-different-than-anyone-else/) · [Otaku News: WIT interview](https://www.otakunews.com/Article/2132/an-interview-with-wit-studio-the-company-behind-the-attack-on-titan-anime)

**The game, read:** `js/movement.js` (the grapple, l.803-1000; `MV` l.21-36), `js/vee.js` (the wheel, the catch cut, the spin cut),
`js/render.js` (the aiming camera, the FOV, roll), `js/anims.js` (`procGrapple`), `js/touch.js` (`autoGrapple`, the context button),
`js/input.js` (the binds), `js/world.js` (structure heights, levels over towers), `js/variant.js` (Try options),
`docs/RESEARCH.md` (Pathfinder; Imai), `docs/GDD.md` 1.9, 2, 3.4, `docs/VEE_MOTION.md` §5, §7, §11, `BOARD.md` CS-186.
