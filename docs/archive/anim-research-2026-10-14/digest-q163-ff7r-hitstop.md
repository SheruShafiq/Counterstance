# Q163's research: FF7 Remake's hit-stop, from what we hold (2026-10-15)

The user (FB-787): "FF7 remake series uses Hit stop very effectively to sell the power of it's limit brakes and heavier hits."
What we hold does not answer it. **The CEDEC deck** (dev/refs/anim-refs/cedec/04-FF7-Remake-character-animation) is about the
animation layer system and the faces: its text has no hit-stop, freeze or frame count (page 51 is the one hit-reaction slide: a
BodyDriver takes "attack direction and strength" at its start). Drawn to pictures (pypdfium2) and its videos sampled, they are
editor demos and facial animation (Page66: Cloud's eyes, saccades, lip sync), not combat; `dev/tools/research/freezes.py` found no
freeze amid fighting in any of the 30. **Sakurai's videos and the For Honor talk** (transcripts in dev/refs/anim-refs/transcripts)
are the only freeze material, machine-garbled; their numbers are thin. So the A/B was built on our own measurement (the blade's
fastest frame against the contact key, pose-read's peak check: on 15 of 17 attacks the contact key comes after the blade has
slowed), and FF7 Remake's own numbers wait for footage: a clip of a limit break and a heavy hit, timed with freezes.py.

The digest below is a Haiku agent's (read-only), kept as it wrote it.

---

# Hit-stop, freezes and limit breaks: what the sources say (FF7 Remake and action games)

Read-only research, 2026-10-15. Output file only; nothing in the repo was touched; no git.

## Headline

- **The CEDEC FF7 Remake slides say nothing about hit-stop.** Their extractable text has no hit-stop, freeze, impact, limit-break or frame-count content. The slides are mostly images and no rasterizer is installed here (no poppler, no PyMuPDF), so any freeze drawn as a picture is unread. Treat the slide section as "not found in the text layer", not "absent from the deck".
- **The only freeze material is the Sakurai-attributed set** (Eight Hit Stop, Stop for Big Moments, Learn to Count Frames, Follow-Throughs). All four are auto-generated, machine-garbled transcripts. The only freeze number they give is "a smooth motion blend of about 4 frames" after a hit-stop, plus "a few frames" of held damage pose, and 60 fps as the frame base.
- **The For Honor talk (GDC 2017, Ubisoft) has no hit-stop content at all.** It is about data-driven gameplay modifiers. Its useful parts for us are timing and resolution rules (snapshots at attack start, hooks that fire on applied effects, deterministic rollback history), not freeze lengths.
- **No source gives FF7 Remake's limit-break freeze durations, a hit-stop in milliseconds, or a finisher freeze length.** Getting those needs a different source (video frame analysis of the game, or a dev interview), which none of the listed inputs provide.

## Method and reliability

- CEDEC slides: text extracted with pypdf 6.20.1 from `dev/refs/anim-refs/cedec/04-FF7-Remake-character-animation/slides.pdf` into `docs/archive/anim-research-2026-10-14/ff7r-slides.txt` (84 pages). Japanese translated by me. Page numbers are PDF pages.
- CEDEC videos: 30 `PageNN.mp4` files exist. I cannot watch them. Pages are named by the file's number, and the nearby slide text is listed in section 1.
- Transcripts: all read in full. Timestamps are the `[m:ss]` marks in each file. Several sentences are garbled (for example "1 to 1.4 is the maximum", "Kyo Punch ... about half of this"). Where a point rests on a garbled sentence it is marked **(garbled)** and treated as low confidence.
- The brief attributes the Eight Hit Stop, Stop for Big Moments, Learn to Count Frames and Follow-Throughs transcripts to Masahiro Sakurai. The transcript text does not name a speaker. The Smash Bros, Kirby and Fantasy Zone references fit that attribution, but I have not verified it.
- Quotes are kept under 15 words. Non-English quotes are given with my translation.

## 1. CEDEC: FF7 Remake character animation (Square Enix, 2020, Japanese slides)

### 1.1 What the text layer covers

The deck is about the **animation architecture**: a layered system where each layer takes requests, blends with others, and has procedural add-ons. Hit reaction appears once, as a physics BodyDriver (p.51). Nothing about impact, freeze, slowdown or limit breaks is in the text.

Key slides, with translations (mine):

| Page | Text (translated) | Why it matters here |
|---|---|---|
| 10 | Layer model. Common locomotion for all characters; per-character actions. "Executed immediately on request from gameplay." "Action is defined as a class; the implementation can hold any state." "If a request comes on the same layer, the playing one is discarded." Always-on partial-body blend (tail etc.) at low and high priority. | The closest thing to a rule for interrupts: a new request on a layer cancels the playing one. A hit-stop that is an "action" would sit under this rule. |
| 12 | Blend types: cross-fade (クロスフェード), inertialization (慣性補間), additive (加算). | The inertialization name is the one the Eight Hit Stop transcript's "smooth motion blend" fits (see section 2). |
| 25 | Link to Unreal's blend docs, `#inertialization`. | The deck points at inertialization as its blend-out method. The slide gives no frame count. |
| 31 | Setup in UE4 (Control Rig). Motion designers tune by moving the character in a preview. | Tuning in play, not in a table. Matches the "tune while playing" line on p.51. |
| 33 | List of procedural modules: Look At, Aim, Hand IK, Foot IK, Balance, Saccade, Hip Control, Brow, Blink, Voice, **Attack**. | "Attack" is one of the procedural layers. The deck gives no description of what it does. |
| 36, 38, 41, 46 | Look At (weights, pitch/yaw limits, convergence time); Aim groups (turned on by a Notify in the motion, target set by gameplay); Hand groups (iteration count, shoulder stiffness); Foot IK (Notify to disable in a section). | The pattern is "motion designer marks the section with a Notify, gameplay passes the target". That pattern would carry a freeze's on/off window. No freeze-specific slide. |
| 45, 60 | Pictures labelled 補正ON / 補正OFF (correction on / off). | Text only shows the labels. The before/after images are unread. |
| **51** | "Set via a combination of physics settings and BodyDriver data. Tuning is done while actually playing." Designer or programmer: **"Pass the attack direction and strength when the BodyDriver starts."** | **The one hit-reaction slide.** The victim's reaction is driven by the hit's direction and strength, handed over at the start. The deck does not say whether that start is at contact or after a freeze. |
| 57 | Constraints written into a dedicated asset and assigned to the mesh as user data; edited in real-time preview; only called when on/off control is needed. | Per-part constraints. No freeze content. |
| 61, 64 | Maya setup; UE4 authoring "basically none"; cutscene behaviour set by Notify (p.64). | Cutscene-only tuning. |

Headings "Primary Animation / Secondary Animation" appear on pages 8, 9, 28, 32, 49, 52, 59 and 62. They are dividers, not content.

### 1.2 Video pages and the text nearest them

The 30 video files are named by PDF page. I cannot watch them. The text near each one is listed so the video can be found if someone with a player wants to check it.

| Video | Nearest slide text | Hit-stop relevance |
|---|---|---|
| Page11 | p.10 layer model | Layer interrupt rule. |
| Page14, Page15 | p.12 blend types | Blend choice. |
| Page26, Page27 | p.25 inertialization link | Blend-out. **Most likely to show a blend exit.** |
| Page29, Page30 | p.28 divider | Unknown. |
| Page34, Page35 | p.33 procedural list (includes "Attack") | Procedural layers. |
| Page37, Page39 | p.36 Look At, p.38 Aim groups | Notify-driven on/off windows. |
| Page40 | p.41 hand groups | Hand IK. |
| Page43 | p.45 (補正 ON/OFF) and p.46 Foot IK | Correction on/off, not hit-related. |
| **Page50** | **p.51 BodyDriver: attack direction and strength passed at start** | **Most likely hit-reaction video.** |
| Page53, Page54, Page55, Page56 | p.51 (after), p.57 constraints | Physics and constraint demos. |
| Page63 | p.64 cutscene Notify | Cutscene only. |
| Page66 to Page78 (11 files) | No text nearby except copyright lines | Unknown. Page66 is 26 MB, the largest; no text tells us what it shows. |

Video files: Page11, 14, 15, 26, 27, 29, 30, 34, 35, 37, 39, 40, 43, 50, 53, 54, 55, 56, 63, 66, 67, 68, 69, 70, 72, 73, 74, 76, 77, 78.

### 1.3 What the CEDEC deck does not say

- No hit-stop, freeze or hitlag term, in English or Japanese (searched the text layer for ヒット, フリーズ, リミット, インパクト, スロー, 硬直, 停止).
- No frame counts, no milliseconds for any blend or freeze.
- No limit-break content.
- No per-attack tuning value.

## 2. Eight Hit Stop Techniques [tycbMSjDDLg] (auto-transcript, about 4 min)

The talk covers 7 numbered points, plus a camera note. Numbers are the speaker's.

- **[0:00] Premise.** Hit-stop is a presentation of its own, not just a pause. Garbled, but the claim is that the hit-stop is "a bit more angry" than a plain stop; no number.
- **[0:00] Point 1: "play bigger than the opponent"** (garbled). The point seems to be that the damaged side's reaction reads larger than the attacker's. Low confidence.
- **[1:04] Point 2: judgement vs look.** The stop changes the look, but the hit judgement uses the real position. "In Sumabura, the appearance is different and the position of the actual is not different" **(garbled)**. Low confidence. If true, the frozen pose and the hitbox can differ on purpose.
- **[1:04] Point 3: ground vs air.** A grounded fighter moves sideways during a stop; an airborne one moves vertically. "If you move vertically on the ground" (quote; the transcript says the legs would stick to the ground). Medium confidence: the direction of stop motion follows the surface.
- **[2:05] Point 4: cloth.** "By calculating the time of the hit stop, the clothes are collected" **(garbled)**. Probably cloth or hair settling during the stop. No number.
- **[2:05] Point 5: length scales with the hit.** The speaker says stronger attacks get longer stops. He also says two characters with the same attack power have different stop lengths, one long and one short, to suit each character's design. The names are garbled. Low to medium confidence: the principle is per-attack/per-character length, not a single global value.
- **[3:12] Point 6: hold the damage pose.** "The hit-stop is normal, the picture on the side of the hit is not moving" (the usual way). In this talk, "you can put a few frames to make a sense of the damage pose" at the moment of damage. **"By doing a smooth motion blend of about 4 frames"** to leave the stop. The only blend number in the material. Medium-high confidence.
- **[3:12] Point 7: the attacker creeps during the stop.** For a sword, the tip keeps moving during the stop: "At a very low speed" the attacker's motion continues, "I send a motion of the attack side", and when the stop ends "it moves forward like nothing happened." Medium-high confidence. This is the most directly relevant point for the A/B: the attacker is not fully frozen. It is also slow motion of the attacker (see the A/B section on rules 2 and 4).
- **[4:16] Camera.** "The depth of the camera is changed by the distance" and "the camera is larger than the normal vibration when it is far away" **(garbled)**. The idea: camera shake scales with distance. No number.
- **Not in this talk:** freeze length in frames or ms, when in the swing the stop starts, limit breaks, finishers, sound.

Point 2 (judgement uses the real position while the look differs) is the same shape as the For Honor snapshot (section 6): resolve the hit on one state and show another. Both are low confidence here (point 2 is garbled).

## 3. Stop for Big Moments! [OdVkEOzdCPw] (auto-transcript, about 3.5 min)

- **[0:00] The stop is a staging tool.** "Let's put in the stop" (the stop), with a note that it is "very important". No number.
- **[0:00] Finishers.** The finisher is mentioned as a separate use of the stop **(garbled)**.
- **[1:12] Boss stop.** "The Boss Stop is a thing that I made on my own" (quote). It is a stop used as a performance when a boss is defeated. "The moment you beat [the boss], you flash the screen and stop it" (quote). The stop is a screen-wide flash and freeze at the defeat moment, not a hit-stop on the attacker.
- **[1:12] Kirby.** The stop also fires when Kirby is killed. The speaker says it is important enough to use across genres.
- **[2:14] Shooting games.** Fantasy Zone (1986) is given as an example. The speaker says more performances should be tried in shooting games: "stopping, screen vibration, and hitting" **(quote, translated)**. Note: the 1980 date for another game is garbled.
- **Who freezes:** the whole screen at a defeat (the world); not the attacker or the victim.
- **What scales it:** defeat and finisher, not ordinary hits (inferred from the speaker's examples; no explicit rule given).
- **During the freeze:** screen flash and screen vibration are named.
- **Not in this talk:** frame counts, ms, the attacker/victim split for ordinary hits, limit breaks by name.

## 4. Learn to Count Frames! [JZ1Jd0u3b6U] (auto-transcript, about 3 min)

This is the frame reference for the rest of the set.

- **[1:00] Base rate.** "60 frames per second means that if you measure 1 second" (quote). The speaker says 60 fps is the base for measuring game time.
- **[1:00] Half a second.** Counting "1, 2, 3" in head, the speaker places 30 frames at about the chest and calls half of it 15 frames **(garbled arithmetic)**. Stated in frames at 60 fps: 30 frames = 0.5 s, 15 frames = 0.25 s.
- **[1:00] "15 frames is a smudge"** **(garbled)**. The point seems to be that 15 frames is about as quick as a blur.
- **[2:01] Speed feel.** The speaker compares a smash attack to a normal kick and the Kyo Punch of Street Fighter 2 (garbled) for speed feel. No frame count given for those moves.
- **[3:04] Authoring by frame.** The speaker says he gave staff a pose per frame to convey the director's idea. No number.
- **Conversion, mine (arithmetic):** at 60 fps, one frame = 16.7 ms; 55 ms (the parry cap) = 3.3 frames; 4 frames = 67 ms. At 120 fps, 55 ms = 6.6 frames; 4 frames = 33 ms. The source gives the base rate, not a conversion table.
- **Not in this talk:** hit-stop length, freeze length in frames, FF7 or any other game's freeze.

## 5. Follow-Throughs Make the Impact [cIB0BUe6Ihk] (auto-transcript, about 3 min)

The title says "impact" but the talk is about what happens after the attack (the "aftermath", atosuki in the transcript).

- **[0:00] Standard attack length.** "The standard attack ends in about 1 second" (quote). A smash attack is longer; the speaker says only a small part of the time is the attack itself.
- **[1:03] Active frames, garbled.** "1-1.1 to 1.4 is the maximum" and "about 1.5 hours" **(garbled, probably 1.5 seconds)**. Low confidence; do not use as a number.
- **[2:03] The attack itself is short.** "The attack itself ends in a blink" (quote). Most of the time is recovery.
- **[2:03] Cancel frames.** "Since there is a cancel frame" (garbled). The talk says the player's ability to cancel is part of the design.
- **[3:07] Recovery is the expression.** The part after the attack should "express enough attack action" and "set a cancel frame" before returning to standby (quote, translated). The speaker says: "act firmly until the end."
- **Bearing on hit-stop:** a freeze inside the attack eats the time the follow-through needs. If the freeze is long, the cancel window moves; the talk gives no number for how much.
- **Not in this talk:** hit-stop, freeze, limit break, numbers per attack beyond 1 second.

## 6. For Honor: Data-Driven Dynamic Gameplay Effects (GDC 2017, Ubisoft Montreal)

The GDC 2017 "Flash Forward" file (`tdLxBRUICsM`) is a 1-minute introduction by a gameplay programmer; it has nothing on freezes. The main talk is `JgSvuSaXs3E` (about 51 min, read in full).

**It is not about hit-stop.** The talk covers modifiers: data-driven effects that change stats, disable capabilities, add tags, remove modifiers and spawn new effects. Hit-stop, freeze and impact are not mentioned. The relevant timing and resolution rules are below.

### 6.1 Rules that transfer

- **Snapshots at attack start** [35:01]: "take a snapshot of the current modifiers affecting the attack." The attacker's attack modifiers and the victim's defence modifiers are captured when the attack activates, and the damage uses the snapshot, not the state at impact. The speaker added this for damage-over-time ("it's overtime"; "ten seconds after ... a damage boost") so a buff applied later does not change a bleed that started earlier.
- **Feedback only on applied effect** [19:38]-[21:42]: an "effects applied" hook fires "only happen when my modifier actually changed something in the gameplay." The feedback (on the player's sword, in the HUD) follows a confirmed change, not the start of the action.
- **Fixed-order composition, then clamp** [27:51]-[30:53]: a naive sum (-80% then +50% = -30%) gave a boss 7 damage where 4 was wanted. The fix was "apply the 80% first and then the 50%." Each stat also has a min and max per stat type (one revive-speed stat can go to 1000%, damage capped at 200%).
- **Deterministic history for rollback** [42:12]-[43:14]: the modifiers are stored in a deterministic history buffer, so on a rollback "we revert the health ... all the modifiers" and re-simulate. Online play depends on it.
- **Bit field to skip work** [36:04]: a bit field records which effect types are active; the query is skipped when the bit is off, "save about like 80 percent in performance."

### 6.2 Numbers in the talk

- About 72 feats planned (2:18); 60 modifiers for the fight system, 200 for feats, 40 for gear, 200 for campaign, plus 200 for prototyping (38:06).
- Per-frame load: about 3,000 queries per frame across about 200 soldiers and 8 players (35:01).
- Entries cap: soldiers 6, players 30 (35:01). Gear uses 18 of the player's 30 slots (40:07).
- Stun: "the length of a stun is the difference between life and death" ([6:22]).
- Poison and bleed tick "every two seconds" (5:22; 19:38).
- Run-speed feat "about 50% faster" (3:19).
- Revive time "minus 5%" (15:35 block).
- Block heal by attack type: 10, 20 or 2 hit points (9:28).
- Buff on block for 1.5 seconds (6:22).

No freeze length, hitstop or impact duration is given.

### 6.3 What the talk does not say

- No hit-stop, freeze, hitlag or pause, and no ms or frame value for any hit reaction.
- No attacker/victim freeze split, no finisher or limit break.
- Hit reactions are mentioned only as a state ("he didn't react to getting hit" at 9:28; "hit reactions" at 8:27) that a modifier can block.

## 7. Gaps the sources leave for the A/B

- FF7 Remake's own freeze numbers for limit breaks and heavy hits: none in the sources.
- Whether freezing on the blade's fastest frame reads better than freezing after it slows: none of the sources tested this. The closest is Eight Hit Stop's point 6 (freeze at the damage moment) and point 7 (the attacker keeps creeping).
- The fastest frame of a sword swing and the contact frame are not always the same frame. Which one the A/B freezes changes what the eye sees, and the sources do not say which should win. This is a question for the user, not a source result.
- Limit breaks as a category: no source covers them. The For Honor "feat" system is the nearest analogue (a one-time power-up with its own feedback), but it is not a freeze.

## 8. What this means for the A/B

Each rule is tied to a source. "Source result" means the source says it. "Inference" means I drew it from the source and Counterstance's rules. Counterstance rules are cited from `CLAUDE.md` / `AGENTS.md`.

1. **Freeze on the contact frame, and test the fastest-frame freeze against it.** Eight Hit Stop [3:12]: "you can put a few frames to make a sense of the damage pose" at the moment of damage. Test A: freeze starts on the blade's fastest frame. Test B: freeze starts after the blade slows (current). Log which frame and tip speed each one starts at (`pose-read.mjs` and the x-ray sheet). Source result for the contact moment; the fastest-frame choice is the team's hypothesis.
2. **Exit the freeze with a blend of about 4 frames, not a snap.** Eight Hit Stop [3:12]: "a smooth motion blend of about 4 frames." The deck's inertialization blend (CEDEC p.12, p.25) is the candidate method. Test exit blends of 0, 2 and 4 frames, judged at 60 and 120 fps (4 frames = 67 ms and 33 ms, my arithmetic). Source result for the 4 frames; the method name is inference from the deck.
3. **The attacker's blade can creep during the freeze, as a variant.** Eight Hit Stop [3:12]: "At a very low speed" the attack side keeps moving "like nothing happened." No speed number is given; pick the speed by feel. **Conflicts:** AGENTS rule 2 (no slow motion on a parry or the Wall) and rule 4 (slow motion only in solo). A creep is slow motion of the attacker, so keep it off parries; for a plain slash, ask the user first. QUESTIONS 139 covers whether the cap applies to all freezes.
4. **Freeze only on a confirmed hit.** For Honor [19:38]-[21:42]: the "effects applied" callback fires "only happen when my modifier actually changed something in the gameplay." Whiffs and blocks get no freeze unless designed to. Source result for the principle; the freeze trigger is inference.
5. **Resolve the hit's values at contact, before the freeze.** For Honor [35:01]: "take a snapshot of the current modifiers affecting the attack." Test: change the freeze length and confirm damage and knockback do not change. Inference from a source that is about damage and stats, not freezes.
6. **Compose freeze scale in a fixed order, then clamp.** For Honor [28:51]-[30:53]: "apply the 80% first and then the 50%," with a min and max per stat. Counterstance's 55 ms parry cap is a max; weight and finisher should be combined before the clamp, not clamped one by one. Source result for the order and clamp; applying it to freezes is inference.
7. **Stop motion follows the surface.** Eight Hit Stop [1:04]: "If you move vertically on the ground" the legs stick (grounded: sideways; airborne: vertical). CEDEC p.51: the BodyDriver takes "attack direction and strength" when it starts. Test a grounded victim's freeze motion for vertical drift. Medium confidence (point 3 is clear; the mechanism is not spelled out).
8. **Reserve full-screen stop and flash for defeats and finishers.** Stop for Big Moments [1:12]: "you flash the screen and stop it" at the boss defeat; Kirby's kill also stops. Ordinary hits get the attacker/victim freeze; the defeat gets the screen stop. Source result for the defeat case; the split is inference.
9. **Keep the freeze in frames and check it at two frame rates.** Learn to Count Frames [1:00]: "60 frames per second" as the base. Convert 55 ms to 3.3 frames at 60 fps and 6.6 at 120 fps (arithmetic). Write freeze lengths as frame counts in the harness so before and after runs compare exactly (AGENTS section 5, fingerprint scenario).
10. **Co-op: a freeze that changes simulation must be in the rollback-safe history.** For Honor [42:12]-[43:14]: modifiers live in a deterministic history buffer and are re-simulated on rollback. Counterstance's `Time.coop` rule (rule 4) forbids shared slow motion; a freeze that is only presentation is safe, but one that stops the sim clock has to stop it for both players. Source result for the history buffer; the co-op application is inference.

### Questions for the user (second-brain flags)

- The creep (rule 3) is the one of these that touches rules 2 and 4. Do you want it as a slash-only variant, or not at all?
- The fastest frame and the contact frame may not be the same frame. Which one should the A/B freeze? Test both (rule 1) before choosing.
- A freeze that changes what the hitbox sees (For Honor's snapshot logic, Eight Hit Stop point 2) is risky for a parry game. Do you want the hitbox frozen with the pose, or left at the real position?

## 9. Source inventory

- `dev/refs/anim-refs/cedec/04-FF7-Remake-character-animation/slides.pdf` (84 pages, 20.5 MB; text dump at `docs/archive/anim-research-2026-10-14/ff7r-slides.txt`).
- `dev/refs/anim-refs/cedec/04-FF7-Remake-character-animation/Page*.mp4` (30 videos, not watched).
- `dev/refs/anim-refs/transcripts/Eight Hit Stop Techniques  [Design Specifics] [tycbMSjDDLg].txt` (4 KB).
- `dev/refs/anim-refs/transcripts/Stop for Big Moments!  [Design Specifics] [OdVkEOzdCPw].txt` (2 KB).
- `dev/refs/anim-refs/transcripts/Learn to Count Frames!  [Planning & Game Design] [JZ1Jd0u3b6U].txt` (2 KB).
- `dev/refs/anim-refs/transcripts/Follow-Throughs Make the Impact  [Animation] [cIB0BUe6Ihk].txt` (3 KB).
- `dev/refs/anim-refs/transcripts/Data-Driven Dynamic Gameplay Effects on For Honor [JgSvuSaXs3E].txt` (42 KB).
- `dev/refs/anim-refs/transcripts/GDC 2017 Flash Forward Data-Driven Dynamic Gameplay Effects on For Honor [tdLxBRUICsM].txt` (562 B, introduction only).
